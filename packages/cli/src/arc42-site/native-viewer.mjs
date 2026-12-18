import { createHash } from "node:crypto";
import { JSDOM } from "jsdom";

export const escapeAttribute = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
const json = (value) => JSON.stringify(value).replaceAll("<", "\\u003c");
const hash = (code) =>
  `'sha256-${createHash("sha256").update(code).digest("base64")}'`;
function policy(scripts, frames = "'none'") {
  return `default-src 'none'; script-src ${scripts.map(hash).join(" ")}; style-src 'unsafe-inline'; img-src data: blob:; frame-src ${frames}; base-uri 'none'; form-action 'none'; connect-src 'none'; object-src 'none'`;
}
const compactStyle = `html[data-arcshape-compact],html[data-arcshape-compact] body{height:100%!important;min-height:0!important;overflow:hidden!important}
.diagram-container.is-pannable{touch-action:none!important}
html[data-arcshape-compact] body{padding:0!important;background-image:none!important}
html[data-arcshape-compact] :is(.header,.toolbar,.cards,.guided-views){display:none!important}
html[data-arcshape-compact] .container{height:100%!important;width:100%!important;max-width:none!important;gap:0!important}
html[data-arcshape-compact] .diagram-container{height:100%!important;min-height:0!important;width:100%!important;padding:12px 12px 42px!important;overflow:hidden!important;border:0!important;border-radius:0!important;box-shadow:none!important;display:flex!important;align-items:center!important;justify-content:center!important}
html[data-arcshape-compact] .diagram-container>svg{width:100%!important;height:100%!important;min-width:0!important;max-width:none!important;flex:1 1 auto!important}
html[data-arcshape-compact] .diagram-nav{position:absolute!important;right:8px!important;bottom:6px!important;top:auto!important;transform:none!important}
html[data-arcshape-compact] .diagram-nav>:not([data-view]){display:none!important}`;

function childBridge() {
  const send = (type, data = {}) =>
    parent.postMessage({ v: 1, type, ...data }, "*");
  const validId = (value) =>
    typeof value === "string" && value.length <= 200 && !/[<>]/.test(value);
  let compact = false;
  function state() {
    const relation = window.Archify.focus.relationship();
    const focus = window.Archify.focus.active();
    send("state", {
      theme: document.documentElement.dataset.theme,
      selection: relation?.id
        ? { kind: "relation", id: relation.id }
        : typeof focus === "string"
          ? { kind: "focus", id: focus }
          : null,
    });
  }
  addEventListener("message", (event) => {
    const data = event.data;
    if (event.source !== parent || data?.v !== 1 || data.type !== "configure")
      return;
    compact = data.compact === true;
    document.documentElement.toggleAttribute("data-arcshape-compact", compact);
    if (
      typeof data.linkBase === "string" &&
      /^(https?:|file:)\/\//.test(data.linkBase)
    )
      window.readerLink = (state) => data.linkBase + "#" + state;
    if (
      ["light", "dark"].includes(data.theme) &&
      document.documentElement.dataset.theme !== data.theme
    )
      window.Archify.theme.toggle();
    if (data.selection === null && window.Archify.focus.active())
      window.Archify.focus.clear({ updateUrl: false, preserveView: true });
    if (data.selection && validId(data.selection.id)) {
      if (data.selection.kind === "focus")
        window.Archify.focus.set(data.selection.id, {
          updateUrl: false,
          toggle: false,
        });
      if (data.selection.kind === "relation")
        window.Archify.focus.inspectRelationshipById(data.selection.id, {
          updateUrl: false,
          toggle: false,
        });
    }
    requestAnimationFrame(() => {
      window.Archify.view.reset();
      state();
      requestAnimationFrame(() => send("painted"));
    });
  });
  for (const type of ["click", "keyup"])
    document.addEventListener(type, () => requestAnimationFrame(state));
  new MutationObserver(state).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });
  // Export only the sanitized build-time SVG through the trusted outer page.
  const exportButton = document.getElementById("btn-export");
  exportButton.textContent = "SVG ↓";
  exportButton.setAttribute("aria-label", "Download diagram as SVG");
  exportButton.removeAttribute("aria-haspopup");
  exportButton.title = "Download diagram as SVG";
  exportButton.addEventListener(
    "click",
    (event) => {
      event.stopImmediatePropagation();
      send("export-svg");
    },
    true,
  );
  document.addEventListener(
    "wheel",
    (event) => {
      if (
        !compact ||
        event.ctrlKey ||
        event.metaKey ||
        event.target.closest(".focus-chip,.node-finder,.diagram-guide")
      )
        return;
      event.preventDefault();
      const unit =
        event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1;
      send("wheel", {
        delta: Math.max(-2000, Math.min(2000, event.deltaY * unit)),
      });
    },
    { passive: false },
  );
  send("ready");
}

