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
function reader(hash, readerApi, fixture = diagram) {
  const dom = new JSDOM(
    `<main id="main"><div id="content">${nativeFigure(fixture, true)}</div></main>`,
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
  if (readerApi) window.arcshapeReader = readerApi;
  window.eval(nativeReaderScript);
  return dom;
}
describe("diagram inspector navigation", () => {
  it("links every parallel connection without repeating its peer or loading bodies", () => {
    const fixture = structuredClone(diagram);
    fixture.inspector.nodes.cli.readingGroups = [
      {
        key: "depends-on",
        label: "Outgoing connections",
        items: [
          {
            id: "arcshape:PROVIDER",
            title: "Provider",
            description: "Read prices",
            connections: [
              { id: "arcshape:READ", title: "Read prices", source: "read.md" },
              {
                id: "arcshape:RESERVE",
                title: "Reserve stock",
                source: "reserve.md",
              },
            ],
            facts: [],
          },
        ],
      },
    ];
    const requests = [];
    const dom = reader(
      "#/section/05?a=dark",
      {
        entitySourceRoute: (id) => "#/section/05/" + encodeURIComponent(id),
        readEntityDefinition: (id) => {
          requests.push(id);
          return Promise.resolve({ html: "" });
        },
      },
      fixture,
    );
    const select = dom.window.document.querySelector("select");
    select.value = "cli";
    select.dispatchEvent(new dom.window.Event("change"));
    const group = dom.window.document.querySelector(
      '[data-reading-group="depends-on"]',
    );
    expect(group.querySelectorAll(":scope > ul > li")).toHaveLength(1);
    const links = [...group.querySelectorAll(".native-reading-connections a")];
    expect(links.map((link) => [link.textContent, link.hash])).toEqual([
      ["Read prices", "#/section/05/arcshape%3AREAD?a=dark"],
      ["Reserve stock", "#/section/05/arcshape%3ARESERVE?a=dark"],
    ]);
    expect(group.querySelectorAll("p")).toHaveLength(0);
    expect(requests).toEqual([]);
    dom.window.close();
  });
  it.each([
    [
      "interface",
      "interface-contract",
      "Contract",
      "Retry the same request key without creating another order.",
    ],
    [
      "connection",
      "interaction",
      "Interaction",
      "Send the order request using the declared HTTP contract.",
    ],
  ])(
    "exposes %s knowledge without loading a source body",
    (type, field, label, value) => {
      const fixture = structuredClone(diagram);
      fixture.inspector.nodes.cli = {
        ...fixture.inspector.nodes.cli,
        title: "CLI",
        summary: "CLI",
        type,
        fields: [{ field, value }],
        interfacesAndConnections: [
          {
            id: "arcshape:PROVIDER",
            title: "Provider",
            type: "building-block",
            direction: "outgoing",
            relation: "owner",
          },
          {
            id: "arcshape:PROVIDER",
            title: "Provider",
            type: "building-block",
            direction: "incoming",
            relation: "implements-interfaces",
          },
        ],
        relations: [
          {
            direction: "outgoing",
            relation: "owner",
            to: "arcshape:PROVIDER",
            source: "contract.md",
            field: "owner",
            line: 8,
          },
          {
            direction: "incoming",
            relation: "implements-interfaces",
            to: "arcshape:PROVIDER",
            source: "provider.md",
            field: "implements-interfaces",
            line: 12,
          },
        ],
      };
      const requests = [];
      const dom = reader(
        "#/section/05",
        {
          entitySourceRoute: () => "#/section/05/contract",
          readEntityDefinition: (id) => {
            requests.push(id);
            return Promise.resolve({ html: "" });
          },
        },
        fixture,
      );
      const select = dom.window.document.querySelector("select");
      select.value = "cli";
      select.dispatchEvent(new dom.window.Event("change"));
      const detail = dom.window.document.querySelector(
        ".native-inspector-detail",
      );
      const primary = detail.querySelector(".native-entity-responsibility");
      expect(primary.open).toBe(true);
      expect(primary.querySelector("summary").textContent).toBe(label);
      expect(primary.textContent).toContain(value);
      expect(detail.querySelector(".native-entity-summary")).toBeNull();
      expect(detail.querySelectorAll(":scope > section a")).toHaveLength(1);
      expect(detail.textContent).toContain("Provided by; Implemented by");
      expect(detail.textContent).toContain("contract.md, owner:8");
      expect(detail.textContent).toContain(
        "provider.md, implements-interfaces:12",
      );
      expect(requests).toEqual([]);
      dom.window.close();
    },
  );
  it("keeps the existing frame in place when focused viewing closes or the route changes", () => {
    const dom = reader("#/section/05");
    const { document, Event, MessageEvent } = dom.window;
    const dialog = document.querySelector(".native-workspace");
    const frame = dialog.querySelector("iframe");
    const frameWindow = frame.contentWindow;
    dialog.showModal = () => dialog.setAttribute("open", "");
    dialog.close = () => dialog.removeAttribute("open");
    const focus = dialog.querySelector(".native-focus");
    focus.click();
    expect(dialog.querySelector("iframe")).toBe(frame);
    expect(frame.contentWindow).toBe(frameWindow);
    expect(document.activeElement).toBe(dialog.querySelector(".native-return"));
    dom.window.dispatchEvent(
      new MessageEvent("message", {
        source: frameWindow,
        data: { v: 1, type: "dismiss-focus" },
      }),
    );
    expect(document.activeElement).toBe(focus);
    expect(dialog.getAttribute("role")).toBe("none");
    focus.click();
    dom.window.history.replaceState(null, "", "#/section/06");
    dom.window.dispatchEvent(new Event("hashchange"));
    expect(dialog.getAttribute("role")).toBe("none");
    expect(dialog.querySelector("iframe")).toBe(frame);
    dom.window.close();
  });
  it("loads definitions only on request, retries failure, and ignores a replaced selection", async () => {
    const pending = [];
    const requests = [];
    const dom = reader("#/section/05", {
      entitySourceRoute: (id) =>
        id === "arcshape:BLK-CLI" ? "#/section/05/BLK-CLI" : null,
      readEntityDefinition: (id) => {
        requests.push(id);
        return new Promise((resolve, reject) =>
          pending.push({ resolve, reject }),
        );
      },
    });
    const { document, Event } = dom.window;
    const select = document.querySelector("select");
    const choose = (value) => {
      select.value = value;
      select.dispatchEvent(new Event("change"));
    };
    choose("cli");
    const button = () =>
      [...document.querySelectorAll("button")].find((item) =>
        /definition/i.test(item.textContent),
      );
    expect(requests).toEqual([]);
    expect(document.querySelector(".native-entity-summary").textContent).toBe(
      "Dispatch commands",
    );
    button().click();
    expect(requests).toEqual(["arcshape:BLK-CLI"]);
    pending[0].reject(new Error("unavailable"));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(button().textContent).toBe("Retry definition");
    button().click();
    choose("provider");
    pending[1].resolve({ html: "<p>Obsolete definition</p>" });
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(
      document.querySelector(".native-inspector-detail").textContent,
    ).not.toContain("Obsolete definition");
    choose("cli");
    button().click();
    pending[2].resolve({
      html: '<h3 id="responsibility">Responsibility</h3><figure class="native-diagram" data-native-diagram><div class="native-viewport"><img alt="Nested diagram" src="data:image/png;base64,AA=="><iframe></iframe></div><div class="native-inspector"></div></figure>',
    });
    await new Promise((resolve) => setTimeout(resolve, 0));
    const body = document.querySelector(".native-entity-body");
    expect(body.hidden).toBe(false);
    expect(
      body.querySelector("iframe, .native-inspector, [data-native-diagram]"),
    ).toBeNull();
    expect(body.querySelector("img").alt).toBe("Nested diagram");
    expect(body.querySelector("h3").id).not.toBe("responsibility");
    button().click();
    button().click();
    expect(requests).toHaveLength(3);
    dom.window.close();
  });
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
