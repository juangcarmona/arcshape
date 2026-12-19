// Shared canonical knowledge inspector for SVG and legacy diagram readers.
export function inspectDiagramEntity(figure, { theme, selections }) {
  const panel = figure.querySelector("[data-diagram-inspector]");
  if (!panel) return null;
  if (panel.dataset.initialized) return panel;
  panel.dataset.initialized = "true";
  const data = JSON.parse(panel.dataset.diagramInspector);
  const select = panel.querySelector("select");
  const detail = panel.querySelector(".native-inspector-detail");
  let renderedId = null;
  function show(id) {
    select.value = data.shapes.some((shape) => shape.id === id) ? id : "";
    if (renderedId === select.value) return;
    renderedId = select.value;
    detail.replaceChildren();
    if (!select.value) return;
    const shape = data.shapes.find((item) => item.id === select.value);
    const binding = Object.hasOwn(data.nodes, shape.id)
      ? data.nodes[shape.id]
      : null;
    const title = document.createElement("h3");
    title.className =
      (binding?.title || shape.label) === shape.label
        ? "native-entity-title"
        : "";
    title.textContent = binding?.title || shape.label;
    detail.appendChild(title);
    if (!binding) {
      const note = document.createElement("p");
      note.textContent = data.unavailable?.includes(shape.id)
        ? "The bound architecture entity is outside this publication's lifecycle selection."
        : "No canonical architecture entity is bound to this component.";
      detail.appendChild(note);
      return;
    }
    const kind = document.createElement("p");
    kind.className = "native-entity-kind";
    kind.dataset.semanticKind = binding.type;
    kind.textContent = `${binding.type.replace(/-/g, " ")} · ${binding.status}`;
    detail.appendChild(kind);
    if (
      binding.summary?.trim() &&
      binding.summary?.trim().toLowerCase() !==
        binding.title?.trim().toLowerCase()
    ) {
      const summary = document.createElement("p");
      summary.className = "native-entity-summary";
      summary.textContent = binding.summary;
      detail.appendChild(summary);
    }
    const primaryFields = {
      "building-block": ["responsibility", "Responsibility"],
      interface: ["interface-contract", "Contract"],
      connection: ["interaction", "Interaction"],
      participant: ["boundary", "Boundary"],
    };
    const [primaryField, primaryLabel] = primaryFields[binding.type] || [];
    const responsibility = (binding.fields || []).find(
      (field) => field.field === primaryField,
    );
    if (responsibility) {
      const responsibilityDetail = document.createElement("details");
      responsibilityDetail.className = "native-entity-responsibility";
      responsibilityDetail.open = true;
      const heading = document.createElement("summary");
      heading.textContent = primaryLabel;
      const text = document.createElement("p");
      text.textContent = Array.isArray(responsibility.value)
        ? responsibility.value.join(", ")
        : responsibility.value;
      responsibilityDetail.append(heading, text);
      detail.appendChild(responsibilityDetail);
    }
    const actions = document.createElement("div");
    actions.className = "native-entity-actions";
    detail.appendChild(actions);
    const reader = window.arcshapeReader;
    const sourceRoute = reader?.entitySourceRoute(binding.id);
    const body = document.createElement("div");
    body.className = "native-entity-body doc-body";
    body.hidden = true;
    let loaded = false;
    let request = 0;
    if (sourceRoute) {
      const read = document.createElement("button");
      read.type = "button";
      read.textContent = "Read definition";
      actions.appendChild(read);
      const documentLink = document.createElement("a");
      const documentQuery = /[?&]a=(light|dark)/.exec(location.hash);
      documentLink.href =
        sourceRoute + (documentQuery ? `?a=${documentQuery[1]}` : "");
      documentLink.textContent = "Read document";
      actions.appendChild(documentLink);
      read.addEventListener("click", () => {
        if (loaded) {
          body.hidden = !body.hidden;
          read.textContent = body.hidden
            ? "Read definition"
            : "Hide definition";
          read.setAttribute("aria-expanded", String(!body.hidden));
          return;
        }
        const currentRequest = ++request;
        const route = location.hash.split("?")[0];
        const current = () =>
          currentRequest === request &&
          figure.isConnected &&
          body.isConnected &&
          select.value === shape.id &&
          location.hash.split("?")[0] === route;
        read.disabled = true;
        read.textContent = "Loading definition…";
        reader
          .readEntityDefinition(binding.id)
          .then((definition) => {
            if (!current()) return;
            // Parse in an inert template: nested diagrams remain static and do
            // not start a second viewer or duplicate a live frame.
            const template = document.createElement("template");
            template.innerHTML = definition.html;
            for (const nested of template.content.querySelectorAll(
              "figure.native-diagram",
            )) {
              const uml = nested.querySelector("svg.uml-canvas");
              if (uml) {
                const caption = document.createElement("figcaption");
                caption.textContent =
                  "UML component diagram · Component · Provided interface · Usage dependency";
                const drawing = uml.cloneNode(true);
                drawing.removeAttribute("tabindex");
                for (const item of drawing.querySelectorAll(
                  "[data-uml-element]",
                )) {
                  for (const attr of [
                    "data-uml-element",
                    "tabindex",
                    "role",
                    "aria-pressed",
                  ])
                    item.removeAttribute(attr);
                }
                nested.replaceChildren(drawing, caption);
                nested.removeAttribute("data-uml-diagram");
                nested.removeAttribute("data-native-diagram");
                nested.className = "uml-diagram-static";
                continue;
              }
              const image = nested.querySelector(".native-viewport > img, img");
              if (image) {
                nested.replaceChildren(image.cloneNode(true));
                nested.removeAttribute("data-native-diagram");
              } else nested.remove();
            }
            for (const element of template.content.querySelectorAll(
              "iframe, .native-inspector, .native-open, .native-workspace-actions",
            ))
              element.remove();
            const prefix = `context-${data.returnRoute.split("diagram=")[1]?.slice(0, 20) || "figure"}-${shape.id}-`;
            const ids = new Map();
            for (const element of template.content.querySelectorAll("[id]")) {
              const id = element.id;
              ids.set(id, prefix + id);
              element.id = prefix + id;
            }
            for (const element of template.content.querySelectorAll("*")) {
              for (const attribute of [...element.attributes]) {
                let value = attribute.value.replace(
                  /url\(#([^)]*)\)/g,
                  (match, id) => (ids.has(id) ? `url(#${ids.get(id)})` : match),
                );
                if (value.startsWith("#") && ids.has(value.slice(1)))
                  value = `#${ids.get(value.slice(1))}`;
                if (
                  attribute.name === "aria-labelledby" ||
                  attribute.name === "aria-describedby"
                )
                  value = value
                    .split(/\s+/)
                    .map((id) => ids.get(id) || id)
                    .join(" ");
                if (value !== attribute.value)
                  element.setAttribute(attribute.name, value);
              }
            }
            body.replaceChildren(template.content);
            loaded = true;
            body.hidden = false;
            read.textContent = "Hide definition";
            read.setAttribute("aria-expanded", "true");
          })
          .catch(() => {
            if (!current()) return;
            read.textContent = "Retry definition";
            body.hidden = true;
          })
          .finally(() => {
            if (current()) read.disabled = false;
          });
      });
    }
    const link = document.createElement("a");
    const from = data.returnRoute + "&node=" + encodeURIComponent(shape.id);
    const params = new URLSearchParams({ view: data.viewId, from });
    const appearance = /[?&]a=(light|dark)/.exec(location.hash);
    if (appearance) params.set("a", appearance[1]);
    link.href = "#/artifact/" + encodeURIComponent(binding.id) + "?" + params;
    link.textContent = "Open in scoped Explorer";
    actions.appendChild(link);
    for (const view of binding.scopedViews || []) {
      const next = document.createElement("a");
      const query = new URLSearchParams(params);
      query.set("view", view.id);
      next.href = "#/artifact/" + encodeURIComponent(binding.id) + "?" + query;
      next.textContent = `Explore ${view.c4Level || view.perspective} view: ${view.title}`;
      const item = document.createElement("p");
      item.appendChild(next);
      detail.appendChild(item);
    }
    detail.appendChild(body);
    if (binding.readingGroups) {
      for (const group of binding.readingGroups) {
        const section = document.createElement("section");
        section.className = "native-reading-group";
        section.dataset.readingGroup = group.key;
        const heading = document.createElement("h4");
        heading.textContent = group.label;
        const list = document.createElement("ul");
        for (const item of group.items) {
          const row = document.createElement("li");
          const related = document.createElement("a");
          related.href =
            reader?.entitySourceRoute(item.id) ||
            "#/artifact/" + encodeURIComponent(item.id) + "?" + params;
          if (appearance && related.hash && !related.hash.includes("?"))
            related.href += "?a=" + appearance[1];
          related.textContent = item.title;
          const bound = data.shapes.find(
            (shape) => data.nodes[shape.id]?.id === item.id,
          );
          if (bound)
            related.addEventListener("click", (event) => {
              if (
                event.ctrlKey ||
                event.metaKey ||
                event.shiftKey ||
                event.altKey ||
                event.button
              )
                return;
              event.preventDefault();
              select.value = bound.id;
              select.dispatchEvent(new Event("change", { bubbles: true }));
            });
          row.appendChild(related);
          if (item.connections?.length) {
            const connections = document.createElement("ul");
            connections.className = "native-reading-connections";
            for (const connection of item.connections) {
              const entry = document.createElement("li");
              const link = document.createElement("a");
              link.href =
                reader?.entitySourceRoute(connection.id) ||
                "#/artifact/" +
                  encodeURIComponent(connection.id) +
                  "?" +
                  params;
              if (appearance && link.hash && !link.hash.includes("?"))
                link.href += "?a=" + appearance[1];
              link.textContent = connection.title;
              entry.appendChild(link);
              connections.appendChild(entry);
            }
            row.appendChild(connections);
          } else if (item.description && item.description !== item.title) {
            const description = document.createElement("p");
            description.textContent = item.description;
            row.appendChild(description);
          }
          list.appendChild(row);
        }
        section.append(heading, list);
        detail.appendChild(section);
      }
    }
    const knowledgeGroups =
      binding.readingGroups && binding.knowledge?.length
        ? [
            [
              "Decisions",
              binding.knowledge.filter(
                (item) => item.type === "architecture-decision",
              ),
            ],
            [
              "Quality",
              binding.knowledge.filter(
                (item) => item.type === "quality-scenario",
              ),
            ],
            [
              "Risks and debt",
              binding.knowledge.filter((item) =>
                ["risk", "technical-debt"].includes(item.type),
              ),
            ],
            [
              "Other knowledge",
              binding.knowledge.filter(
                (item) =>
                  ![
                    "architecture-decision",
                    "quality-scenario",
                    "risk",
                    "technical-debt",
                  ].includes(item.type),
              ),
            ],
          ].filter(([, items]) => items.length)
        : [["Related knowledge", binding.knowledge]];
    for (const [label, items] of [
      ...(!binding.readingGroups
        ? [["Interfaces and connections", binding.interfacesAndConnections]]
        : []),
      ...knowledgeGroups,
    ]) {
      if (!Array.isArray(items)) continue;
      const section = document.createElement("section");
      const heading = document.createElement("h4");
      heading.textContent = label;
      section.appendChild(heading);
      if (!items.length) {
        const note = document.createElement("p");
        note.textContent = "No links are recorded in this publication.";
        section.appendChild(note);
      } else {
        const list = document.createElement("ul");
        const byIdentity = new Map();
        for (const item of items) {
          if (!byIdentity.has(item.id)) byIdentity.set(item.id, []);
          byIdentity.get(item.id).push(item);
        }
        for (const facts of byIdentity.values()) {
          const item = facts[0];
          const row = document.createElement("li");
          const related = document.createElement("a");
          related.href =
            "#/artifact/" + encodeURIComponent(item.id) + "?" + params;
          related.textContent = item.title;
          row.appendChild(related);
          const meanings = facts.map(
            (fact) =>
              ({
                "incoming:decides-for": "Decision affecting this element",
                "outgoing:motivated-by": "Rationale",
                "incoming:concerns": "Quality scenario concerns this element",
                "incoming:affects": "Risk or debt affects this element",
                "outgoing:implements-interfaces": "Implements this interface",
                "incoming:owner": "Interface owned by this element",
                "incoming:source": "Connection starts here",
                "incoming:destination": "Connection ends here",
                "outgoing:source": "Connection source",
                "outgoing:destination": "Connection destination",
                "outgoing:owner": "Provided by",
                "incoming:implements-interfaces": "Implemented by",
              })[fact.direction + ":" + fact.relation] ||
              `${fact.type.replace(/-/g, " ")} · ${fact.direction} ${fact.relation}`,
          );
          const description = document.createElement("small");
          description.textContent =
            " · " +
            [...new Set(meanings)].join("; ") +
            (item.status && item.status !== "current"
              ? " · " + item.status
              : "");
          row.appendChild(description);
          if (
            item.type === "architecture-decision" &&
            reader?.entitySourceRoute(item.id)
          ) {
            const readDecision = document.createElement("a");
            readDecision.className = "native-read-decision";
            readDecision.href =
              reader.entitySourceRoute(item.id) +
              (appearance ? "?a=" + appearance[1] : "");
            readDecision.textContent = "Read decision";
            row.appendChild(readDecision);
          }
          list.appendChild(row);
        }
        section.appendChild(list);
      }
      detail.appendChild(section);
    }
    const technical = document.createElement("details");
    const heading = document.createElement("summary");
    heading.textContent = "Facts and provenance";
    technical.appendChild(heading);
    const rows = document.createElement("dl");
    for (const [label, value] of [
      ["Identifier", binding.id],
      ["Kind", binding.type],
      ["Lifecycle", binding.status],
      ["Source", binding.source],
      ["View", data.viewTitle],
      ["View source", data.viewSource],
      ...(binding.fields || []).map((field) => [
        field.field,
        Array.isArray(field.value)
          ? field.value.join(", ")
          : String(field.value),
      ]),
    ]) {
      const term = document.createElement("dt");
      term.textContent = label;
      const description = document.createElement("dd");
      description.textContent = value;
      rows.append(term, description);
    }
    for (const group of binding.readingGroups || []) {
      for (const item of group.items)
        for (const fact of item.facts) {
          const key = document.createElement("dt");
          key.textContent = group.label + " · " + item.title;
          const value = document.createElement("dd");
          value.textContent = `${fact.from} → ${fact.to} · ${fact.source}, ${fact.field}${fact.line ? ":" + fact.line : ""}`;
          rows.append(key, value);
        }
    }
    technical.appendChild(rows);
    if (binding.relations?.length) {
      const label = document.createElement("h4");
      label.textContent = "Authored relationships";
      technical.appendChild(label);
      const list = document.createElement("ul");
      for (const relation of binding.relations) {
        const item = document.createElement("li");
        item.textContent = `${relation.direction || "outgoing"} ${relation.relation}: ${relation.to} (${relation.source}, ${relation.field}${relation.line ? ":" + relation.line : ""})`;
        list.appendChild(item);
      }
      technical.appendChild(list);
    }
    detail.appendChild(technical);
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
    if (figure.hasAttribute("data-uml-diagram")) {
      figure.dispatchEvent(
        new CustomEvent("uml-selection", { detail: select.value }),
      );
      return;
    }
    const frame = figure.querySelector("iframe");
    const selection = select.value ? { kind: "focus", id: select.value } : null;
    selections.set(frame.getAttribute("src"), selection);
    frame.contentWindow?.postMessage(
      { v: 1, type: "configure", theme: theme(), selection },
      "*",
    );
  });
  const frameKey = figure.querySelector("iframe")?.getAttribute("src");
  if (frameKey) selections.set(frameKey, null);
  const query = new URLSearchParams(location.hash.split("?")[1] || "");
  if (query.get("diagram") === figure.id.slice("diagram-".length)) {
    const id = query.get("node") || "";
    show(id);
    if (select.value && frameKey)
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