function wrapperRuntime() {
  const frame = document.querySelector("iframe");
  const fallback = document.querySelector("img");
  const data = JSON.parse(document.getElementById("viewer-data").textContent);
  const params = new URLSearchParams(location.search);
  const hashParams = new URLSearchParams(location.hash.slice(1));
  const compact = params.get("compact") === "1";
  const linkBase = new URL(location.href);
  linkBase.searchParams.delete("compact");
  linkBase.hash = "";
  let ready = false;
  const validSelection = (s) =>
    s === null ||
    (s &&
      ["focus", "relation"].includes(s.kind) &&
      typeof s.id === "string" &&
      s.id.length <= 200 &&
      !/[<>]/.test(s.id));
  let configuration = {
    v: 1,
    type: "configure",
    compact,
    linkBase: linkBase.href,
    theme: params.get("theme") === "dark" ? "dark" : "light",
    selection: null,
  };
  for (const kind of ["focus", "relation"])
    if (hashParams.has(kind)) {
      const selection = { kind, id: hashParams.get(kind) };
      if (validSelection(selection)) configuration.selection = selection;
    }
  function send() {
    frame.contentWindow.postMessage(configuration, "*");
  }
  addEventListener("message", (event) => {
    const message = event.data;
    if (message?.v !== 1) return;
    if (event.source === frame.contentWindow) {
      if (message.type === "export-svg" && parent === window) {
        const link = document.createElement("a");
        link.href = "./diagram.svg";
        link.download = "diagram.svg";
        link.click();
      } else if (message.type === "ready") {
        frame.hidden = false;
        send();
      } else if (message.type === "painted" && !ready) {
        ready = true;
        fallback.hidden = true;
        document.documentElement.dataset.ready = "true";
        if (parent !== window) parent.postMessage({ v: 1, type: "ready" }, "*");
      } else if (
        message.type === "state" &&
        ["light", "dark"].includes(message.theme) &&
        validSelection(message.selection)
      ) {
        configuration.theme = message.theme;
        configuration.selection = message.selection;
        if (parent !== window)
          parent.postMessage(
            {
              v: 1,
              type: "state",
              theme: message.theme,
              selection: message.selection,
            },
            "*",
          );
        else {
          const url = new URL(location.href);
          url.searchParams.set("theme", message.theme);
          const hash = new URLSearchParams();
          if (message.selection)
            hash.set(message.selection.kind, message.selection.id);
          url.hash = hash.toString();
          history.replaceState(null, "", url);
        }
      } else if (
        message.type === "wheel" &&
        compact &&
        Number.isFinite(message.delta) &&
        Math.abs(message.delta) <= 2000 &&
        parent !== window
      )
        parent.postMessage({ v: 1, type: "wheel", delta: message.delta }, "*");
    } else if (
      parent !== window &&
      event.source === parent &&
      message.type === "configure" &&
      ["light", "dark"].includes(message.theme) &&
      validSelection(message.selection ?? null)
    ) {
      configuration = {
        ...configuration,
        theme: message.theme,
        selection: Object.hasOwn(message, "selection")
          ? message.selection
          : configuration.selection,
      };
      send();
    }
  });
  frame.srcdoc = data.html;
}

