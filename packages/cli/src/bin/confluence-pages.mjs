import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { basename, dirname, join, relative, sep } from "node:path";
import { JSDOM } from "jsdom";
import createDOMPurify from "dompurify";
import { marked, Renderer } from "marked";
import { loadDocs } from "../arc42-site/loadDocs.mjs";
import { createCanonicalExportProjection } from "../arc42-site/export-projection.mjs";
import { renderExportProvenance } from "./export-provenance.mjs";

const DOMPurify = createDOMPurify(new JSDOM("").window);

export async function syncConfluencePages(options) {
  const spaceId = requireValue(options.spaceId, "--space-id");
  const parentId = requireValue(options.parentId, "--parent-id");
  const prefix = options.titlePrefix ?? basename(process.cwd());
  const baseUrl = parseBaseUrl(requireValue(options.baseUrl, "--base-url"));
  const emailEnv = options.emailEnv ?? "CONFLUENCE_EMAIL";
  const tokenEnv = options.tokenEnv ?? "CONFLUENCE_API_TOKEN";
  const email = process.env[emailEnv];
  const token = process.env[tokenEnv];
  if (!email || !token)
    throw new Error(
      `set both ${emailEnv} and ${tokenEnv} environment variables before connecting`,
    );
  const auth = `Basic ${Buffer.from(`${email}:${token}`).toString("base64")}`;
  const docsDir = join(process.cwd(), options.docs ?? "docs/architecture");
  const projection = await createCanonicalExportProjection({
    root: process.cwd(),
    docsDir,
    includes: options.include ?? [],
    statuses: options.statuses,
    includeProduct: options.includeProduct,
  });
  const docs = await loadDocs(docsDir, {
    root: process.cwd(),
    scope: projection.scope,
    statuses: projection.statuses,
  });
  const sections = docs.sections.flatMap((section) => [
    ...section.supporting.map((document) => ({
      source: toRepoPath(docsDir, document.file),
      title: `${prefix} — ${section.title} · ${document.title}`,
      body: document.body,
      provenanceSource: toRepoPath(docsDir, document.file),
    })),
    {
      source: toRepoPath(docsDir, section.file),
      title: `${prefix} — ${section.title}`,
      body: section.body,
      provenanceSource: toRepoPath(docsDir, section.file),
    },
  ]);
  const sectionSources = new Set(sections.map((section) => section.source));
  sectionSources.add(toRepoPath(docsDir, docs.readme.file));
  const includedPages = projection.units
    .filter(
      (unit) =>
        unit.role === "supplementary" ||
        projection.includeSelections.some((selection) =>
          selection.kind === "file"
            ? selection.path === unit.source
            : unit.source.startsWith(`${selection.path}/`),
        ),
    )
    .filter((unit) => !sectionSources.has(unit.source))
    .map((unit) => includedPage(unit));
  sections.push(
    ...includedPages.map((page) => ({
      ...page,
      title: `${prefix} — ${page.title}`,
    })),
  );
  const readme = {
    source: toRepoPath(docsDir, docs.readme.file),
    title: `${prefix} — ${docs.readme.title}`,
    body: docs.readme.body,
    index: true,
    provenanceSource: null,
  };
  const allPages = [...sections, readme];
  const pageBySource = new Map(allPages.map((page) => [page.source, page]));
  const blockedIncludes = projection.blockedIncludes;
  const duplicateTitles = new Set();
  const seenTitles = new Set();
  for (const page of allPages) {
    if (seenTitles.has(page.title)) duplicateTitles.add(page.title);
    seenTitles.add(page.title);
  }
  if (blockedIncludes.length || duplicateTitles.size) {
    const outcomes = [
      ...blockedIncludes.map((selection) => ({
        action: "conflict",
        source: selection.path,
        reason: `explicit include is ${selection.state}; excluded or empty content is not exported`,
      })),
      ...[...duplicateTitles].map((title) => ({
        action: "conflict",
        title,
        reason: "multiple source documents map to the same Confluence title",
      })),
    ];
    printResult(outcomes, "partial");
    return { exitCode: 1, outcomes };
  }
  const manifestPath = join(
    process.cwd(),
    ".arcshape",
    "confluence-sync",
    `${safeId(spaceId)}-${safeId(parentId)}.json`,
  );
  const manifest = await readPagesManifest(manifestPath, spaceId, parentId);
  const outcomes = [];

  // Verify destination access even when the source pages are new.
  const parent = await getPage(baseUrl, parentId, auth);
  if (String(parent.spaceId) !== String(spaceId))
    throw new Error("--parent-id is not in the selected --space-id");

  if (options.dryRun) {
    for (const page of [...sections, readme]) {
      const existing = manifest.pages[page.source];
      if (!existing) {
        outcomes.push({
          source: page.source,
          action: "create",
          title: page.title,
          previewBytes: Buffer.byteLength(
            await renderPage(
              page,
              pageBySource,
              manifest.pages,
              baseUrl,
              projection,
            ),
          ),
        });
        continue;
      }
      const remote = await getPage(baseUrl, existing.pageId, auth);
      const remoteDigest = digest(remote.body?.storage?.value ?? "");
      const html = await renderPage(
        page,
        pageBySource,
        manifest.pages,
        baseUrl,
        projection,
      );
      const targetDigest = digest(html);
      const localDigest = targetDigest;
      outcomes.push({
        source: page.source,
        pageId: existing.pageId,
        action:
          remoteDigest === existing.digest
            ? existing.sourceDigest === localDigest
              ? "unchanged"
              : "update"
            : remoteDigest === targetDigest
              ? "unchanged"
              : "conflict",
        title: page.title,
        previewBytes: Buffer.byteLength(html),
      });
    }
    return printResult(outcomes, "dry-run");
  }

  // Publish section pages first so the README index can link to their IDs.
  const createdSources = new Set();
  for (const page of [...sections, readme]) {
    const html = await renderPage(
      page,
      pageBySource,
      manifest.pages,
      baseUrl,
      projection,
    );
    const freshness = await projection.verifyFresh();
    if (!freshness.fresh) {
      outcomes.push(staleSourceOutcome(page.source));
      break;
    }
    const outcome = await syncPage({
      page,
      html,
      baseUrl,
      auth,
      spaceId,
      parentId,
      manifest,
      manifestPath,
      projection,
    });
    outcomes.push(outcome);
    if (outcome.action === "created") createdSources.add(page.source);
    if (
      outcome.stop ||
      outcome.action === "error" ||
      outcome.action === "conflict"
    )
      break;
  }

  let failed = outcomes.some(
    (item) =>
      item.stop || item.action === "error" || item.action === "conflict",
  );
  if (!failed && createdSources.size > 0) {
    // A newly created page can link to another newly created page. Re-render
    // after all IDs exist so the first sync is as stable as subsequent ones.
    for (const page of [...sections, readme]) {
      const html = await renderPage(
        page,
        pageBySource,
        manifest.pages,
        baseUrl,
        projection,
      );
      const record = manifest.pages[page.source];
      if (!record || record.sourceDigest === digest(html)) continue;
      const freshness = await projection.verifyFresh();
      if (!freshness.fresh) {
        recordFollowUpFailure(
          outcomes,
          page,
          staleSourceOutcome(page.source, record),
        );
        failed = true;
        break;
      }
      const outcome = await syncPage({
        page,
        html,
        baseUrl,
        auth,
        spaceId,
        parentId,
        manifest,
        manifestPath,
        projection,
      });
      if (
        outcome.stop ||
        outcome.action === "error" ||
        outcome.action === "conflict"
      ) {
        recordFollowUpFailure(outcomes, page, outcome);
        failed = true;
        break;
      }
    }
  }
  printResult(outcomes, failed ? "partial" : "synced");
  return { exitCode: failed ? 1 : 0, outcomes };
}

