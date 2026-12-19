import { inspectDiagramEntity } from "./knowledge-inspector.mjs";
import { setupSvgCamera } from "./svg-camera.mjs";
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
html[data-arcshape-compact] .diagram-nav>:not([data-view]){display:none!important}
html[data-arcshape-inspected] .focus-chip{display:none!important}`;

function childBridge() {
  const send = (type, data = {}) =>
    parent.postMessage({ v: 1, type, ...data }, "*");
  const validId = (value) =>
    typeof value === "string" && value.length <= 200 && !/[<>]/.test(value);
  let compact = false;
  let focused = false;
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
    if (
      event.source === parent &&
      data?.v === 1 &&
      data.type === "focus-mode"
    ) {
      focused = data.focused === true;
      return;
    }
    if (event.source !== parent || data?.v !== 1 || data.type !== "configure")
      return;
    compact = data.compact === true;
    document.documentElement.toggleAttribute("data-arcshape-compact", compact);
    document.documentElement.toggleAttribute(
      "data-arcshape-inspected",
      data.inspected === true,
    );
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
  document.addEventListener(
    "keydown",
    (event) => {
      if (focused && event.key === "Escape") {
        event.preventDefault();
        send("dismiss-focus");
      }
    },
    true,
  );
  // Archify dismisses its lens on any outside click, including camera
  // controls. In the bound reader the inspector owns selection, so retain it
  // while those controls change only the camera. The window capture runs
  // before Archify's document capture; restore before reporting state.
  let cameraSelection = null;
  window.addEventListener(
    "click",
    (event) => {
      cameraSelection = null;
      if (
        !document.documentElement.hasAttribute("data-arcshape-inspected") ||
        !event.target.closest?.(".diagram-nav")
      )
        return;
      const relation = window.Archify.focus.relationship();
      const focus = window.Archify.focus.active();
      const selection = relation?.id
        ? { kind: "relation", id: relation.id }
        : typeof focus === "string"
          ? { kind: "focus", id: focus }
          : null;
      if (selection) cameraSelection = { event, selection };
    },
    true,
  );
  document.addEventListener("click", (event) => {
    if (cameraSelection?.event !== event) return;
    const { selection } = cameraSelection;
    cameraSelection = null;
    if (selection.kind === "focus")
      window.Archify.focus.set(selection.id, {
        updateUrl: false,
        toggle: false,
      });
    else
      window.Archify.focus.inspectRelationshipById(selection.id, {
        updateUrl: false,
        toggle: false,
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
    inspected: params.get("inspected") === "1",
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
    if (configuration.focused)
      frame.contentWindow.postMessage(
        { v: 1, type: "focus-mode", focused: true },
        "*",
      );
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
        message.type === "dismiss-focus" &&
        configuration.focused &&
        parent !== window
      ) {
        parent.postMessage({ v: 1, type: "dismiss-focus" }, "*");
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
      message.type === "focus-mode" &&
      typeof message.focused === "boolean"
    ) {
      configuration.focused = message.focused;
      frame.contentWindow.postMessage(message, "*");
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
    ? `<section class="native-inspector" data-diagram-inspector="${escapeAttribute(JSON.stringify(diagram.inspector))}" aria-label="Diagram entity inspector"><label><span class="native-sr-only">Inspect diagram component</span><select><option value="">Choose a component</option>${diagram.inspector.shapes.map((shape) => `<option value="${escapeAttribute(shape.id)}">${escapeAttribute(shape.label)} (${escapeAttribute(shape.id)})</option>`).join("")}</select></label><div class="native-inspector-detail" aria-live="polite"></div></section>`
    : "";
  if (diagram.inspector) {
    const profile = diagram.inspector.viewProfile;
    const context = profile
      ? `<div class="native-workspace-context"><span>${escapeAttribute(profile.perspective)}${profile.c4Level ? ` · C4 ${escapeAttribute(profile.c4Level)}` : ""} · Scope: ${escapeAttribute(profile.scopeTitle || profile.scope)}</span><details><summary>View purpose</summary><p>${escapeAttribute(profile.purpose)}</p></details></div>`
      : "";
    return `<figure class="native-diagram" data-native-diagram id="diagram-${diagram.id}" data-ratio="${diagram.width / diagram.height}"><dialog class="native-workspace" open role="none"><div class="native-workspace-head"><span class="native-workspace-title">${title}</span><div class="native-workspace-actions"><button type="button" class="native-focus">Focus diagram</button><button type="button" class="native-return" hidden>Back to documentation</button><a class="native-open" href="${url}" target="_blank" rel="noopener noreferrer">Open full screen ↗</a></div></div>${context}<div class="native-workspace-body"><div class="native-viewport">${image}<iframe data-native-frame sandbox="allow-scripts" title="${title}" src="${url}?compact=1&amp;inspected=1"></iframe></div>${inspector}</div></dialog></figure>`;
  }
  return `<figure class="native-diagram" data-native-diagram${diagram.inspector ? ` id="diagram-${diagram.id}"` : ""} data-ratio="${diagram.width / diagram.height}"><div class="native-viewport">${image}<iframe data-native-frame sandbox="allow-scripts" title="${title}" src="${url}?compact=1"></iframe></div><a class="native-open" href="${url}" target="_blank" rel="noopener noreferrer">Open full screen ↗</a>${inspector}</figure>`;
}

const baseNativeReaderStyle = `.native-inspector{border:1px solid var(--line,#dce3ed);border-radius:6px;padding:1rem;margin-top:.75rem}.native-inspector label{display:grid;gap:.35rem;font-weight:600}.native-inspector select{font:inherit;padding:.45rem;background:var(--raise,white);color:var(--text,#17243a);border:1px solid var(--line-strong,#aab5c5);border-radius:4px}.native-inspector dl{display:grid;grid-template-columns:max-content 1fr;gap:.25rem .75rem}.native-inspector dd{margin:0;overflow-wrap:anywhere}.native-inspector h3{margin:.75rem 0 .25rem}.native-diagram{margin:1.5rem 0;width:100%;min-width:0}.native-viewport{position:relative;width:100%;overflow:hidden;border:1px solid var(--line,#dce3ed);border-radius:6px}.native-viewport>img{position:relative;z-index:1;pointer-events:none}.native-viewport iframe{position:absolute;inset:0;border:0;width:100%;height:100%;display:block}.native-viewport iframe[data-ready]{opacity:1;pointer-events:auto}.native-viewport:has(iframe[data-ready])>img{visibility:hidden}.native-open{display:block;width:fit-content;margin:.5rem 0 .5rem auto;font-size:.85rem}`;

export const nativeReaderStyle =
  baseNativeReaderStyle +
  `
.native-diagram:has(.native-workspace) { container-type:inline-size; }
.native-workspace[open]:not(:modal) { position:static; display:block; width:100%; max-width:none; max-height:none; margin:0; padding:0; overflow:visible; border:1px solid var(--line,#dce3ed); border-radius:6px; background:var(--panel,#fff); color:var(--text,#17243a); }
.native-workspace-head,.native-workspace-actions { display:flex; align-items:center; flex-wrap:wrap; gap:.45rem .75rem; }
.native-workspace-head { justify-content:space-between; padding:.55rem .75rem; border-bottom:1px solid var(--line,#dce3ed); }
.native-workspace-title { font-weight:650; }
.native-workspace button { font:inherit; font-size:.85rem; color:var(--text,#17243a); background:var(--raise,#fff); border:1px solid var(--line-strong,#aab5c5); border-radius:4px; padding:.3rem .6rem; cursor:pointer; }
.native-workspace button[hidden] { display:none!important; }
.native-workspace .native-open { margin:0; }
.native-workspace-body { display:grid; grid-template-columns:minmax(0,1fr); align-items:start; }
.native-workspace .native-viewport { border:0; border-radius:0; }
.native-workspace .native-inspector { margin:0; border:0; border-top:1px solid var(--line,#dce3ed); border-radius:0; padding:.75rem; min-width:0; }
.native-inspector .native-inspector-detail { overflow-wrap:anywhere; }
.native-inspector .native-entity-summary { margin:.35rem 0; }
.native-inspector .native-entity-actions { display:flex; flex-wrap:wrap; align-items:center; gap:.5rem; margin:.6rem 0; }
.native-inspector details { margin:.5rem 0; }
.native-inspector summary { cursor:pointer; }
.native-inspector .native-entity-body { border-top:1px solid var(--line,#dce3ed); padding-top:.5rem; }
.native-workspace:modal { width:min(96vw,1600px); height:min(94vh,1000px); max-width:none; max-height:none; padding:0; border:1px solid var(--line-strong,#aab5c5); border-radius:8px; background:var(--panel,#fff); color:var(--text,#17243a); overflow:auto; }
.native-workspace:modal::backdrop { background:rgba(15,23,42,.65); }
.native-workspace:modal .native-viewport { height:min(70vh,800px)!important; }
.native-workspace:modal .native-focus { display:none; }
@container (min-width:760px) {
  .native-workspace-body { grid-template-columns:minmax(0,1.8fr) minmax(15rem,.85fr); }
  .native-workspace .native-inspector { border-top:0; border-left:1px solid var(--line,#dce3ed); }
  .native-workspace:not(:modal) .uml-viewport { position:sticky; top:.5rem; align-self:start; }
}
@media (min-width:900px) {
  .native-workspace:modal .native-workspace-body { grid-template-columns:minmax(0,1.8fr) minmax(17rem,.75fr); }
  .native-workspace:modal .native-inspector { border-top:0; border-left:1px solid var(--line,#dce3ed); max-height:80vh; overflow:auto; }
}
@media (max-width:600px) {
  .native-workspace:modal .native-viewport { height:45vh!important; }
}
.native-sr-only,.native-inspector .native-entity-title { position:absolute; width:1px; height:1px; padding:0; margin:-1px; overflow:hidden; clip:rect(0,0,0,0); white-space:nowrap; border:0; }
.native-workspace-title { font-size:.9rem; }
.native-workspace button { min-height:28px; padding:.2rem .5rem; font-size:.8rem; }
.native-workspace-context { display:flex; flex-wrap:wrap; align-items:baseline; gap:.2rem .8rem; padding:.4rem .75rem; color:var(--muted,var(--text)); font-size:.78rem; }
.native-workspace-context details { margin:0; }
.native-workspace-context details[open] { flex-basis:100%; }
.native-workspace-context summary { cursor:pointer; }
.native-workspace-context p { margin:.4rem 0; }
.native-inspector > label { display:block; }
.native-inspector > label select { width:100%; max-width:100%; min-width:0; min-height:32px; border-color:transparent; background:transparent; color:var(--ink,var(--text)); font-size:.875rem; font-weight:650; padding:.25rem .35rem; }
.native-inspector > label select:hover { border-color:var(--line-strong); }
.native-inspector > label select option { background:var(--raise); color:var(--text); }
.native-inspector .native-entity-kind { margin:.2rem 0 .45rem; font-size:.78rem; }
.native-inspector .native-entity-summary { font-size:.85rem; }
.native-reading-group { margin:.75rem 0; border-top:1px solid var(--line); padding-top:.45rem; }
.native-reading-group h4 { margin:0 0 .3rem; font-size:.82rem; }
.native-reading-group ul { padding:0; margin:0; list-style:none; }
.native-reading-group li { margin:.35rem 0 .55rem; font-size:.8rem; }
.native-reading-group li > a { font-weight:600; }
.native-reading-group .native-reading-connections { margin:.15rem 0 0 .6rem; }
.native-reading-connections li > a { font-weight:400; }
.native-reading-group li p { margin:.15rem 0 0; font-size:.76rem; color:var(--muted,var(--text)); }
.native-read-decision { display:block; font-size:.76rem; margin:.2rem 0; }

.native-inspector .native-entity-responsibility { color:var(--muted,var(--text)); font-size:.8rem; }
.native-inspector .native-entity-actions { gap:.35rem .7rem; }
.native-inspector .native-entity-actions a { font-size:.8rem; }
.native-inspector .native-entity-actions a,.native-inspector summary { display:inline-flex; align-items:center; min-height:28px; }
.native-inspector details > summary { display:list-item; }
@media (pointer:coarse) {
  .native-workspace button,.native-inspector select,.native-inspector summary,.native-workspace .native-open,.native-inspector .native-entity-actions a,.native-workspace-context summary { min-height:44px; }
}
.uml-viewport { min-width:0; padding:.5rem; color:var(--text,#17243a); }
.uml-diagram .native-inspector > label { display:grid; gap:.25rem; font-size:.75rem; color:var(--muted); }
.uml-diagram .native-inspector select { min-width:0; width:100%; max-width:100%; border-color:var(--line-strong); background:var(--raise); font-weight:500; }
.uml-diagram:has(.native-workspace) { max-width:calc(var(--uml-natural-width) + 22rem); }
.uml-controls { display:flex; flex-wrap:wrap; align-items:center; gap:.3rem; width:min(100%,var(--uml-natural-width,100%)); margin-bottom:.4rem; }
.uml-controls [data-uml-zoom-readout] { min-width:3rem; text-align:center; font:600 .75rem var(--mono,monospace); color:var(--muted); }
.uml-controls .native-focus { margin-left:auto; }
.uml-canvas { display:block; width:min(100%,var(--uml-natural-width,100%)); height:auto; background:var(--raise,#fff); border:1px solid var(--line-strong,#aab5c5); border-radius:4px; }
.uml-diagram[data-uml-initialized=true] .uml-canvas { cursor:grab; }
.uml-canvas[data-dragging],.uml-canvas[data-dragging] * { cursor:grabbing!important; }
.uml-node,.native-entity-kind { color:var(--semantic-color); }
.uml-canvas .uml-shape,.uml-canvas .uml-icon rect { fill:color-mix(in srgb,var(--semantic-color) 6%,var(--panel,#fff)); stroke:var(--semantic-color); stroke-width:1.6; }
.uml-canvas .uml-label { fill:var(--text,currentColor); font:14px system-ui,sans-serif; }
.uml-edge-label { fill:var(--text,currentColor); pointer-events:none; }
.uml-edge-label-bg { fill:var(--raise,#fff); pointer-events:none; }
.uml-diagram[data-uml-initialized=true] .uml-edge-label-bg { pointer-events:all; }
.uml-canvas .uml-ownership,.uml-canvas .uml-dependency { fill:none; stroke:currentColor; stroke-width:1.7; }
.uml-canvas .uml-dependency { stroke-dasharray:7 5; }
.uml-canvas .uml-hit { fill:none; stroke:transparent; stroke-width:18; }
.uml-canvas [data-uml-element] { outline:none; }
.uml-diagram[data-uml-initialized=true] .uml-canvas [data-uml-element] { cursor:pointer; }
.uml-canvas .semantic-ring { fill:none; stroke:var(--accent); stroke-width:2; opacity:0; pointer-events:none; }
.uml-canvas [data-uml-element]:hover .semantic-ring,
.uml-canvas [data-uml-element]:focus-visible .semantic-ring,
.uml-canvas [data-uml-element][aria-pressed=true] .semantic-ring { opacity:1; }
.uml-canvas [data-uml-element]:hover .semantic-ring { stroke-dasharray:3 3; }
.uml-canvas [data-uml-element]:focus-visible .semantic-ring { stroke-width:2.5; stroke-dasharray:5 3; }
.uml-canvas [data-uml-element][aria-pressed=true] .semantic-ring { stroke-width:3; stroke-dasharray:none; }
.uml-canvas .uml-usage-ring,.uml-canvas .uml-usage-gap { fill:none; stroke-dasharray:7 5; opacity:0; pointer-events:none; }
.uml-canvas .uml-usage-ring { stroke:var(--accent); stroke-width:7; }
.uml-canvas .uml-usage-gap { stroke:var(--panel,#fff); stroke-width:4; }
.uml-canvas .uml-usage:hover .uml-usage-ring,.uml-canvas .uml-usage:hover .uml-usage-gap,
.uml-canvas .uml-usage:focus-visible .uml-usage-ring,.uml-canvas .uml-usage:focus-visible .uml-usage-gap,
.uml-canvas .uml-usage[aria-pressed=true] .uml-usage-ring,.uml-canvas .uml-usage[aria-pressed=true] .uml-usage-gap { opacity:1; }
.uml-canvas .uml-usage:focus-visible .uml-usage-ring { stroke-width:8; }
.uml-canvas .uml-usage[aria-pressed=true] .uml-usage-ring { stroke-width:9; }
.uml-canvas:has([data-uml-element]) { touch-action:pan-y pinch-zoom; }
.uml-canvas[data-zoomed],.native-workspace:modal .uml-canvas { touch-action:none; }
.uml-legend,.uml-interaction-hint { font-size:.75rem; margin:.3rem 0 0; color:var(--muted); }
.uml-diagram .native-workspace:modal { width:min(calc(var(--uml-natural-width) + 22rem),96vw); height:fit-content; max-height:94vh; }
.uml-diagram .native-workspace:modal .uml-canvas { height:auto; max-height:calc(94vh - 8rem); }
@container (max-width:799px) {
  .uml-diagram .native-workspace-body { grid-template-columns:minmax(0,1fr); }
  .uml-diagram .native-workspace:not(:modal) .uml-viewport { position:static; top:auto; }
  .uml-diagram .native-workspace:not(:modal) .native-inspector { border-left:0; border-top:1px solid var(--line,#dce3ed); }
}
@container (min-width:800px) {
  .uml-diagram .native-workspace-body { grid-template-columns:minmax(0,calc(var(--uml-natural-width) + 1rem)) minmax(17rem,1fr); }
}
@media (min-width:900px) {
  .uml-diagram .native-workspace:modal .native-workspace-body { grid-template-columns:minmax(0,calc(var(--uml-natural-width) + 1rem)) minmax(17rem,1fr); }
}
.uml-diagram[data-uml-stacked] .native-workspace .native-workspace-body { grid-template-columns:minmax(0,1fr); }
.uml-diagram[data-uml-stacked] .native-workspace:not(:modal) .uml-viewport { position:static; top:auto; }
.uml-diagram[data-uml-stacked] .native-workspace .native-inspector { border-left:0; border-top:1px solid var(--line,#dce3ed); }
.legacy-diagram img,.legacy-static-preview img { display:block; max-width:100%; height:auto; }
`;

function readerRuntime(inspectDiagramEntity, setupSvgCamera) {
  const content = document.getElementById("content");
  const frames = new Map();
  const umlLayouts = new Map();
  const selections = new Map();
  let focusedWorkspace = null;
  function closeWorkspace(restoreFocus) {
    if (!focusedWorkspace) return;
    const { dialog, trigger, back, frame } = focusedWorkspace;
    focusedWorkspace = null;
    if (dialog.open) dialog.close();
    dialog.setAttribute("open", "");
    dialog.setAttribute("role", "none");
    dialog.removeAttribute("aria-label");
    back.hidden = true;
    trigger.hidden = false;
    frame?.contentWindow?.postMessage(
      { v: 1, type: "focus-mode", focused: false },
      "*",
    );
    if (restoreFocus && trigger.isConnected) trigger.focus();
  }
  function setupWorkspace(figure) {
    const dialog = figure.querySelector(".native-workspace");
    if (!dialog || dialog.dataset.initialized) return;
    dialog.dataset.initialized = "true";
    const trigger = dialog.querySelector(".native-focus");
    const back = dialog.querySelector(".native-return");
    const frame = dialog.querySelector("iframe");
    trigger.addEventListener("click", () => {
      if (focusedWorkspace) closeWorkspace(false);
      // The dialog stays in place. Moving an iframe would recreate its
      // browsing context and discard the diagram's camera and selection.
      dialog.removeAttribute("open");
      dialog.removeAttribute("role");
      dialog.setAttribute(
        "aria-label",
        figure.querySelector(".native-workspace-title").textContent,
      );
      try {
        dialog.showModal();
      } catch {
        dialog.setAttribute("open", "");
        dialog.setAttribute("role", "none");
        dialog.removeAttribute("aria-label");
        return;
      }
      focusedWorkspace = {
        dialog,
        trigger,
        back,
        frame,
        route: location.hash.split("?")[0],
      };
      trigger.hidden = true;
      back.hidden = false;
      frame?.contentWindow?.postMessage(
        { v: 1, type: "focus-mode", focused: true },
        "*",
      );
      back.focus();
    });
    back.addEventListener("click", () => closeWorkspace(true));
    dialog.addEventListener("cancel", (event) => {
      event.preventDefault();
      closeWorkspace(true);
    });
  }
  function selectionHash(selection) {
    const params = new URLSearchParams();
    if (selection) params.set(selection.kind, selection.id);
    return params.toString();
  }
  const theme = () =>
    document.documentElement.dataset.appearance ||
    (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  function inspect(figure) {
    return inspectDiagramEntity(figure, { theme, selections });
  }
  function setupUml(figure) {
    if (!figure.dataset.umlInitialized) setupSvgCamera(figure, inspect(figure));
    if (umlLayouts.has(figure)) return;
    const dialog = figure.querySelector(".native-workspace");
    const updateLayout = () => {
      const naturalWidth = parseFloat(
        figure.style.getPropertyValue("--uml-natural-width"),
      );
      const rem =
        parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      const font =
        parseFloat(
          getComputedStyle(figure.querySelector(".uml-label")).fontSize,
        ) || 14;
      const minimum = naturalWidth * Math.min(1, 12 / font) + rem * 18 + 3;
      figure.toggleAttribute("data-uml-stacked", dialog.clientWidth < minimum);
    };
    let pendingFrame = 0;
    const observer = new ResizeObserver(() => {
      if (!pendingFrame)
        pendingFrame = requestAnimationFrame(() => {
          pendingFrame = 0;
          if (figure.isConnected) updateLayout();
        });
    });
    observer.observe(dialog);
    umlLayouts.set(figure, {
      disconnect() {
        observer.disconnect();
        if (pendingFrame) cancelAnimationFrame(pendingFrame);
      },
    });
    updateLayout();
  }
  function sync() {
    if (focusedWorkspace && !focusedWorkspace.dialog.isConnected)
      closeWorkspace(false);
    for (const [frame, observer] of frames)
      if (!frame.isConnected) {
        observer.disconnect();
        frames.delete(frame);
      }
    for (const [figure, observer] of umlLayouts)
      if (!figure.isConnected) {
        observer.disconnect();
        umlLayouts.delete(figure);
      }
    for (const figure of content.querySelectorAll("[data-native-diagram]")) {
      const frame = figure.querySelector("iframe"),
        link = figure.querySelector(".native-open");
      inspect(figure);
      setupWorkspace(figure);
      if (!frames.has(frame)) {
        const observer = new ResizeObserver(() => {
          frame.parentElement.style.height = `${Math.round(Math.min(560, Math.max(260, (frame.parentElement.clientWidth - 24) / Number(figure.dataset.ratio) + 54)))}px`;
        });
        observer.observe(frame.parentElement);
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
    for (const figure of content.querySelectorAll("[data-uml-diagram]")) {
      setupUml(figure);
      setupWorkspace(figure);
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
      if (focusedWorkspace?.frame === frame)
        frame.contentWindow?.postMessage(
          { v: 1, type: "focus-mode", focused: true },
          "*",
        );
    }
    if (data.type === "dismiss-focus" && focusedWorkspace?.frame === frame)
      closeWorkspace(true);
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
  addEventListener("hashchange", () => {
    if (
      focusedWorkspace &&
      location.hash.split("?")[0] !== focusedWorkspace.route
    )
      closeWorkspace(false);
  });
  new MutationObserver(sync).observe(content, { childList: true });
  new MutationObserver(sync).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-appearance"],
  });
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", sync);
  sync();
}
export const nativeReaderScript = `(${readerRuntime.toString()})(${inspectDiagramEntity.toString()},${setupSvgCamera.toString()});`;
