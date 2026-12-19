/**
 * shell.mjs — build the single self-contained HTML page.
 *
 * Structure mirrors productshape's buildSnapshotHtml:
 *  - one inline <style> with light + dark design tokens;
 *  - one inert JSON data block;
 *  - one ES5 application script with a single hash router;
 *  - no external resources, no forms, nothing persisted outside the address.
 */
import { escapeHtml as esc } from "./render.mjs";
import { createHash } from "node:crypto";
import { nativeReaderStyle, nativeReaderScript } from "./native-viewer.mjs";
import { sourceUnitKey } from "./publication.mjs";
import {
  SECTION_COLOR_FAMILIES,
  semanticColorStyle,
} from "./semantic-colors.mjs";

const staticDiagramStyle = `
.uml-controls,.uml-interaction-hint,.uml-diagram .native-workspace-actions { display:none!important; }
.uml-diagram .native-workspace-head,.uml-diagram .native-workspace-context { display:block!important; }
.uml-diagram .uml-canvas { height:auto; }
`;

/* ------------------------------------------------------------------ */
/* Design tokens: a calm engineering instrument in two appearances.   */
/* ------------------------------------------------------------------ */
const lightBlock = `  --bg: #ffffff;
  --panel: #f6f7f9;
  --raise: #ffffff;
  --ink: #12161d;
  --text: #1f2430;
  --muted: #4f5560;
  --line: #dfe3ea;
  --line-strong: #bfc6d1;
  --accent: #1c4fa3;
  --accent-soft: #e8eef8;
  --mark: #fff0b3;
  --code-bg: #f3f5f8;
  --edge: #47536b;`;

const darkBlock = `  --bg: #0f1216;
  --panel: #141920;
  --raise: #1a2029;
  --ink: #eef1f5;
  --text: #d4d9e1;
  --muted: #9aa3b2;
  --line: #262d37;
  --line-strong: #3a4350;
  --accent: #7aa7ff;
  --accent-soft: #1a2640;
  --mark: #5a4a12;
  --code-bg: #141920;
  --edge: #8e9ab0;`;

const SECTION_ICONS = [
  '<circle cx="8" cy="8" r="5.5"/><circle cx="8" cy="8" r="2"/><path d="M8 1v2M15 8h-2M8 15v-2M1 8h2"/>',
  '<rect x="3" y="7" width="10" height="7" rx="1"/><path d="M5 7V5a3 3 0 0 1 6 0v2M8 10v1.5"/>',
  '<rect x="2" y="3" width="5" height="5" rx="1"/><rect x="9" y="8" width="5" height="5" rx="1"/><path d="M7 5.5h2v5H9"/>',
  '<circle cx="8" cy="8" r="6"/><path d="m10.7 5.3-1.4 3.6-4 1.8 1.8-4z"/>',
  '<path d="m2 5 6-3 6 3-6 3zM2 5v6l6 3 6-3V5M8 8v6"/>',
  '<circle cx="8" cy="8" r="6"/><path d="m7 5 4 3-4 3z"/>',
  '<rect x="3" y="2" width="10" height="5" rx="1"/><rect x="3" y="9" width="10" height="5" rx="1"/><path d="M5 4.5h.1M5 11.5h.1M8 7v2"/>',
  '<circle cx="6" cy="8" r="3"/><circle cx="10" cy="8" r="3"/>',
  '<path d="m8 1.5 6 3.4v6.2L8 14.5l-6-3.4V4.9zM8 5v4M8 11v.1"/>',
  '<path d="M2 12a6 6 0 1 1 12 0M8 10l3-4M4 12h8"/><circle cx="8" cy="10" r="1"/>',
  '<path d="m8 2 6 11H2zM8 6v3.5M8 11.5v.1"/>',
  '<path d="M3 2.5h7l3 3V14H3zM10 2.5V6h3M5 8h6M5 10h6M5 12h4"/>',
];

const SECTION_CODES = [
  "GOAL",
  "CON",
  "CTX",
  "STR",
  "BBV",
  "RUN",
  "DEP",
  "XCC",
  "ADR",
  "QR",
  "RTD",
  "GLO",
];

function sectionCategory(number) {
  return SECTION_COLOR_FAMILIES[Number(number) - 1] || "neutral";
}

function sectionIcon(number) {
  const index = Number(number) - 1;
  return `<svg viewBox="0 0 16 16" aria-hidden="true">${SECTION_ICONS[index] ?? SECTION_ICONS[11]}</svg>`;
}

const ACRONYMS = new Set(["api", "sql", "adr", "ui", "url", "http", "id"]);