async function syncPage({
  page,
  html,
  baseUrl,
  auth,
  spaceId,
  parentId,
  manifest,
  manifestPath,
  projection,
}) {
  const targetDigest = digest(html);
  const existing = manifest.pages[page.source];
  if (!existing) {
    try {
      const response = await fetch(endpoint(baseUrl, "/api/v2/pages"), {
        method: "POST",
        headers: {
          Accept: "application/json",
          Authorization: auth,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          spaceId: String(spaceId),
          parentId: String(parentId),
          status: "current",
          title: page.title,
          body: { representation: "storage", value: html },
        }),
        signal: AbortSignal.timeout(30_000),
      });
      if (!response.ok)
        return {
          source: page.source,
          action: "error",
          reason: `Confluence page creation failed: HTTP ${response.status}`,
        };
      const created = await response.json();
      if (!created.id)
        return {
          source: page.source,
          action: "error",
          reason: "Confluence created a page but returned no page ID",
        };
      const remote = await getPage(baseUrl, created.id, auth);
      manifest.pages[page.source] = {
        pageId: String(remote.id),
        title: page.title,
        digest: digest(remote.body?.storage?.value ?? html),
        sourceDigest: targetDigest,
      };
      await writePagesManifest(manifestPath, manifest);
      const afterCreate = await projection.verifyFresh();
      return {
        source: page.source,
        action: "created",
        pageId: String(remote.id),
        title: page.title,
        ...(afterCreate.fresh
          ? {}
          : {
              stop: true,
              reason:
                "canonical sources changed after this page was created; remaining pages were not published",
            }),
      };
    } catch (error) {
      return {
        source: page.source,
        action: "error",
        reason: safeNetworkError(error),
      };
    }
  }

  try {
    const pageId = safePageId(existing.pageId);
    const remote = await getPage(baseUrl, pageId, auth);
    const afterRead = await projection.verifyFresh();
    if (!afterRead.fresh) return staleSourceOutcome(page.source, existing);
    const currentHtml = remote.body?.storage?.value ?? "";
    const currentDigest = digest(currentHtml);
    if (currentDigest === targetDigest) {
      existing.digest = currentDigest;
      existing.sourceDigest = targetDigest;
      await writePagesManifest(manifestPath, manifest);
      return {
        source: page.source,
        action: "unchanged",
        pageId: existing.pageId,
        title: remote.title,
      };
    }
    if (
      currentDigest === existing.digest &&
      existing.sourceDigest === targetDigest
    )
      return {
        source: page.source,
        action: "unchanged",
        pageId: existing.pageId,
        title: remote.title,
      };
    if (currentDigest !== existing.digest)
      return {
        source: page.source,
        action: "conflict",
        pageId: existing.pageId,
        title: remote.title,
        reason: "Confluence page changed since the previous ArcShape sync",
      };

    const update = await fetch(
      endpoint(baseUrl, `/api/v2/pages/${encodeURIComponent(pageId)}`),
      {
        method: "PUT",
        headers: {
          Accept: "application/json",
          Authorization: auth,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          id: String(remote.id),
          status: remote.status ?? "current",
          title: remote.title,
          body: { representation: "storage", value: html },
          version: {
            number: remote.version.number + 1,
            message: "Synchronized from ArcShape Markdown",
          },
        }),
        signal: AbortSignal.timeout(30_000),
      },
    );
    if (!update.ok)
      return {
        source: page.source,
        action: update.status === 409 ? "conflict" : "error",
        pageId: existing.pageId,
        title: remote.title,
        reason: `Confluence page update failed: HTTP ${update.status}`,
      };
    const updated = await getPage(baseUrl, existing.pageId, auth);
    if (updated.version.number !== remote.version.number + 1)
      return {
        source: page.source,
        action: "conflict",
        pageId: existing.pageId,
        title: remote.title,
        reason: "Confluence page changed during synchronization",
      };
    existing.digest = digest(updated.body?.storage?.value ?? html);
    existing.sourceDigest = targetDigest;
    await writePagesManifest(manifestPath, manifest);
    const afterUpdate = await projection.verifyFresh();
    return {
      source: page.source,
      action: "updated",
      pageId: existing.pageId,
      title: updated.title,
      version: updated.version.number,
      ...(afterUpdate.fresh
        ? {}
        : {
            stop: true,
            reason:
              "canonical sources changed after this page was updated; remaining pages were not published",
          }),
    };
  } catch (error) {
    return {
      source: page.source,
      action: "error",
      pageId: existing.pageId,
      reason: safeNetworkError(error),
    };
  }
}