export function buildNativeViewer(diagram) {
  const bridge = `(${childBridge.toString()})();`;
  let runtime = diagram.html
    .replace("</head>", `<style>${compactStyle}</style></head>`)
    .replace("</body>", `<script>${bridge}</script></body>`);
  const parsed = new JSDOM(runtime);
  // SVG permits comma separators; avoid mistaking coordinate runs for card numbers.
  for (const path of parsed.window.document.querySelectorAll("svg path[d]"))
    path.setAttribute(
      "d",
      path.getAttribute("d").replace(/(\d)\s+(?=[+-]?(?:\d|\.\d))/g, "$1,"),
    );
  runtime = parsed.serialize();
  const runtimeScripts = Array.from(
    parsed.window.document.scripts,
    (script) => script.textContent,
  );
  parsed.window.close();
  runtime = runtime.replace(
    /<head[^>]*>/i,
    (match) =>
      `${match}<meta http-equiv="Content-Security-Policy" content="${escapeAttribute(policy(runtimeScripts))}">`,
  );
  const script = `(${wrapperRuntime.toString()})();`;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="${escapeAttribute(policy([...runtimeScripts, script], "about:"))}"><title>${escapeAttribute(diagram.title)}</title><style>html,body{margin:0;min-height:100%;width:100%;background:#f8fafc}iframe{position:absolute;inset:0;display:block;border:0;width:100%;height:100vh}img{display:block;width:100%;height:auto} [hidden]{display:none!important}</style></head><body><img alt="${escapeAttribute(diagram.title)}" src="data:image/svg+xml;base64,${Buffer.from(diagram.svg).toString("base64")}"><iframe hidden sandbox="allow-scripts" title="${escapeAttribute(diagram.title)}"></iframe><script id="viewer-data" type="application/json">${json({ html: runtime })}</script><script>${script}</script></body></html>`;
}

export function nativeFigure(diagram, interactive) {
  const title = escapeAttribute(diagram.title);
  const image = `<img alt="${title}" src="data:image/svg+xml;base64,${Buffer.from(diagram.svg).toString("base64")}" width="${diagram.width}" height="${diagram.height}" style="width:100%;height:auto">`;
  if (!interactive) return `<figure class="native-diagram">${image}</figure>`;
  const url = `diagrams/${diagram.id}/index.html`;
  const inspector = diagram.inspector
    ? `<section class="native-inspector" data-diagram-inspector="${escapeAttribute(JSON.stringify(diagram.inspector))}" aria-label="Diagram entity inspector"><label>Inspect diagram component <select><option value="">Choose a component</option>${diagram.inspector.shapes.map((shape) => `<option value="${escapeAttribute(shape.id)}">${escapeAttribute(shape.label)} (${escapeAttribute(shape.id)})</option>`).join("")}</select></label><div class="native-inspector-detail" aria-live="polite"></div></section>`
    : "";
  return `<figure class="native-diagram" data-native-diagram${diagram.inspector ? ` id="diagram-${diagram.id}"` : ""} data-ratio="${diagram.width / diagram.height}"><div class="native-viewport">${image}<iframe data-native-frame sandbox="allow-scripts" title="${title}" src="${url}?compact=1"></iframe></div><a class="native-open" href="${url}" target="_blank" rel="noopener noreferrer">Open full screen ↗</a>${inspector}</figure>`;
}

export const nativeReaderStyle = `.native-inspector{border:1px solid var(--line,#dce3ed);border-radius:6px;padding:1rem;margin-top:.75rem}.native-inspector label{display:grid;gap:.35rem;font-weight:600}.native-inspector select{font:inherit;padding:.45rem;background:var(--raise,white);color:var(--text,#17243a);border:1px solid var(--line-strong,#aab5c5);border-radius:4px}.native-inspector dl{display:grid;grid-template-columns:max-content 1fr;gap:.25rem .75rem}.native-inspector dd{margin:0;overflow-wrap:anywhere}.native-inspector h3{margin:.75rem 0 .25rem}.native-diagram{margin:1.5rem 0;width:100%;min-width:0}.native-viewport{position:relative;width:100%;overflow:hidden;border:1px solid var(--line,#dce3ed);border-radius:6px}.native-viewport>img{position:relative;z-index:1;pointer-events:none}.native-viewport iframe{position:absolute;inset:0;border:0;width:100%;height:100%;display:block}.native-viewport iframe[data-ready]{opacity:1;pointer-events:auto}.native-viewport:has(iframe[data-ready])>img{visibility:hidden}.native-open{display:block;width:fit-content;margin:.5rem 0 .5rem auto;font-size:.85rem}`;

function readerRuntime() {
  const content = document.getElementById("content");
  const frames = new Map();
  const selections = new Map();
  function selectionHash(selection) {
    const params = new URLSearchParams();
    if (selection) params.set(selection.kind, selection.id);
    return params.toString();
  }
  const theme = () =>
    document.documentElement.dataset.appearance ||
    (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  function inspect(figure) {
    const panel = figure.querySelector("[data-diagram-inspector]");
    if (!panel) return null;
    if (panel.dataset.initialized) return panel;
    panel.dataset.initialized = "true";
    const data = JSON.parse(panel.dataset.diagramInspector);
    const select = panel.querySelector("select");
    const detail = panel.querySelector(".native-inspector-detail");
    function show(id) {
      select.value = data.shapes.some((shape) => shape.id === id) ? id : "";
      detail.replaceChildren();
      if (!select.value) return;
      const shape = data.shapes.find((item) => item.id === select.value);
      const binding = Object.hasOwn(data.nodes, shape.id)
        ? data.nodes[shape.id]
        : null;
      const title = document.createElement("h3");
      title.textContent = shape.label;
      detail.appendChild(title);
      if (!binding) {
        const note = document.createElement("p");
        note.textContent = data.unavailable?.includes(shape.id)
          ? "The bound architecture entity is outside this publication's lifecycle selection."
          : "No canonical architecture entity is bound to this component.";
        detail.appendChild(note);
        return;
      }
      const rows = document.createElement("dl");
      for (const [label, value] of [
        ["Entity", binding.title],
        ["Identifier", binding.id],
        ["Kind", binding.type],
        ["Lifecycle", binding.status],
        ["Source", binding.source],
        ["View", data.viewTitle],
        ["View source", data.viewSource],
      ]) {
        const term = document.createElement("dt");
        term.textContent = label;
        const description = document.createElement("dd");
        description.textContent = value;
        rows.append(term, description);
      }
      detail.appendChild(rows);
      const summary = document.createElement("p");
      summary.textContent = binding.summary;
      detail.appendChild(summary);
      for (const field of binding.fields || []) {
        const term = document.createElement("dt");
        term.textContent = field.field;
        const description = document.createElement("dd");
        description.textContent = Array.isArray(field.value)
          ? field.value.join(", ")
          : String(field.value);
        rows.append(term, description);
      }
      if (binding.relations?.length) {
        const heading = document.createElement("h4");
        heading.textContent = "Authored relationships";
        detail.appendChild(heading);
        const list = document.createElement("ul");
        for (const relation of binding.relations) {
          const item = document.createElement("li");
          item.textContent = `${relation.direction || "outgoing"} ${relation.relation}: ${relation.to} (${relation.source}, ${relation.field}${relation.line ? ":" + relation.line : ""})`;
          list.appendChild(item);
        }
        detail.appendChild(list);
      }
      const link = document.createElement("a");
      const from = data.returnRoute + "&node=" + encodeURIComponent(shape.id);
      const params = new URLSearchParams({ view: data.viewId, from });
      const appearance = /[?&]a=(light|dark)/.exec(location.hash);
      if (appearance) params.set("a", appearance[1]);
      link.href = "#/artifact/" + encodeURIComponent(binding.id) + "?" + params;
      link.textContent = "Open in scoped Explorer";
      detail.appendChild(link);
      for (const view of binding.scopedViews || []) {
        const next = document.createElement("a");
        const query = new URLSearchParams(params);
        query.set("view", view.id);
        next.href =
          "#/artifact/" + encodeURIComponent(binding.id) + "?" + query;
        next.textContent = `Explore ${view.c4Level || view.perspective} view: ${view.title}`;
        const item = document.createElement("p");
        item.appendChild(next);
        detail.appendChild(item);
      }
    }
    panel.showComponent = show;
    panel.recordComponent = (id) => {
      const route = location.hash.split("?")[0];
      const params = new URLSearchParams(location.hash.split("?")[1] || "");
      if (!/^#\/section\/\d{2}(?:\/[A-Za-z0-9_%./-]+)?$/.test(route)) return;
      if (
        params.get("diagram") === figure.id.slice("diagram-".length) &&
        (params.get("node") || "") === id
      )
        return;
      params.set("diagram", figure.id.slice("diagram-".length));
      if (id) params.set("node", id);
      else params.delete("node");
      history.pushState(
        null,
        "",
        location.pathname + location.search + route + "?" + params,
      );
    };
    select.addEventListener("change", () => {
      show(select.value);
      panel.recordComponent(select.value);
      const frame = figure.querySelector("iframe");
      const selection = select.value
        ? { kind: "focus", id: select.value }
        : null;
      selections.set(frame.getAttribute("src"), selection);
      frame.contentWindow?.postMessage(
        { v: 1, type: "configure", theme: theme(), selection },
        "*",
      );
    });
    const frameKey = figure.querySelector("iframe").getAttribute("src");
    selections.set(frameKey, null);
    const query = new URLSearchParams(location.hash.split("?")[1] || "");
    if (query.get("diagram") === figure.id.slice("diagram-".length)) {
      const id = query.get("node") || "";
      show(id);
      if (select.value)
        selections.set(figure.querySelector("iframe").getAttribute("src"), {
          kind: "focus",
          id: select.value,
        });
      requestAnimationFrame(() => {
        select.focus();
        figure.scrollIntoView({ block: "start" });
      });
    }
    return panel;
  }
  function sync() {
    for (const [frame, observer] of frames)
      if (!frame.isConnected) {
        observer.disconnect();
        frames.delete(frame);
      }
    for (const figure of content.querySelectorAll("[data-native-diagram]")) {
      const frame = figure.querySelector("iframe"),
        link = figure.querySelector(".native-open");
      inspect(figure);
      if (!frames.has(frame)) {
        const observer = new ResizeObserver(() => {
          frame.parentElement.style.height = `${Math.round(Math.min(560, Math.max(260, (figure.clientWidth - 24) / Number(figure.dataset.ratio) + 54)))}px`;
        });
        observer.observe(figure);
        frames.set(frame, observer);
      }
      const url = new URL(link.href);
      url.searchParams.set("theme", theme());
      const selection = selections.get(frame.getAttribute("src")) ?? null;
      url.hash = selectionHash(selection);
      link.href = url.href;
      frame.contentWindow?.postMessage(
        { v: 1, type: "configure", theme: theme(), selection },
        "*",
      );
    }
  }
  addEventListener("message", (event) => {
    const frame = [...frames.keys()].find(
      (item) => item.contentWindow === event.source,
    );
    const data = event.data;
    if (!frame || data?.v !== 1) return;
    if (data.type === "ready") {
      frame.dataset.ready = "true";
      sync();
      frame.parentElement.style.height = `${Math.round(Math.min(560, Math.max(260, (frame.parentElement.clientWidth - 24) / Number(frame.closest("figure").dataset.ratio) + 54)))}px`;
    }
    if (
      data.type === "wheel" &&
      Number.isFinite(data.delta) &&
      Math.abs(data.delta) <= 2000
    )
      document
        .getElementById("main")
        .scrollBy({ top: data.delta, behavior: "instant" });
    if (data.type === "state" && frame.dataset.ready) {
      const s = data.selection;
      if (
        s !== null &&
        !(
          s &&
          ["focus", "relation"].includes(s.kind) &&
          typeof s.id === "string" &&
          s.id.length <= 200 &&
          !/[<>]/.test(s.id)
        )
      )
        return;
      const link = frame.closest("figure").querySelector("a"),
        url = new URL(link.href);
      selections.set(frame.getAttribute("src"), s);
      const panel = inspect(frame.closest("figure"));
      const component = s?.kind === "focus" ? s.id : "";
      const changed =
        panel && panel.querySelector("select").value !== component;
      panel?.showComponent(component);
      if (changed) panel.recordComponent(component);
      url.hash = selectionHash(s);
      link.href = url.href;
    }
  });
  new MutationObserver(sync).observe(content, { childList: true });
  new MutationObserver(sync).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-appearance"],
  });
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", sync);
  sync();
}
export const nativeReaderScript = `(${readerRuntime.toString()})();`;
