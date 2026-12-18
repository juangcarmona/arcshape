import { describe, expect, it } from "vitest";
import { JSDOM } from "jsdom";
import {
  nativeFigure,
  nativeReaderScript,
} from "../packages/cli/src/arc42-site/native-viewer.mjs";

const diagram = {
  id: "0123456789abcdef0123",
  title: "Containers",
  width: 800,
  height: 400,
  svg: "<svg></svg>",
  inspector: {
    viewId: "arcshape:VIEW-CLI",
    viewTitle: "CLI view",
    viewSource: "view.md",
    returnRoute: "#/section/05?diagram=0123456789abcdef0123",
    shapes: [
      { id: "cli", label: "CLI" },
      { id: "provider", label: "Provider" },
    ],
    nodes: {
      cli: {
        id: "arcshape:BLK-CLI",
        title: "Command entry",
        type: "building-block",
        status: "current",
        source: "cli.md",
        summary: "Dispatch commands",
        fields: [{ field: "responsibility", value: "Dispatch" }],
        relations: [],
      },
    },
  },
};
function reader(hash) {
  const dom = new JSDOM(
    `<main id="main"><div id="content">${nativeFigure(diagram, true)}</div></main>`,
    {
      url: `https://example.test/index.html${hash}`,
      runScripts: "outside-only",
    },
  );
  const { window } = dom;
  window.ResizeObserver = class {
    observe() {}
    disconnect() {}
  };
  window.matchMedia = () => ({ matches: false, addEventListener() {} });
  window.requestAnimationFrame = (fn) => fn();
  window.HTMLElement.prototype.scrollIntoView = () => {};
  window.eval(nativeReaderScript);
  return dom;
}
describe("diagram inspector navigation", () => {
  it("shows canonical details and a scoped link for a keyboard selection, and reports unbound shapes", () => {
    const dom = reader("#/section/05");
    const { document, Event } = dom.window;
    const select = document.querySelector("select");
    select.value = "cli";
    select.dispatchEvent(new Event("change"));
    const detail = document.querySelector(".native-inspector-detail");
    expect(detail.textContent).toContain("Dispatch");
    expect(detail.textContent).toContain("cli.md");
    const link = detail.querySelector("a").getAttribute("href");
    const [route, query] = link.split("?");
    expect(route).toBe("#/artifact/arcshape%3ABLK-CLI");
    const params = new URLSearchParams(query);
    expect(params.get("view")).toBe("arcshape:VIEW-CLI");
    expect(params.get("from")).toBe(
      "#/section/05?diagram=0123456789abcdef0123&node=cli",
    );
    select.value = "provider";
    select.dispatchEvent(new Event("change"));
    expect(detail.textContent).toContain("No canonical architecture entity");
    expect(detail.querySelector("a")).toBeNull();
    dom.window.close();
  });
  it("restores the selected component on return and ignores unknown selections", () => {
    const dom = reader("#/section/05?diagram=0123456789abcdef0123&node=cli");
    expect(dom.window.document.querySelector("select").value).toBe("cli");
    expect(dom.window.document.activeElement.tagName).toBe("SELECT");
    dom.window.close();
    const unknown = reader(
      "#/section/05?diagram=0123456789abcdef0123&node=missing",
    );
    expect(unknown.window.document.querySelector("select").value).toBe("");
    expect(
      unknown.window.document.querySelector(".native-inspector-detail a"),
    ).toBeNull();
    unknown.window.close();
  });
});