function staleSourceOutcome(source, existing) {
  return {
    source,
    ...(existing?.pageId ? { pageId: existing.pageId } : {}),
    action: "error",
    stop: true,
    reason: "canonical sources changed before this page could be synchronized",
  };
}

function recordFollowUpFailure(outcomes, page, failure) {
  const index = outcomes.findIndex((item) => item.source === page.source);
  if (index < 0) {
    outcomes.push(failure);
    return;
  }
  outcomes[index] = {
    ...outcomes[index],
    stop: true,
    followUp: failure,
  };
}

async function renderPage(
  page,
  pageBySource,
  pageRecords,
  baseUrl,
  projection,
) {
  const parts = [];
  if (page.index) {
    parts.push(await marked.parse(page.body));
    parts.push("<h2>Architecture documents</h2><ul>");
    for (const section of [...pageBySource.values()].filter(
      (item) => !item.index,
    )) {
      const target = pageRecords[section.source];
      const targetHref = target?.pageId
        ? pageUrl(baseUrl, target.pageId)
        : null;
      parts.push(
        targetHref
          ? `<li><a href="${escapeHtml(targetHref)}">${escapeHtml(section.title)}</a></li>`
          : `<li>${escapeHtml(section.title)} (created during sync)</li>`,
      );
    }
    parts.push("</ul>");
  } else {
    const renderer = new Renderer();
    const renderLink = renderer.link.bind(renderer);
    renderer.link = (token) => {
      const localPage = resolvePageLink(page.source, token.href, pageBySource);
      if (!localPage) return renderLink(token);
      const target = pageRecords[localPage.page.source];
      if (!target?.pageId) return renderLink(token);
      return `<a href="${escapeHtml(`${pageUrl(baseUrl, target.pageId)}${localPage.fragment}`)}"${token.title ? ` title="${escapeHtml(token.title)}"` : ""}>${token.text}</a>`;
    };
    parts.push(await marked.parse(page.body, { renderer }));
  }
  parts.push(
    renderExportProvenance(projection, page.provenanceSource ?? undefined),
  );
  return DOMPurify.sanitize(parts.join("\n"), {
    ALLOW_DATA_ATTR: false,
  }).trim();
}