export function humanizeSegment(segment) {
  return String(segment)
    .replace(/[-_]+/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => {
      const lower = word.toLowerCase();
      return ACRONYMS.has(lower)
        ? lower.toUpperCase()
        : lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join(" ");
}

function sortNavigationNodes(nodes) {
  nodes.sort((left, right) => {
    const leftFolder = left.kind === "folder";
    const rightFolder = right.kind === "folder";
    if (leftFolder !== rightFolder) return leftFolder ? 1 : -1;
    const leftLabel = leftFolder
      ? left.label
      : left.document.title || left.document.relativeFile;
    const rightLabel = rightFolder
      ? right.label
      : right.document.title || right.document.relativeFile;
    return leftLabel.localeCompare(rightLabel, undefined, {
      numeric: true,
      sensitivity: "base",
    });
  });
  for (const node of nodes) {
    if (node.kind === "folder") sortNavigationNodes(node.children);
  }
  return nodes;
}

export function buildNavigationTree(supporting = []) {
  const root = { kind: "root", children: [] };
  const folders = new Map();
  for (const document of supporting) {
    const relativeFile = String(document.relativeFile || "").replaceAll(
      "\\",
      "/",
    );
    const parts = relativeFile.split("/").filter(Boolean);
    if (parts.length < 2) {
      root.children.push({ kind: "page", document });
      continue;
    }

    let parent = root;
    const path = [];
    for (const segment of parts.slice(0, -1)) {
      path.push(segment);
      const folderPath = path.join("/");
      let folder = folders.get(folderPath);
      if (!folder) {
        folder = {
          kind: "folder",
          path: folderPath,
          label: humanizeSegment(segment),
          page: undefined,
          children: [],
        };
        folders.set(folderPath, folder);
        parent.children.push(folder);
      }
      parent = folder;
    }

    if (parts.at(-1).toLowerCase() === "readme.md") {
      parent.page = document;
      parent.label = document.title || parent.label;
    } else {
      parent.children.push({ kind: "page", document });
    }
  }
  sortNavigationNodes(root.children);
  return root.children;
}

function navigationBreadcrumbs(supporting) {
  const folderPages = new Map();
  for (const document of supporting) {
    const relativeFile = String(document.relativeFile || "").replaceAll(
      "\\",
      "/",
    );
    if (!relativeFile.toLowerCase().endsWith("/readme.md")) continue;
    folderPages.set(
      relativeFile.slice(0, -"/README.md".length).toLowerCase(),
      document,
    );
  }

  return supporting.map((document) => {
    const relativeFile = String(document.relativeFile || "").replaceAll(
      "\\",
      "/",
    );
    const parts = relativeFile.split("/").filter(Boolean);
    const folders = parts.slice(0, -1);
    const breadcrumbs = [];
    for (let i = 0; i < folders.length; i += 1) {
      const path = folders.slice(0, i + 1).join("/");
      const page = folderPages.get(path.toLowerCase());
      breadcrumbs.push({
        label: page?.title || humanizeSegment(folders[i]),
        route: page?.route,
      });
    }
    return { ...document, breadcrumbs };
  });
}

const style = `
:root {
${lightBlock}
  --sans: system-ui, -apple-system, 'Segoe UI', Roboto, Ubuntu, Cantarell, 'Helvetica Neue', Arial, sans-serif;
  --mono: ui-monospace, SFMono-Regular, 'SF Mono', 'Cascadia Mono', Consolas, 'Liberation Mono', Menlo, monospace;
  color-scheme: light;
}
@media (prefers-color-scheme: dark) {
  :root:not([data-appearance='light']) {
${darkBlock}
    color-scheme: dark;
  }
  :root:not([data-appearance='light']) .brand-logo-light { display:none; }
  :root:not([data-appearance='light']) .brand-logo-dark { display:block; }
}
:root[data-appearance='dark'] {
${darkBlock}
  color-scheme: dark;
}
:root[data-appearance='dark'] .brand-logo-light { display:none; }
:root[data-appearance='dark'] .brand-logo-dark { display:block; }
* { box-sizing: border-box; }
[hidden] { display: none !important; }
html, body { height: 100%; }
body {
  margin: 0; display: flex; flex-direction: column; overflow: hidden;
  font: 14px/1.5 var(--sans); color: var(--text); background: var(--bg);
  -webkit-text-size-adjust: 100%;
}
h1, h2, h3, h4, h5, h6 { color: var(--ink); line-height: 1.3; }
a { color: var(--accent); text-decoration: none; }
a:hover { text-decoration: underline; }
button { font: inherit; color: inherit; }
code, kbd, .rev { font-family: var(--mono); font-size: 0.88em; }
code { background: var(--code-bg); border: 1px solid var(--line); border-radius: 3px; padding: 0.05em 0.35em; }
pre { background: var(--panel); border: 1px solid var(--line); border-radius: 4px; padding: 0.6rem 0.8rem; overflow-x: auto; font-size: 0.85rem; line-height: 1.5; }
pre code { background: none; border: none; padding: 0; font-size: inherit; }
:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }

.skip {
  position: absolute; left: -9999px; top: 0; z-index: 20;
  background: var(--raise); color: var(--ink); padding: 0.4rem 0.8rem;
  border: 1px solid var(--line-strong);
}
.skip:focus { left: 0.5rem; top: 0.5rem; }
.visually-hidden { position:absolute; width:1px; height:1px; padding:0; margin:-1px; overflow:hidden; clip:rect(0,0,0,0); white-space:nowrap; border:0; }

/* ---- Header ---- */
header.site {
  flex: none; border-bottom: 1px solid var(--line);
  background: var(--raise);
}
.header-inner { width:calc(100% - 2rem); min-height:48px; margin:auto; display:flex; align-items:center; gap:.65rem; }
header.site h1 { display:flex; align-items:center; gap:.5rem; margin:0; min-width:0; font-size:.95rem; white-space:nowrap; }
.brand-mark { display:grid; place-items:center; flex:none; width:1.75rem; height:1.75rem; color:var(--accent); }
.brand-mark svg { display:block; width:100%; height:100%; }
.brand-logo-dark { display:none; filter:invert(1) hue-rotate(180deg); mix-blend-mode:screen; }
.brand-home { display:flex; align-items:center; gap:.5rem; color:inherit; text-decoration:none; }
.brand-title { color:var(--ink); font-size:.96rem; font-weight:650; letter-spacing:-.025em; }
.project-context { min-width:0; overflow:hidden; color:var(--muted); font-size:.82rem; text-overflow:ellipsis; white-space:nowrap; }
.revshort {
  font-family: var(--mono); font-size: 0.74rem; color: var(--muted);
  border: 1px solid var(--line); border-radius: 3px; padding: 0.12rem 0.4rem; white-space: nowrap;
}
.primary-nav { display:flex; align-self:stretch; align-items:stretch; gap:.25rem; margin-left:.5rem; }
.primary-nav a { display:inline-flex; align-items:center; padding:.25rem .6rem; border-bottom:2px solid transparent; color:var(--muted); font-size:.9rem; }
.primary-nav a:hover { color:var(--ink); text-decoration:none; background:var(--panel); }
.primary-nav a[aria-current='page'] { color:var(--ink); border-bottom-color:var(--accent); background:var(--accent-soft); }
header.site .spacer { flex: 1; }
.iconbtn {
  display: inline-flex; align-items: center; justify-content: center;
  flex: none;
  width: 2rem; height: 2rem; border: 1px solid var(--line-strong); border-radius: 4px;
  background: var(--raise); cursor: pointer; color: var(--muted);
}
.iconbtn svg { width:1rem; height:1rem; fill:none; stroke:currentColor; stroke-width:1.6; stroke-linecap:round; stroke-linejoin:round; }
.iconbtn:hover { color: var(--ink); border-color: var(--accent); }
.appearance { flex:none; min-height:2.2rem; padding:.25rem .4rem; border:1px solid var(--line-strong); border-radius:4px; background:var(--raise); color:var(--text); font:inherit; font-size:.85rem; }

/* ---- Layout ---- */
#shell { flex: 1 1 auto; min-height: 0; display: flex; }
aside.nav {
  position:relative; flex:none; width:18rem; overflow-y:auto; border-right:1px solid var(--line);
  background: var(--panel); padding: .75rem .5rem;
  transition:width .18s ease,padding .18s ease;
}
main#main { flex: 1 1 auto; min-width: 0; overflow-y: auto; padding: 1rem 1rem 3rem; scroll-behavior: smooth; }
.doc { margin: 0 auto; }
.doc > h2.doc-title { margin: 0 0 0.2rem; font-size: 1.45rem; }
p.doc-desc { margin: 0 0 1.2rem; color: var(--muted); font-size: 0.9rem; }
p.doc-owner { margin: 0 0 .7rem; color: var(--muted); font-size: .82rem; }
.breadcrumbs { margin:0 0 .7rem; color:var(--muted); font-size:.8rem; }
.breadcrumbs ol { display:flex; flex-wrap:wrap; gap:.2rem .45rem; list-style:none; margin:0; padding:0; }
.breadcrumbs li { display:inline-flex; align-items:center; gap:.45rem; }
.breadcrumbs li:not(:last-child)::after { content:'›'; color:var(--line-strong); }
.breadcrumbs a { color:var(--accent); }
.breadcrumbs [aria-current='page'] { color:var(--ink); }

/* ---- Sidebar ---- */
aside.nav .nav-heading { display:flex; align-items:center; justify-content:space-between; gap:.5rem; margin:0 0 .5rem; }
aside.nav h2 { margin:0; font-size:.72rem; text-transform:uppercase; letter-spacing:.08em; color:var(--muted); }
aside.nav ol { list-style: none; margin: 0; padding: 0; }
aside.nav li { margin:0; }
aside.nav a {
  display:flex; min-height:2.25rem; gap:.4rem; align-items:center; padding:.3rem .35rem;
  color: var(--text); border-left: 2px solid transparent;
}
aside.nav a:hover { color: var(--ink); text-decoration: none; background: var(--raise); }
aside.nav a[aria-current='page'] { color: var(--ink); border-left-color: var(--accent); background: var(--raise); }
aside.nav .nav-kind { display:inline-flex; flex:none; align-items:center; color:var(--category); }
aside.nav .nav-icon { display:inline-flex; flex:none; width:1rem; height:1rem; }
aside.nav .nav-chevron { display:inline-flex; flex:none; width:.75rem; height:.75rem; color:var(--accent); }
aside.nav .nav-icon svg, aside.nav .nav-chevron svg, .prevnext svg { width:100%; height:100%; fill:none; stroke:currentColor; stroke-width:1.6; stroke-linecap:round; stroke-linejoin:round; }
aside.nav a[data-category], .prevnext a[data-category], .section-card[data-category], .section-legend [data-category] { --category:var(--semantic-color); }
aside.nav .nav-code { display:inline-flex; flex:none; font:600 .75rem/1.2 var(--mono); color:inherit; }
aside.nav .t { flex:1 1 auto; min-width:0; font-size:.875rem; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
aside.nav .nav-number { flex:none; color:var(--muted); font: .68rem/1 var(--mono); }
aside.nav .supporting-nav { list-style:none; margin:0 0 .35rem 2.1rem; padding:0; }
aside.nav .supporting-nav li { border:0; }
aside.nav .supporting-nav a { min-height:2rem; padding:.3rem .4rem; border-left-width:1px; font-size:.82rem; color:var(--muted); }
aside.nav .supporting-nav a[data-semantic-kind] { border-left-color:var(--semantic-color); }
aside.nav .supporting-nav a[data-semantic-kind][aria-current='page'] { outline:2px solid var(--accent); outline-offset:2px; }
aside.nav .supporting-tree { margin-left:1.45rem; }
aside.nav .supporting-tree li { border:0; }
aside.nav .nav-folder-row { display:flex; align-items:stretch; min-width:0; }
aside.nav .nav-section-row { display:flex; align-items:center; min-width:0; }
aside.nav .nav-section-row:not(:has(.nav-section-toggle)) { padding-left:1.75rem; }
aside.nav .nav-section-row > a { flex:1 1 auto; min-width:0; }
aside.nav .nav-section-toggle { display:inline-flex; flex:none; align-items:center; justify-content:center; width:1.75rem; min-height:2.5rem; border:0; padding:0; background:transparent; color:var(--muted); cursor:pointer; }
aside.nav .nav-section-toggle svg { width:.75rem; height:.75rem; fill:none; stroke:currentColor; stroke-width:1.8; transition:transform .15s ease; }
aside.nav .nav-section-toggle[aria-expanded='true'] svg { transform:rotate(90deg); }
aside.nav .nav-section-toggle:hover { color:var(--ink); background:var(--raise); }
aside.nav .nav-folder-row > a { flex:1 1 auto; min-width:0; }
aside.nav .nav-folder-toggle {
  display:inline-flex; flex:none; align-items:center; justify-content:center; width:1.5rem;
  border:0; padding:0; background:transparent; color:var(--muted); cursor:pointer;
}
aside.nav .nav-folder-toggle:hover { color:var(--ink); background:var(--raise); }
aside.nav .nav-folder-toggle svg { width:.75rem; height:.75rem; fill:none; stroke:currentColor; stroke-width:1.8; stroke-linecap:round; stroke-linejoin:round; transition:transform .15s ease; }
aside.nav .nav-folder-toggle[aria-expanded='true'] svg { transform:rotate(90deg); }
aside.nav .nav-folder > .supporting-nav { margin:.1rem 0 .25rem 1.35rem; padding-left:.55rem; border-left:1px solid var(--line-strong); }
aside.nav .supporting-tree .t { white-space:normal; overflow:visible; text-overflow:clip; overflow-wrap:anywhere; }
.nav-foot { margin-top: 1rem; padding-top: 0.6rem; border-top: 1px solid var(--line); font-size: 0.78rem; color: var(--muted); }
.nav-foot .prevnext { display: flex; justify-content: space-between; gap: 0.5rem; }
.nav-foot .prevnext a { font-size: 0.78rem; }
.prevnext a { display:flex; align-items:flex-start; gap:.35rem; max-width:48%; color:var(--category); }
.prevnext .nav-icon { display:inline-flex; width:.9rem; height:.9rem; flex:none; margin-top:.15rem; }
body.nav-collapsed aside.nav { width:4.25rem; padding:.9rem .55rem; }
body.nav-collapsed aside.nav .nav-heading { justify-content:center; }
body.nav-collapsed aside.nav h2, body.nav-collapsed aside.nav .nav-title, body.nav-collapsed aside.nav .nav-foot, body.nav-collapsed aside.nav .supporting-nav, body.nav-collapsed aside.nav .supporting-tree { display:none; }
body.nav-collapsed aside.nav a { flex-direction:column; gap:.2rem; align-items:center; padding:.5rem .15rem; }
body.nav-collapsed aside.nav .nav-kind { flex-direction:column; }
body.nav-collapsed aside.nav .nav-icon { width:1.2rem; height:1.2rem; }
body.nav-collapsed aside.nav .nav-section-toggle { display:none; }
body.nav-collapsed aside.nav .nav-section-row:not(:has(.nav-section-toggle)) { padding-left:0; }
body.nav-collapsed aside.nav .nav-number { display:block; }
body.nav-collapsed aside.nav .nav-code { display:block; }
.mobile-nav-toggle, #nav-close, #nav-backdrop { display:none; }

/* ---- Content ---- */
.doc h3 { margin: 1.6rem 0 0.5rem; font-size: 1.12rem; border-bottom: 1px solid var(--line); padding-bottom: 0.25rem; }
.doc h4 { margin: 1.35rem 0 0.35rem; font-size: 1rem; }
.doc h5 { margin: 1.1rem 0 0.3rem; font-size: 0.9rem; }
.doc h6 { margin: 1rem 0 0.3rem; font-size: 0.85rem; }
.doc p, .doc ul, .doc ol { margin: 0.55rem 0; }
.doc ul, .doc ol { padding-left: 1.4rem; }
.doc li { margin: 0.18rem 0; }
.doc table { border-collapse: collapse; margin: 0.8rem 0; font-size: 0.88rem; display: block; overflow-x: auto; max-width: 100%; }
.doc th, .doc td { border: 1px solid var(--line); padding: 0.32rem 0.6rem; text-align: left; vertical-align: top; }
.doc th { background: var(--panel); color: var(--ink); }
.doc blockquote { margin: 0.6rem 0; padding: 0.15rem 0.9rem; border-left: 3px solid var(--line-strong); color: var(--muted); }
.doc hr { border: none; border-top: 1px solid var(--line); margin: 1.4rem 0; }
.xref-dead code { word-break: break-all; }
figure.diagram {
  margin: 1rem 0; padding: 0.85rem; border: 1px solid var(--line); border-radius: 6px;
  background: #ffffff; color: #183b56; overflow-x: auto; overscroll-behavior-x: contain;
}
figure.diagram figcaption {
  display: flex; flex-wrap: wrap; gap: 0.25rem 1rem; align-items: baseline;
  margin: 0 0 0.7rem; padding-bottom: 0.55rem; border-bottom: 1px solid #dfe5ee;
  color: #46566e; font-size: 0.76rem; line-height: 1.5;
}
figure.diagram figcaption a { color: #2854d7; text-decoration: underline; text-underline-offset: 0.12em; }
.diagram-title { color: #17243a; font-weight: 700; }
.diagram-renderer { font-weight: 650; }
figure.diagram svg { display: block; width: auto; max-width: min(100%, 72rem); height: auto; margin-inline: auto; }
.diagram-missing { color: var(--muted); font-style: italic; }
mark { background: var(--mark); color: inherit; border-radius: 2px; padding: 0 0.05em; }

/* ---- Search dialog ---- */
.dlg { position: fixed; inset: 0; background: rgba(0,0,0,0.35); display: flex; align-items: flex-start; justify-content: center; padding-top: 12vh; z-index: 30; }
.dlgbox {
  width: min(38rem, 92vw); background: var(--raise); border: 1px solid var(--line-strong);
  border-radius: 6px; box-shadow: 0 12px 40px rgba(0,0,0,0.25); overflow: hidden;
}
.dlgbox input {
  width: 100%; border: none; border-bottom: 1px solid var(--line); padding: 0.7rem 0.9rem;
  font: inherit; color: var(--ink); background: var(--raise); outline: none;
}
.dlgbox ul { list-style: none; margin: 0; padding: 0; max-height: 50vh; overflow-y: auto; }
.dlgbox li a { display: block; padding: 0.45rem 0.9rem; color: var(--text); border-left: 2px solid transparent; }
.dlgbox li a:hover, .dlgbox li a.sel { background: var(--accent-soft); color: var(--ink); border-left-color: var(--accent); text-decoration: none; }
.dlgbox .where { display: block; font-size: 0.76rem; color: var(--muted); }
.dlgbox .empty { padding: 0.7rem 0.9rem; color: var(--muted); font-size: 0.88rem; }
kbd {
  border: 1px solid var(--line-strong); border-bottom-width: 2px; border-radius: 3px;
  padding: 0 0.3em; font-size: 0.8em; background: var(--raise); color: var(--muted);
}

/* ---- Keyboard help ---- */
.keys-dialog { width:min(28rem,92vw); max-width:92vw; padding:0; border:1px solid var(--line-strong); border-radius:6px; background:var(--raise); color:var(--text); box-shadow:0 12px 40px rgba(0,0,0,.25); }
.keys-dialog::backdrop { background:rgba(0,0,0,.35); }
.keys-dialog .keysbox { width:100%; border:0; box-shadow:none; }
.keysbox h2 { margin:0; padding:.7rem .9rem; font-size:1.05rem; border-bottom:1px solid var(--line); }
.keysbox { width: min(28rem, 92vw); }
.keysbox dl { margin: 0; padding: 0.6rem 0.9rem 0.9rem; }
.keysbox dt { font-weight: 650; color: var(--ink); margin-top: 0.55rem; }
.keysbox dd { margin: 0.1rem 0 0; color: var(--muted); font-size: 0.88rem; }

/* ---- Toast ---- */
.toast {
  position: fixed; bottom: 1rem; left: 50%; transform: translateX(-50%);
  background: var(--raise); border: 1px solid var(--line-strong); border-radius: 4px;
  padding: 0.35rem 0.8rem; font-size: 0.85rem; color: var(--ink); z-index: 40;
  opacity: 0; transition: opacity 0.15s; pointer-events: none;
}
.toast.show { opacity: 1; }

/* ---- Narrow viewports ---- */
@media (max-width: 900px) {
  header.site .mobile-nav-toggle { display:inline-flex; }
  #shell { position:relative; }
  aside.nav { position:absolute; z-index:25; inset:0 auto 0 0; width:min(24rem,86vw); visibility:hidden; transform:translateX(-105%); transition:transform .2s ease; box-shadow:0 12px 36px rgba(0,0,0,.28); }
  body:not(.mobile-nav-open) aside.nav * { visibility:hidden!important; }
  body.explorer-active .mobile-nav-toggle, body.views-active .mobile-nav-toggle { display:none!important; }
  body.mobile-nav-open aside.nav { visibility:visible; transform:translateX(0); }
  #nav-close { display:inline-flex; }
  #nav-backdrop { position:absolute; z-index:24; inset:0; display:block; border:0; background:rgba(0,0,0,.48); }
  body.nav-collapsed aside.nav { width:min(24rem,86vw); padding:.9rem .75rem; }
  body.nav-collapsed aside.nav .nav-heading { justify-content:space-between; }
  body.nav-collapsed aside.nav .nav-section-toggle { display:inline-flex; }
  body.nav-collapsed aside.nav .nav-section-row:not(:has(.nav-section-toggle)) { padding-left:1.75rem; }
  body.nav-collapsed aside.nav h2, body.nav-collapsed aside.nav .nav-title, body.nav-collapsed aside.nav .nav-foot { display:block; }
  body.nav-collapsed aside.nav a { flex-direction:row; gap:.5rem; align-items:center; padding:.5rem .4rem; }
  body.nav-collapsed aside.nav .nav-kind { flex-direction:row; }
  body.nav-collapsed aside.nav .supporting-nav, body.nav-collapsed aside.nav .supporting-tree { display:block; }
  body.nav-collapsed aside.nav .nav-icon { width:1rem; height:1rem; }
  body.nav-collapsed aside.nav .nav-chevron { display:inline-flex; }
  body.nav-collapsed aside.nav .nav-number { display:inline; }
  body.nav-collapsed aside.nav .nav-code { display:none; }
  main#main { padding:1rem 1rem 3rem; }
}
@media (max-width: 520px) {
  .header-inner { width:calc(100% - 1.5rem); flex-wrap:wrap; gap:.5rem; padding:.5rem 0; }
  header.site h1 { flex:none; }
  header.site .project-context { order:5; flex:1 0 calc(100% - 2.25rem); margin-left:2.25rem; }
  header.site .spacer { display:none; }
  header.site .appearance { margin-left:auto; }
  header.site .primary-nav { order:6; flex:1 0 100%; overflow-x:auto; margin:0; border-top:1px solid var(--line); }
  header.site .primary-nav a { min-height:2.5rem; }
}
.overview-intro { margin:0 0 .5rem; }
.overview-intro h2 { margin:0 0 .25rem; font-size:1.1rem; }
.overview-intro p { margin:0; color:var(--muted); font-size:.85rem; }
.section-cards { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(18rem,100%),1fr)); gap:.5rem; }
.section-card { display:flex; align-items:flex-start; gap:.65rem; padding:.7rem; color:var(--ink); border:1px solid color-mix(in srgb,var(--category) 48%,var(--line)); border-radius:5px; background:color-mix(in srgb,var(--category) 6%,var(--raise)); }
.section-card:hover { border-color:var(--category); text-decoration:none; }
.section-card .section-icon { display:inline-flex; flex:none; align-items:center; justify-content:center; width:2rem; height:2rem; border:1px solid color-mix(in srgb,var(--category) 42%,var(--line)); border-radius:50%; background:color-mix(in srgb,var(--category) 6%,var(--raise)); color:var(--category); }
.section-card .section-icon svg { width:1.25rem; height:1.25rem; fill:none; stroke:currentColor; stroke-width:1.6; stroke-linecap:round; stroke-linejoin:round; }
.section-card .section-copy { flex:1 1 auto; min-width:0; }
.section-card .section-meta { display:block; margin:0 0 .2rem; color:var(--category); font:600 .75rem/1.4 var(--mono); letter-spacing:.04em; }
.section-card strong { display:block; color:var(--ink); font-size:.9rem; line-height:1.35; }
.section-card small { display:block; margin-top:.2rem; color:var(--muted); font-size:.8125rem; }
.section-legend { display:flex; flex-wrap:wrap; gap:.5rem 1rem; margin:.5rem 0 0; padding-top:.5rem; border-top:1px solid var(--line); color:var(--muted); font-size:.8125rem; }
.section-legend span { display:inline-flex; align-items:center; gap:.4rem; }
.section-legend i { width:.8rem; height:.8rem; border-radius:50%; background:var(--category); }

@media(max-width:650px) { .section-cards { grid-template-columns:1fr; } }
/* ---- Architecture Explorer ---- */
body.explorer-active aside.nav { display:none; }
body.views-active aside.nav { display:none; }
.views-catalog { width:100%; }
.views-catalog h2 { margin:0 0 .25rem; }
.views-list { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:.6rem; margin-top:.85rem; }
@media(min-width:1800px) { .views-list { grid-template-columns:repeat(3,minmax(0,1fr)); } }
@media(max-width:800px) { .views-list { grid-template-columns:1fr; } }
.views-card { border:1px solid var(--line); border-left:3px solid var(--semantic-color); border-radius:5px; background:var(--panel); padding:.75rem .85rem; font-size:.8125rem; }
.views-card h3 { margin:0 0 .25rem; font-size:.9rem; }
.views-card p { margin:.3rem 0; }
.views-meta,.views-actions { display:flex; flex-wrap:wrap; gap:.4rem 1rem; align-items:center; }
.views-meta { color:var(--muted); font-size:.85rem; }
.views-actions { margin-top:.7rem; font-size:.9rem; }
.views-actions .views-primary { font-weight:650; }
body.explorer-active main#main { min-height:0; overflow:hidden; padding:0; scroll-behavior:auto; }
body.explorer-active #content { height:100%; min-height:0; }
.explorer-workspace { display:grid; grid-template-columns:224px minmax(0,1fr); height:100%; min-height:0; background:var(--bg); }
.explorer-workspace.has-selection { grid-template-columns:224px minmax(0,1fr) 360px; }
.explorer-rail,.explorer-center,.explorer-detail { min-width:0; min-height:0; overflow:auto; }
.explorer-rail { padding:.65rem .5rem; border-right:1px solid var(--line); background:var(--panel); }
.explorer-center { display:flex; flex-direction:column; gap:.4rem; padding:.65rem .75rem; }
.explorer-detail { padding:.75rem; border-left:1px solid var(--line); background:var(--panel); }
.explorer-workspace.filters-collapsed { grid-template-columns:minmax(0,1fr); }
.explorer-workspace.filters-collapsed.has-selection { grid-template-columns:minmax(0,1fr) 360px; }
.explorer-rail-toggle { display:inline-flex; flex:none; align-items:center; justify-content:center; box-sizing:border-box; width:28px; height:28px; padding:5px; border:1px solid var(--line-strong); border-radius:4px; background:var(--raise); color:var(--text); cursor:pointer; }
.explorer-rail-toggle svg,.explorer-camera-controls svg { display:block; width:16px; height:16px; fill:none; stroke:currentColor; stroke-width:1.5; stroke-linecap:round; stroke-linejoin:round; }
.explorer-rail-toggle:focus-visible { outline:2px solid var(--accent); outline-offset:2px; }
.explorer-rail[hidden],.explorer-rail-content[hidden] { display:none; }
.explorer-facts { margin:.5rem 0; color:var(--muted); font-size:.78rem; }
.explorer-advanced-filters,.explorer-section-browser,.explorer-technical-details { border:1px solid var(--line); border-radius:4px; padding:.45rem .55rem; background:var(--panel); }
.explorer-advanced-filters summary,.explorer-section-browser summary,.explorer-technical-details summary { cursor:pointer; color:var(--text); font-size:.8rem; font-weight:600; }
.explorer-advanced-filters[open] summary,.explorer-section-browser[open] summary,.explorer-technical-details[open] summary { margin-bottom:.55rem; }
.explorer-map-guidance { margin:.15rem 0 0; color:var(--muted); font-size:.8rem; }
.explorer-heading { display:flex; align-items:flex-start; justify-content:space-between; gap:.5rem; }
.explorer-heading h2,.explorer-detail h2 { margin:0; font-size:1.05rem; }
.explorer-eyebrow { color:var(--muted); font:600 .68rem/1.35 var(--mono); letter-spacing:.08em; text-transform:uppercase; }
.explorer-field { display:grid; gap:.2rem; margin:.5rem 0; color:var(--muted); font-size:.78rem; }
.explorer-field input[type='search'] { box-sizing:border-box; width:100%; height:28px; min-height:28px; padding:.15rem .4rem; border:1px solid var(--line-strong); border-radius:4px; background:var(--raise); color:var(--text); font:inherit; }
.explorer-field select { box-sizing:border-box; width:100%; min-width:0; max-width:100%; height:28px; min-height:28px; padding:.15rem 1.4rem .15rem .4rem; border:1px solid var(--line-strong); border-radius:4px; background:var(--raise); color:var(--text); font:inherit; }
.explorer-filter-group { margin:.6rem 0; border-top:1px solid var(--line); padding-top:.55rem; }
.explorer-filter-group h3 { margin:0 0 .35rem; color:var(--muted); font-size:.7rem; letter-spacing:.07em; text-transform:uppercase; }
.explorer-checks { display:grid; gap:.15rem; }
.explorer-check { display:flex; align-items:center; gap:.45rem; min-height:1.8rem; color:var(--text); font-size:.79rem; }
.explorer-check input { width:1rem; height:1rem; margin:0; accent-color:var(--accent); }
.explorer-included { margin:.7rem 0 0; padding:.6rem; border:1px solid var(--line); border-radius:4px; color:var(--muted); font-size:.76rem; }
.explorer-tiles { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:.35rem; }
.explorer-tile { min-width:0; min-height:3.3rem; padding:.35rem .4rem; border:1px solid var(--semantic-color); border-radius:4px; background:color-mix(in srgb,var(--semantic-color) 6%,var(--raise)); color:var(--text); text-align:left; cursor:pointer; }
.explorer-tile:hover,.explorer-tile:focus-visible,.explorer-tile[aria-pressed='true'] { outline:2px solid var(--accent); outline-offset:2px; }
.explorer-tile strong { display:block; font:600 .78rem/1.3 var(--sans); }
.explorer-tile span { display:block; color:var(--muted); font-size:.68rem; }
.explorer-tile small { display:block; max-height:2.6em; overflow:hidden; color:var(--muted); font-size:.62rem; line-height:1.3; overflow-wrap:anywhere; }
.explorer-map-head { display:flex; align-items:center; justify-content:space-between; gap:.5rem; }
.explorer-map-head:not(.is-authored) { display:grid; grid-template-columns:minmax(0,1fr) auto; align-items:start; gap:.3rem .6rem; }
.explorer-map-head:not(.is-authored) h2 { grid-column:1; grid-row:1; }
.explorer-map-head:not(.is-authored) .explorer-reset { grid-column:2; grid-row:1; }
.explorer-map-head:not(.is-authored) .explorer-map-guidance { grid-column:1 / -1; grid-row:2; }
.explorer-map-head:not(.is-authored) .explorer-expand { justify-self:start; }
.explorer-map-head.is-authored { display:grid; grid-template-columns:minmax(0,1fr) auto; align-items:start; column-gap:.75rem; row-gap:.2rem; }
.explorer-map-head.is-authored h2,.explorer-map-head.is-authored .explorer-view-details,.explorer-map-head.is-authored .detail-note { grid-column:1; }
.explorer-map-head.is-authored h2 { grid-row:1; }
.explorer-map-head.is-authored .explorer-view-details { grid-row:2; justify-self:start; }
.explorer-map-head.is-authored .detail-note { grid-row:3; margin:.1rem 0 0; }
.explorer-map-head.is-authored .explorer-reset { grid-column:2; grid-row:1; }
.explorer-map-head.is-authored .view-trail { grid-column:1 / -1; }
.view-trail { font-size:.75rem; color:var(--muted); }
.view-trail a { color:var(--accent); }
.explorer-map-head h2 { margin:0; font-size:.95rem; }
.explorer-count { color:var(--muted); font-size:.72rem; }
.explorer-topline { display:flex; flex-wrap:wrap; align-items:center; gap:.35rem .75rem; }
.explorer-back { flex:none; line-height:28px; font-size:.75rem; }
.explorer-topline .explorer-section-browser { flex:0 1 auto; max-width:100%; box-sizing:border-box; padding:0; }
.explorer-topline .explorer-section-browser > summary { box-sizing:border-box; min-height:28px; padding:4px 6px; font-size:.75rem; line-height:18px; }
.explorer-topline .explorer-section-browser[open] .explorer-tiles { padding:.4rem; }
.explorer-topline .explorer-section-browser[open] { flex-basis:100%; }
.explorer-expand { min-height:28px; padding:.15rem .4rem; border:1px solid var(--line-strong); border-radius:4px; background:var(--raise); color:var(--text); font:inherit; font-size:.75rem; cursor:pointer; }
.explorer-map-tools { display:flex; flex-wrap:wrap; align-items:end; gap:.5rem 1rem; padding:.35rem 0 .5rem; border-bottom:1px solid var(--line); }
.explorer-toolbar { display:flex; flex-wrap:wrap; gap:.3rem .5rem; align-items:end; }
.explorer-display-options { align-self:end; font-size:.75rem; }
.explorer-display-options > summary { box-sizing:border-box; cursor:pointer; padding:4px 6px; height:28px; min-height:28px; line-height:18px; border:1px solid var(--line-strong); border-radius:4px; background:var(--raise); }
.explorer-display-options[open] { flex-basis:100%; }
.explorer-display-options-body { display:flex; flex-wrap:wrap; gap:.4rem .6rem; padding:.45rem 0 0; }
.explorer-toolbar label { display:grid; gap:.15rem; color:var(--muted); font-size:.68rem; }
.explorer-toolbar select { min-height:28px; max-width:11rem; padding:.15rem .3rem; border:1px solid var(--line-strong); border-radius:4px; background:var(--raise); color:var(--text); font:inherit; font-size:.75rem; }
.explorer-camera-controls { display:flex; flex:0 0 auto; min-width:0; max-width:100%; flex-wrap:wrap; align-items:center; gap:.25rem; margin-left:auto; }
.explorer-camera-controls button { display:inline-flex; align-items:center; justify-content:center; box-sizing:border-box; width:28px; height:28px; min-height:28px; padding:5px; border:1px solid var(--line-strong); border-radius:4px; background:var(--raise); color:var(--text); font:inherit; font-size:.75rem; cursor:pointer; }
.explorer-camera-controls button:focus-visible { outline:2px solid var(--accent); outline-offset:2px; }
.explorer-camera-controls button:disabled { cursor:not-allowed; opacity:.6; }
.explorer-camera-zoom { min-width:3.2rem; color:var(--muted); font:600 .72rem var(--mono); text-align:center; }
.explorer-camera-help { flex-basis:100%; color:var(--muted); font-size:.68rem; }

.explorer-edge.is-hidden,.explorer-edge-label-leader.is-hidden,.explorer-edge-label-origin.is-hidden,.explorer-edge-label.is-hidden { display:none; }
.explorer-canvas { position:relative; flex:1 1 16rem; min-height:15rem; overflow:hidden; border:1px solid var(--line); border-radius:5px; background:radial-gradient(ellipse at center,color-mix(in srgb,var(--accent) 5%,var(--raise)),var(--raise) 72%); touch-action:pan-y; }
.explorer-canvas.is-zoomed { touch-action:none; }
.explorer-svg { display:block; width:100%; height:100%; min-width:0; min-height:100%; }
.explorer-edge { fill:none; stroke:var(--edge); stroke-width:1.5; marker-end:url(#explorer-arrow); }
.explorer-edge[data-kind='composition'] { stroke-dasharray:none; stroke-width:3; }
.explorer-edge[data-kind='runtime'] { stroke-dasharray:6 4; }
.explorer-edge[data-kind='deployment'] { stroke-dasharray:2 4; stroke-width:2; }
.explorer-edge[data-kind='reference'] { stroke-width:1.25; }
.explorer-edge.is-highlight { filter:drop-shadow(0 0 2px var(--accent)); }
.explorer-edge-label-leader { fill:none; stroke:var(--muted); stroke-width:1; pointer-events:none; }
.explorer-edge-label-leader.is-highlight { stroke:var(--accent); stroke-width:2; }
.explorer-edge-label-origin { fill:var(--raise); stroke:var(--muted); stroke-width:1.25; pointer-events:none; }
.explorer-edge-label-origin.is-highlight { stroke:var(--accent); stroke-width:2; }
.explorer-edge-label { fill:var(--ink); font:600 12px var(--mono); paint-order:stroke; stroke:var(--raise); stroke-width:4px; stroke-linejoin:round; pointer-events:none; }
.explorer-column-heading { fill:var(--muted); font:600 14px var(--sans); }
.explorer-node { cursor:pointer; outline:none; }
.explorer-node .explorer-shape { rx:6; fill:color-mix(in srgb,var(--semantic-color) 6%,var(--panel)); stroke:var(--semantic-color); stroke-width:1.5; }
.explorer-node .semantic-ring { fill:none; stroke:var(--accent); stroke-width:2; opacity:0; pointer-events:none; }
.explorer-node.is-selected .semantic-ring,.explorer-node.is-preview .semantic-ring,.explorer-node.is-related .semantic-ring,.explorer-node:focus-visible .semantic-ring { opacity:1; }
.explorer-node.is-related .semantic-ring { stroke-width:1.5; stroke-dasharray:4 3; }
.explorer-node.is-preview .semantic-ring,.explorer-node:focus-visible .semantic-ring { stroke-width:2; stroke-dasharray:none; }
.explorer-node.is-selected .semantic-ring { stroke-width:3; stroke-dasharray:none; }
.explorer-node text { fill:var(--ink); font:600 17.5px var(--sans); pointer-events:none; }
.explorer-node .explorer-node-type,.explorer-node .explorer-node-status { fill:var(--muted); font:600 16px var(--sans); }
.explorer-legend { display:flex; flex-wrap:wrap; gap:.35rem .85rem; color:var(--muted); font-size:.7rem; }
.explorer-legend span { display:inline-flex; align-items:center; gap:.3rem; }
.explorer-legend i { width:1.1rem; border-top:2px solid var(--edge); }
.explorer-legend i[data-kind='composition'] { border-top-width:3px; }
.explorer-legend i[data-kind='runtime'] { border-top-style:dashed; }
.explorer-legend i[data-kind='deployment'] { border-top-style:dotted; }
.explorer-legend i[data-kind='reference'] { border-top-width:1px; }
.explorer-legend i[data-kind='label-locator'] { position:relative; border-top:1px solid var(--muted); }
.explorer-legend i[data-kind='label-locator']::before { position:absolute; top:-.28rem; left:0; width:.28rem; height:.28rem; border:1px solid var(--muted); border-radius:50%; background:var(--raise); content:''; }
.explorer-map-note { margin:.25rem 0 0; color:var(--muted); font-size:.7rem; line-height:1.45; }
.explorer-map-help { color:var(--muted); font-size:.72rem; }
.explorer-map-help summary { width:max-content; cursor:pointer; }
.explorer-map-help p { max-width:76ch; margin:.25rem 0 0; line-height:1.45; }
.explorer-relations { min-height:4rem; max-height:9rem; overflow:auto; border-top:1px solid var(--line); padding-top:.45rem; }
.explorer-relations h3 { margin:0 0 .3rem; font-size:.75rem; }
.explorer-relation-list { display:grid; gap:.3rem; margin:0; padding:0; list-style:none; }
.explorer-relation-list a { display:block; max-width:100%; padding:.28rem .4rem; border:1px solid var(--line); border-radius:3px; background:var(--raise); font-size:.7rem; line-height:1.35; overflow-wrap:anywhere; }
.explorer-relation-list .direction { margin-right:.25rem; color:var(--muted); white-space:nowrap; }
.explorer-empty { margin:auto; max-width:26rem; padding:1rem; color:var(--muted); text-align:center; }
.explorer-detail .detail-title { overflow-wrap:anywhere; }
.explorer-detail .detail-id { margin:.2rem 0 .65rem; color:var(--muted); font: .72rem/1.4 var(--mono); overflow-wrap:anywhere; }
.explorer-detail dl { display:grid; grid-template-columns:7rem minmax(0,1fr); gap:.3rem .55rem; margin:.8rem 0; font-size:.78rem; }
.explorer-detail dt { color:var(--muted); }
.explorer-detail dd { min-width:0; margin:0; overflow-wrap:anywhere; }
.explorer-detail .detail-summary { color:var(--text); font-size:.85rem; }
.explorer-detail .explorer-facts[data-semantic-kind] { border-left:3px solid var(--semantic-color); padding-left:.5rem; }
.explorer-detail .detail-body { margin-top:.8rem; padding-top:.65rem; border-top:1px solid var(--line); font-size:.83rem; }
.explorer-detail .detail-body .doc-body { max-height:23rem; overflow:auto; }
.explorer-detail .detail-note { padding:.5rem; border-left:2px solid var(--accent); background:var(--raise); color:var(--muted); font-size:.75rem; }
.explorer-actions { display:flex; flex-wrap:wrap; gap:.4rem; margin:.6rem 0; }
.explorer-actions a,.explorer-actions button,.explorer-detail button { box-sizing:border-box; min-height:28px; display:inline-flex; align-items:center; padding:.2rem .4rem; border:1px solid var(--line-strong); border-radius:4px; background:var(--raise); color:var(--text); font:inherit; font-size:.78rem; cursor:pointer; }
.explorer-actions .explorer-open-view { border-color:var(--accent); background:var(--accent-soft); color:var(--accent); font-weight:600; }
@media(pointer:coarse) {
  .explorer-expand,.explorer-camera-controls button,.explorer-toolbar select,.explorer-rail-toggle,.explorer-field select,.explorer-field input[type='search'],.explorer-actions a,.explorer-actions button,.explorer-detail button,.explorer-display-options > summary,.explorer-topline .explorer-section-browser > summary { min-height:44px; height:auto; }
  .explorer-camera-controls button,.explorer-rail-toggle { width:44px; height:44px; }
}
body.explorer-active .skip:focus { z-index:40; }
@media (forced-colors: active) {
  .explorer-node rect,.explorer-tile,.explorer-actions a,.explorer-actions button { forced-color-adjust:auto; }
  .explorer-node .semantic-ring { stroke:Highlight; }
  .explorer-edge { stroke:CanvasText; }
  .explorer-edge.is-highlight,.explorer-edge-label-leader.is-highlight,.explorer-edge-label-origin.is-highlight { stroke:Highlight; }
  .explorer-edge-label-leader { stroke:CanvasText; }
  .explorer-edge-label-origin { fill:Canvas; stroke:CanvasText; }
  .explorer-edge-label { fill:CanvasText; stroke:Canvas; }
  .explorer-legend i { border-color:CanvasText; }
  .explorer-edge[data-kind='runtime'] { stroke-dasharray:6 4; }
  .explorer-edge[data-kind='deployment'] { stroke-dasharray:2 4; }
}
@media (max-width: 1000px) {
  body.explorer-active main#main { overflow:auto; }
  .explorer-workspace,.explorer-workspace.has-selection { height:auto; min-height:100%; grid-template-columns:220px minmax(0,1fr); grid-template-rows:minmax(39rem,auto) auto; }
  .explorer-workspace.filters-collapsed,.explorer-workspace.filters-collapsed.has-selection { grid-template-columns:minmax(0,1fr); }
  .explorer-detail { grid-column:1 / -1; border-top:1px solid var(--line); border-left:0; }
  .explorer-center { min-height:39rem; }
}
@media (max-width: 600px) {
  .explorer-workspace,.explorer-workspace.has-selection { display:flex; flex-direction:column; min-height:100%; }
  .explorer-workspace.filters-collapsed,.explorer-workspace.filters-collapsed.has-selection { display:flex; }
  .explorer-rail,.explorer-center,.explorer-detail { overflow:visible; }
  .explorer-rail { border-right:0; border-bottom:1px solid var(--line); }
  .explorer-center { min-height:36rem; padding:.7rem; }
  .explorer-detail { border-left:0; border-top:1px solid var(--line); }
  .explorer-detail .detail-title { scroll-margin-top:1rem; }
  .explorer-tiles { grid-template-columns:repeat(3,minmax(0,1fr)); }
  .explorer-tile { min-height:2.9rem; }
  .explorer-canvas { min-height:17rem; }
  .explorer-detail dl { grid-template-columns:6.5rem minmax(0,1fr); }
}
@media print {
  body { overflow: visible; }
  aside.nav, header.site .appearance, header.site .iconbtn { display: none; }
  main#main { overflow: visible; }
}
@media (prefers-reduced-motion: reduce) {
  * { animation-duration: 0.001ms !important; transition-duration: 0.001ms !important; scroll-behavior: auto !important; }
}
`.trim();

/* ------------------------------------------------------------------ */
/* The application: one router, views rendered from inert data.        */
/* ------------------------------------------------------------------ */
const script = String.raw`
(function () {
  'use strict';
  var doc = document;
  var root = doc.documentElement;
  var dataEl = doc.getElementById('arc42-data');
  if (!dataEl) return;
  var DATA = JSON.parse(dataEl.textContent || '{}');
  var README = DATA.readme || {};
  var SECTIONS = DATA.sections || [];
  var PUBLICATION = DATA.publication || null;
  function indexPublication(publication) {
    var nodes = publication && publication.nodes || [];
    var edges = publication && publication.edges || [];
    var units = publication && publication.units || [];
    var nodeById = new Map();
    var unitByKey = new Map();
    var incidentEdgeIndexesByNode = new Map();
    var sectionNodes = new Map();
    var typeCounts = new Map();
    var statusCounts = new Map();
    var typeOrder = [];
    nodes.forEach(function (node) {
      nodeById.set(node.id, node);
      if (!incidentEdgeIndexesByNode.has(node.id)) incidentEdgeIndexesByNode.set(node.id, []);
      if (!sectionNodes.has(node.section)) sectionNodes.set(node.section, []);
      sectionNodes.get(node.section).push(node);
      if (!typeCounts.has(node.type)) typeOrder.push(node.type);
      typeCounts.set(node.type, (typeCounts.get(node.type) || 0) + 1);
      statusCounts.set(node.status, (statusCounts.get(node.status) || 0) + 1);
    });
    units.forEach(function (unit) {
      if (!unitByKey.has(unit.key)) unitByKey.set(unit.key, unit);
    });
    edges.forEach(function (edge, index) {
      var sourceIndexes = incidentEdgeIndexesByNode.get(edge.from);
      if (sourceIndexes) sourceIndexes.push(index);
      if (edge.to !== edge.from) {
        var targetIndexes = incidentEdgeIndexesByNode.get(edge.to);
        if (targetIndexes) targetIndexes.push(index);
      }
    });
    incidentEdgeIndexesByNode.forEach(function (indexes) { Object.freeze(indexes); });
    sectionNodes.forEach(function (section) { Object.freeze(section); });
    return Object.freeze({
      publication: publication,
      nodes: nodes,
      edges: edges,
      nodeById: nodeById,
      unitByKey: unitByKey,
      incidentEdgeIndexesByNode: incidentEdgeIndexesByNode,
      sectionNodes: sectionNodes,
      typeCounts: typeCounts,
      statusCounts: statusCounts,
      typeOrder: Object.freeze(typeOrder)
    });
  }
  var EMPTY_PUBLICATION = { nodes: [], edges: [], units: [], statuses: [] };
  var PUBLICATION_INDEX = indexPublication(PUBLICATION || EMPTY_PUBLICATION);
  var explorerCameraPreference = null;
  var explorerNeighborhood = null;
  var explorerSectionsOpen = false;
  var explorerFiltersOpen = false;
  var explorerDisplayOptionsOpen = false;
  var explorerRailCollapsed = false;
  try { explorerRailCollapsed = localStorage.getItem('arcshape-explorer-rail-collapsed') === 'true'; } catch {}
  var explorerRenderedMap = null;
  var pendingExplorerFocus = null;
  var explorerCameraCleanup = null;
  function rememberExplorerDisclosures() {
    var sections = doc.querySelector('.explorer-section-browser');
    var filters = doc.querySelector('.explorer-advanced-filters');
    var display = doc.querySelector('.explorer-display-options');
    if (sections) explorerSectionsOpen = sections.open;
    if (filters) explorerFiltersOpen = filters.open;
    if (display) explorerDisplayOptionsOpen = display.open;
  }
  function disposeExplorerCamera() {
    rememberExplorerDisclosures();
    if (explorerCameraCleanup) explorerCameraCleanup();
    explorerCameraCleanup = null;
  }
  var UNIT_DATA = DATA.units || {};
  var UNIT_RECORDS = {};
  var UNIT_PENDING = {};
  var snapshotUnitText = null;
  var snapshotUnitBodyStore = doc.getElementById('arcshape-snapshot-unit-bodies');
  var manifestUnitByKey = PUBLICATION_INDEX.unitByKey;
  function isAllowedUnit(key) {
    return !!(PUBLICATION && Object.prototype.hasOwnProperty.call(PUBLICATION.resources || {}, key));
  }
  function registerUnit(key, unit) {
    if (!isAllowedUnit(key) || !unit || unit.key !== key || typeof unit.html !== 'string') return;
    UNIT_RECORDS[key] = unit;
    if (UNIT_PENDING[key]) {
      UNIT_PENDING[key].resolve(unit);
      delete UNIT_PENDING[key];
    }
  }
  function loadUnit(key) {
    if (!isAllowedUnit(key)) return Promise.reject(new Error('This source unit is not published.'));
    if (UNIT_RECORDS[key]) return Promise.resolve(UNIT_RECORDS[key]);
    if (Object.prototype.hasOwnProperty.call(UNIT_DATA, key)) {
      var snapshotRange = UNIT_DATA[key];
      var manifestUnit = manifestUnitByKey.get(key);
      if (!snapshotRange || snapshotRange.key !== key || !manifestUnit ||
          snapshotRange.digest !== manifestUnit.digest ||
          !Number.isSafeInteger(snapshotRange.start) ||
          !Number.isSafeInteger(snapshotRange.end) ||
          snapshotRange.start < 0 || snapshotRange.end < snapshotRange.start ||
          !snapshotUnitBodyStore) {
        return Promise.reject(new Error('The local snapshot source range is invalid.'));
      }
      if (snapshotUnitText === null) snapshotUnitText = snapshotUnitBodyStore.textContent || '';
      if (snapshotRange.end > snapshotUnitText.length)
        return Promise.reject(new Error('The local snapshot source range is invalid.'));
      UNIT_RECORDS[key] = {
        key: key,
        digest: snapshotRange.digest,
        html: snapshotUnitText.slice(snapshotRange.start, snapshotRange.end)
      };
      return Promise.resolve(UNIT_RECORDS[key]);
    }
    if (snapshotUnitBodyStore)
      return Promise.reject(new Error('The local snapshot source range is missing.'));
    if (UNIT_PENDING[key]) return UNIT_PENDING[key].promise;
    var resource = (PUBLICATION.resources || {})[key];
    if (typeof resource !== 'string' || resource !== 'units/' + key + '.js')
      return Promise.reject(new Error('The publication resource mapping is invalid.'));
    var scriptNode = doc.createElement('script');
    var resolveUnit;
    var rejectUnit;
    var promise = new Promise(function (resolve, reject) {
      resolveUnit = resolve;
      rejectUnit = reject;
    });
    var settled = false;
    UNIT_PENDING[key] = {
      promise: promise,
      resolve: function (unit) { settled = true; resolveUnit(unit); scriptNode.remove(); },
    };
    scriptNode.src = resource;
    scriptNode.async = true;
    scriptNode.onerror = function () {
      if (settled) return;
      delete UNIT_PENDING[key];
      scriptNode.remove();
      rejectUnit(new Error('The local source resource could not be loaded. Retry this route.'));
    };
    doc.head.appendChild(scriptNode);
    return promise;
  }
  window.arcshapePublicationUnits = { register: registerUnit };
  function artifactRoute(id) { return '#/artifact/' + encodeURIComponent(id); }
  function parseArtifactRoute(route) {
    var match = /^#\/artifact\/([^/?#]+)$/.exec(route || '');
    if (!match) return null;
    var id;
    try { id = decodeURIComponent(match[1]); } catch (error) { return null; }
    return PUBLICATION_INDEX.nodeById.has(id) ? id : null;
  }
  // Resolve only published architecture records to the same units used by the
  // document reader. A source path or diagram label is never a resource URL.
  var sourceRoutes = new Map();
  SECTIONS.forEach(function (section) {
    if (section.source) sourceRoutes.set(section.source, '#/section/' + section.number);
    (section.supporting || []).forEach(function (document) {
      if (document.source && document.route) sourceRoutes.set(document.source, document.route);
    });
  });
  function entitySourceRoute(id) {
    var node = PUBLICATION_INDEX.nodeById.get(id);
    var unit = node && manifestUnitByKey.get(node.unitKey);
    return unit && unit.source === node.source ? sourceRoutes.get(node.source) || null : null;
  }
  function readEntityDefinition(id) {
    var route = entitySourceRoute(id);
    if (!route) return Promise.reject(new Error('This architecture entity is not published.'));
    var node = PUBLICATION_INDEX.nodeById.get(id);
    return loadUnit(node.unitKey).then(function (unit) { return { html: unit.html, route: route }; });
  }
  window.arcshapeReader = Object.freeze({ entitySourceRoute: entitySourceRoute, readEntityDefinition: readEntityDefinition });
  window.arcshapePublication = {
    manifest: PUBLICATION,
    loadUnit: loadUnit,
    artifactRoute: artifactRoute,
    parseArtifactRoute: parseArtifactRoute
  };
  var byNumber = {};
  for (var i = 0; i < SECTIONS.length; i += 1) byNumber[SECTIONS[i].number] = SECTIONS[i];

  var el = function (tag, cls, text) {
    var node = doc.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  };
  var clear = function (node) { while (node.firstChild) node.removeChild(node.firstChild); };

  /* ---------- Search index (built lazily, offline) ---------- */
  var index = null;
  function buildIndex() {
    index = [];
    var push = function (number, route, where, text, unitKey) {
      var plain = text.replace(/<[^>]+>/g, ' ').replace(/&[a-z]+;/g, ' ');
      index.push({ number: number, route: route, where: where, text: plain, unitKey: unitKey || null });
    };
    push('', '#/', 'Overview', (README.title || '') + ' ' + (README.description || '') + ' ' + (README.html || ''), README.unitKey);
    for (var i = 0; i < SECTIONS.length; i += 1) {
      var s = SECTIONS[i];
      push(s.number, '#/section/' + s.number, s.title, s.title + ' ' + s.description + ' ' + (s.html || ''), s.unitKey);
      for (var d = 0; d < (s.supporting || []).length; d += 1) {
        var supporting = s.supporting[d];
        push(s.number, supporting.route, supporting.title, supporting.title + ' ' + (supporting.description || '') + ' ' + (supporting.html || ''), supporting.unitKey);
      }
    }
    (PUBLICATION && PUBLICATION.nodes || []).forEach(function (node) {
      push(node.section || '', artifactRoute(node.id), node.title, node.title + ' ' + (node.summary || '') + ' ' + node.type, node.unitKey);
    });
  }
  function loadSearchBodies() {
    var keys = (PUBLICATION && PUBLICATION.units || []).map(function (unit) { return unit.key; });
    return Promise.all(keys.map(function (key) { return loadUnit(key).catch(function () { return null; }); })).then(function () {
      index = null;
      buildIndex();
      index.forEach(function (entry) {
        var record = entry.unitKey && UNIT_RECORDS[entry.unitKey];
        if (record) entry.text += ' ' + record.html;
      });
    });
  }
  function search(query) {
    if (!index) buildIndex();
    var terms = query.toLowerCase().split(/\s+/).filter(Boolean);
    if (terms.length === 0) return [];
    var results = [];
    for (var i = 0; i < index.length; i += 1) {
      var entry = index[i];
      var hay = entry.text.toLowerCase();
      var score = 0;
      var all = true;
      for (var t = 0; t < terms.length; t += 1) {
        var term = terms[t];
        var inTitle = entry.where.toLowerCase().indexOf(term) !== -1;
        var hits = hay.split(term).length - 1;
        if (hits === 0 && !inTitle) { all = false; break; }
        score += inTitle ? 12 : 0;
        score += Math.min(hits, 8);
      }
      if (all) results.push({ score: score, entry: entry });
    }
    results.sort(function (a, b) { return b.score - a.score || (a.entry.number < b.entry.number ? -1 : 1); });
    return results.slice(0, 24);
  }

  /* ---------- Views ---------- */
  function renderBreadcrumbs(article, owner, document) {
    if (!document || !document.breadcrumbs || document.breadcrumbs.length === 0) return;
    var nav = el('nav', 'breadcrumbs');
    nav.setAttribute('aria-label', 'Breadcrumb');
    var list = el('ol');
    var sectionItem = el('li');
    var sectionLink = doc.createElement('a');
    sectionLink.href = '#/section/' + owner.number;
    sectionLink.textContent = owner.title;
    sectionItem.appendChild(sectionLink);
    list.appendChild(sectionItem);
    for (var i = 0; i < document.breadcrumbs.length; i += 1) {
      var breadcrumb = document.breadcrumbs[i];
      var item = el('li');
      if (breadcrumb.route) {
        var link = doc.createElement('a');
        link.href = breadcrumb.route;
        link.textContent = breadcrumb.label;
        item.appendChild(link);
      } else item.appendChild(el('span', null, breadcrumb.label));
      list.appendChild(item);
    }
    var current = el('li');
    current.setAttribute('aria-current', 'page');
    current.appendChild(el('span', null, document.title));
    list.appendChild(current);
    nav.appendChild(list);
    article.insertBefore(nav, article.firstChild);
  }

  function renderDoc(host, title, description, html, owner, document) {
    clear(host);
    var article = el('article', 'doc');
    var h = el('h2', 'doc-title', title);
    article.appendChild(h);
    if (owner) {
      var ownerLine = el('p', 'doc-owner');
      ownerLine.appendChild(doc.createTextNode('Supporting material for '));
      var ownerLink = doc.createElement('a');
      ownerLink.href = '#/section/' + owner.number;
      ownerLink.textContent = owner.title;
      ownerLine.appendChild(ownerLink);
      article.appendChild(ownerLine);
      renderBreadcrumbs(article, owner, document);
    }
    if (description) article.appendChild(el('p', 'doc-desc', description));
    if (document && PUBLICATION_INDEX) {
      var sourceView = PUBLICATION_INDEX.nodes.find(function (node) { return node.source === document.source && node.type === 'architecture-view'; });
      if (sourceView) {
        var exploreView = doc.createElement('a');
        exploreView.href = profileRoute(sourceView.id, sourceView.id);
        exploreView.textContent = 'Explore this view';
        article.appendChild(exploreView);
      }
    }
    var body = el('div', 'doc-body');
    body.innerHTML = html; /* generator-escaped markdown output only */
    article.appendChild(body);
    host.appendChild(article);
    doc.getElementById('main').scrollTop = 0;
  }

  function showOverview(host) {
    clear(host);
    host.appendChild(el('h2', 'visually-hidden', README.title || 'Architecture Documentation'));
    var cards = el('div', 'section-cards');
    for (var i = 0; i < SECTIONS.length; i += 1) {
      var section = SECTIONS[i];
      var card = doc.createElement('a');
      card.className = 'section-card';
      card.href = '#/section/' + section.number;
      card.setAttribute('data-category', section.category);
      var icon = el('span', 'section-icon');
      icon.innerHTML = section.icon;
      card.appendChild(icon);
      var copy = el('span', 'section-copy');
      copy.appendChild(el('span', 'section-meta', section.code + ' · ' + String(Number(section.number)).padStart(2, '0')));
      copy.appendChild(el('strong', null, section.title));
      copy.appendChild(el('small', null, section.description || 'Explore this architecture section.'));
      card.appendChild(copy);
      cards.appendChild(card);
    }
    host.appendChild(cards);
    var legend = el('div', 'section-legend');
    legend.setAttribute('role', 'group');
    legend.setAttribute('aria-label', 'Section accents');
    [
      ['people', 'Goals and people'], ['restrictions', 'Constraints'],
      ['context', 'Context and terms'], ['decisions', 'Approaches, concepts and decisions'],
      ['structure', 'Building blocks'], ['behaviour', 'Runtime'],
      ['infrastructure', 'Deployment'], ['quality', 'Quality'], ['neutral', 'Risks and debt'],
    ].forEach(function (family) {
      var label = el('span');
      label.setAttribute('data-category', family[0]);
      var swatch = el('i');
      swatch.setAttribute('aria-hidden', 'true');
      label.appendChild(swatch);
      label.appendChild(doc.createTextNode(family[1]));
      legend.appendChild(label);
    });
    host.appendChild(legend);
  }

  function findSupporting(section, route) {
    if (!section) return null;
    var documents = section.supporting || [];
    for (var i = 0; i < documents.length; i += 1) {
      var document = documents[i];
      if (route === document.route) return { document: document, anchor: '' };
    }
    var candidates = documents.slice().sort(function (left, right) {
      return right.route.length - left.route.length;
    });
    for (var j = 0; j < candidates.length; j += 1) {
      var candidate = candidates[j];
      var prefix = candidate.route + '/';
      if (route.indexOf(prefix) === 0)
        return { document: candidate, anchor: route.slice(prefix.length) };
    }
    return null;
  }

  function showSection(host, number, supportingMatch, routeAnchor) {
    var section = byNumber[number];
    if (!section) {
      clear(host);
      var box = el('div', 'doc');
      box.appendChild(el('h2', 'doc-title', 'Section not found'));
      var p = el('p');
      p.appendChild(doc.createTextNode('This snapshot does not contain section ' + number + '.'));
      box.appendChild(p);
      var ways = el('p');
      var home = doc.createElement('a');
      home.href = '#/';
      home.textContent = 'Open the overview';
      ways.appendChild(home);
      ways.appendChild(doc.createTextNode(' or '));
      var list = doc.createElement('a');
      list.href = '#/section/' + (SECTIONS[0] ? SECTIONS[0].number : '01');
      list.textContent = 'start at the first section';
      ways.appendChild(list);
      ways.appendChild(doc.createTextNode('.'));
      box.appendChild(ways);
      host.appendChild(box);
      return;
    }
    var document = supportingMatch ? supportingMatch.document : section;
    var anchor = supportingMatch ? supportingMatch.anchor : routeAnchor || '';
    if (!PUBLICATION) {
      if (supportingMatch)
        renderDoc(host, document.title, document.description, document.html || '', section, document);
      else renderDoc(host, section.title, section.description, section.html || '');
      scrollToAnchor(host, anchor);
      return;
    }
    var requestId = routeRequestId;
    loadUnit(document.unitKey).then(function (unit) {
      if (requestId !== routeRequestId) return;
      if (supportingMatch)
        renderDoc(host, document.title, document.description, unit.html, section, document);
      else renderDoc(host, section.title, section.description, unit.html);
      scrollToAnchor(host, anchor);
    }).catch(function (error) { if (requestId === routeRequestId) showRouteError(host, error.message); });
  }

  function scrollToAnchor(host, anchor) {
    if (!anchor) return;
    try {
      var heading = doc.getElementById(decodeURIComponent(anchor));
      if (heading && host.contains(heading)) heading.scrollIntoView({ block: 'start' });
    } catch (error) { /* malformed anchors leave the document at its start */ }
  }

  function showRouteError(host, message) {
    clear(host);
    var box = el('div', 'doc');
    box.appendChild(el('h2', 'doc-title', 'Source unavailable'));
    box.appendChild(el('p', null, message));
    var retry = doc.createElement('button');
    retry.type = 'button';
    retry.textContent = 'Retry';
    retry.addEventListener('click', go);
    box.appendChild(retry);
    host.appendChild(box);
  }

  function validDiagramOrigin(value) {
    if (typeof value !== 'string' || value.length >= 500) return false;
    if (/^#\/section\/\d{2}(?:\/[A-Za-z0-9_%./-]+)?\?diagram=[a-f0-9]{20}&node=[A-Za-z0-9][A-Za-z0-9._-]*$/.test(value)) return true;
    var split = value.indexOf('?');
    if (split < 0) return false;
    var route = value.slice(0, split);
    if (!/^#\/section\/\d{2}(?:\/[A-Za-z0-9_%./-]+)?$/.test(route)) return false;
    var query = new URLSearchParams(value.slice(split + 1));
    var keys = Array.from(query.keys());
    if (keys.length !== 2 || keys.indexOf('diagram') < 0 || keys.indexOf('node') < 0) return false;
    var view = PUBLICATION_INDEX.nodeById.get(query.get('diagram'));
    var node = query.get('node');
    return !!(view && view.type === 'architecture-view' && view.umlDiagram &&
      view.umlDiagram.origins.indexOf(route) >= 0 &&
      view.umlDiagram.elements.indexOf(node) >= 0 && PUBLICATION_INDEX.nodeById.has(node));
  }

  function profileRoute(id, viewId) {
    var current = new URLSearchParams(location.hash.split('?')[1] || '');
    var query = new URLSearchParams();
    if (viewId) query.set('view', viewId);
    var origin = current.get('from');
    if (validDiagramOrigin(origin)) query.set('from', origin);
    if (['light', 'dark'].indexOf(current.get('a')) >= 0) query.set('a', current.get('a'));
    var suffix = query.toString();
    return artifactRoute(id) + (suffix ? '?' + suffix : '');
  }

  function profileLink(id, viewId, label) {
    var link = doc.createElement('a');
    link.href = profileRoute(id, viewId);
    link.textContent = label;
    return link;
  }

  function catalogLink(route, params) {
    var query = new URLSearchParams(params || '');
    var appearance = new URLSearchParams(location.hash.split('?')[1] || '').get('a');
    if (appearance === 'light' || appearance === 'dark') query.set('a', appearance);
    return route + (query.toString() ? '?' + query.toString() : '');
  }

  function showViews(host) {
    clear(host);
    var catalog = el('article', 'views-catalog');
    catalog.appendChild(el('h2', null, 'Architecture views'));
    catalog.appendChild(el('p', 'doc-desc', 'Browse the published views by their declared purpose and scope.'));
    var views = (PUBLICATION_INDEX && PUBLICATION_INDEX.nodes || []).filter(function (node) { return node.type === 'architecture-view'; });
    if (!views.length) {
      catalog.appendChild(el('p', null, 'No architecture views are published.'));
    } else {
      var list = el('div', 'views-list');
      views.forEach(function (view) {
        var card = el('section', 'views-card');
        card.setAttribute('data-semantic-kind', view.type);
        card.setAttribute('data-view-id', view.id);
        var heading = el('h3', null, view.title);
        heading.id = 'view-title-' + encodeURIComponent(view.id);
        card.setAttribute('aria-labelledby', heading.id);
        card.appendChild(heading);
        var profile = view.viewProfile;
        if (profile && profile.purpose || view.summary) card.appendChild(el('p', null, profile && profile.purpose || view.summary));
        if (profile) {
          var scope = PUBLICATION_INDEX.nodeById.get(profile.scope);
          var metadata = [profile.perspective, profile.c4Level ? 'C4 ' + profile.c4Level : null, view.umlDiagram ? 'UML Component' : null, scope ? 'Scope: ' + scope.title : profile.scope ? 'Scope: ' + profile.scope + ' (not published)' : null].filter(Boolean);
          if (metadata.length) card.appendChild(el('p', 'views-meta', metadata.join(' · ')));
        }
        var actions = el('div', 'views-actions');
        var source = entitySourceRoute(view.id);
        var origin = view.umlDiagram && view.umlDiagram.origins.find(function (route) { return /^#\/section\//.test(route); });
        function addLink(label, href, primary) {
          var link = doc.createElement('a');
          link.href = href; link.textContent = label;
          link.setAttribute('aria-describedby', heading.id);
          if (primary) link.className = 'views-primary';
          actions.appendChild(link);
        }
        if (origin) addLink('Open diagram', catalogLink(origin, { diagram: view.id }), true);
        else if (source) addLink('Read view', catalogLink(source), true);
        else actions.appendChild(el('span', 'views-meta', 'View source unavailable'));
        if (origin && source) addLink('Read definition', catalogLink(source), false);
        addLink('Explore', profileRoute(view.id, view.id), false);
        card.appendChild(actions);
        list.appendChild(card);
      });
      catalog.appendChild(list);
    }
    host.appendChild(catalog);
    doc.getElementById('main').scrollTop = 0;
  }

  function incidentViewEdges(id) {
    return (PUBLICATION_INDEX.incidentEdgeIndexesByNode.get(id) || []).map(function (index) { return PUBLICATION_INDEX.edges[index]; });
  }

  function appendViewProfile(host, view) {
    if (!view || !view.viewProfile) return;
    var profile = view.viewProfile;
    var section = el('section', 'explorer-view-membership');
    section.appendChild(el('h3', null, 'Declared view'));
    section.appendChild(el('p', null, profile.purpose));
    section.appendChild(el('p', 'detail-note', 'Perspective: ' + profile.perspective + (profile.c4Level ? ' · C4 ' + profile.c4Level : '')));
    var scope = PUBLICATION_INDEX.nodeById.get(profile.scope);
    var scopeLine = el('p'); scopeLine.appendChild(doc.createTextNode('Scope: '));
    if (scope) scopeLine.appendChild(profileLink(scope.id, view.id, scope.title));
    else scopeLine.appendChild(doc.createTextNode(profile.scope + ' · not published'));
    section.appendChild(scopeLine);
    var links = incidentViewEdges(view.id).filter(function (edge) {
      return edge.from === view.id && ['refines', 'refined-by', 'related-views', 'related-view-from'].indexOf(edge.relation) >= 0;
    });
    if (links.length) {
      var list = el('ul');
      links.forEach(function (edge) {
        var target = PUBLICATION_INDEX.nodeById.get(edge.to);
        var item = el('li'); item.appendChild(doc.createTextNode(edge.relation + ': '));
        if (target) item.appendChild(profileLink(target.id, target.id, target.title));
        else item.appendChild(doc.createTextNode(edge.to + ' · not published'));
        list.appendChild(item);
      });
      section.appendChild(list);
    }
    host.appendChild(section);
  }

  function appendViewTrail(host, view) {
    if (!view.viewProfile) return;
    var trail = [];
    var seen = new Set();
    var current = view;
    while (current && !seen.has(current.id)) {
      seen.add(current.id);
      trail.unshift({ id: current.id, title: current.title });
      var parent = incidentViewEdges(current.id).find(function (edge) { return edge.from === current.id && edge.authored && edge.relation === 'refines'; });
      if (!parent) break;
      current = PUBLICATION_INDEX.nodeById.get(parent.to);
      if (!current) trail.unshift({ id: parent.to, title: parent.to + ' · not published', unavailable: true });
    }
    var nav = el('nav', 'view-trail'); nav.setAttribute('aria-label', 'View hierarchy');
    trail.forEach(function (item, index) {
      if (index) nav.appendChild(doc.createTextNode(' › '));
      if (index === trail.length - 1 || item.unavailable) nav.appendChild(el('span', null, item.title));
      else nav.appendChild(profileLink(item.id, item.id, item.title));
    });
    nav.appendChild(doc.createTextNode(' · ' + view.viewProfile.perspective + (view.viewProfile.c4Level ? ' · C4 ' + view.viewProfile.c4Level : '')));
    var scope = PUBLICATION_INDEX.nodeById.get(view.viewProfile.scope);
    nav.appendChild(doc.createTextNode(' · Scope: '));
    if (scope) nav.appendChild(profileLink(scope.id, view.id, scope.title));
    else nav.appendChild(doc.createTextNode(view.viewProfile.scope + ' · not published'));
    host.appendChild(nav);
  }

  function appendScopedViews(host, selected, activeView) {
    var views = incidentViewEdges(selected.id).filter(function (edge) { return edge.from === selected.id && edge.relation === 'scoped-views'; }).map(function (edge) { return PUBLICATION_INDEX.nodeById.get(edge.to); }).filter(function (node) { return node && node.viewProfile && (!activeView || node.id !== activeView.id); });
    var isComponentMember = activeView && incidentViewEdges(activeView.id).some(function (edge) {
      return edge.from === activeView.id && edge.to === selected.id && edge.authored && edge.relation === 'includes';
    });
    if (isComponentMember && activeView.viewProfile && activeView.viewProfile.c4Level === 'component' && selected.type === 'building-block' && !views.some(function (view) { return view.viewProfile.c4Level === 'code'; }))
      host.appendChild(el('p', 'detail-note', 'No code view is available for this scope in this publication.'));
    if (!views.length) return;
    var section = el('section', 'explorer-view-membership');
    section.appendChild(el('h3', null, 'Views of this scope'));
    var list = el('ul');
    views.forEach(function (view) {
      var item = el('li');
      item.appendChild(profileLink(selected.id, view.id, 'Explore ' + (view.viewProfile.c4Level || view.viewProfile.perspective) + ' view: ' + view.title));
      list.appendChild(item);
    });
    section.appendChild(list); host.appendChild(section);
  }

  function explorerHash(selectedId, state) {
    var params = new URLSearchParams();
    if (state.q) params.set('q', state.q);
    if (state.statuses.length !== explorerStatuses.length)
      params.set('status', state.statuses.join(','));
    if (state.types.length !== explorerTypes.length)
      params.set('type', state.types.join(','));
    if (state.section) params.set('section', state.section);
    if (state.expanded) params.set('expanded', '1');
    if (state.relationships !== 'focused') params.set('relationships', state.relationships);
    if (state.labels !== 'focus') params.set('labels', state.labels);
    if (state.family !== 'all') params.set('family', state.family);
    if (state.source !== 'authored') params.set('source', state.source);
    if (state.layout !== 'neighborhood') params.set('layout', state.layout);
    if (!state.viewId && state.anchor) params.set('anchor', state.anchor);
    if (!state.viewId && state.anchorOverview) params.set('anchor-mode', 'overview');
    if (state.viewId) params.set('view', state.viewId);
    if (state.viewId && state.presentation !== 'overview') params.set('presentation', state.presentation);
    if (state.viewId && state.relationLens !== 'none') params.set('relation-lens', state.relationLens);
    var origin = new URLSearchParams((location.hash.split('?')[1] || '')).get('from');
    if (validDiagramOrigin(origin)) params.set('from', origin);
    var appearance = /[?&]a=(light|dark)/.exec(location.hash);
    if (appearance) params.set('a', appearance[1]);
    var base = selectedId ? artifactRoute(selectedId) : '#/explorer';
    var query = params.toString();
    return base + (query ? '?' + query : '');
  }

  var explorerStatuses = PUBLICATION ? (PUBLICATION.statuses || []) : [];
  var explorerSectionLabels = {
    '01': 'Introduction and Goals', '02': 'Architecture Constraints',
    '03': 'Context and Scope', '04': 'Solution Strategy',
    '05': 'Building Block View', '06': 'Runtime View',
    '07': 'Deployment View', '08': 'Crosscutting Concepts',
    '09': 'Architecture Decisions', '10': 'Quality Requirements',
    '11': 'Risks and Technical Debt', '12': 'Glossary'
  };
  var explorerTypes = PUBLICATION_INDEX.typeOrder;
  var filteredExplorerGraph = null;

  function getFilteredExplorerGraph(publication, state, allNodes, scopeKey) {
    var key = JSON.stringify([state.q, state.statuses, state.types, state.section, scopeKey]);
    if (filteredExplorerGraph && filteredExplorerGraph.publication === publication && filteredExplorerGraph.key === key)
      return filteredExplorerGraph;
    var query = state.q.trim().toLowerCase();
    var filtered = allNodes.filter(function (node) {
      if (state.statuses.indexOf(node.status) < 0 || state.types.indexOf(node.type) < 0) return false;
      if (state.section && node.section !== state.section) return false;
      if (!query) return true;
      var source = PUBLICATION_INDEX.unitByKey.get(node.unitKey);
      var metadata = [node.title, node.id, node.type, node.status, node.summary, node.section, source && source.source].concat(node.tags || []).join(' ').toLowerCase();
      return metadata.indexOf(query) >= 0;
    });
    var currentSet = new Map(filtered.map(function (node) { return [node.id, node]; }));
    var scopedEdges = PUBLICATION_INDEX.edges.filter(function (edge) { return currentSet.has(edge.from) && currentSet.has(edge.to); });
    var scopedNeighbors = new Map(filtered.map(function (node) { return [node.id, new Set()]; }));
    scopedEdges.forEach(function (edge) {
      scopedNeighbors.get(edge.from).add(edge.to);
      scopedNeighbors.get(edge.to).add(edge.from);
    });
    filteredExplorerGraph = {
      publication: publication,
      key: key,
      filtered: Object.freeze(filtered),
      currentSet: currentSet,
      scopedEdges: Object.freeze(scopedEdges),
      scopedNeighbors: scopedNeighbors
    };
    return filteredExplorerGraph;
  }

  function showExplorer(host, selectedId) {
    var hadDetails = Boolean(host.querySelector('.explorer-detail'));
    var previousScroll = {};
    ['.explorer-rail', '.explorer-center', 'main#main'].forEach(function (selector) {
      var element = doc.querySelector(selector); if (element) previousScroll[selector] = element.scrollTop;
    });
    disposeExplorerCamera();
    var selectedRouteRevealPending = Boolean(selectedId);
    var publication = PUBLICATION || EMPTY_PUBLICATION;
    var allNodes = PUBLICATION_INDEX.nodes;
    var params = new URLSearchParams((location.hash.split('?')[1] || '').replace(/&?a=(light|dark)/g, ''));
    var state = {
      q: params.get('q') || '',
      statuses: params.has('status') ? params.get('status').split(',').filter(Boolean) : explorerStatuses.slice(),
      types: params.has('type') ? params.get('type').split(',').filter(Boolean) : explorerTypes.slice(),
      section: params.get('section') || '',
      expanded: params.get('expanded') === '1',
      relationships: ['focused', 'all', 'none'].indexOf(params.get('relationships')) >= 0 ? params.get('relationships') : 'focused',
      labels: ['focus', 'all', 'hidden'].indexOf(params.get('labels')) >= 0 ? params.get('labels') : 'focus',
      family: ['all', 'composition', 'runtime', 'deployment', 'reference'].indexOf(params.get('family')) >= 0 ? params.get('family') : 'all',
      source: ['all', 'authored'].indexOf(params.get('source')) >= 0 ? params.get('source') : 'authored',
      layout: ['neighborhood', 'grid'].indexOf(params.get('layout')) >= 0 ? params.get('layout') : 'neighborhood',
      anchor: params.get('anchor') || '',
      anchorOverview: params.get('anchor-mode') === 'overview',
      presentation: ['overview', 'focus', 'columns'].indexOf(params.get('presentation')) >= 0 ? params.get('presentation') : 'overview',
      relationLens: ['none', 'containment', 'connections'].indexOf(params.get('relation-lens')) >= 0 ? params.get('relation-lens') : 'none',
      viewId: params.get('view') || '',
    };
    if (!PUBLICATION_INDEX.nodeById.has(selectedId)) selectedId = null;
    var architectureViews = PUBLICATION_INDEX.nodes.filter(function (node) { return node.type === 'architecture-view'; });
    var architectureViewById = new Map(architectureViews.map(function (node) { return [node.id, node]; }));
    var activeView = state.viewId ? architectureViewById.get(state.viewId) || null : null;
    doc.body.classList.add('explorer-active');
    var routeId = routeRequestId;
    var svgNS = 'http://www.w3.org/2000/svg';
    var makeSvg = function (tag, attrs, text) {
      var item = doc.createElementNS(svgNS, tag);
      Object.keys(attrs || {}).forEach(function (key) { item.setAttribute(key, attrs[key]); });
      if (text !== undefined) item.textContent = text;
      return item;
    };
    var typeLabel = function (value) {
      return String(value || 'unclassified').replace(/-/g, ' ');
    };
    var edgeKind = function (edge) {
      var relation = String(edge.relation || '');
      if (['part-of', 'contains', 'owner', 'interfaces', 'implements-interfaces', 'implemented-by'].indexOf(relation) >= 0) return 'composition';
      if (['software', 'target', 'environment', 'deployment-assignments', 'deployed-software', 'assignments'].indexOf(relation) >= 0) return 'deployment';
      if (['source', 'destination', 'destination.interface', 'source.interface', 'connections', 'uses-interfaces', 'used-by-scenario', 'relationship', 'uses-scenario', 'used-by-quality-scenario'].indexOf(relation) >= 0) return 'runtime';
      return 'reference';
    };
    var writeState = function (id, useHistory) {
      var hash = explorerHash(id, state);
      if (useHistory) location.hash = hash;
      else history.replaceState(null, '', location.pathname + location.search + hash);
    };
    var camera = explorerCameraPreference || { scale: 1, x: 0, y: 0, fitScale: 1, initialized: false, basis: null };
    var cameraScope = state.viewId || '';
    if (camera.scopeKey !== cameraScope) {
      camera.scopeKey = cameraScope;
      if (camera.profileScope || (activeView && activeView.viewProfile)) {
        camera.initialized = false;
        camera.basis = null;
      }
    }
    camera.profileScope = !!(activeView && activeView.viewProfile);
    explorerCameraPreference = camera;
    var svg = null; var canvas = null; var cameraLayer = null; var zoomReadout = null;
    var cameraPointers = new Map(); var cameraGesture = null; var suppressNodeClickUntil = 0;
    var cameraResizeObserver = null;
    var cameraBasisCaptureEnabled = false;
    var cameraLimits = { minScreenScale: 0.001, maxScreenScale: 8 };
    var readableNodePixels = 12;
    var smallestNodeMetadataFontPixels = 16;
    var nodeTitleFontPixels = 17.5;
    var maximumFitTitleScreenPixels = 16;
    var viewSize = function () {
      var box = svg && svg.viewBox && svg.viewBox.baseVal;
      return box ? { width: box.width, height: box.height } : { width: 0, height: 0 };
    };
    var cameraMaxScale = function () {
      var matrix = svg && svg.getScreenCTM();
      var screenScale = matrix && Math.abs(matrix.a) > 0 ? Math.abs(matrix.a) : 1;
      return cameraLimits.maxScreenScale / screenScale;
    };
    var cameraMinScale = function () {
      var matrix = svg && svg.getScreenCTM();
      var screenScale = matrix && Math.abs(matrix.a) > 0 ? Math.abs(matrix.a) : 1;
      return cameraLimits.minScreenScale / screenScale;
    };
    var applyCamera = function () {
      if (!svg || !cameraLayer) return;
      camera.scale = Math.max(cameraMinScale(), Math.min(cameraMaxScale(), camera.scale));
      cameraLayer.setAttribute('transform', 'translate(' + camera.x + ' ' + camera.y + ') scale(' + camera.scale + ')');
      var zoomed = camera.scale > camera.fitScale * 1.04;
      canvas.classList.toggle('is-zoomed', zoomed);
      if (zoomReadout) zoomReadout.textContent = Math.round(camera.scale / camera.fitScale * 100) + '%';
      if (cameraBasisCaptureEnabled) {
        var size = viewSize(); var matrix = svg.getScreenCTM();
        var screenScale = matrix && Math.abs(matrix.a);
        if (screenScale > 0 && size.width > 0 && size.height > 0) {
          var canvasRect = canvas.getBoundingClientRect();
          camera.basis = {
            centerXRatio: ((size.width / 2 - camera.x) / camera.scale) / size.width,
            centerYRatio: ((size.height / 2 - camera.y) / camera.scale) / size.height,
            worldWidth: size.width,
            worldHeight: size.height,
            screenScale: camera.scale * screenScale,
            fitScreenScale: camera.fitScale * screenScale,
            offsetX: matrix.e - canvasRect.left + matrix.a * camera.x,
            offsetY: matrix.f - canvasRect.top + matrix.d * camera.y
          };
        }
      }
    };
    var fitCameraToBounds = function (bounds, rememberFit, minimumScale) {
      if (!cameraLayer || !bounds || !(bounds.width > 0) || !(bounds.height > 0)) return;
      var size = viewSize(); var padding = 44;
      var fitScale = Math.min((size.width - padding * 2) / bounds.width, (size.height - padding * 2) / bounds.height);
      if (!Number.isFinite(fitScale)) return;
      var matrix = svg && svg.getScreenCTM();
      var screenScale = matrix && Math.abs(matrix.a) > 0 ? Math.abs(matrix.a) : 1;
      // Automatic fits must not enlarge sparse graphs into oversized cards.
      var maximumFitScale = maximumFitTitleScreenPixels / (nodeTitleFontPixels * screenScale);
      var boundedFitScale = Math.max(cameraMinScale(), Math.min(cameraMaxScale(), maximumFitScale, fitScale));
      if (rememberFit) camera.fitScale = boundedFitScale;
      camera.scale = Math.max(boundedFitScale, minimumScale || cameraMinScale());
      camera.scale = Math.min(cameraMaxScale(), camera.scale);
      camera.x = (size.width - bounds.width * camera.scale) / 2 - bounds.x * camera.scale;
      camera.y = (size.height - bounds.height * camera.scale) / 2 - bounds.y * camera.scale;
      applyCamera();
    };
    var fitVisibleCamera = function () {
      if (!cameraLayer) return;
      fitCameraToBounds(cameraLayer.getBBox(), true);
    };
    var fitReadableDefaultCamera = function () {
      if (!cameraLayer) return;
      var matrix = svg && svg.getScreenCTM();
      var screenScale = matrix && Math.abs(matrix.a) > 0 ? Math.abs(matrix.a) : 1;
      var minimumScale = (readableNodePixels * 1.01) / (smallestNodeMetadataFontPixels * screenScale);
      fitCameraToBounds(cameraLayer.getBBox(), true, minimumScale);
      var anchor = selectedId
        ? Array.prototype.find.call(svg.querySelectorAll('.explorer-node'), function (node) { return node.getAttribute('data-id') === selectedId; })
        : svg.querySelector('.explorer-node[tabindex="0"]');
      if (anchor) revealNodeInCamera(anchor);
      camera.initialized = true;
    };
    var svgPointFromClient = function (clientX, clientY) {
      if (!svg) return { x: 0, y: 0 };
      var point = svg.createSVGPoint(); point.x = clientX; point.y = clientY;
      var matrix = svg.getScreenCTM();
      if (!matrix) return { x: 0, y: 0 };
      var mapped = point.matrixTransform(matrix.inverse());
      return { x: mapped.x, y: mapped.y };
    };
    var zoomCameraAt = function (factor, point) {
      if (!cameraLayer) return;
      var size = viewSize();
      var anchor = point || { x: size.width / 2, y: size.height / 2 };
      var worldX = (anchor.x - camera.x) / camera.scale;
      var worldY = (anchor.y - camera.y) / camera.scale;
      camera.scale = Math.max(cameraMinScale(), Math.min(cameraMaxScale(), camera.scale * factor));
      camera.x = anchor.x - worldX * camera.scale;
      camera.y = anchor.y - worldY * camera.scale;
      applyCamera();
    };
    var resetCamera = function () { camera.initialized = false; fitReadableDefaultCamera(); };
    var revealNodeInCamera = function (node) {
      if (!node || !svg || !canvas) return;
      var bounds = node.getBoundingClientRect(); var viewport = canvas.getBoundingClientRect();
      var left = viewport.left + canvas.clientLeft; var top = viewport.top + canvas.clientTop;
      var right = left + canvas.clientWidth; var bottom = top + canvas.clientHeight;
      var dx = bounds.width > right - left - 48
        ? (left + right - bounds.left - bounds.right) / 2
        : bounds.left < left ? left + 24 - bounds.left : bounds.right > right ? right - 24 - bounds.right : 0;
      var dy = bounds.height > bottom - top - 48
        ? (top + bottom - bounds.top - bounds.bottom) / 2
        : bounds.top < top ? top + 24 - bounds.top : bounds.bottom > bottom ? bottom - 24 - bounds.bottom : 0;
      var matrix = svg.getScreenCTM();
      if (matrix && (dx || dy)) {
        camera.x += dx / matrix.a;
        camera.y += dy / matrix.d;
        applyCamera();
      }
    };
    var revealNodeInScrollAncestors = function (target, force) {
      var initialRect = target.getBoundingClientRect();
      var clipped = initialRect.left < 0 || initialRect.right > window.innerWidth || initialRect.top < 0 || initialRect.bottom > window.innerHeight;
      var checkAncestor = target.parentElement;
      while (checkAncestor && checkAncestor !== doc.body) {
        var checkStyle = window.getComputedStyle(checkAncestor);
        var checkBounds = checkAncestor.getBoundingClientRect();
        var checkLeft = checkBounds.left + checkAncestor.clientLeft;
        var checkTop = checkBounds.top + checkAncestor.clientTop;
        if (/(auto|scroll)/.test(checkStyle.overflowX) && checkAncestor.scrollWidth > checkAncestor.clientWidth && (initialRect.left < checkLeft || initialRect.right > checkLeft + checkAncestor.clientWidth))
          clipped = true;
        if (/(auto|scroll)/.test(checkStyle.overflowY) && checkAncestor.scrollHeight > checkAncestor.clientHeight && (initialRect.top < checkTop || initialRect.bottom > checkTop + checkAncestor.clientHeight))
          clipped = true;
        checkAncestor = checkAncestor.parentElement;
      }
      if (!force && !clipped) return;
      target.scrollIntoView({ block: 'center', inline: 'center' });
      var ancestor = target.parentElement;
      while (ancestor && ancestor !== doc.body) {
        var style = window.getComputedStyle(ancestor);
        var rect = target.getBoundingClientRect();
        var bounds = ancestor.getBoundingClientRect();
        if (/(auto|scroll)/.test(style.overflowX) && ancestor.scrollWidth > ancestor.clientWidth && (rect.left < bounds.left || rect.right > bounds.right))
          ancestor.scrollLeft += (rect.left + rect.right - bounds.left - bounds.right) / 2;
        if (/(auto|scroll)/.test(style.overflowY) && ancestor.scrollHeight > ancestor.clientHeight && (rect.top < bounds.top || rect.bottom > bounds.bottom))
          ancestor.scrollTop += (rect.top + rect.bottom - bounds.top - bounds.bottom) / 2;
        ancestor = ancestor.parentElement;
      }
      var viewportRect = target.getBoundingClientRect();
      if (viewportRect.left < 0 || viewportRect.right > window.innerWidth)
        window.scrollBy((viewportRect.left + viewportRect.right - window.innerWidth) / 2, 0);
      if (viewportRect.top < 0 || viewportRect.bottom > window.innerHeight)
        window.scrollBy(0, (viewportRect.top + viewportRect.bottom - window.innerHeight) / 2);
    };
    var restoreGraphFocusAfterRoute = function (originId) {
      window.addEventListener('hashchange', function () {
        requestAnimationFrame(function () {
          var target = Array.prototype.find.call(doc.querySelectorAll('.explorer-node'), function (node) { return node.getAttribute('data-id') === originId; }) || doc.querySelector('.explorer-node[tabindex="0"]') || doc.querySelector('.explorer-node');
          if (target) {
            Array.prototype.forEach.call(doc.querySelectorAll('.explorer-node'), function (node) { node.setAttribute('tabindex', node === target ? '0' : '-1'); });
            target.focus();
            revealNodeInScrollAncestors(target, true);
          }
        });
      }, { once: true });
    };
    var render = function (focusSelector, cursor) {
      // Native toggle events are queued; retain actual state before detaching details.
      rememberExplorerDisclosures();
      var cameraBasisToRestore = camera.basis ? Object.assign({}, camera.basis) : null;
      cameraBasisCaptureEnabled = false;
      if (cameraResizeObserver) { cameraResizeObserver.disconnect(); cameraResizeObserver = null; }
      clear(host);
      var declaredEdges = activeView ? PUBLICATION_INDEX.edges.filter(function (edge) {
        return edge.from === activeView.id && edge.authored && edge.relation === 'includes' && edge.field === 'includes';
      }) : [];
      var declaredMembership = [];
      var declaredIds = new Set();
      declaredEdges.forEach(function (edge) { if (!declaredIds.has(edge.to)) { declaredIds.add(edge.to); declaredMembership.push({ id: edge.to, edge: edge }); } });
      var memberNodes = activeView
        ? declaredMembership.map(function (member) { return PUBLICATION_INDEX.nodeById.get(member.id); }).filter(Boolean)
        : state.viewId ? [] : allNodes;
      var workspace = el('div', 'explorer-workspace');
      workspace.setAttribute('aria-label', 'Architecture artifact explorer');
      workspace.classList.toggle('filters-collapsed', explorerRailCollapsed);
      var rail = el('aside', 'explorer-rail');
      rail.setAttribute('aria-label', 'Explorer filters');
      var railToggle = doc.createElement('button'); railToggle.type = 'button'; railToggle.className = 'explorer-rail-toggle';
      var railContent = el('div', 'explorer-rail-content'); railContent.id = 'explorer-filter-controls';
      rail.id = 'explorer-sidebar';
      railToggle.setAttribute('aria-controls', rail.id);
      var panelIcon = makeSvg('svg', { viewBox: '0 0 16 16', 'aria-hidden': 'true' });
      panelIcon.appendChild(makeSvg('rect', { x: 2, y: 2, width: 12, height: 12, rx: 1 }));
      panelIcon.appendChild(makeSvg('path', { d: 'M6 2v12' }));
      railToggle.appendChild(panelIcon);
      var updateRail = function () {
        workspace.classList.toggle('filters-collapsed', explorerRailCollapsed);
        rail.hidden = explorerRailCollapsed;
        railContent.hidden = explorerRailCollapsed;
        var railAction = explorerRailCollapsed ? 'Expand Explorer sidebar' : 'Collapse Explorer sidebar';
        railToggle.setAttribute('aria-label', railAction);
        railToggle.title = railAction;
        railToggle.setAttribute('aria-expanded', String(!explorerRailCollapsed));
      };
      railToggle.addEventListener('click', function () {
        explorerRailCollapsed = !explorerRailCollapsed;
        try { localStorage.setItem('arcshape-explorer-rail-collapsed', String(explorerRailCollapsed)); } catch {}
        updateRail();
      });
      rail.appendChild(railContent); updateRail();
      var railHead = el('div', 'explorer-heading');
      railHead.appendChild(el('span', 'explorer-eyebrow', 'Filters'));
      railHead.appendChild(el('span', 'explorer-count', activeView ? declaredMembership.length + ' declared members' : state.viewId ? '0 in requested scope' : allNodes.length + ' artifacts'));
      railContent.appendChild(railHead);
      var scopeLabel = doc.createElement('label'); scopeLabel.className = 'explorer-field';
      scopeLabel.appendChild(el('span', null, 'Map scope'));
      var scopeSelect = doc.createElement('select'); scopeSelect.setAttribute('aria-label', 'Map scope');
      var metadataOption = doc.createElement('option'); metadataOption.value = ''; metadataOption.textContent = 'Artifact metadata map'; scopeSelect.appendChild(metadataOption);
      architectureViews.slice().sort(function (left, right) { return left.title.localeCompare(right.title, 'en') || left.id.localeCompare(right.id, 'en'); }).forEach(function (view) {
        var option = doc.createElement('option'); option.value = view.id; option.textContent = view.title; scopeSelect.appendChild(option);
      });
      if (state.viewId && !activeView) { var unavailableOption = doc.createElement('option'); unavailableOption.value = state.viewId; unavailableOption.textContent = 'Unavailable: ' + state.viewId; scopeSelect.appendChild(unavailableOption); }
      scopeSelect.value = state.viewId;
      scopeSelect.addEventListener('change', function () { state.viewId = scopeSelect.value; state.anchor = ''; state.anchorOverview = false; writeState(selectedId, true); });
      scopeLabel.appendChild(scopeSelect); railContent.appendChild(scopeLabel);
      var searchLabel = el('label', 'explorer-field');
      searchLabel.appendChild(el('span', null, 'Search metadata'));
      var search = doc.createElement('input');
      search.type = 'search'; search.value = state.q; search.placeholder = 'Title, ID, kind, summary, tags';
      search.setAttribute('aria-label', 'Search artifact metadata');
      searchLabel.appendChild(search); railContent.appendChild(searchLabel);
      var statusGroup = el('section', 'explorer-filter-group');
      statusGroup.id = 'explorer-status-filter';
      statusGroup.setAttribute('aria-label', 'Included lifecycle states');
      statusGroup.appendChild(el('h3', null, 'Included lifecycle states'));
      var statusChecks = el('div', 'explorer-checks');
      explorerStatuses.forEach(function (status) {
        var label = el('label', 'explorer-check');
        var input = doc.createElement('input'); input.type = 'checkbox'; input.value = status;
        input.id = 'explorer-status-' + explorerStatuses.indexOf(status);
        input.checked = state.statuses.indexOf(status) >= 0;
        label.htmlFor = input.id;
        label.appendChild(input); label.appendChild(el('span', null, status)); statusChecks.appendChild(label);
      });
      statusGroup.appendChild(statusChecks);
      var typeGroup = el('section', 'explorer-filter-group');
      typeGroup.id = 'explorer-kind-filter';
      typeGroup.setAttribute('aria-label', 'Artifact kinds');
      typeGroup.appendChild(el('h3', null, 'Artifact kinds'));
      var typeChecks = el('div', 'explorer-checks');
      explorerTypes.forEach(function (type) {
        var label = el('label', 'explorer-check');
        var input = doc.createElement('input'); input.type = 'checkbox'; input.value = type;
        input.id = 'explorer-kind-' + explorerTypes.indexOf(type);
        input.checked = state.types.indexOf(type) >= 0;
        var typeCount = activeView ? memberNodes.filter(function (node) { return node.type === type; }).length : PUBLICATION_INDEX.typeCounts.get(type) || 0;
        if (activeView && !typeCount) return;
        label.htmlFor = input.id;
        label.appendChild(input); label.appendChild(el('span', null, typeLabel(type) + ' · ' + typeCount)); typeChecks.appendChild(label);
      });
      typeGroup.appendChild(typeChecks);
      var advancedFilters = doc.createElement('details'); advancedFilters.className = 'explorer-advanced-filters';
      advancedFilters.open = explorerFiltersOpen;
      var activeFilterGroups = Number(state.statuses.length !== explorerStatuses.length) + Number(state.types.length !== explorerTypes.length);
      advancedFilters.appendChild(el('summary', null, 'Advanced filters' + (activeFilterGroups ? ' · ' + activeFilterGroups + ' active' : '')));
      advancedFilters.appendChild(statusGroup); advancedFilters.appendChild(typeGroup);
      advancedFilters.addEventListener('toggle', function () { if (advancedFilters.isConnected) explorerFiltersOpen = advancedFilters.open; });
      railContent.appendChild(advancedFilters);
      var scopeKey = activeView ? activeView.id : state.viewId ? 'unavailable:' + state.viewId : 'metadata';
      var scopedGraph = getFilteredExplorerGraph(publication, state, memberNodes, scopeKey);
      var filtered = scopedGraph.filtered;
      var stateCounts = {};
      explorerStatuses.forEach(function (status) {
        stateCounts[status] = activeView ? memberNodes.filter(function (node) { return node.status === status; }).length : PUBLICATION_INDEX.statusCounts.get(status) || 0;
      });
      var included = el('p', 'explorer-included', activeView
        ? 'Declared members: ' + declaredMembership.length + ' · published: ' + memberNodes.length + ' · not published: ' + (declaredMembership.length - memberNodes.length) + ' · ' + Object.keys(stateCounts).map(function (key) { return key + ' ' + stateCounts[key]; }).join(' · ')
        : state.viewId ? 'This requested view is unavailable in this publication; choose a published scope to continue.'
          : 'Included in this publication: ' + allNodes.length + ' typed artifacts · ' + Object.keys(stateCounts).map(function (key) { return key + ' ' + stateCounts[key]; }).join(' · '));
      advancedFilters.appendChild(included);
      var center = el('section', 'explorer-center'); center.setAttribute('aria-label', 'Architecture graph and section overview');
      var topLine = el('div', 'explorer-topline'); center.appendChild(topLine); topLine.appendChild(railToggle);
      var backToArc42 = doc.createElement('a'); backToArc42.className = 'explorer-back'; backToArc42.textContent = 'Back to arc42';
      var appearance = new URLSearchParams(location.hash.split('?')[1] || '').get('a');
      backToArc42.href = '#/' + (['light', 'dark'].indexOf(appearance) >= 0 ? '?a=' + appearance : ''); topLine.appendChild(backToArc42);
      var sectionBrowser = doc.createElement('details'); sectionBrowser.className = 'explorer-section-browser'; sectionBrowser.open = explorerSectionsOpen;
      var sectionSummary = el('summary', null, 'Filter by arc42 section' + (state.section ? ' · ' + (explorerSectionLabels[state.section] || state.section) : ''));
      sectionBrowser.appendChild(sectionSummary);
      sectionBrowser.addEventListener('toggle', function () { if (sectionBrowser.isConnected) explorerSectionsOpen = sectionBrowser.open; });
      var tiles = el('div', 'explorer-tiles');
      SECTIONS.forEach(function (section) {
        if (state.viewId && !activeView) return;
        var sectionNodes = (activeView ? memberNodes : PUBLICATION_INDEX.sectionNodes.get(section.number) || []).filter(function (node) { return !activeView || node.section === section.number; });
        if (!sectionNodes.length) return;
        var kinds = {};
        sectionNodes.forEach(function (node) { kinds[node.type] = (kinds[node.type] || 0) + 1; });
        var tile = doc.createElement('button'); tile.type = 'button'; tile.className = 'explorer-tile';
        var tileKinds = Object.keys(kinds);
        if (tileKinds.length === 1) tile.setAttribute('data-semantic-kind', tileKinds[0]);
        else tile.setAttribute('data-category', 'neutral');
        tile.setAttribute('aria-pressed', String(state.section === section.number));
        tile.setAttribute('data-explorer-section', section.number);
        var sectionLabel = /^section\s+\d+$/i.test(section.title) ? explorerSectionLabels[section.number] : section.title;
        tile.appendChild(el('strong', null, (sectionLabel || section.title)));
        tile.appendChild(el('span', null, 'Section ' + section.number + ' · ' + sectionNodes.length + (sectionNodes.length === 1 ? ' artifact' : ' artifacts')));
        var kindSummary = Object.keys(kinds).map(function (type) { return kinds[type] + ' ' + typeLabel(type); }).join(' · ');
        tile.appendChild(el('small', null, kindSummary));
        tile.title = sectionLabel + ': ' + sectionNodes.length + ' artifacts · ' + kindSummary;
        tile.addEventListener('click', function () {
          state.section = state.section === section.number ? '' : section.number;
          writeState(selectedId, false); render('[data-explorer-section="' + section.number + '"]');
        });
        tiles.appendChild(tile);
      });
      sectionBrowser.appendChild(tiles); topLine.appendChild(sectionBrowser);
      var mapHead = el('div', 'explorer-map-head');
      if (activeView) mapHead.classList.add('is-authored');
      mapHead.appendChild(el('h2', null, activeView ? activeView.title : state.viewId ? 'Unavailable authored view' : state.section ? (explorerSectionLabels[state.section] || 'Section ' + state.section) : 'Architecture map'));
      if (!activeView && !state.viewId) mapHead.appendChild(el('p', 'explorer-map-guidance', 'Select a node to inspect its summary and relationships. Use search or section filters to narrow the map.'));
      if (activeView) {
        var viewDetailLink = doc.createElement('a'); viewDetailLink.className = 'explorer-view-details'; viewDetailLink.href = explorerHash(activeView.id, state); viewDetailLink.textContent = 'View purpose, scope and source'; mapHead.appendChild(viewDetailLink);
        appendViewTrail(mapHead, activeView);
        var presentationNotes = {
          overview: 'Membership is authored by this view. The overview keeps a calm grid; relationships appear only in an explicitly selected perspective.',
          focus: 'Membership is authored by this view. Focus centers a selected member when it is visible; position does not imply a relationship.',
          columns: 'Membership is authored by this view. Columns group the same members by artifact kind; position is for browsing.',
        };
        var relationNote = state.relationLens === 'none' ? '' : ' The selected relationship perspective shows only published member-to-member tuples with their direction and provenance.';
        mapHead.appendChild(el('p', 'detail-note', activeView.viewProfile ? activeView.viewProfile.purpose : presentationNotes[state.presentation] + relationNote));
      }
      var expansion = doc.createElement('button'); expansion.type = 'button'; expansion.className = 'explorer-expand'; expansion.disabled = !selectedId || !!activeView || !!state.viewId; expansion.hidden = !selectedId || !!activeView || !!state.viewId; expansion.textContent = selectedId && state.expanded ? 'Show one hop' : state.anchor !== selectedId || state.anchorOverview ? 'Expand around selected artifact' : 'Expand neighborhood';
      expansion.addEventListener('click', function () { state.anchor = selectedId; state.anchorOverview = false; state.expanded = !state.expanded; writeState(selectedId, true); });
      mapHead.appendChild(expansion); center.appendChild(mapHead);
      var resetView = doc.createElement('button'); resetView.type = 'button'; resetView.className = 'explorer-expand explorer-reset'; resetView.textContent = 'Reset view';
      resetView.addEventListener('click', function () { state.q = ''; state.section = ''; state.statuses = explorerStatuses.slice(); state.types = explorerTypes.slice(); state.relationships = 'focused'; state.labels = 'focus'; state.family = 'all'; state.source = 'authored'; if (!activeView) state.layout = 'neighborhood'; state.expanded = false; state.anchor = ''; state.anchorOverview = false; selectedId = null; camera.initialized = false; writeState(null, false); render('.explorer-reset'); });
      var mapTools = el('div', 'explorer-map-tools'); center.appendChild(mapTools);
      var toolbar = el('div', 'explorer-toolbar');
      var addSelect = function (labelText, key, options, target) {
        var label = doc.createElement('label'); label.appendChild(doc.createTextNode(labelText));
        var select = doc.createElement('select'); select.setAttribute('aria-label', labelText);
        options.forEach(function (option) { var item = doc.createElement('option'); item.value = option[0]; item.textContent = option[1]; select.appendChild(item); });
        select.value = state[key];
        select.addEventListener('change', function () { state[key] = select.value; writeState(selectedId, false); render('[aria-label="' + labelText + '"]'); });
        label.appendChild(select); (target || toolbar).appendChild(label);
      };
      if (!activeView && !state.viewId) {
        addSelect('Relationships', 'relationships', [['focused','Focused'],['all','All'],['none','None']]);
      }
      if (!activeView) addSelect('Layout', 'layout', [['neighborhood','Neighborhood'],['grid','Grid']]);
      else {
        addSelect('Presentation', 'presentation', [['overview','Overview'],['focus','Focus (centers selection)'],['columns','Columns by kind']]);
        addSelect('Relationship perspective', 'relationLens', [['none','None'],['containment','Containment'],['connections','Connection endpoints']]);
      }
      if (!activeView && !state.viewId) {
        var displayOptions = doc.createElement('details'); displayOptions.className = 'explorer-display-options'; displayOptions.open = explorerDisplayOptionsOpen;
        var activeDisplayOptions = Number(state.labels !== 'focus') + Number(state.family !== 'all') + Number(state.source !== 'authored');
        displayOptions.appendChild(el('summary', null, 'Display options' + (activeDisplayOptions ? ' · ' + activeDisplayOptions + ' active' : '')));
        var displayOptionsBody = el('div', 'explorer-display-options-body'); displayOptions.appendChild(displayOptionsBody);
        addSelect('Labels', 'labels', [['focus','On focus'],['all','All'],['hidden','Hidden']], displayOptionsBody);
        addSelect('Relation family', 'family', [['all','All families'],['composition','Composition'],['runtime','Runtime'],['deployment','Deployment'],['reference','Reference']], displayOptionsBody);
        addSelect('Relationship source', 'source', [['authored','Authored only'],['all','All sources']], displayOptionsBody);
        displayOptions.addEventListener('toggle', function () { if (displayOptions.isConnected) explorerDisplayOptionsOpen = displayOptions.open; });
        toolbar.appendChild(displayOptions);
      }
      mapTools.appendChild(toolbar);
      var cameraToolbar = el('div', 'explorer-camera-controls');
      cameraToolbar.setAttribute('role', 'group');
      cameraToolbar.setAttribute('aria-label', 'Map navigation');
      var addCameraButton = function (label, text, action, iconPath) {
        var button = doc.createElement('button'); button.type = 'button';
        if (iconPath) {
          var icon = makeSvg('svg', { viewBox: '0 0 16 16', 'aria-hidden': 'true' });
          icon.appendChild(makeSvg('path', { d: iconPath })); button.appendChild(icon);
        } else button.textContent = text;
        button.setAttribute('aria-label', label); button.title = label; button.addEventListener('click', action);
        cameraToolbar.appendChild(button); return button;
      };
      addCameraButton('Zoom out', '−', function () { zoomCameraAt(1 / 1.25); });
      addCameraButton('Zoom in', '+', function () { zoomCameraAt(1.25); });
      addCameraButton('Fit visible graph', '', function () { fitVisibleCamera(); }, 'M6 2H2v4M10 2h4v4M14 10v4h-4M6 14H2v-4');
      var fitSelectionButton = addCameraButton('Fit selection', '', function () { fitSelectionCamera(); }, 'M8 1v3M8 12v3M1 8h3M12 8h3M4 4h8v8H4z');
      fitSelectionButton.disabled = !selectedId;
      addCameraButton('Reset camera', '', function () { resetCamera(); }, 'M3 6a5.5 5.5 0 1 1 0 5M3 2v4h4');
      zoomReadout = el('span', 'explorer-camera-zoom', '100%');
      zoomReadout.setAttribute('aria-label', 'Map zoom');
      cameraToolbar.appendChild(zoomReadout);
      var cameraHelp = el('span', 'explorer-camera-help', 'Arrow keys pan · +/− zoom · F fit · 0 reset');
      cameraHelp.id = 'explorer-camera-help';
      cameraToolbar.setAttribute('aria-describedby', cameraHelp.id);

      toolbar.appendChild(resetView);
      cameraToolbar.addEventListener('keydown', function (event) {
        if (event.altKey || event.ctrlKey || event.metaKey || (event.shiftKey && event.key !== '+' && event.key !== '=')) return;
        if (event.key === '+' || event.key === '=') { event.preventDefault(); zoomCameraAt(1.25); }
        else if (event.key === '-') { event.preventDefault(); zoomCameraAt(1 / 1.25); }
        else if (event.key === '0') { event.preventDefault(); resetCamera(); }
        else if (event.key.toLowerCase() === 'f') { event.preventDefault(); if (!fitSelectionButton.disabled) fitSelectionCamera(); else fitVisibleCamera(); }
        else if (/^Arrow(Up|Down|Left|Right)$/.test(event.key)) {
          event.preventDefault();
          var matrix = svg && svg.getScreenCTM();
          var step = 40 / (matrix && matrix.a ? matrix.a : 1);
          if (event.key === 'ArrowLeft') camera.x += step;
          else if (event.key === 'ArrowRight') camera.x -= step;
          else if (event.key === 'ArrowUp') camera.y += step;
          else camera.y -= step;
          applyCamera();
        }
      });
      mapTools.appendChild(cameraToolbar);
      canvas = el('div', 'explorer-canvas');
      svg = makeSvg('svg', { viewBox: '0 0 392 226', class: 'explorer-svg', role: 'group', 'aria-label': 'Architecture relationship graph. Drag the background to pan; use map navigation buttons or Control or Command plus wheel to zoom. Use arrow keys to move between visible artifacts, Enter to open details, and Escape to close details.' });
      var defs = makeSvg('defs'); var marker = makeSvg('marker', { id: 'explorer-arrow', viewBox: '0 0 10 10', refX: '9', refY: '5', markerWidth: '9', markerHeight: '9', markerUnits: 'userSpaceOnUse', orient: 'auto' });
      marker.appendChild(makeSvg('path', { d: 'M 0 0 L 10 5 L 0 10 z', fill: 'context-stroke' })); defs.appendChild(marker); svg.appendChild(defs);
      var currentSet = scopedGraph.currentSet;
      var sourceEdges = activeView || state.viewId ? [] : PUBLICATION_INDEX.edges;
      var scopedEdges = activeView || state.viewId ? [] : scopedGraph.scopedEdges;
      var scopedNeighbors = activeView || state.viewId ? new Map(filtered.map(function (node) { return [node.id, new Set()]; })) : scopedGraph.scopedNeighbors;
      if (activeView && state.relationLens !== 'none') {
        var viewMemberIds = new Set(memberNodes.map(function (node) { return node.id; }));
        var relationNames = state.relationLens === 'containment'
          ? ['part-of', 'contains']
          : ['source', 'destination', 'source.interface', 'destination.interface'];
        sourceEdges = PUBLICATION_INDEX.edges.filter(function (edge) {
          return relationNames.indexOf(edge.relation) >= 0 && viewMemberIds.has(edge.from) && viewMemberIds.has(edge.to);
        });
        scopedEdges = sourceEdges.filter(function (edge) { return currentSet.has(edge.from) && currentSet.has(edge.to); });
        scopedEdges.forEach(function (edge) {
          scopedNeighbors.get(edge.from).add(edge.to);
          scopedNeighbors.get(edge.to).add(edge.from);
        });
      }
      if (state.anchor && !PUBLICATION_INDEX.nodeById.has(state.anchor)) { state.anchor = ''; state.anchorOverview = false; }
      if (!activeView && !state.viewId && !state.anchor && selectedId && PUBLICATION_INDEX.nodeById.has(selectedId)) {
        state.anchor = selectedId; state.anchorOverview = false;
      }
      var seed = currentSet.get(state.anchor || selectedId);
      if (!seed && filtered.length) {
        seed = filtered.slice().sort(function (left, right) {
          var degreeDifference = scopedNeighbors.get(right.id).size - scopedNeighbors.get(left.id).size;
          return degreeDifference || left.id.localeCompare(right.id, 'en');
        })[0];
      }
      if (!activeView && !state.viewId && !state.anchor && seed && currentSet.has(seed.id)) {
        state.anchor = seed.id; state.anchorOverview = seed.id !== selectedId;
      }
      var neighborhoodKey = JSON.stringify([state.q, state.statuses, state.types, state.section, state.expanded, state.family, state.source, state.layout, state.anchor, state.anchorOverview]);
      var savedNeighborhood = !activeView && !state.viewId && explorerNeighborhood &&
        explorerNeighborhood.key === neighborhoodKey
        ? explorerNeighborhood : null;
      var neighborhoodFocus = seed && seed.id;
      var overviewInFilter = state.anchorOverview || (state.anchor && !currentSet.has(state.anchor));
      var visible = [];
      var visibleIds = new Set();
      var addVisible = function (node) { if (node && !visibleIds.has(node.id) && visible.length < 120) { visibleIds.add(node.id); visible.push(node); } };
      if (savedNeighborhood) {
        savedNeighborhood.ids.forEach(function (id) { addVisible(currentSet.get(id)); });
        selectedRouteRevealPending = false;
      } else if (activeView) {
        filtered.slice(0, 120).forEach(addVisible);
      } else if (state.viewId) {
        // Keep unavailable scopes empty rather than silently broadening to the metadata map.
      } else if (seed && currentSet.has(seed.id)) {
        addVisible(seed);
        if (overviewInFilter) {
          var overviewNeighbors = Array.from(scopedNeighbors.get(seed.id)).sort(function (left, right) {
            var degreeDifference = scopedNeighbors.get(right).size - scopedNeighbors.get(left).size;
            return degreeDifference || left.localeCompare(right, 'en');
          });
          overviewNeighbors.slice(0, 7).forEach(function (id) { addVisible(currentSet.get(id)); });
        } else {
          var frontier = [seed.id]; var steps = state.expanded ? 2 : 1;
          for (var depth = 0; depth < steps; depth += 1) {
            var nextFrontier = [];
            frontier.forEach(function (id) {
              var neighbors = Array.from(scopedNeighbors.get(id) || []).sort(function (left, right) {
                var degreeDifference = scopedNeighbors.get(right).size - scopedNeighbors.get(left).size;
                return degreeDifference || left.localeCompare(right, 'en');
              });
              neighbors.forEach(function (neighbor) {
                if (!visibleIds.has(neighbor) && visible.length < 120) { addVisible(currentSet.get(neighbor)); nextFrontier.push(neighbor); }
              });
            });
            frontier = nextFrontier;
          }
        }
      } else if (!seed) {
        filtered.slice(0, 120).forEach(addVisible);
      }
      if (!activeView && !state.viewId && !savedNeighborhood) {
        explorerNeighborhood = { key: neighborhoodKey, seed: seed && seed.id, focus: neighborhoodFocus, ids: visible.map(function (node) { return node.id; }) };
      }
      var mapKey = activeView ? JSON.stringify([activeView.id, state.presentation, state.relationLens, state.q, state.statuses, state.types, state.section]) : neighborhoodKey;
      var preserveMap = Boolean(explorerRenderedMap && explorerRenderedMap.key === mapKey &&
        (!selectedId || visibleIds.has(selectedId)) && (!activeView || state.presentation !== 'focus'));
      if (preserveMap) selectedRouteRevealPending = false;
      if (explorerRenderedMap && !activeView && !state.viewId &&
        (explorerRenderedMap.anchor !== state.anchor || (!selectedId && explorerRenderedMap.key !== mapKey))) {
        camera.initialized = false; camera.basis = null;
      }
      explorerRenderedMap = { key: mapKey, selectedId: selectedId, anchor: state.anchor };
      fitSelectionButton.disabled = !selectedId || !visibleIds.has(selectedId);
      var controlScopedEdges = activeView ? scopedEdges : scopedEdges.filter(function (edge) {
        return (state.family === 'all' || edgeKind(edge) === state.family) &&
          (state.source !== 'authored' || edge.authored);
      });
      var candidateEdges = controlScopedEdges.filter(function (edge) { return visibleIds.has(edge.from) && visibleIds.has(edge.to); });
      var visibleEdges = candidateEdges.slice(0, 300);
      var nodeGeometry = { width: 184, halfWidth: 92, titleInset: 12, titleWidth: 160, titleFontSize: nodeTitleFontPixels, titleLineHeight: 21, typeLineHeight: 17, statusLineHeight: 18, verticalPadding: 20, minimumHeight: 86 };
      var titleMeasureCanvas = doc.createElement('canvas');
      var titleMeasureContext = titleMeasureCanvas.getContext && titleMeasureCanvas.getContext('2d');
      if (titleMeasureContext) titleMeasureContext.font = '600 ' + nodeGeometry.titleFontSize + 'px ' + getComputedStyle(doc.documentElement).getPropertyValue('--sans');
      var measuredTitleWidth = function (text) {
        return titleMeasureContext ? titleMeasureContext.measureText(text).width : Array.from(text).length * nodeGeometry.titleFontSize;
      };
      var fitTitlePrefix = function (text, suffix) {
        var characters = Array.from(text); var low = 0; var high = characters.length;
        while (low < high) {
          var middle = Math.ceil((low + high) / 2);
          if (measuredTitleWidth(characters.slice(0, middle).join('') + suffix) <= nodeGeometry.titleWidth) low = middle;
          else high = middle - 1;
        }
        return { prefix: characters.slice(0, low).join(''), remainder: characters.slice(low).join('') };
      };
      var wrapNodeTitle = function (title) {
        var words = String(title || '').trim().split(/\s+/).filter(Boolean); var lines = []; var line = ''; var wordIndex = 0;
        while (wordIndex < words.length && lines.length < 3) {
          var word = words[wordIndex]; var candidate = line ? line + ' ' + word : word;
          if (measuredTitleWidth(candidate) <= nodeGeometry.titleWidth) { line = candidate; wordIndex += 1; continue; }
          if (line) { lines.push(line); line = ''; continue; }
          var fitted = fitTitlePrefix(word, '');
          if (!fitted.prefix) fitted = { prefix: Array.from(word)[0] || '', remainder: Array.from(word).slice(1).join('') };
          line = fitted.prefix; words[wordIndex] = fitted.remainder; if (!fitted.remainder) wordIndex += 1;
          if (wordIndex < words.length || fitted.remainder) { lines.push(line); line = ''; }
        }
        if (line) lines.push(line);
        if (wordIndex < words.length) {
          var lastIndex = lines.length - 1; var trimmed = fitTitlePrefix(lines[lastIndex], '…').prefix;
          lines[lastIndex] = trimmed + '…';
        }
        return lines.length ? lines.slice(0, 3) : [''];
      };
      var nodeContent = new Map(); var maxNodeHeight = nodeGeometry.minimumHeight;
      visible.forEach(function (node) {
        var kindWords = typeLabel(node.type).split(/\s+/); var kindLines = []; var kindLine = '';
        kindWords.forEach(function (word) {
          if (kindLine && (kindLine + ' ' + word).length > 14) { kindLines.push(kindLine); kindLine = word; }
          else kindLine = kindLine ? kindLine + ' ' + word : word;
        });
        if (kindLine) kindLines.push(kindLine);
        kindLines = kindLines.slice(0, 2);
        var titleLines = wrapNodeTitle(node.title);
        var stackHeight = titleLines.length * nodeGeometry.titleLineHeight + kindLines.length * nodeGeometry.typeLineHeight + nodeGeometry.statusLineHeight;
        var height = Math.max(nodeGeometry.minimumHeight, stackHeight + nodeGeometry.verticalPadding);
        nodeContent.set(node.id, { titleLines: titleLines, kindLines: kindLines, height: height, stackHeight: stackHeight });
        maxNodeHeight = Math.max(maxNodeHeight, height);
      });
      var cols = Math.max(1, Math.min(5, Math.ceil(Math.sqrt(visible.length))));
      var rows = Math.ceil(visible.length / cols);
      var graphWidth = 1120;
      var xGap = cols > 1 ? Math.min(250, (graphWidth - 210) / (cols - 1)) : 156;
      var rowGap = maxNodeHeight + 24;
      var xStart = (graphWidth - (cols - 1) * xGap) / 2;
      var graphHeight = Math.max(340, rows * rowGap + 110);
      var yStart = (graphHeight - (rows - 1) * rowGap) / 2;
      var positions = {};
      var effectiveLayout = activeView ? 'grid' : state.layout;
      if (activeView && state.presentation === 'columns') {
        var columnGroups = new Map();
        visible.forEach(function (node) {
          if (!columnGroups.has(node.type)) columnGroups.set(node.type, []);
          columnGroups.get(node.type).push(node);
        });
        var columnTypes = Array.from(columnGroups.keys()).sort(function (left, right) {
          return explorerTypes.indexOf(left) - explorerTypes.indexOf(right) || left.localeCompare(right, 'en');
        });
        var columnGap = 230;
        graphWidth = Math.max(1120, (columnTypes.length + 1) * columnGap);
        graphHeight = Math.max(340, Math.max.apply(null, [1].concat(columnTypes.map(function (type) { return columnGroups.get(type).length; }))) * rowGap + 110);
        columnTypes.forEach(function (type, columnIndex) {
          var group = columnGroups.get(type);
          var groupYStart = (graphHeight - (group.length - 1) * rowGap) / 2;
          group.forEach(function (node, rowIndex) {
            positions[node.id] = { x: columnGap * (columnIndex + 1), y: groupYStart + rowIndex * rowGap };
          });
        });
      } else if (activeView && state.presentation === 'focus' && visible.some(function (node) { return node.id === selectedId; })) {
        var centerColumn = Math.floor((cols - 1) / 2);
        var centerRow = Math.floor((rows - 1) / 2);
        var focusSlots = visible.map(function (_node, index) {
          var column = index % cols; var row = Math.floor(index / cols);
          return { index: index, x: xStart + column * xGap, y: yStart + row * rowGap, distance: Math.abs(column - centerColumn) + Math.abs(row - centerRow) };
        }).sort(function (left, right) { return left.distance - right.distance || left.y - right.y || left.x - right.x; });
        var focusedNode = visible.find(function (node) { return node.id === selectedId; });
        positions[focusedNode.id] = { x: focusSlots[0].x, y: focusSlots[0].y };
        var otherNodes = visible.filter(function (node) { return node.id !== selectedId; });
        otherNodes.forEach(function (node, index) { positions[node.id] = { x: focusSlots[index + 1].x, y: focusSlots[index + 1].y }; });
      } else if (effectiveLayout === 'grid') {
        visible.forEach(function (node, index) { positions[node.id] = { x: xStart + (index % cols) * xGap, y: yStart + Math.floor(index / cols) * rowGap }; });
      } else {
        var centerId = seed && visibleIds.has(seed.id) ? seed.id : visible[0] && visible[0].id;
        var distances = new Map([[centerId, 0]]); var queue = centerId ? [centerId] : [];
        var authoredDirections = new Map();
        scopedEdges.forEach(function (edge) {
          if (!edge.authored || (edge.from !== centerId && edge.to !== centerId)) return;
          var neighbor = edge.from === centerId ? edge.to : edge.from;
          var direction = edge.from === centerId ? 1 : -1;
          authoredDirections.set(neighbor, authoredDirections.has(neighbor) && authoredDirections.get(neighbor) !== direction ? 0 : direction);
        });
        while (queue.length) {
          var current = queue.shift();
          Array.from(scopedNeighbors.get(current) || []).sort().forEach(function (neighbor) {
            if (visibleIds.has(neighbor) && !distances.has(neighbor)) { distances.set(neighbor, distances.get(current) + 1); queue.push(neighbor); }
          });
        }
        var buckets = new Map();
        visible.forEach(function (node) {
          if (node.id === centerId) return;
          var distance = distances.get(node.id) || 1;
          var authoredDirection = authoredDirections.get(node.id);
          var side = authoredDirection === -1 ? -1 : authoredDirection === 1 ? 1 : (node.id < centerId ? -1 : 1);
          var key = side * Math.min(distance, 3);
          if (!buckets.has(key)) buckets.set(key, []);
          buckets.get(key).push(node);
        });
        var maxRows = 1;
        buckets.forEach(function (bucket) { maxRows = Math.max(maxRows, bucket.length); });
        var maxTier = Array.from(buckets.keys()).reduce(function (maximum, key) { return Math.max(maximum, Math.abs(key)); }, 1);
        graphWidth = Math.max(1120, maxTier * 440 + 240);
        graphHeight = Math.max(340, maxRows * rowGap + 110);
        Array.from(buckets.keys()).sort(function (a,b) { return a-b; }).forEach(function (key) {
          var bucket = buckets.get(key).sort(function (a,b) { return a.id.localeCompare(b.id, 'en'); });
          bucket.forEach(function (node, index) { positions[node.id] = { x: graphWidth / 2 + key * 220, y: graphHeight / 2 + (index - (bucket.length - 1) / 2) * rowGap }; });
        });
        if (centerId) positions[centerId] = { x: graphWidth / 2, y: graphHeight / 2 };
      }
      var compactSelectedNeighborhood = effectiveLayout === 'neighborhood' && neighborhoodFocus && visible.length <= 9 && positions[neighborhoodFocus];
      if (compactSelectedNeighborhood) {
        var compactSideGap = 300; var compactRowGap = maxNodeHeight + 24;
        graphHeight = Math.max(280, compactRowGap * 2 + maxNodeHeight + 32);
        var perimeter = [
          { x: -1, y: -1 }, { x: 0, y: -1 }, { x: 1, y: -1 }, { x: 1, y: 0 },
          { x: 1, y: 1 }, { x: 0, y: 1 }, { x: -1, y: 1 }, { x: -1, y: 0 },
        ];
        var compactPositions = {}; var occupiedSlots = new Set();
        var placeCompactNeighbor = function (node, preferredSlots) {
          var slot = preferredSlots.find(function (index) { return !occupiedSlots.has(index); });
          if (slot === undefined) return;
          occupiedSlots.add(slot);
          compactPositions[node.id] = {
            x: graphWidth / 2 + perimeter[slot].x * compactSideGap,
            y: graphHeight / 2 + perimeter[slot].y * compactRowGap,
          };
        };
        var outgoingSlots = [3, 2, 4, 1, 5, 0, 6, 7];
        var incomingSlots = [7, 0, 6, 1, 5, 2, 4, 3];
        visible.forEach(function (node) {
          if (node.id === neighborhoodFocus) return;
          var direction = authoredDirections.get(node.id);
          if (direction === 1) placeCompactNeighbor(node, outgoingSlots);
          else if (direction === -1) placeCompactNeighbor(node, incomingSlots);
        });
        visible.forEach(function (node) {
          if (node.id !== neighborhoodFocus && !compactPositions[node.id])
            placeCompactNeighbor(node, [0, 1, 2, 3, 4, 5, 6, 7]);
        });
        compactPositions[neighborhoodFocus] = { x: graphWidth / 2, y: graphHeight / 2 };
        positions = compactPositions;
      }
      if (activeView && state.presentation === 'columns') {
        columnTypes.forEach(function (type, columnIndex) {
          svg.appendChild(makeSvg('text', {
            x: 230 * (columnIndex + 1), y: 34,
            class: 'explorer-column-heading', 'text-anchor': 'middle', 'aria-hidden': 'true',
          }, typeLabel(type)));
        });
      }
      var nodeById = PUBLICATION_INDEX.nodeById;
      var edgeGroups = new Map();
      visibleEdges.forEach(function (edge, index) {
        var pair = [edge.from, edge.to].sort(); var key = pair[0] + '\u0000' + pair[1];
        if (!edgeGroups.has(key)) edgeGroups.set(key, []);
        edgeGroups.get(key).push(index);
      });
      var edgeLanes = new Map();
      edgeGroups.forEach(function (indices) {
        indices.forEach(function (index, laneIndex) {
          edgeLanes.set(index, (laneIndex - (indices.length - 1) / 2) * 24);
        });
      });
      var rayPoint = function (origin, toward, clearance, halfHeight) {
        var dx = toward.x - origin.x; var dy = toward.y - origin.y;
        var scaleX = Math.abs(dx) < 0.001 ? Infinity : (nodeGeometry.halfWidth + clearance) / Math.abs(dx);
        var scaleY = Math.abs(dy) < 0.001 ? Infinity : (halfHeight + clearance) / Math.abs(dy);
        var scale = Math.min(scaleX, scaleY);
        return { x: origin.x + dx * scale, y: origin.y + dy * scale };
      };
      var nodeBoxes = visible.map(function (node) {
        var point = positions[node.id];
        var height = nodeContent.get(node.id).height;
        return { id: node.id, left: point.x - nodeGeometry.halfWidth, right: point.x + nodeGeometry.halfWidth, top: point.y - height / 2, bottom: point.y + height / 2 };
      });
      var collisionCellSize = 128;
      var nodeCollisionCells = new Map(); var labelCollisionCells = new Map();
      var addCollisionBox = function (grid, box) {
        for (var cellX = Math.floor(box.left / collisionCellSize); cellX <= Math.floor(box.right / collisionCellSize); cellX += 1) {
          for (var cellY = Math.floor(box.top / collisionCellSize); cellY <= Math.floor(box.bottom / collisionCellSize); cellY += 1) {
            var key = cellX + ':' + cellY;
            if (!grid.has(key)) grid.set(key, []);
            grid.get(key).push(box);
          }
        }
      };
      var hasCollision = function (grid, box, padding) {
        for (var cellX = Math.floor((box.left - padding) / collisionCellSize); cellX <= Math.floor((box.right + padding) / collisionCellSize); cellX += 1) {
          for (var cellY = Math.floor((box.top - padding) / collisionCellSize); cellY <= Math.floor((box.bottom + padding) / collisionCellSize); cellY += 1) {
            var items = grid.get(cellX + ':' + cellY) || [];
            for (var item = 0; item < items.length; item += 1) {
              var other = items[item];
              if (box.right > other.left - padding && box.left < other.right + padding && box.bottom > other.top - padding && box.top < other.bottom + padding) return true;
            }
          }
        }
        return false;
      };
      nodeBoxes.forEach(function (box) { addCollisionBox(nodeCollisionCells, box); });
      var compactRoutePadding = 8;
      var segmentHitsBox = function (start, end, box) {
        var left = box.left - compactRoutePadding; var right = box.right + compactRoutePadding;
        var top = box.top - compactRoutePadding; var bottom = box.bottom + compactRoutePadding;
        var dx = end.x - start.x; var dy = end.y - start.y; var low = 0; var high = 1;
        var clip = function (p, q) {
          if (Math.abs(p) < 0.001) return q >= 0;
          var ratio = q / p;
          if (p < 0) { if (ratio > high) return false; low = Math.max(low, ratio); }
          else { if (ratio < low) return false; high = Math.min(high, ratio); }
          return true;
        };
        return clip(-dx, start.x - left) && clip(dx, right - start.x) && clip(-dy, start.y - top) && clip(dy, bottom - start.y) && low <= high;
      };
      var compactRouteClear = function (points, fromId, toId) {
        for (var pointIndex = 1; pointIndex < points.length; pointIndex += 1) {
          for (var boxIndex = 0; boxIndex < nodeBoxes.length; boxIndex += 1) {
            var box = nodeBoxes[boxIndex];
            if (box.id === fromId || box.id === toId) continue;
            if (segmentHitsBox(points[pointIndex - 1], points[pointIndex], box)) return false;
          }
        }
        return true;
      };
      var compactRouteLength = function (points) {
        var length = 0;
        for (var pointIndex = 1; pointIndex < points.length; pointIndex += 1) {
          length += Math.hypot(points[pointIndex].x - points[pointIndex - 1].x, points[pointIndex].y - points[pointIndex - 1].y);
        }
        return length;
      };
      var compactPathSamples = function (start, firstControl, secondControl, end, cubic, routedPoints) {
        if (routedPoints) return routedPoints;
        var points = [start];
        for (var step = 1; step <= 48; step += 1) {
          var t = step / 48; var inverse = 1 - t;
          points.push(cubic
            ? { x: inverse * inverse * inverse * start.x + 3 * inverse * inverse * t * firstControl.x + 3 * inverse * t * t * secondControl.x + t * t * t * end.x,
              y: inverse * inverse * inverse * start.y + 3 * inverse * inverse * t * firstControl.y + 3 * inverse * t * t * secondControl.y + t * t * t * end.y }
            : { x: inverse * inverse * start.x + 2 * inverse * t * firstControl.x + t * t * end.x,
              y: inverse * inverse * start.y + 2 * inverse * t * firstControl.y + t * t * end.y });
        }
        return points;
      };
      var compactPointAtLength = function (points, target) {
        var traversed = 0;
        for (var pointIndex = 1; pointIndex < points.length; pointIndex += 1) {
          var start = points[pointIndex - 1]; var end = points[pointIndex];
          var length = Math.hypot(end.x - start.x, end.y - start.y);
          if (traversed + length >= target) {
            var ratio = length ? (target - traversed) / length : 0;
            return { x: start.x + (end.x - start.x) * ratio, y: start.y + (end.y - start.y) * ratio };
          }
          traversed += length;
        }
        return points[points.length - 1];
      };
      var compactClosestPoint = function (points, target) {
        var closest = points[0]; var closestDistance = Infinity;
        for (var pointIndex = 1; pointIndex < points.length; pointIndex += 1) {
          var start = points[pointIndex - 1]; var end = points[pointIndex];
          var dx = end.x - start.x; var dy = end.y - start.y;
          var ratio = Math.max(0, Math.min(1, ((target.x - start.x) * dx + (target.y - start.y) * dy) / Math.max(0.001, dx * dx + dy * dy)));
          var point = { x: start.x + dx * ratio, y: start.y + dy * ratio };
          var distance = Math.hypot(target.x - point.x, target.y - point.y);
          if (distance < closestDistance) { closest = point; closestDistance = distance; }
        }
        return closest;
      };
      var compactBezierHitsNode = function (start, firstControl, secondControl, end, fromId, toId) {
        var previous = start;
        for (var step = 1; step <= 24; step += 1) {
          var t = step / 24; var inverse = 1 - t;
          var current = {
            x: inverse * inverse * inverse * start.x + 3 * inverse * inverse * t * firstControl.x + 3 * inverse * t * t * secondControl.x + t * t * t * end.x,
            y: inverse * inverse * inverse * start.y + 3 * inverse * inverse * t * firstControl.y + 3 * inverse * t * t * secondControl.y + t * t * t * end.y,
          };
          if (!compactRouteClear([previous, current], fromId, toId)) return true;
          previous = current;
        }
        return false;
      };
      var compactDetour = function (start, end, direction, horizontal, fromId, toId, lane) {
        var stubLength = 24; var startStub = horizontal ? { x: start.x + direction * stubLength, y: start.y } : { x: start.x, y: start.y + direction * stubLength };
        var endStub = horizontal ? { x: end.x - direction * stubLength, y: end.y } : { x: end.x, y: end.y - direction * stubLength };
        var low = Infinity; var high = -Infinity; var channelValues = [horizontal ? (start.y + end.y) / 2 : (start.x + end.x) / 2];
        nodeBoxes.forEach(function (box) {
          if (horizontal) {
            low = Math.min(low, box.top); high = Math.max(high, box.bottom);
            channelValues.push(box.top - compactRoutePadding - 1, box.bottom + compactRoutePadding + 1);
          } else {
            low = Math.min(low, box.left); high = Math.max(high, box.right);
            channelValues.push(box.left - compactRoutePadding - 1, box.right + compactRoutePadding + 1);
          }
        });
        var minimumChannel = compactRoutePadding; var maximumChannel = horizontal ? graphHeight - compactRoutePadding : graphWidth - compactRoutePadding;
        channelValues = channelValues.map(function (channel) { return channel + lane; });
        var candidates = Array.from(new Set(channelValues.filter(function (channel) { return channel >= minimumChannel && channel <= maximumChannel; }))).map(function (channel, order) {
          var points = horizontal
            ? [start, startStub, { x: startStub.x, y: channel }, { x: endStub.x, y: channel }, endStub, end]
            : [start, startStub, { x: channel, y: startStub.y }, { x: channel, y: endStub.y }, endStub, end];
          var insideView = points.every(function (point) { return point.x >= 0 && point.x <= graphWidth && point.y >= 0 && point.y <= graphHeight; });
          return { points: points, length: compactRouteLength(points), order: order, insideView: insideView };
        }).sort(function (left, right) { return left.length - right.length || left.order - right.order; });
        for (var candidate = 0; candidate < candidates.length; candidate += 1) {
          if (candidates[candidate].insideView && compactRouteClear(candidates[candidate].points, fromId, toId)) return candidates[candidate].points;
        }
        return null;
      };
      var placeLabel = function (edge, start, control, end, curveMidpoint, pathPoints) {
        var half = function (point, toward) { return { x: (point.x + toward.x) / 2, y: (point.y + toward.y) / 2 }; };
        var midpoint = curveMidpoint || half(half(start, control), half(control, end));
        var width = Math.max(40, String(edge.relation).length * 7.4 + 10); var height = 24;
        var chosen = null;
        var chosenOnPath = false;
        if (compactSelectedNeighborhood && pathPoints && pathPoints.length > 1) {
          var routeLength = compactRouteLength(pathPoints);
          var offsets = [0];
          for (var distance = 24; distance < routeLength / 2 && offsets.length < 24; distance += 24) offsets.push(-distance, distance);
          for (var anchorIndex = 0; anchorIndex < offsets.length && !chosen; anchorIndex += 1) {
            var anchorDistance = routeLength / 2 + offsets[anchorIndex];
            var anchor = compactPointAtLength(pathPoints, anchorDistance);
            if (anchor.x < width / 2 + 5 || anchor.x > graphWidth - width / 2 - 5 || anchor.y < height / 2 + 5 || anchor.y > graphHeight - height / 2 - 5) continue;
            var anchorBox = { left: anchor.x - width / 2, right: anchor.x + width / 2, top: anchor.y - height / 2, bottom: anchor.y + height / 2 };
            if (!hasCollision(nodeCollisionCells, anchorBox, 4) && !hasCollision(labelCollisionCells, anchorBox, 4)) {
              chosen = { x: anchor.x, y: anchor.y, box: anchorBox };
              chosenOnPath = true;
            }
          }
          if (!chosen) {
            var nearby = []; var nearbySteps = Math.min(24, Math.max(1, Math.ceil(routeLength / 24)));
            for (var nearbyIndex = 0; nearbyIndex <= nearbySteps; nearbyIndex += 1) {
              var along = routeLength * nearbyIndex / nearbySteps;
              var point = compactPointAtLength(pathPoints, along);
              var before = compactPointAtLength(pathPoints, Math.max(0, along - 3));
              var after = compactPointAtLength(pathPoints, Math.min(routeLength, along + 3));
              var tangentX = after.x - before.x; var tangentY = after.y - before.y;
              var tangentLength = Math.max(0.001, Math.hypot(tangentX, tangentY));
              var normalX = -tangentY / tangentLength; var normalY = tangentX / tangentLength;
              var normalOffsets = Math.abs(tangentX) >= Math.abs(tangentY)
                ? [[0, -1], [0, 1], [-1, 0], [1, 0]]
                : [[-1, 0], [1, 0], [0, -1], [0, 1]];
              normalOffsets.forEach(function (normal) {
                [height / 2 + 8, height / 2 + 20].forEach(function (distanceFromPath) {
                  nearby.push({ x: point.x + normalX * distanceFromPath * normal[0], y: point.y + normalY * distanceFromPath * normal[1], along: along, offset: distanceFromPath });
                });
              });
            }
            nearby.sort(function (left, right) {
              return (Math.abs(left.along - routeLength / 2) + left.offset * 2) - (Math.abs(right.along - routeLength / 2) + right.offset * 2);
            });
            for (var nearbyCandidate = 0; nearbyCandidate < nearby.length && !chosen; nearbyCandidate += 1) {
              var candidatePoint = nearby[nearbyCandidate];
              if (candidatePoint.x < width / 2 + 5 || candidatePoint.x > graphWidth - width / 2 - 5 || candidatePoint.y < height / 2 + 5 || candidatePoint.y > graphHeight - height / 2 - 5) continue;
              var candidateBox = { left: candidatePoint.x - width / 2, right: candidatePoint.x + width / 2, top: candidatePoint.y - height / 2, bottom: candidatePoint.y + height / 2 };
              if (!hasCollision(nodeCollisionCells, candidateBox, 4) && !hasCollision(labelCollisionCells, candidateBox, 4)) chosen = { x: candidatePoint.x, y: candidatePoint.y, box: candidateBox };
            }
          }
        }
        var labelOffsets = [];
        if (compactSelectedNeighborhood && !chosen) labelOffsets.push([0, 0]);
        // Keep large-layout placement bounded to twelve rings; compact layouts can use their wider side margins.
        var maxLabelRadius = compactSelectedNeighborhood ? Math.ceil(graphWidth / 48) * 24 : 288;
        for (var radius = 24; radius <= maxLabelRadius; radius += 24) {
          labelOffsets.push([0, -radius], [radius, -radius], [radius, 0], [radius, radius], [0, radius], [-radius, radius], [-radius, 0], [-radius, -radius]);
        }
        var tryLabelOffset = function (offset) {
          var x = midpoint.x + offset[0];
          var y = midpoint.y + offset[1];
          if (x < width / 2 + 5 || x > graphWidth - width / 2 - 5 || y < height / 2 + 5 || y > graphHeight - height / 2 - 5) return;
          var box = { left: x - width / 2, right: x + width / 2, top: y - height / 2, bottom: y + height / 2 };
          var hitsNode = hasCollision(nodeCollisionCells, box, 4);
          var hitsLabel = hasCollision(labelCollisionCells, box, 4);
          if (!hitsNode && !hitsLabel) chosen = { x: x, y: y, box: box };
        };
        for (var candidate = 0; candidate < labelOffsets.length && !chosen; candidate += 1) {
          tryLabelOffset(labelOffsets[candidate]);
        }
        if (!chosen && compactSelectedNeighborhood) {
          var gridOffsets = [];
          for (var gridY = Math.ceil((height / 2 + 5) / 24) * 24; gridY <= graphHeight - height / 2 - 5; gridY += 24) {
            for (var gridX = Math.ceil((width / 2 + 5) / 24) * 24; gridX <= graphWidth - width / 2 - 5; gridX += 24) {
              gridOffsets.push([gridX - midpoint.x, gridY - midpoint.y]);
            }
          }
          gridOffsets.sort(function (left, right) {
            return (left[0] * left[0] + left[1] * left[1]) - (right[0] * right[0] + right[1] * right[1]);
          });
          for (var gridCandidate = 0; gridCandidate < gridOffsets.length && !chosen; gridCandidate += 1) {
            tryLabelOffset(gridOffsets[gridCandidate]);
          }
        }
        if (!chosen) chosen = { x: midpoint.x, y: midpoint.y - 100, box: { left: midpoint.x - width / 2, right: midpoint.x + width / 2, top: midpoint.y - 110, bottom: midpoint.y - 90 } };
        addCollisionBox(labelCollisionCells, chosen.box);
        if (chosenOnPath) {
          var inlineLabel = makeSvg('text', Object.assign({ x: chosen.x, y: chosen.y, class: 'explorer-edge-label', 'aria-hidden': 'true', 'text-anchor': 'middle', 'dominant-baseline': 'middle' }, { 'data-from': edge.from, 'data-to': edge.to, 'data-relation': edge.relation }), edge.relation);
          return { leader: null, origin: null, label: inlineLabel };
        }
        var locatorStart = pathPoints && pathPoints.length > 1 ? compactClosestPoint(pathPoints, chosen) : midpoint;
        var labelDx = locatorStart.x - chosen.x; var labelDy = locatorStart.y - chosen.y;
        var labelScale = Math.min((width / 2 + 2) / Math.max(0.001, Math.abs(labelDx)), (height / 2 + 2) / Math.max(0.001, Math.abs(labelDy)));
        var leaderEnd = { x: chosen.x + labelDx * labelScale, y: chosen.y + labelDy * labelScale };
        var edgeKey = { 'data-from': edge.from, 'data-to': edge.to, 'data-relation': edge.relation };
        var leader = makeSvg('path', Object.assign({ d: 'M ' + locatorStart.x + ' ' + locatorStart.y + ' L ' + leaderEnd.x + ' ' + leaderEnd.y, class: 'explorer-edge-label-leader', 'aria-hidden': 'true' }, edgeKey));
        var origin = makeSvg('circle', Object.assign({ cx: locatorStart.x, cy: locatorStart.y, r: 3, class: 'explorer-edge-label-origin', 'aria-hidden': 'true' }, edgeKey));
        var label = makeSvg('text', Object.assign({ x: chosen.x, y: chosen.y, class: 'explorer-edge-label', 'aria-hidden': 'true', 'text-anchor': 'middle', 'dominant-baseline': 'middle' }, edgeKey), edge.relation);
        return { leader: leader, origin: origin, label: label };
      };
      var edgeLabelLeaders = []; var edgeLabelOrigins = []; var edgeLabels = [];
      visibleEdges.forEach(function (edge, index) {
        var from = positions[edge.from]; var to = positions[edge.to];
        if (!from || !to) return;
        var canonicalFrom = edge.from < edge.to ? from : to; var canonicalTo = edge.from < edge.to ? to : from;
        var pairDx = canonicalTo.x - canonicalFrom.x; var pairDy = canonicalTo.y - canonicalFrom.y;
        var pairLength = Math.max(1, Math.sqrt(pairDx * pairDx + pairDy * pairDy));
        var lane = edgeLanes.get(index) || 0;
        var control = { x: (from.x + to.x) / 2 - pairDy / pairLength * lane, y: (from.y + to.y) / 2 + pairDx / pairLength * lane };
        var start; var end; var pathData; var labelMidpoint; var routedPoints; var pathPoints;
        if (effectiveLayout === 'neighborhood' && Math.abs(from.x - to.x) > 1) {
          var direction = to.x > from.x ? 1 : -1;
          var portOffset = Math.max(-22, Math.min(22, lane));
          start = { x: from.x + direction * (nodeGeometry.halfWidth + 1), y: from.y + portOffset };
          end = { x: to.x - direction * (nodeGeometry.halfWidth + 9), y: to.y + portOffset };
          var channelX = (start.x + end.x) / 2;
          var firstControl = { x: channelX, y: start.y };
          var secondControl = { x: channelX, y: end.y };
          pathData = 'M ' + start.x + ' ' + start.y + ' C ' + firstControl.x + ' ' + firstControl.y + ' ' + secondControl.x + ' ' + secondControl.y + ' ' + end.x + ' ' + end.y;
          labelMidpoint = { x: (start.x + 3 * firstControl.x + 3 * secondControl.x + end.x) / 8, y: (start.y + 3 * firstControl.y + 3 * secondControl.y + end.y) / 8 };
          if (compactSelectedNeighborhood) pathPoints = compactPathSamples(start, firstControl, secondControl, end, true, null);
          if (compactSelectedNeighborhood && compactBezierHitsNode(start, firstControl, secondControl, end, edge.from, edge.to)) {
            routedPoints = compactDetour(start, end, direction, true, edge.from, edge.to, lane);
          }
        } else {
          start = rayPoint(from, control, 1, nodeContent.get(edge.from).height / 2); end = rayPoint(to, control, 9, nodeContent.get(edge.to).height / 2);
          pathData = 'M ' + start.x + ' ' + start.y + ' Q ' + control.x + ' ' + control.y + ' ' + end.x + ' ' + end.y;
          if (compactSelectedNeighborhood) pathPoints = compactPathSamples(start, control, null, end, false, null);
          if (compactSelectedNeighborhood) {
            var previousCurvePoint = start; var curveCollision = false;
            for (var curveStep = 1; curveStep <= 24 && !curveCollision; curveStep += 1) {
              var curveT = curveStep / 24; var inverseCurveT = 1 - curveT;
              var curvePoint = { x: inverseCurveT * inverseCurveT * start.x + 2 * inverseCurveT * curveT * control.x + curveT * curveT * end.x, y: inverseCurveT * inverseCurveT * start.y + 2 * inverseCurveT * curveT * control.y + curveT * curveT * end.y };
              curveCollision = !compactRouteClear([previousCurvePoint, curvePoint], edge.from, edge.to); previousCurvePoint = curvePoint;
            }
            if (curveCollision) routedPoints = compactDetour(start, end, to.y >= from.y ? 1 : -1, false, edge.from, edge.to, lane);
          }
        }
        if (routedPoints) {
          pathPoints = routedPoints;
          pathData = routedPoints.map(function (point, pointIndex) { return (pointIndex === 0 ? 'M ' : 'L ') + point.x + ' ' + point.y; }).join(' ');
          var routeHalfLength = compactRouteLength(routedPoints) / 2; var traversed = 0;
          for (var routeIndex = 1; routeIndex < routedPoints.length; routeIndex += 1) {
            var routeStart = routedPoints[routeIndex - 1]; var routeEnd = routedPoints[routeIndex];
            var segmentLength = Math.hypot(routeEnd.x - routeStart.x, routeEnd.y - routeStart.y);
            if (traversed + segmentLength >= routeHalfLength) {
              var segmentT = segmentLength ? (routeHalfLength - traversed) / segmentLength : 0;
              labelMidpoint = { x: routeStart.x + (routeEnd.x - routeStart.x) * segmentT, y: routeStart.y + (routeEnd.y - routeStart.y) * segmentT };
              break;
            }
            traversed += segmentLength;
          }
        }
        var path = makeSvg('path', { d: pathData, class: 'explorer-edge', 'data-kind': edgeKind(edge), 'data-from': edge.from, 'data-to': edge.to, 'data-relation': edge.relation, 'data-source': edge.source, 'data-field': edge.field, 'data-line': edge.line || '', 'data-authored': String(!!edge.authored), 'marker-end': 'url(#explorer-arrow)' });
        var title = makeSvg('title', {}, edge.from + ' ' + edge.relation + ' ' + edge.to + (edge.authored ? ' · authored' : ' · derived') + ' · ' + edge.source + ' · ' + edge.field + (edge.line ? ':' + edge.line : ''));
        path.appendChild(title); svg.appendChild(path);
        var relationLabel = placeLabel(edge, start, control, end, labelMidpoint, pathPoints);
        if (relationLabel.leader) edgeLabelLeaders.push(relationLabel.leader);
        if (relationLabel.origin) edgeLabelOrigins.push(relationLabel.origin);
        edgeLabels.push(relationLabel.label);
      });
      edgeLabelLeaders.forEach(function (leader) { svg.appendChild(leader); });
      edgeLabelOrigins.forEach(function (origin) { svg.appendChild(origin); });
      edgeLabels.forEach(function (label) { svg.appendChild(label); });
      svg.setAttribute('viewBox', '0 0 ' + graphWidth + ' ' + graphHeight);
      svg.setAttribute('data-world-width', String(graphWidth));
      svg.setAttribute('data-world-height', String(graphHeight));
      var nodeElements = [];
      var keyboardPreviewActive = false;
      var restoringExplorerFocus = false;
      var isCurrentGraphNodeHandoff = function (target, sourceGroup, resolveSvgDescendant) {
        if (!target || target.nodeType !== 1 || !svg.contains(target)) return false;
        var candidate = resolveSvgDescendant && target.closest ? target.closest('.explorer-node') : target;
        return !!candidate && candidate !== sourceGroup && nodeElements.indexOf(candidate) !== -1 &&
          candidate.isConnected === true && candidate.ownerSVGElement === svg && svg.contains(candidate);
      };
      visible.forEach(function (node, index) {
        var pos = positions[node.id]; var content = nodeContent.get(node.id); var group = makeSvg('g', { class: 'explorer-node', 'data-id': node.id, 'data-kind': node.type, tabindex: index === 0 ? '0' : '-1', role: 'button', 'aria-label': node.title + ', ' + typeLabel(node.type) + ', ' + node.status + ', ' + node.id });
        group.appendChild(makeSvg('title', {}, node.title + ' · ' + node.id));
        var left = pos.x - nodeGeometry.halfWidth, top = pos.y - content.height / 2;
        group.appendChild(makeSvg('rect', { class: 'explorer-shape', x: left, y: top, width: nodeGeometry.width, height: content.height }));
        group.appendChild(makeSvg('path', { class: 'semantic-ring', d: 'M'+(left-3)+','+(top-3)+'h'+(nodeGeometry.width+6)+'v'+(content.height+6)+'h'+(-nodeGeometry.width-6)+'Z' }));
        var titleBaseline = pos.y - content.stackHeight / 2 + nodeGeometry.titleLineHeight / 2 + nodeGeometry.titleFontSize * 0.35;
        var titleText = makeSvg('text', { x: pos.x - nodeGeometry.halfWidth + nodeGeometry.titleInset, class: 'explorer-node-title' });
        content.titleLines.forEach(function (line, lineIndex) {
          titleText.appendChild(makeSvg('tspan', { x: pos.x - nodeGeometry.halfWidth + nodeGeometry.titleInset, y: titleBaseline + lineIndex * nodeGeometry.titleLineHeight }, line));
        });
        group.appendChild(titleText);
        var typeBaseline = titleBaseline + content.titleLines.length * nodeGeometry.titleLineHeight;
        content.kindLines.forEach(function (line, lineIndex) {
          group.appendChild(makeSvg('text', { x: pos.x - nodeGeometry.halfWidth + nodeGeometry.titleInset, y: typeBaseline + lineIndex * nodeGeometry.typeLineHeight, class: 'explorer-node-type' }, line));
        });
        var statusBaseline = typeBaseline + content.kindLines.length * nodeGeometry.typeLineHeight;
        group.appendChild(makeSvg('text', { x: pos.x - nodeGeometry.halfWidth + nodeGeometry.titleInset, y: statusBaseline, class: 'explorer-node-status' }, node.status || 'unrecorded'));
        if (node.id === selectedId) { group.classList.add('is-selected'); group.setAttribute('aria-current', 'true'); }
        group.addEventListener('click', function () { location.hash = explorerHash(node.id, state); });
        group.addEventListener('pointerenter', function () {
          if (!keyboardPreviewActive) preview(node.id);
        });
        group.addEventListener('pointermove', function (event) {
          if (keyboardPreviewActive && event.isTrusted) {
            keyboardPreviewActive = false;
            preview(node.id);
          }
        });
        group.addEventListener('pointerleave', function (event) {
          if (!group.matches(':focus') && !isCurrentGraphNodeHandoff(event.relatedTarget, group, true)) preview(null);
        });
        group.addEventListener('focus', function () {
          keyboardPreviewActive = group.matches(':focus-visible');
          preview(node.id);
          if (keyboardPreviewActive && !restoringExplorerFocus) { revealNodeInCamera(group); revealNodeInScrollAncestors(group); }
        });
        group.addEventListener('blur', function (event) {
          if (!isCurrentGraphNodeHandoff(event.relatedTarget, group, false)) { keyboardPreviewActive = false; preview(null); }
        });
        group.addEventListener('keydown', function (event) {
          if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); event.stopPropagation(); if (node.id !== selectedId) { pendingExplorerFocus = node.id; location.hash = explorerHash(node.id, state); } }
          else if (event.key === 'Escape' && selectedId) { event.preventDefault(); event.stopPropagation(); restoreGraphFocusAfterRoute(selectedId); location.hash = explorerHash(null, state); }
          else if (/^Arrow(Up|Down|Left|Right)$/.test(event.key)) {
            event.preventDefault(); event.stopPropagation();
            var direction = event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 1;
            var nextId = visible[(index + direction + visible.length) % visible.length].id;
            var nextNode = svg.querySelector('[data-id="' + nextId.replace(/"/g, '') + '"]'); if (nextNode) { nodeElements.forEach(function (item) { item.setAttribute('tabindex', '-1'); }); nextNode.setAttribute('tabindex', '0'); nextNode.focus(); }
          }
        });
        nodeElements.push(group); svg.appendChild(group);
      });
      cameraLayer = makeSvg('g', { class: 'explorer-camera-layer' });
      while (svg.children.length > 1) cameraLayer.appendChild(svg.children[1]);
      svg.appendChild(cameraLayer);
      function fitSelectionCamera() {
        if (!selectedId || !cameraLayer) return;
        var relatedIds = new Set([selectedId]);
        visibleEdges.forEach(function (edge) {
          if (edge.from === selectedId || edge.to === selectedId) {
            var otherId = edge.from === selectedId ? edge.to : edge.from;
            if (nodeElements.some(function (item) { return item.getAttribute('data-id') === otherId; })) relatedIds.add(otherId);
          }
        });
        var bounds = null;
        var includeBounds = function (box) {
          if (!box || !(box.width > 0) || !(box.height > 0)) return;
          if (!bounds) bounds = { x: box.x, y: box.y, width: box.width, height: box.height };
          else {
            var right = Math.max(bounds.x + bounds.width, box.x + box.width);
            var bottom = Math.max(bounds.y + bounds.height, box.y + box.height);
            bounds.x = Math.min(bounds.x, box.x); bounds.y = Math.min(bounds.y, box.y);
            bounds.width = right - bounds.x; bounds.height = bottom - bounds.y;
          }
        };
        nodeElements.forEach(function (item) {
          if (relatedIds.has(item.getAttribute('data-id'))) includeBounds(item.getBBox());
        });
        Array.prototype.forEach.call(cameraLayer.querySelectorAll('.explorer-edge:not(.is-hidden), .explorer-edge-label-leader:not(.is-hidden), .explorer-edge-label-origin:not(.is-hidden), .explorer-edge-label:not(.is-hidden)'), function (edge) {
          if (edge.getAttribute('data-from') === selectedId || edge.getAttribute('data-to') === selectedId) includeBounds(edge.getBBox());
        });
        if (bounds) fitCameraToBounds({ x: bounds.x - 36, y: bounds.y - 36, width: bounds.width + 72, height: bounds.height + 72 }, false);
      }
      var mapCount;
      var updateDisplayedCounts = function (activeId) {
        if (!mapCount) return;
        if (activeView) {
          var notPublishedCount = declaredMembership.length - memberNodes.length;
          var filteredCount = memberNodes.length - filtered.length;
          var cappedCount = filtered.length - visible.length;
          var publishedRelationships = String(sourceEdges.length);
          var filteredRelationships = String(sourceEdges.length - scopedEdges.length);
          var offViewRelationships = String(scopedEdges.length - candidateEdges.length);
          var cappedRelationships = String(candidateEdges.length - visibleEdges.length);
          var shownRelationships = String(visibleEdges.length);
          var declaredArtifacts = String(declaredMembership.length);
          var notPublishedArtifacts = String(notPublishedCount);
          var filteredArtifacts = String(filteredCount);
          var cappedArtifacts = String(cappedCount);
          var shownArtifacts = String(visible.length);
          var relationshipCountText = state.relationLens === 'none'
            ? ''
            : ' Published tuples in selected perspective: ' + publishedRelationships + ' · ' + filteredRelationships + ' filtered · ' + offViewRelationships + ' outside shown members · ' + cappedRelationships + ' capped · ' + shownRelationships + ' shown.';
          var countText = 'Declared ' + declaredArtifacts + ' · not published ' + notPublishedArtifacts + ' · filtered ' + filteredArtifacts + ' · capped ' + cappedArtifacts + ' · shown ' + shownArtifacts + '.' + relationshipCountText + ' Source body availability is reported separately.';
          if (
            mapCount.dataset.declaredArtifacts === declaredArtifacts &&
            mapCount.dataset.notPublishedArtifacts === notPublishedArtifacts &&
            mapCount.dataset.filteredArtifacts === filteredArtifacts &&
            mapCount.dataset.cappedArtifacts === cappedArtifacts &&
            mapCount.dataset.shownArtifacts === shownArtifacts &&
            mapCount.dataset.publishedRelationships === publishedRelationships &&
            mapCount.dataset.filteredRelationships === filteredRelationships &&
            mapCount.dataset.offViewRelationships === offViewRelationships &&
            mapCount.dataset.cappedRelationships === cappedRelationships &&
            mapCount.dataset.shownRelationships === shownRelationships &&
            mapCount.textContent === countText
          )
            return;
          mapCount.dataset.declaredArtifacts = declaredArtifacts;
          mapCount.dataset.notPublishedArtifacts = notPublishedArtifacts;
          mapCount.dataset.filteredArtifacts = filteredArtifacts;
          mapCount.dataset.cappedArtifacts = cappedArtifacts;
          mapCount.dataset.shownArtifacts = shownArtifacts;
          mapCount.dataset.publishedRelationships = publishedRelationships;
          mapCount.dataset.filteredRelationships = filteredRelationships;
          mapCount.dataset.offViewRelationships = offViewRelationships;
          mapCount.dataset.cappedRelationships = cappedRelationships;
          mapCount.dataset.shownRelationships = shownRelationships;
          mapCount.dataset.visibleRelationships = shownRelationships;
          mapCount.dataset.hiddenByDisplay = '0';
          mapCount.textContent = countText;
          return;
        }
        if (state.viewId) { mapCount.textContent = 'Requested view unavailable · no metadata-map fallback shown.'; return; }
        var shown = visibleEdges.filter(function (edge) {
          return state.relationships === 'all' || (state.relationships === 'focused' && (edge.from === activeId || edge.to === activeId));
        }).length;
        var visibleRelationships = String(shown);
        var hiddenByDisplay = String(visibleEdges.length - shown);
        var countText = 'Showing ' + matchingVisibleCount + ' of ' + filtered.length + ' matching artifacts · ' + shown + ' relationships shown now (' + visibleEdges.length + ' in this view) · ' + (filtered.length - matchingVisibleCount) + ' matching artifacts and ' + (controlScopedEdges.length - visibleEdges.length) + ' relationships outside this view · ' + (allNodes.length - filtered.length) + ' artifacts and ' + (sourceEdges.length - controlScopedEdges.length) + ' relationships filtered out';
        if (
          mapCount.dataset.visibleRelationships === visibleRelationships &&
          mapCount.dataset.hiddenByDisplay === hiddenByDisplay &&
          mapCount.textContent === countText
        )
          return;
        mapCount.dataset.visibleRelationships = visibleRelationships;
        mapCount.dataset.hiddenByDisplay = hiddenByDisplay;
        mapCount.textContent = countText;
      };
      function preview(id) {
        var focusedNode = doc.activeElement && doc.activeElement.closest ? doc.activeElement.closest('.explorer-node') : null;
        var interactionId = id || (focusedNode && focusedNode.getAttribute('data-id')) || selectedId;
        var activeId = interactionId;
        svg.classList.toggle('has-preview', !!interactionId && (!selectedId || interactionId !== selectedId));
        var related = new Set([activeId].filter(Boolean));
        visibleEdges.forEach(function (edge) { if (edge.from === activeId || edge.to === activeId) { related.add(edge.from); related.add(edge.to); } });
        nodeElements.forEach(function (item) {
          var nodeId = item.getAttribute('data-id');
          item.classList.toggle('is-preview', nodeId === activeId && (!selectedId || selectedId !== activeId || !id));
          item.classList.toggle('is-related', !!activeId && related.has(nodeId) && nodeId !== activeId);
          item.classList.toggle('is-dimmed', !activeView && !!activeId && !related.has(nodeId));
        });
        var activeEdges = svg.querySelectorAll('.explorer-edge, .explorer-edge-label-leader, .explorer-edge-label-origin, .explorer-edge-label');
        for (var lineIndex = 0; lineIndex < activeEdges.length; lineIndex += 1) {
          var line = activeEdges[lineIndex];
          var touches = line.getAttribute('data-from') === activeId || line.getAttribute('data-to') === activeId;
          var isLabel = line.classList.contains('explorer-edge-label') || line.classList.contains('explorer-edge-label-leader') || line.classList.contains('explorer-edge-label-origin');
          var authoredPerspectiveVisible = activeView && state.relationLens !== 'none';
          var edgeVisible = authoredPerspectiveVisible || (!activeView && (state.relationships === 'all' || (state.relationships === 'focused' && !!interactionId && touches)));
          var labelVisible = authoredPerspectiveVisible || (!activeView && (state.labels === 'all' || (state.labels === 'focus' && !!interactionId && touches)));
          line.classList.toggle('is-hidden', isLabel ? !edgeVisible || !labelVisible : !edgeVisible);
          line.classList.toggle('is-highlight', !!activeId && touches);
        }
        updateDisplayedCounts(activeId);
      }
      preview(null);
      var updatePinch = function () {
        var pointers = Array.from(cameraPointers.values());
        if (pointers.length < 2) return false;
        var first = pointers[0]; var second = pointers[1];
        var dx = second.point.x - first.point.x; var dy = second.point.y - first.point.y;
        var distance = Math.max(1, Math.hypot(dx, dy));
        var centerPoint = { x: (first.point.x + second.point.x) / 2, y: (first.point.y + second.point.y) / 2 };
        var centerClient = { x: (first.client.x + second.client.x) / 2, y: (first.client.y + second.client.y) / 2 };
        var clientDistance = Math.max(1, Math.hypot(second.client.x - first.client.x, second.client.y - first.client.y));
        if (!cameraGesture || cameraGesture.type !== 'pinch') {
          cameraGesture = { type: 'pinch', distance: distance, scale: camera.scale,
            worldX: (centerPoint.x - camera.x) / camera.scale,
            worldY: (centerPoint.y - camera.y) / camera.scale, center: centerPoint,
            clientDistance: clientDistance, clientCenter: centerClient, moved: false };
          return true;
        }
        if (Math.hypot(centerClient.x - cameraGesture.clientCenter.x, centerClient.y - cameraGesture.clientCenter.y) > 5 || Math.abs(clientDistance - cameraGesture.clientDistance) > 5) cameraGesture.moved = true;
        if (cameraGesture.moved) {
          camera.scale = Math.max(cameraMinScale(), Math.min(cameraMaxScale(), cameraGesture.scale * distance / cameraGesture.distance));
          camera.x = centerPoint.x - cameraGesture.worldX * camera.scale;
          camera.y = centerPoint.y - cameraGesture.worldY * camera.scale;
          applyCamera();
        }
        return true;
      };
      canvas.addEventListener('pointerdown', function (event) {
        suppressNodeClickUntil = 0;
        if ((event.pointerType !== 'touch' && event.button !== 0) || (event.target.closest && event.target.closest('.explorer-node'))) return;
        if (event.pointerType === 'touch' && camera.scale <= camera.fitScale * 1.04) return;
        var point = svgPointFromClient(event.clientX, event.clientY);
        cameraPointers.set(event.pointerId, { point: point, client: { x: event.clientX, y: event.clientY } });
        try { canvas.setPointerCapture(event.pointerId); } catch {}
        if (cameraPointers.size === 1) cameraGesture = { type: 'pan', start: point, last: point, startClient: { x: event.clientX, y: event.clientY }, moved: false };
        else updatePinch();
      });
      canvas.addEventListener('pointermove', function (event) {
        var pointer = cameraPointers.get(event.pointerId);
        if (!pointer) return;
        pointer.point = svgPointFromClient(event.clientX, event.clientY);
        pointer.client = { x: event.clientX, y: event.clientY };
        if (cameraPointers.size > 1) {
          updatePinch();
          if (cameraGesture && cameraGesture.moved) event.preventDefault();
          return;
        }
        if (!cameraGesture || cameraGesture.type !== 'pan') return;
        if (!cameraGesture.moved && Math.hypot(event.clientX - cameraGesture.startClient.x, event.clientY - cameraGesture.startClient.y) < 5) return;
        cameraGesture.moved = true;
        camera.x += pointer.point.x - cameraGesture.last.x;
        camera.y += pointer.point.y - cameraGesture.last.y;
        cameraGesture.last = pointer.point;
        applyCamera(); event.preventDefault();
      });
      var finishCameraPointer = function (event) {
        if (!cameraPointers.has(event.pointerId)) return;
        var moved = Boolean(cameraGesture && cameraGesture.moved);
        cameraPointers.delete(event.pointerId);
        try { if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId); } catch {}
        if (moved) suppressNodeClickUntil = performance.now() + 350;
        if (cameraPointers.size === 1) {
          var remaining = Array.from(cameraPointers.values())[0];
          cameraGesture = { type: 'pan', start: remaining.point, last: remaining.point, startClient: remaining.client, moved: false };
        } else cameraGesture = null;
      };
      canvas.addEventListener('pointerup', finishCameraPointer);
      canvas.addEventListener('pointercancel', finishCameraPointer);
      svg.addEventListener('click', function (event) {
        if (event.detail > 0 && performance.now() < suppressNodeClickUntil && event.target.closest && event.target.closest('.explorer-node')) {
          event.preventDefault(); event.stopPropagation(); suppressNodeClickUntil = 0;
        }
      }, true);
      canvas.addEventListener('wheel', function (event) {
        if (!event.ctrlKey && !event.metaKey) return;
        event.preventDefault();
        zoomCameraAt(Math.exp(-event.deltaY * 0.002), svgPointFromClient(event.clientX, event.clientY));
      }, { passive: false });
      canvas.appendChild(svg); center.appendChild(canvas);
      var updateCameraViewBox = function () {
        if (!canvas.clientWidth || !canvas.clientHeight) return;
        var aspect = canvas.clientWidth / canvas.clientHeight;
        var width = Math.max(graphWidth, graphHeight * aspect);
        var height = Math.max(graphHeight, graphWidth / aspect);
        var oldSize = viewSize();
        if (Math.abs(oldSize.width - width) < 0.1 && Math.abs(oldSize.height - height) < 0.1) return;
        var oldMatrix = svg.getScreenCTM();
        var centerX = (oldSize.width / 2 - camera.x) / camera.scale;
        var centerY = (oldSize.height / 2 - camera.y) / camera.scale;
        svg.setAttribute('viewBox', '0 0 ' + width + ' ' + height);
        if (camera.initialized && oldMatrix) {
          var newMatrix = svg.getScreenCTM();
          var scaleAdjustment = newMatrix && newMatrix.a ? oldMatrix.a / newMatrix.a : 1;
          camera.scale *= scaleAdjustment; camera.fitScale *= scaleAdjustment;
          camera.x = width / 2 - centerX * camera.scale;
          camera.y = height / 2 - centerY * camera.scale;
          applyCamera();
          var activeGraphNode = doc.activeElement && doc.activeElement.matches && doc.activeElement.matches('.explorer-node') && doc.activeElement.isConnected && svg.contains(doc.activeElement) ? doc.activeElement : null;
          var selectedAfterResize = activeGraphNode || (selectedId && Array.prototype.find.call(svg.querySelectorAll('.explorer-node'), function (node) { return node.getAttribute('data-id') === selectedId; }));
          if (selectedAfterResize && !preserveMap) revealNodeInCamera(selectedAfterResize);
        }
      };
      var matchingVisibleCount = visible.filter(function (node) { return currentSet.has(node.id); }).length;
      mapCount = el('p', 'explorer-count');
      mapCount.dataset.matchingArtifacts = String(filtered.length);
      mapCount.dataset.visibleArtifacts = String(matchingVisibleCount);
      mapCount.dataset.offViewArtifacts = String(filtered.length - matchingVisibleCount);
      mapCount.dataset.matchingRelationships = String(scopedEdges.length);
      mapCount.dataset.visibleRelationships = '0';
      mapCount.dataset.relationshipsInView = String(visibleEdges.length);
      mapCount.dataset.offViewRelationships = String(controlScopedEdges.length - visibleEdges.length);
      mapCount.dataset.filteredArtifacts = String(activeView ? memberNodes.length - filtered.length : state.viewId ? 0 : allNodes.length - filtered.length);
      if (activeView) {
        mapCount.dataset.declaredArtifacts = String(declaredMembership.length);
        mapCount.dataset.notPublishedArtifacts = String(declaredMembership.length - memberNodes.length);
        mapCount.dataset.cappedArtifacts = String(filtered.length - visible.length);
        mapCount.dataset.shownArtifacts = String(visible.length);
      }
      mapCount.dataset.filteredRelationships = String(sourceEdges.length - controlScopedEdges.length);
      mapCount.setAttribute('aria-live', 'polite'); center.appendChild(mapCount); preview(null);
      if (!filtered.length) {
        var unclassifiedSources = publication.coverage && publication.coverage.untypedArchitectureSourceCount || 0;
        var emptyMessage = state.viewId && !activeView
          ? 'This authored view is unavailable in the current publication. Choose a published scope to continue.'
          : activeView && !declaredMembership.length
            ? 'This published authored view declares no members.'
            : activeView && !memberNodes.length
              ? 'This authored view declares members, but none are published in this build.'
              : allNodes.length
            ? 'No artifacts match these filters. Clear a filter or search term to continue.'
          : unclassifiedSources
            ? 'No typed artifacts are available; ' + unclassifiedSources + ' legacy or unclassified architecture sources remain in the narrative sections.'
            : 'This publication contains no typed artifacts or unclassified architecture sources.';
        center.insertBefore(el('p', 'explorer-empty', emptyMessage), canvas);
      }
      var legend = el('div', 'explorer-legend'); legend.setAttribute('aria-label', 'Relationship types');
      [['composition','Composition'],['runtime','Runtime'],['deployment','Deployment'],['reference','Reference'],['label-locator','Caption locator']].forEach(function (entry) { var item = el('span'); var sample = el('i'); sample.setAttribute('data-kind', entry[0]); item.appendChild(sample); item.appendChild(doc.createTextNode(entry[1])); legend.appendChild(item); }); center.appendChild(legend);
      var mapHelp = doc.createElement('details'); mapHelp.className = 'explorer-map-help';
      mapHelp.appendChild(el('summary', null, 'How to read this map'));
      mapHelp.appendChild(cameraHelp);
      mapHelp.appendChild(el('p', null, 'Node positions help you explore and do not encode containment, flow or a C4 level. Edge styles identify declared relation families and arrowheads show direction; authored or derived provenance appears in edge details. A solid line ending in a ring only locates a caption, not another relationship. Pan and zoom move only the currently rendered map; they do not change filters, counts or source loading.'));
      center.appendChild(mapHelp);
      var detail = el('aside', 'explorer-detail'); detail.setAttribute('aria-label', 'Artifact details');
      if (!selectedId) {
        // The map guidance remains visible without reserving a details column.
      } else {
        var selected = nodeById.get(selectedId);
        var unit = PUBLICATION_INDEX.unitByKey.get(selected.unitKey);
        detail.appendChild(el('span', 'explorer-eyebrow', 'Selected artifact'));
        var breadcrumb = el('nav', 'breadcrumbs'); breadcrumb.setAttribute('aria-label', 'Breadcrumb');
        var crumbList = el('ol');
        var overviewCrumb = el('li'); var overviewLink = doc.createElement('a'); overviewLink.href = '#/'; overviewLink.textContent = 'Overview'; overviewCrumb.appendChild(overviewLink); crumbList.appendChild(overviewCrumb);
        var explorerCrumb = el('li'); var explorerLink = doc.createElement('a'); explorerLink.href = explorerHash(null, state); explorerLink.textContent = 'Explorer'; explorerCrumb.appendChild(explorerLink); crumbList.appendChild(explorerCrumb);
        var currentCrumb = el('li'); currentCrumb.setAttribute('aria-current', 'page'); currentCrumb.appendChild(el('span', null, selected.title)); crumbList.appendChild(currentCrumb); breadcrumb.appendChild(crumbList); detail.appendChild(breadcrumb);
        detail.appendChild(el('h2', 'detail-title', selected.title));
        detail.appendChild(el('p', 'detail-id', selected.id));
        detail.appendChild(el('p', 'detail-summary', selected.summary || 'No summary is recorded.'));
        var actions = el('div', 'explorer-actions');
        var close = doc.createElement('button'); close.type = 'button'; close.textContent = 'Close details'; close.addEventListener('click', function () { restoreGraphFocusAfterRoute(selectedId); location.hash = explorerHash(null, state); }); actions.appendChild(close);
        if (selected.type === 'architecture-view' && (!activeView || activeView.id !== selected.id)) {
          var openView = profileLink(selected.id, selected.id, 'Open this view'); openView.className = 'explorer-open-view'; actions.appendChild(openView);
        }
        if (!activeView && !state.viewId && currentSet.has(selectedId) && (state.anchor !== selectedId || state.anchorOverview)) {
          var reanchor = doc.createElement('button'); reanchor.type = 'button'; reanchor.textContent = 'Explore this neighborhood';
          reanchor.addEventListener('click', function () { state.anchor = selectedId; state.anchorOverview = false; state.expanded = false; camera.initialized = false; writeState(selectedId, true); });
          actions.appendChild(reanchor);
        }
        if (unit && unit.sourceLink) { var sourceLink = doc.createElement('a'); sourceLink.href = unit.sourceLink; sourceLink.textContent = 'Open source'; sourceLink.target = '_blank'; sourceLink.rel = 'noopener noreferrer'; actions.appendChild(sourceLink); }
        var origin = params.get('from');
        if (validDiagramOrigin(origin)) {
          var returnLink = doc.createElement('a'); var appearance = new URLSearchParams(location.hash.split('?')[1] || '').get('a'); returnLink.href = origin + (['light', 'dark'].indexOf(appearance) >= 0 ? '&a=' + appearance : '');
          returnLink.textContent = 'Return to diagram'; actions.appendChild(returnLink);
        }
        detail.appendChild(actions);
        var facts = el('p', 'explorer-facts', typeLabel(selected.type) + ' · ' + (selected.status || 'unrecorded') + ' · ' + (explorerSectionLabels[selected.section] || 'Section unclassified'));
        facts.setAttribute('data-semantic-kind', selected.type);
        detail.appendChild(facts);
        var technical = doc.createElement('details'); technical.className = 'explorer-technical-details';
        technical.appendChild(el('summary', null, 'Publication and verification details'));
        var meta = el('dl');
        [[ 'Source', unit ? unit.source : selected.source ], [ 'Source digest', unit && unit.digest ? unit.digest.slice(0, 20) + '…' : 'not published' ], [ 'As-of revision', publication.provenance && publication.provenance.sourceRevision || 'not recorded' ]].forEach(function (row) { meta.appendChild(el('dt', null, row[0])); meta.appendChild(el('dd', null, row[1])); });
        technical.appendChild(meta);
        appendViewProfile(detail, selected);
        appendScopedViews(detail, selected, activeView);
        if (activeView && selectedId === activeView.id) {
          var membershipSection = el('section', 'explorer-view-membership');
          membershipSection.appendChild(el('h3', null, 'Authored view membership'));
          if (!declaredMembership.length) membershipSection.appendChild(el('p', null, 'This view has an available, empty includes list.'));
          else {
            var membershipList = el('ul');
            declaredMembership.forEach(function (member) {
              var memberNode = nodeById.get(member.id);
              var memberEdge = member.edge;
              membershipList.appendChild(el('li', null, member.id + (memberNode ? ' · ' + memberNode.title + ' · published' : ' · not published') + ' · ' + memberEdge.source + ' · ' + memberEdge.field + ' · line ' + memberEdge.line));
            });
            membershipSection.appendChild(membershipList);
          }
          detail.appendChild(membershipSection);
        }
        if (!currentSet.has(selectedId)) {
          var scopeNote = activeView
            ? declaredIds.has(selectedId)
              ? 'This artifact is a declared member of the active authored view but is outside the current filters; it remains available in details and is not added to the map.'
              : 'This artifact is outside the active authored view and remains available in details; it is not added to the map.'
            : state.viewId
              ? 'This authored view is unavailable; the artifact remains available in details and is not added to the map.'
              : 'This linked artifact is outside the active filters. Clear a filter to reveal its neighborhood.';
          detail.appendChild(el('p', 'detail-note', scopeNote));
          var reveal = doc.createElement('button'); reveal.type = 'button'; reveal.textContent = 'Clear filters and reveal';
          if (!activeView && !state.viewId) {
            reveal.addEventListener('click', function () { state.q = ''; state.section = ''; state.statuses = explorerStatuses.slice(); state.types = explorerTypes.slice(); state.anchor = selectedId; state.anchorOverview = false; state.expanded = false; camera.initialized = false; writeState(selectedId, false); render(); });
            detail.appendChild(reveal);
          }
        } else if (!activeView && !state.viewId && !visibleIds.has(selectedId)) {
          detail.appendChild(el('p', 'detail-note', 'This artifact matches the filters but is outside the displayed neighborhood. Explore this neighborhood to show its neighbors.'));
        }
        var citationCounts = selected.citations && selected.citations.states || {};
        var pinCount = Object.keys(citationCounts).reduce(function (sum, key) { return sum + (citationCounts[key] || 0); }, 0);
        var navigationCounts = selected.citations && selected.citations.navigationStates || {};
        var navigationCount = Object.keys(navigationCounts).reduce(function (sum, key) { return sum + (navigationCounts[key] || 0); }, 0);
        var citationAvailable = publication.coverage && publication.coverage.citationObservation && publication.coverage.citationObservation.available;
        var citationNote;
        if (!citationAvailable) {
          citationNote = 'Native citation observations were unavailable at this build; no pin freshness conclusion is recorded.';
        } else if (!pinCount) {
          citationNote = 'No native citation pins refer to this artifact in this build. No citation content was checked for this artifact.';
        } else {
          var pinSummary = Object.keys(citationCounts).filter(function (key) { return citationCounts[key] > 0; }).map(function (key) { return key + ' ' + citationCounts[key]; }).join(' · ');
          var navigationSummary = navigationCount
            ? Object.keys(navigationCounts).filter(function (key) { return navigationCounts[key] > 0; }).map(function (key) { return key + ' ' + navigationCounts[key]; }).join(' · ')
            : 'none recorded';
          citationNote = 'Native citation pins at this build: ' + pinSummary + '. Navigation targets: ' + navigationSummary + '. ';
          citationNote += citationCounts.stale
            ? 'Stale pins need review because the cited content no longer matches its recorded pin. This check is not approval and does not determine whether the architecture is correct.'
            : 'Current means the cited bytes matched the recorded pin. This check is not approval and does not assess evidence outside those pins.';
        }
        technical.appendChild(el('p', 'detail-note explorer-citation-observation', citationNote));
        technical.appendChild(el('p', 'detail-note explorer-evidence-observation', 'Evidence verification for this artifact: not checked as of this publication build. Native citation pins report source-byte agreement separately; they do not verify evidence references.'));
        var productReferences = ((publication.externalReferences || {}).items || []).filter(function (reference) { return (reference.causes || []).some(function (cause) { return cause.source === selected.source; }); });
        if (productReferences.length) {
          var productSection = el('section', 'explorer-product-references'); productSection.appendChild(el('h3', null, 'Product references at this build'));
          var providerObservation = publication.productProvider || {};
          var providerAsOf = providerObservation.requested
            ? providerObservation.asOf || 'not recorded'
            : 'not requested';
          var hasProductShapeReference = productReferences.some(function (reference) { return reference.provider === 'productshape'; });
          if (hasProductShapeReference)
            productSection.appendChild(el('p', 'detail-note explorer-provider-observation', 'ProductShape provider: ' + (providerObservation.state || 'not reported') + ' · as of ' + providerAsOf + '. Provider metadata and pin states are build observations, not approval; product definition bodies are not included.'));
          var productList = el('ul');
          productReferences.forEach(function (reference) {
            var observation = reference.observation;
            var matchingPin = (observation && observation.consumers || []).find(function (consumer) { return consumer.source === selected.source; });
            var metadataState = observation ? observation.availability + (observation.referenceState ? ' · ' + observation.referenceState : '') : 'not requested';
            var pinState = matchingPin ? ' · consumer pin ' + matchingPin.pinState : '';
            var lifecycle = observation && observation.reference ? ' · ProductShape lifecycle ' + observation.reference.lifecycle : '';
            var cause = observation && observation.cause ? ' · cause ' + observation.cause : '';
            var source = observation && observation.reference && observation.reference.source ? ' · ProductShape source ' + observation.reference.source : '';
            var authorityNote = reference.provider === 'productshape'
              ? ' ProductShape remains the product-intent authority; this architecture source is not a fallback product definition.'
              : ' This publication does not substitute an architecture definition for an external provider.';
            productList.appendChild(el('li', null, reference.id + ': ' + metadataState + cause + lifecycle + source + pinState + '.' + authorityNote));
          });
          productSection.appendChild(productList); detail.appendChild(productSection);
        } else if (selected.type === 'context-definition') {
          detail.appendChild(el('p', 'detail-note explorer-authority-note', 'This context is owned by its architecture source. No ProductShape definition is linked or substituted.'));
        }
        var relations = el('section', 'explorer-relations'); relations.appendChild(el('h3', null, 'Authored and derived relationships'));
        var relationList = el('ul', 'explorer-relation-list'); var relationCount = 0;
        (PUBLICATION_INDEX.incidentEdgeIndexesByNode.get(selectedId) || []).forEach(function (edgeIndex) {
          var edge = PUBLICATION_INDEX.edges[edgeIndex];
          var targetId = edge.from === selectedId ? edge.to : edge.from; var target = nodeById.get(targetId);
          if (!target) return;
          relationCount += 1; var item = el('li'); var link = doc.createElement('a'); link.href = explorerHash(targetId, state); link.setAttribute('data-explorer-link', targetId);
          link.appendChild(el('span', 'direction', edge.from === selectedId ? 'Outgoing' : 'Incoming'));
          link.appendChild(doc.createTextNode(edge.relation + ' → ' + target.title + (edge.authored ? ' · authored' : ' · derived')));
          if (!currentSet.has(targetId)) link.title = 'This related artifact is outside the active filters.';
          item.appendChild(link); relationList.appendChild(item);
        });
        if (!relationCount) relations.appendChild(el('p', null, 'No typed relationships are recorded for this artifact.'));
        else relations.appendChild(relationList);
        detail.appendChild(relations);
        detail.appendChild(technical);
        var bodyHost = el('section', 'detail-body'); bodyHost.appendChild(el('h3', null, 'Source narrative'));
        var bodyStatus = el('p', null, 'Loading the published source unit…'); bodyHost.appendChild(bodyStatus); detail.appendChild(bodyHost);
        loadUnit(selected.unitKey).then(function (loadedUnit) {
          if (routeId !== routeRequestId || !host.contains(bodyHost)) return;
          clear(bodyHost); bodyHost.appendChild(el('h3', null, 'Source narrative'));
          var content = el('div', 'doc-body'); content.innerHTML = loadedUnit.html; bodyHost.appendChild(content);
        }).catch(function () {
          if (routeId !== routeRequestId || !host.contains(bodyHost)) return;
          clear(bodyHost); bodyHost.appendChild(el('h3', null, 'Source narrative'));
          bodyHost.appendChild(el('p', null, 'This source unit could not be loaded. Selected metadata remains available.'));
          var retry = doc.createElement('button'); retry.type = 'button'; retry.textContent = 'Retry source'; retry.addEventListener('click', function () { showExplorer(host, selectedId); }); bodyHost.appendChild(retry);
        });
      }
      if (selectedId) workspace.classList.add('has-selection');
      workspace.appendChild(rail); workspace.appendChild(center); if (selectedId) workspace.appendChild(detail); host.appendChild(workspace);
      if (preserveMap) Object.keys(previousScroll).forEach(function (selector) {
        var element = doc.querySelector(selector); if (element) element.scrollTop = previousScroll[selector];
      });
      updateCameraViewBox();
      if (!camera.initialized) {
        cameraBasisCaptureEnabled = true;
        if ((activeView && activeView.viewProfile) || (!activeView && !state.viewId)) {
          fitVisibleCamera();
          camera.initialized = true;
        } else fitReadableDefaultCamera();
      } else {
        if (cameraBasisToRestore) {
          var currentSize = viewSize(); var currentMatrix = svg.getScreenCTM();
          var currentScreenScale = currentMatrix && Math.abs(currentMatrix.a);
          if (currentScreenScale > 0 && currentSize.width > 0 && currentSize.height > 0) {
            camera.scale = cameraBasisToRestore.screenScale / currentScreenScale;
            camera.fitScale = cameraBasisToRestore.fitScreenScale / currentScreenScale;
            if (preserveMap && Number.isFinite(cameraBasisToRestore.offsetX)) {
              var canvasRect = canvas.getBoundingClientRect();
              camera.x = (cameraBasisToRestore.offsetX - (currentMatrix.e - canvasRect.left)) / currentMatrix.a;
              camera.y = (cameraBasisToRestore.offsetY - (currentMatrix.f - canvasRect.top)) / currentMatrix.d;
            } else {
              camera.x = currentSize.width / 2 - cameraBasisToRestore.centerXRatio * currentSize.width * camera.scale;
              camera.y = currentSize.height / 2 - cameraBasisToRestore.centerYRatio * currentSize.height * camera.scale;
            }
          }
        }
        cameraBasisCaptureEnabled = true;
        applyCamera();
        if (preserveMap && selectedId && camera.selectionId === null) fitVisibleCamera();
        if (selectedId && !preserveMap) {
          var selectedCameraNode = nodeElements.find(function (item) { return item.getAttribute('data-id') === selectedId; });
          if (selectedCameraNode) revealNodeInCamera(selectedCameraNode);
        }
      }
      camera.selectionId = selectedId;
      if (window.ResizeObserver) {
        cameraResizeObserver = new ResizeObserver(updateCameraViewBox);
        cameraResizeObserver.observe(canvas);
        explorerCameraCleanup = function () {
          if (cameraResizeObserver) cameraResizeObserver.disconnect();
          cameraResizeObserver = null;
        };
      }
      var mobileDetailHeading = selectedId && window.matchMedia('(max-width: 600px)').matches
        ? detail.querySelector('.detail-title')
        : null;
      if (mobileDetailHeading && (!preserveMap || !hadDetails)) mobileDetailHeading.scrollIntoView({ block: 'start', behavior: 'auto' });
      if (selectedId && !preserveMap && !window.matchMedia('(max-width: 600px)').matches) {
        var selectedNode = Array.prototype.find.call(workspace.querySelectorAll('.explorer-node'), function (node) { return node.getAttribute('data-id') === selectedId; });
        if (selectedNode) {
          var canvasBounds = canvas.getBoundingClientRect();
          var nodeBounds = selectedNode.getBoundingClientRect();
          var canvasTop = canvasBounds.top + canvas.clientTop;
          var canvasLeft = canvasBounds.left + canvas.clientLeft;
          if (nodeBounds.top < canvasTop || nodeBounds.bottom > canvasTop + canvas.clientHeight)
            revealNodeInCamera(selectedNode);
          if (nodeBounds.left < canvasLeft || nodeBounds.right > canvasLeft + canvas.clientWidth)
            revealNodeInCamera(selectedNode);
          if (selectedRouteRevealPending) {
            selectedRouteRevealPending = false;
            revealNodeInScrollAncestors(selectedNode);
          }
        }
      }
      search.addEventListener('input', function () {
        state.q = search.value; writeState(selectedId, false); var position = search.selectionStart;
        render('.explorer-field input', position);
      });
      statusChecks.addEventListener('change', function (event) {
        state.statuses = Array.prototype.slice.call(statusChecks.querySelectorAll('input:checked')).map(function (input) { return input.value; });
        writeState(selectedId, false); render('#' + event.target.id);
      });
      typeChecks.addEventListener('change', function (event) {
        var value = event.target.value;
        state.types = explorerTypes.filter(function (type) { return type === value ? event.target.checked : state.types.indexOf(type) >= 0; });
        writeState(selectedId, false); render('#' + event.target.id);
      });
      if (focusSelector) {
        var focusTarget = host.querySelector(focusSelector);
        if (focusTarget) { focusTarget.focus(); if (cursor !== undefined && focusTarget.setSelectionRange) focusTarget.setSelectionRange(cursor, cursor); }
      }
      if (pendingExplorerFocus) {
        var pendingNode = nodeElements.find(function (node) { return node.getAttribute('data-id') === pendingExplorerFocus; });
        pendingExplorerFocus = null;
        if (pendingNode) { restoringExplorerFocus = true; pendingNode.focus({ preventScroll: true }); restoringExplorerFocus = false; }
      }
    };
    render();
  }

  function showArtifact(host, id) { showExplorer(host, id); }

  /* ---------- Sidebar state ---------- */
  function setFolderOpen(folder, expanded) {
    var toggle = folder.querySelector('[data-folder-toggle]');
    var children = toggle ? doc.getElementById(toggle.getAttribute('aria-controls')) : null;
    if (!toggle || !children) return;
    toggle.setAttribute('aria-expanded', String(expanded));
    toggle.setAttribute('aria-label', (expanded ? 'Collapse ' : 'Expand ') + (folder.getAttribute('data-folder-label') || 'folder'));
    children.hidden = !expanded;
  }

  function setSectionOpen(section, expanded) {
    var toggle = section.querySelector('[data-section-toggle]');
    var children = toggle ? doc.getElementById(toggle.getAttribute('aria-controls')) : null;
    if (!toggle || !children) return;
    toggle.setAttribute('aria-expanded', String(expanded));
    toggle.setAttribute('aria-label', (expanded ? 'Collapse ' : 'Expand ') + section.getAttribute('data-section-label'));
    children.hidden = !expanded;
  }

  function openAncestorFolders(document) {
    if (!document) return;
    var links = doc.querySelectorAll('aside.nav a[data-route]');
    var link = Array.prototype.find.call(links, function (item) { return item.getAttribute('data-route') === document.route; });
    if (!link) return;
    var folder = link.parentElement.closest('.nav-folder');
    while (folder) {
      setFolderOpen(folder, true);
      folder = folder.parentElement.closest('.nav-folder');
    }
  }

  var lastNavRoute = null;
  function syncNavigationAppearance() {
    var appearance = new URLSearchParams(location.hash.split('?')[1] || '').get('a');
    var links = doc.querySelectorAll('.primary-nav a[data-route], aside.nav a[data-route], .section-card, .prevnext a');
    for (var i = 0; i < links.length; i += 1) {
      var href = links[i].getAttribute('href');
      if (!href || href.charAt(0) !== '#') continue;
      var parts = href.split('?');
      var query = new URLSearchParams(parts[1] || '');
      query.delete('a');
      if (appearance === 'light' || appearance === 'dark') query.set('a', appearance);
      var suffix = query.toString();
      links[i].setAttribute('href', parts[0] + (suffix ? '?' + suffix : ''));
    }
  }
  function syncNav(route, supportingDocument, canonicalRoute) {
    var reveal = lastNavRoute !== canonicalRoute;
    lastNavRoute = canonicalRoute;
    var links = doc.querySelectorAll('aside.nav a[data-route]');
    for (var i = 0; i < links.length; i += 1) {
      var current = links[i].getAttribute('data-route') === route;
      if (current) links[i].setAttribute('aria-current', 'page');
      else links[i].removeAttribute('aria-current');
    }
    var tabs = doc.querySelectorAll('.primary-nav a[data-route]');
    for (var t = 0; t < tabs.length; t += 1) {
      if (tabs[t].getAttribute('data-route') === route || (tabs[t].getAttribute('data-route') === '#/' && /^#\/section\//.test(route))) tabs[t].setAttribute('aria-current', 'page');
      else tabs[t].removeAttribute('aria-current');
    }
    var m = /^#\/section\/(\d+)/.exec(route);
    var number = m ? m[1] : null;
    if (number && reveal) {
      var section = doc.getElementById('nav-section-' + number);
      if (section) setSectionOpen(section, true);
    }
    var prev = doc.getElementById('nav-prev');
    var next = doc.getElementById('nav-next');
    var set = function (a, target, direction) {
      clear(a);
      if (!target) { a.style.visibility = 'hidden'; return; }
      a.style.visibility = 'visible';
      a.href = '#/section/' + target.number;
      a.setAttribute('data-category', target.category);
      var icon = el('span', 'nav-icon');
      icon.innerHTML = direction === 'previous'
        ? '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="m10 3-5 5 5 5"/></svg>'
        : '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="m6 3 5 5-5 5"/></svg>';
      a.appendChild(icon);
      a.appendChild(el('span', null, target.title));
    };
    if (number) {
      var pos = -1;
      for (var s = 0; s < SECTIONS.length; s += 1) if (SECTIONS[s].number === number) pos = s;
      set(prev, pos > 0 ? SECTIONS[pos - 1] : null, 'previous');
      set(next, pos >= 0 && pos < SECTIONS.length - 1 ? SECTIONS[pos + 1] : null, 'next');
    } else {
      set(prev, null); set(next, null);
    }
    if (reveal) openAncestorFolders(supportingDocument);
  }

  /* ---------- Router ---------- */
  var routeRequestId = 0;
  function go() {
    routeRequestId += 1;
    disposeExplorerCamera();
    var hash = location.hash || '#/';
    var host = doc.getElementById('content');
    var route = hash.split('?')[0];
    var artifactId = parseArtifactRoute(route);
    var explorerRoute = route === '#/explorer' || !!artifactId;
    if (!explorerRoute) { explorerNeighborhood = null; explorerCameraPreference = null; explorerRenderedMap = null; }
    if (explorerRoute || route === '#/views') closeMobileNav(false);
    doc.body.classList.toggle('explorer-active', explorerRoute);
    doc.body.classList.toggle('views-active', route === '#/views');
    var m = /^#\/section\/(\d{2})(?:\/(.*))?$/.exec(route);
    var supportingMatch = m ? findSupporting(byNumber[m[1]], route) : null;
    if (artifactId) showArtifact(host, artifactId);
    else if (route === '#/explorer') showExplorer(host);
    else if (route === '#/views') showViews(host);
    else if (m) showSection(host, m[1], supportingMatch, m[2] || '');
    else if (route === '#/' || route === '') showOverview(host);
    else showRouteError(host, 'This route is not included in the publication.');
    syncNav(artifactId || route === '#/explorer' ? '#/explorer' : route === '#/views' ? '#/views' : m ? (supportingMatch ? supportingMatch.document.route : '#/section/' + m[1]) : '#/', supportingMatch ? supportingMatch.document : null, route);
    syncNavigationAppearance();
    if (!m) {
      var anchor = /^#\/([^/]*)$/.exec(route);
      if (anchor) scrollToAnchor(host, anchor[1]);
    }
  }

  /* ---------- Appearance: carried in the address only ---------- */
  function applyAppearance() {
    var m = /[?&]a=(light|dark)/.exec(location.hash);
    var choice = m ? m[1] : 'auto';
    if (choice !== 'auto') root.setAttribute('data-appearance', choice);
    else root.removeAttribute('data-appearance');
    doc.getElementById('appearance').value = choice;
  }
  function setAppearance(choice) {
    var parts = (location.hash || '#/').split('?');
    var hash = parts[0];
    var params = new URLSearchParams(parts[1] || '');
    params.delete('a');
    if (choice !== 'auto') params.set('a', choice);
    var query = params.toString();
    var next = hash + (query ? '?' + query : '');
    location.hash = next;
  }

  /* ---------- Search dialog ---------- */
  var findState = { sel: 0, results: [] };
  function openFind() {
    var dlg = doc.getElementById('find');
    var input = doc.getElementById('find-input');
    dlg.hidden = false;
    input.value = '';
    runSearch('');
    input.focus();
    loadSearchBodies().then(function () {
      if (!dlg.hidden) runSearch(input.value);
    });
  }
  function closeFind() {
    doc.getElementById('find').hidden = true;
    doc.getElementById('ov-find').focus();
  }
  function runSearch(query) {
    var list = doc.getElementById('find-results');
    clear(list);
    findState.results = search(query);
    findState.sel = 0;
    if (query.trim() === '') {
      var li = el('li');
      li.appendChild(el('div', 'empty', 'Type to search across the overview and all ' + SECTIONS.length + ' sections.'));
      list.appendChild(li);
      return;
    }
    if (findState.results.length === 0) {
      var li2 = el('li');
      li2.appendChild(el('div', 'empty', 'No matches.'));
      list.appendChild(li2);
      return;
    }
    for (var i = 0; i < findState.results.length; i += 1) {
      var r = findState.results[i].entry;
      var a = doc.createElement('a');
      a.href = r.route;
      a.addEventListener('click', closeFind);
      var where = el('span', null, r.where);
      a.appendChild(where);
      a.appendChild(el('span', 'where', r.number ? 'section ' + r.number : 'overview'));
      list.appendChild(a);
    }
    var first = list.querySelector('a');
    if (first) first.classList.add('sel');
  }
  function moveSel(delta) {
    var links = doc.querySelectorAll('#find-results a');
    if (links.length === 0) return;
    links[findState.sel].classList.remove('sel');
    findState.sel = Math.min(Math.max(findState.sel + delta, 0), links.length - 1);
    links[findState.sel].classList.add('sel');
    links[findState.sel].scrollIntoView({ block: 'nearest' });
  }

  /* ---------- Keyboard shortcuts ---------- */
  var helpOpener = null;
  function openHelp() {
    var dialog = doc.getElementById('keys');
    if (dialog.open) return;
    helpOpener = doc.activeElement;
    dialog.showModal();
  }
  function closeHelp() { doc.getElementById('keys').close(); }

  function shortcuts(event) {
    if (event.defaultPrevented) return;
    if (doc.getElementById('keys').open) return;
    var target = event.target;
    var typing = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable);
    var findOpen = !doc.getElementById('find').hidden;
    if (findOpen) {
      if (event.key === 'Escape') { closeFind(); event.preventDefault(); }
      else if (event.key === 'ArrowDown') { moveSel(1); event.preventDefault(); }
      else if (event.key === 'ArrowUp') { moveSel(-1); event.preventDefault(); }
      else if (event.key === 'Enter') {
        var links = doc.querySelectorAll('#find-results a');
        if (links[findState.sel]) { location.hash = links[findState.sel].getAttribute('href'); closeFind(); }
        event.preventDefault();
      }
      return;
    }
    if (event.key === 'Escape' && doc.body.classList.contains('mobile-nav-open')) { closeMobileNav(); event.preventDefault(); return; }
    var explorerControl = target && target.closest && target.closest('.explorer-workspace');
    if (typing || explorerControl) return;
    if (event.key === '/') { openFind(); event.preventDefault(); }
    else if (event.key === '?') { openHelp(); event.preventDefault(); }
    else if (event.key === 'ArrowRight' || event.key === 'PageDown') {
      var nx = doc.getElementById('nav-next');
      if (nx && nx.style.visibility !== 'hidden') location.hash = nx.getAttribute('href');
    }
    else if (event.key === 'ArrowLeft' || event.key === 'PageUp') {
      var pv = doc.getElementById('nav-prev');
      if (pv && pv.style.visibility !== 'hidden') location.hash = pv.getAttribute('href');
    }
  }

  function closeMobileNav(restoreFocus) {
    var wasOpen = doc.body.classList.contains('mobile-nav-open');
    doc.body.classList.remove('mobile-nav-open');
    var toggle = doc.getElementById('mobile-nav-toggle');
    if (toggle) toggle.setAttribute('aria-expanded', 'false');
    doc.getElementById('nav-backdrop').hidden = true;
    if (wasOpen && toggle && restoreFocus !== false) toggle.focus();
  }

  /* ---------- Toast ---------- */
  var toastTimer = null;
  function toast(message) {
    var t = doc.getElementById('toast');
    t.textContent = message;
    t.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 1600);
  }

  /* ---------- Wire up ---------- */
  window.addEventListener('hashchange', function () { applyAppearance(); go(); });
  doc.addEventListener('keydown', shortcuts);
  doc.getElementById('ov-find').addEventListener('click', openFind);
  doc.getElementById('keys-open').addEventListener('click', openHelp);
  doc.getElementById('keys-close').addEventListener('click', closeHelp);
  doc.getElementById('keys').addEventListener('close', function () {
    if (helpOpener && helpOpener.isConnected) helpOpener.focus();
    helpOpener = null;
  });
  doc.getElementById('nav-collapse').addEventListener('click', function () {
    doc.body.classList.toggle('nav-collapsed');
    var expanded = !doc.body.classList.contains('nav-collapsed');
    this.setAttribute('aria-expanded', String(expanded));
    this.setAttribute('aria-label', expanded ? 'Collapse navigation' : 'Expand navigation');
    this.title = expanded ? 'Collapse navigation' : 'Expand navigation';
  });
  doc.getElementById('mobile-nav-toggle').addEventListener('click', function () {
    doc.body.classList.add('mobile-nav-open'); this.setAttribute('aria-expanded', 'true');
    doc.getElementById('nav-backdrop').hidden = false;
    doc.getElementById('nav-close').focus();
  });
  doc.getElementById('nav-close').addEventListener('click', closeMobileNav);
  doc.getElementById('nav-backdrop').addEventListener('click', closeMobileNav);
  doc.querySelector('aside.nav ol').addEventListener('click', function (event) {
    var sectionToggle = event.target.closest('[data-section-toggle]');
    if (sectionToggle) {
      setSectionOpen(sectionToggle.closest('.nav-section'), sectionToggle.getAttribute('aria-expanded') !== 'true');
      return;
    }
    var toggle = event.target.closest('[data-folder-toggle]');
    if (toggle) {
      var folder = toggle.closest('.nav-folder');
      if (folder) setFolderOpen(folder, toggle.getAttribute('aria-expanded') !== 'true');
      return;
    }
    if (event.target.closest('a')) closeMobileNav();
  });
  var findInput = doc.getElementById('find-input');
  findInput.addEventListener('input', function () { runSearch(findInput.value); });
  doc.getElementById('appearance').addEventListener('change', function () { setAppearance(this.value); });
  applyAppearance();
  go();
})();
`;

/* ------------------------------------------------------------------ */
/* Snapshot assembly                                                   */
/* ------------------------------------------------------------------ */

/** Stable JSON: sorted keys, no incidental whitespace variation. */
function stableJson(value) {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

function buildSnapshotUnitBodyStore(content, publicationUnits) {
  const expectedUnitKeys = new Set(publicationUnits.keys());
  const rangedUnitKeys = new Set();
  const ranges = {};
  const chunks = [];
  let textOffset = 0;
  const append = (value) => {
    // HTML input preprocessing changes CRLF, lone CR, and NUL before the
    // scripting-enabled noscript text is exposed through textContent.
    const normalized = String(value)
      .replace(/\r\n?/g, "\n")
      .replace(/\0/g, "\uFFFD");
    chunks.push(normalized);
    textOffset += normalized.length;
  };
  const placeholderPattern = /<!--arcshape-unit-body:([a-f0-9]{24})-->/g;
  let cursor = 0;
  let match;
  while ((match = placeholderPattern.exec(content)) !== null) {
    append(content.slice(cursor, match.index));
    const key = match[1];
    const unit = publicationUnits.get(key);
    if (!unit || !expectedUnitKeys.has(key))
      throw new Error(
        `Snapshot fallback references missing publication unit '${key}'.`,
      );
    if (!rangedUnitKeys.has(key)) {
      rangedUnitKeys.add(key);
      append(`<div id="static-unit-${key}">`);
      const start = textOffset;
      append(unit.html);
      const end = textOffset;
      append("</div>");
      ranges[key] = { key, digest: unit.digest, start, end };
    } else {
      append(`<p><a href="#static-unit-${key}">Read this source body</a></p>`);
    }
    cursor = match.index + match[0].length;
  }
  append(content.slice(cursor));
  if (
    rangedUnitKeys.size !== expectedUnitKeys.size ||
    [...expectedUnitKeys].some((key) => !rangedUnitKeys.has(key))
  )
    throw new Error(
      "Snapshot fallback does not contain exactly one body range for every publication unit.",
    );
  const html = chunks.join("");
  if (textOffset !== html.length)
    throw new Error("Snapshot fallback unit range offsets are inconsistent.");
  return { html, ranges };
}

/**
 * @param {object} input
 * @param {{title: string, description: string, html: string}} input.readme
 * @param {Array<{number: string, title: string, description: string, html: string, supporting: Array}>} input.sections
 * @param {string} input.stackName
 * @param {string|undefined} input.revision
 * @param {string} input.brandImage ArcShape lockup WebP encoded as base64
 */
function supportingLink(document) {
  return `<a href="${esc(document.route)}" data-route="${esc(document.route)}" data-relative-file="${esc(document.relativeFile || "")}"${document.semanticKind ? ` data-semantic-kind="${esc(document.semanticKind)}"` : ""}><span class="nav-title t">${esc(document.title)}</span></a>`;
}

function renderNavigationNodes(nodes, sectionNumber, state) {
  return nodes
    .map((node) => {
      if (node.kind === "page") {
        return `          <li>${supportingLink(node.document)}</li>`;
      }

      const label = node.page?.title || node.label;
      const folderId = `nav-folder-${sectionNumber}-${state.nextFolderId}`;
      state.nextFolderId += 1;
      const children = node.children.length
        ? `<ol id="${folderId}" class="supporting-nav" hidden>\n${renderNavigationNodes(node.children, sectionNumber, state)}\n          </ol>`
        : "";
      const toggle = children
        ? `<button type="button" class="nav-folder-toggle" data-folder-toggle aria-controls="${folderId}" aria-expanded="false" aria-label="Expand ${esc(label)}" title="Expand ${esc(label)}"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m6 3 5 5-5 5"/></svg></button>`
        : "";
      const page = node.page
        ? supportingLink(node.page)
        : `<span class="nav-title t">${esc(label)}</span>`;
      return `          <li class="nav-folder" data-folder-path="${esc(node.path)}" data-folder-label="${esc(label)}"><div class="nav-folder-row">${toggle}${page}</div>${children}</li>`;
    })
    .join("\n");
}

export function buildSnapshotHtml({
  readme,
  sections,
  stackName,
  revision,
  brandImage,
  interactive = false,
  publication = null,
  publicationUnits = new Map(),
}) {
  const pageScript = script + (interactive ? `\n${nativeReaderScript}` : "");
  const brandMark = brandImage
    ? `<span class="brand-mark" aria-hidden="true"><svg viewBox="0 0 40 40"><image class="brand-logo-light" href="data:image/webp;base64,${brandImage}" x="-10.8" y="-3.9" width="60" height="60" preserveAspectRatio="none"/><image class="brand-logo-dark" href="data:image/webp;base64,${brandImage}" x="-10.8" y="-3.9" width="60" height="60" preserveAspectRatio="none"/></svg></span>`
    : '<span class="brand-mark" aria-hidden="true"></span>';
  const revisionShort = revision
    ? `<span class="revshort" title="revision ${esc(revision)}">${esc(revision.slice(0, 7))}</span>`
    : '<span class="revshort" title="Not generated from a Git checkout">no revision</span>';

  const typedSourceByPath = new Map(
    (publication?.nodes ?? []).map((node) => [node.source, node]),
  );
  const preparedSections = sections.map((section) => ({
    ...section,
    supporting: navigationBreadcrumbs(section.supporting ?? []).map(
      (document) => ({
        ...document,
        semanticKind: typedSourceByPath.get(document.source)?.type,
      }),
    ),
  }));
  const fallbackUnitHref = (key) =>
    publication?.resources?.[key] === `units/${key}.js`
      ? `fallback/units/${key}.html`
      : null;

  const navItems = preparedSections
    .map((s) => {
      // Flat structural records remain addressable, but do not overwhelm the
      // authored document hierarchy. Nested folders retain their existing shape.
      const elementKinds = new Set([
        "building-block",
        "interface",
        "connection",
        "participant",
        "infrastructure-node",
        "deployment-environment",
        "deployment",
      ]);
      const elements = (s.supporting ?? []).filter(
        (document) =>
          elementKinds.has(document.semanticKind) &&
          !String(document.relativeFile || "")
            .replaceAll("\\", "/")
            .includes("/"),
      );
      const elementSet = new Set(elements);
      const tree = buildNavigationTree(
        (s.supporting ?? []).filter((document) => !elementSet.has(document)),
      );
      if (elements.length)
        tree.push({
          kind: "folder",
          path: "@architecture-elements",
          label: `Architecture elements (${elements.length})`,
          children: buildNavigationTree(elements),
        });
      const hasFolders = tree.some((node) => node.kind === "folder");
      const supporting = hasFolders
        ? `<ol class="supporting-nav supporting-tree">\n${renderNavigationNodes(tree, s.number, { nextFolderId: 0 })}\n        </ol>`
        : (s.supporting ?? [])
            .map((document) => `          <li>${supportingLink(document)}</li>`)
            .join("\n");
      const supportingMarkup = supporting
        ? hasFolders
          ? supporting
          : `<ol class="supporting-nav">\n${supporting}\n        </ol>`
        : "";
      const sectionId = `nav-section-${s.number}`;
      const toggle = supportingMarkup
        ? `<button type="button" class="nav-section-toggle" data-section-toggle aria-controls="${sectionId}-children" aria-expanded="false" aria-label="Expand ${esc(s.title)}"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m5 3 5 5-5 5"/></svg></button>`
        : "";
      return `        <li class="nav-section" id="${sectionId}" data-section-label="${esc(s.title)}"><div class="nav-section-row">${toggle}<a href="#/section/${s.number}" data-route="#/section/${s.number}" data-category="${sectionCategory(s.number)}" aria-label="${esc(s.title)}" title="${esc(s.title)}"><span class="nav-kind"><span class="nav-icon">${sectionIcon(s.number)}</span></span><span class="nav-title t">${esc(s.title)}</span><span class="nav-number">${esc(s.number)}</span></a></div>${supportingMarkup ? `<div id="${sectionId}-children" hidden>${supportingMarkup}</div>` : ""}</li>`;
    })
    .join("\n");

  const data = {
    readme: {
      title: readme.title,
      description: readme.description,
      ...(publication
        ? {
            source: readme.source,
            unitKey: sourceUnitKey(readme.source ?? ""),
          }
        : { html: readme.html }),
    },
    sections: preparedSections.map((s) => ({
      number: s.number,
      title: s.title,
      description: s.description,
      ...(publication
        ? { source: s.source, unitKey: sourceUnitKey(s.source ?? "") }
        : { html: s.html }),
      supporting: (s.supporting ?? []).map((document) =>
        publication
          ? {
              ...document,
              unitKey: sourceUnitKey(document.source ?? ""),
              html: undefined,
            }
          : document,
      ),
      category: sectionCategory(s.number),
      icon: sectionIcon(s.number),
      code: SECTION_CODES[Number(s.number) - 1] || "SEC",
    })),
    publication,
    units:
      interactive || publication
        ? {}
        : Object.fromEntries(
            [...publicationUnits.entries()].map(([key, unit]) => [
              key,
              {
                key,
                html: unit.html,
                digest: unit.digest,
              },
            ]),
          ),
  };

  const unitBodyPlaceholder = (key) => `<!--arcshape-unit-body:${esc(key)}-->`;
  const staticDocumentFallback = [readme, ...preparedSections]
    .map((document, i) => {
      if (!interactive) {
        const documentBody = publication
          ? unitBodyPlaceholder(sourceUnitKey(document.source ?? ""))
          : document.html;
        return `<article id="static-${i}"><h1>${esc(document.title)}</h1>${documentBody}${(
          document.supporting ?? []
        )
          .map((supporting) => {
            const artifact = typedSourceByPath.get(supporting.source);
            const supportingBody = publication
              ? unitBodyPlaceholder(sourceUnitKey(supporting.source ?? ""))
              : supporting.html;
            return artifact
              ? `<section><h2><a href="#static-artifact-${esc(artifact.localId)}">${esc(supporting.title)}</a></h2><p>Open the architecture artifact detail below.</p></section>`
              : `<section><h2>${esc(supporting.title)}</h2>${supportingBody}</section>`;
          })
          .join("")}</article>`;
      }
      const key = sourceUnitKey(document.source ?? "");
      const href = fallbackUnitHref(key);
      const supporting = (document.supporting ?? [])
        .map((item) => {
          const artifact = typedSourceByPath.get(item.source);
          const itemHref = fallbackUnitHref(
            artifact?.unitKey ?? sourceUnitKey(item.source ?? ""),
          );
          if (!itemHref) return "";
          return `<li><a href="${esc(itemHref)}">${esc(item.title)}${artifact ? ` · ${esc(artifact.id)}` : ""}</a></li>`;
        })
        .filter(Boolean)
        .join("");
      return `<article id="static-${i}"><h1>${esc(document.title)}</h1>${document.description ? `<p>${esc(document.description)}</p>` : ""}${href ? `<p><a href="${esc(href)}">Read ${esc(document.title)}</a></p>` : ""}${supporting ? `<h2>Documents and artifacts</h2><ul>${supporting}</ul>` : ""}</article>`;
    })
    .join("");
  const staticArtifactFallback = publication?.nodes?.length
    ? interactive
      ? `<nav aria-label="Static artifacts"><h2>Architecture artifacts</h2><ol>${publication.nodes
          .map((node) => {
            const href = fallbackUnitHref(node.unitKey);
            return href
              ? `<li><a href="${esc(href)}">${esc(node.title)} · ${esc(node.id)}</a></li>`
              : "";
          })
          .join("")}</ol></nav>`
      : `<nav aria-label="Static artifacts"><h2>Architecture artifacts</h2><ol>${publication.nodes
          .map(
            (node) =>
              `<li><a href="#static-artifact-${esc(node.localId)}">${esc(node.title)} · ${esc(node.id)}</a></li>`,
          )
          .join("")}</ol></nav>${publication.nodes
          .map((node) => {
            const unit = publicationUnits.get(node.unitKey);
            const body =
              unit && node.unitKey
                ? unitBodyPlaceholder(node.unitKey)
                : "<p>Source body is unavailable in this publication.</p>";
            return `<article id="static-artifact-${esc(node.localId)}"><h1>${esc(node.title)}</h1><p>${esc(node.summary || "")}</p>${body}<p><a href="#">Back to architecture documents</a></p></article>`;
          })
          .join("")}`
    : "";

  const snapshotUnitRanges = {};
  let staticUnitBodyStore = "";
  if (publication && !interactive) {
    const rawStaticUnitBodyStore = [
      `<style>.site,.nav,#nav-backdrop{display:none!important}html,body,#shell,#main{height:auto!important;overflow:visible!important}.native-viewport iframe,.native-inspector,.native-workspace-head,.native-workspace-context{display:none!important}
${staticDiagramStyle}</style>`,
      `<nav aria-label="Static documents">${[readme, ...preparedSections].map((document, i) => `<a href="#static-${i}">${esc(document.title)}</a> `).join("")}</nav>`,
      staticDocumentFallback,
      staticArtifactFallback,
    ].join("");
    const bodyStore = buildSnapshotUnitBodyStore(
      rawStaticUnitBodyStore,
      publicationUnits,
    );
    staticUnitBodyStore = bodyStore.html;
    Object.assign(snapshotUnitRanges, bodyStore.ranges);
    data.units = snapshotUnitRanges;
  }

  const lines = [
    "<!DOCTYPE html>",
    '<html lang="en">',
    "<head>",
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    '<link rel="icon" href="data:,">',
    `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; ${interactive ? "frame-src 'self'; " : ""}script-src ${interactive ? "'self' " : ""}'sha256-${createHash("sha256").update(`\n${pageScript}\n`).digest("base64")}'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">`,
    '<meta name="color-scheme" content="light dark">',
    `<title>ArcShape — ${esc(stackName)} arc42 Architecture Snapshot</title>`,
    `<style>\n${style}\n${nativeReaderStyle}\n${semanticColorStyle}\n</style>`,
    "</head>",
    "<body>",
    '<a class="skip" href="#main">Skip to content</a>',
    '<header class="site">',
    '<div class="header-inner">',
    `<h1><a class="brand-home" href="https://arcshape.dev" target="_blank" rel="noopener noreferrer" aria-label="ArcShape public site">${brandMark}<span class="brand-title">ArcShape</span></a></h1>`,
    `<span class="project-context" title="${esc(stackName)} · arc42">${esc(stackName)} · arc42</span>`,
    `<nav class="primary-nav" aria-label="Primary navigation"><a href="#/" data-route="#/">Documentation</a>${publication ? ' <a href="#/views" data-route="#/views">Views</a>' : ""}${publication?.nodes?.length ? ' <a href="#/explorer" data-route="#/explorer">Explorer</a>' : ""}</nav>`,
    '<span class="spacer"></span>',
    '<select class="appearance" id="appearance" aria-label="Appearance"><option value="auto">System</option><option value="light">Light</option><option value="dark">Dark</option></select>',
    '<button type="button" class="iconbtn" id="ov-find" aria-haspopup="dialog" aria-label="Search (/)" title="Search (/)"><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="6.8" cy="6.8" r="4.4"/><path d="m10.2 10.2 3 3"/></svg></button>',
    '<button type="button" class="iconbtn mobile-nav-toggle" id="mobile-nav-toggle" aria-controls="arc42-nav" aria-expanded="false" aria-label="Open sections navigation" title="Open navigation"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 4h12M2 8h12M2 12h12"/></svg></button>',
    '<button type="button" class="iconbtn" id="keys-open" aria-haspopup="dialog" aria-label="Keyboard shortcuts (?)" title="Keyboard shortcuts (?)">?</button>',
    "</div>",
    "</header>",
    '<div id="shell">',
    '<aside class="nav" id="arc42-nav" aria-label="arc42 sections">',
    '  <div class="nav-heading"><h2>Sections</h2><button type="button" class="iconbtn" id="nav-collapse" aria-label="Collapse navigation" aria-expanded="true" title="Collapse navigation"><svg viewBox="0 0 16 16" aria-hidden="true"><rect x="2" y="2" width="12" height="12" rx="1"/><path d="M6 2v12"/></svg></button><button type="button" class="iconbtn" id="nav-close" aria-label="Close navigation" title="Close navigation"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 4 8 8M12 4l-8 8"/></svg></button></div>',
    "  <ol>",
    navItems,
    "  </ol>",
    '  <div class="nav-foot">',
    '    <div class="prevnext">',
    '      <a id="nav-prev" href="#/" aria-label="Previous section"></a>',
    '      <a id="nav-next" href="#/" aria-label="Next section"></a>',
    "    </div>",
    "  </div>",
    "</aside>",
    '<button type="button" id="nav-backdrop" aria-label="Close navigation" hidden></button>',
    '<main id="main">',
    '  <div id="content"></div>',
    publication && !interactive
      ? `<noscript id="arcshape-snapshot-unit-bodies">${staticUnitBodyStore}</noscript>`
      : `<noscript><style>.site,.nav,#nav-backdrop{display:none!important}html,body,#shell,#main{height:auto!important;overflow:visible!important}.native-viewport iframe,.native-inspector,.native-workspace-head,.native-workspace-context{display:none!important}
${staticDiagramStyle}</style><nav aria-label="Static documents">${[readme, ...preparedSections].map((document, i) => `<a href="#static-${i}">${esc(document.title)}</a> `).join("")}</nav>${staticDocumentFallback}</noscript>`,
    publication && !interactive
      ? ""
      : staticArtifactFallback
        ? `<noscript>${staticArtifactFallback}</noscript>`
        : "",
    "</main>",
    "</div>",
    '<div class="dlg" id="find" role="dialog" aria-modal="true" aria-labelledby="find-title" hidden>',
    '<div class="dlgbox">',
    `  <input id="find-input" type="text" placeholder="Search ${esc(stackName)} docs…" aria-label="Search query" autocomplete="off">`,
    '  <ul id="find-results"></ul>',
    "</div>",
    "</div>",
    '<dialog class="keys-dialog" id="keys" aria-labelledby="keys-title">',
    '<div class="dlgbox keysbox">',
    '  <h2 id="keys-title">Keyboard shortcuts</h2>',
    "  <dl>",
    "    <dt><kbd>/</kbd></dt><dd>Search the overview and all sections</dd>",
    "    <dt><kbd>←</kbd> / <kbd>→</kbd></dt><dd>Previous / next section</dd>",
    "    <dt><kbd>?</kbd></dt><dd>Show this list</dd>",
    "    <dt><kbd>Esc</kbd></dt><dd>Close dialogs</dd>",
    "  </dl>",
    `  <p class="publication-revision">Publication revision: ${revisionShort}</p>`,
    '  <p style="margin:0; padding:0.6rem 0.9rem 0.9rem; text-align:right;"><button type="button" id="keys-close">Close</button></p>',
    "</div>",
    "</dialog>",
    '<p class="toast" id="toast" role="status" aria-live="polite"></p>',
    `<script id="arc42-data" type="application/json">${stableJson(data)}</script>`,
    `<script>\n${pageScript}\n</script>`,
    "</body>",
    "</html>",
  ];
  return `${lines.filter((l) => l !== "").join("\n")}\n`;
}

/** Render one already-sanitized publication unit as a script-free folder fallback. */
export function buildStaticUnitFallbackHtml(unit) {
  if (!unit || typeof unit.title !== "string" || typeof unit.html !== "string")
    throw new TypeError("A static fallback requires a published unit.");
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; script-src 'none'; base-uri 'self'; form-action 'none'">
<base href="../../index.html">
<title>${esc(unit.title)} · ArcShape architecture</title>
<style>:root{${lightBlock}}@media(prefers-color-scheme:dark){:root{${darkBlock}}}body{font-family:system-ui,sans-serif;line-height:1.55;max-width:76rem;margin:2rem auto;padding:0 1rem;color:var(--text);background:var(--bg)}nav{margin-bottom:2rem}pre{overflow:auto}svg{max-width:100%;height:auto}.native-viewport iframe,.native-inspector,.native-workspace-head,.native-workspace-context{display:none!important}
${nativeReaderStyle}
${semanticColorStyle}
${staticDiagramStyle}</style>
</head>
<body>
<nav aria-label="Publication"><a href="#/">Back to architecture overview</a></nav>
<main><article><h1>${esc(unit.title)}</h1>${unit.summary ? `<p>${esc(unit.summary)}</p>` : ""}${unit.html}</article></main>
</body>
</html>
`;
}