function includedPage(unit) {
  const content = unit.bytes.toString("utf8");
  const frontmatter = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/.exec(content);
  const body = frontmatter ? content.slice(frontmatter[0].length) : content;
  const frontmatterTitle = /^title:\s*["']?(.+?)["']?\s*$/m.exec(
    frontmatter?.[1] ?? "",
  )?.[1];
  const headingTitle = /^#\s+(.+?)\s*$/m.exec(body)?.[1];
  return {
    source: unit.source,
    title: frontmatterTitle ?? headingTitle ?? basename(unit.source, ".md"),
    body,
    provenanceSource: unit.source,
  };
}

function toRepoPath(docsDir, file) {
  return relative(process.cwd(), join(docsDir, file)).split(sep).join("/");
}

function resolvePageLink(source, href, pageBySource) {
  if (!href || href.startsWith("#")) return null;
  let url;
  try {
    const encodedSource = source
      .split("/")
      .map((segment) => encodeURIComponent(segment))
      .join("/");
    url = new URL(href, new URL(encodedSource, "https://arcshape.invalid/"));
  } catch {
    return null;
  }
  if (
    url.origin !== "https://arcshape.invalid" ||
    !url.pathname.endsWith(".md")
  )
    return null;
  const target = decodeURIComponent(url.pathname).replace(/^\/+/, "");
  const page = pageBySource.get(target);
  return page ? { page, fragment: url.hash } : null;
}

async function getPage(baseUrl, pageId, auth) {
  const safeId = safePageId(pageId);
  const url = endpoint(
    baseUrl,
    `/api/v2/pages/${encodeURIComponent(safeId)}?body-format=storage`,
  );
  const response = await fetch(url, {
    headers: { Accept: "application/json", Authorization: auth },
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok)
    throw new Error(`Confluence page lookup failed: HTTP ${response.status}`);
  const page = await response.json();
  if (!page.id || !page.title || !Number.isInteger(page.version?.number))
    throw new Error("Confluence returned an incomplete page response");
  return page;
}

function safePageId(value) {
  if (typeof value !== "string" || !/^[a-zA-Z0-9_-]+$/.test(value))
    throw new Error(
      "Confluence page IDs may contain only letters, numbers, hyphens, and underscores",
    );
  return value;
}

function endpoint(baseUrl, path) {
  const normalizedBase = baseUrl.pathname.replace(/\/$/, "");
  return new URL(`${normalizedBase}${path}`, baseUrl.origin);
}

function pageUrl(baseUrl, pageId) {
  const path = `${baseUrl.pathname.replace(/\/$/, "")}/pages/viewpage.action`;
  const url = new URL(path, baseUrl.origin);
  url.searchParams.set("pageId", pageId);
  return url.href;
}

function parseBaseUrl(value) {
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error("--base-url must be a valid HTTPS URL");
  }
  if (
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    url.search ||
    url.hash
  )
    throw new Error(
      "--base-url must be HTTPS and cannot contain credentials or query parameters",
    );
  return url;
}

async function readPagesManifest(path, spaceId, parentId) {
  try {
    const value = JSON.parse(await readFile(path, "utf8"));
    if (
      value.version !== 1 ||
      String(value.spaceId) !== String(spaceId) ||
      String(value.parentId) !== String(parentId) ||
      value.pages === null ||
      typeof value.pages !== "object" ||
      Array.isArray(value.pages) ||
      Object.values(value.pages).some(
        (page) =>
          !page ||
          typeof page.pageId !== "string" ||
          !page.pageId ||
          typeof page.digest !== "string" ||
          !/^sha256:[a-f\d]{64}$/.test(page.digest) ||
          (page.sourceDigest !== undefined &&
            (typeof page.sourceDigest !== "string" ||
              !/^sha256:[a-f\d]{64}$/.test(page.sourceDigest))),
      )
    )
      throw new Error("manifest has an unsupported or invalid format");
    return value;
  } catch (error) {
    if (error.code === "ENOENT")
      return {
        version: 1,
        spaceId: String(spaceId),
        parentId: String(parentId),
        pages: {},
      };
    throw new Error(`cannot read Confluence sync manifest: ${error.message}`);
  }
}

async function writePagesManifest(path, manifest) {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, `${JSON.stringify(manifest, null, 2)}\n`, {
    mode: 0o600,
  });
}

function printResult(outcomes, action) {
  process.stdout.write(
    `${JSON.stringify({ provider: "confluence", action, outcomes }, null, 2)}\n`,
  );
  return {
    exitCode: outcomes.some(
      (item) => item.action === "conflict" || item.action === "error",
    )
      ? 1
      : 0,
    outcomes,
  };
}

function requireValue(value, flag) {
  if (!value) throw new Error(`${flag} is required`);
  return value;
}

function safeId(value) {
  if (!/^[a-zA-Z0-9_-]+$/.test(String(value)))
    throw new Error(
      "Confluence space and parent IDs may contain only letters, numbers, hyphens, and underscores",
    );
  return String(value);
}

function digest(value) {
  return `sha256:${createHash("sha256").update(value).digest("hex")}`;
}

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character];
  });
}

function safeNetworkError(error) {
  return error.name === "TimeoutError"
    ? "Confluence request timed out"
    : error.message;
}
