// Presentation state only: camera and selection never recompute the layout.
export function setupSvgCamera(figure, panel) {
  if (figure.dataset.umlInitialized) return;
  figure.dataset.umlInitialized = "true";
  const svg = figure.querySelector(".uml-canvas");
  const select = panel.querySelector("select");
  const zoomReadout = figure.querySelector("[data-uml-zoom-readout]");
  // Static readers receive a labelled drawing without inactive controls or
  // keyboard stops. Enable interaction only after the runtime is present.
  svg.setAttribute("tabindex", "0");
  svg.setAttribute(
    "aria-label",
    svg.getAttribute("aria-label") + "; use arrow keys to pan",
  );
  for (const item of svg.querySelectorAll("[data-uml-element]")) {
    item.setAttribute("tabindex", "0");
    item.setAttribute("role", "button");
    item.setAttribute("aria-pressed", "false");
  }
  const original = svg.getAttribute("viewBox").split(/\s+/).map(Number);
  let box = [...original];
  function update() {
    svg.setAttribute("viewBox", box.join(" "));
    svg.toggleAttribute("data-zoomed", box[2] !== original[2]);
    if (zoomReadout)
      zoomReadout.textContent = Math.round((original[2] / box[2]) * 100) + "%";
  }
  function highlight(id) {
    for (const item of svg.querySelectorAll("[data-uml-element]"))
      item.setAttribute("aria-pressed", String(item.dataset.umlElement === id));
  }
  function choose(id) {
    if (!id || ![...select.options].some((option) => option.value === id))
      return;
    select.value = id;
    select.dispatchEvent(new Event("change", { bubbles: true }));
  }
  figure.addEventListener("uml-selection", (event) => highlight(event.detail));
  highlight(select.value);
  svg.addEventListener("click", (event) => {
    if (dragged) {
      dragged = false;
      return;
    }
    const item = event.target.closest("[data-uml-element]");
    if (item) choose(item.dataset.umlElement);
  });
  svg.addEventListener("keydown", (event) => {
    const item = event.target.closest("[data-uml-element]");
    if (item && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      choose(item.dataset.umlElement);
      return;
    }
    const direction = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
    }[event.key];
    if (!direction) return;
    event.preventDefault();
    box[0] += direction[0] * box[2] * 0.06;
    box[1] += direction[1] * box[3] * 0.06;
    update();
  });
  for (const button of figure.querySelectorAll("[data-uml-zoom]"))
    button.addEventListener("click", () => {
      const action = button.dataset.umlZoom;
      if (action === "fit") box = [...original];
      else {
        const factor = action === "in" ? 0.8 : 1.25;
        const width = Math.max(
          original[2] / 5,
          Math.min(original[2] * 2, box[2] * factor),
        );
        const height = (width * original[3]) / original[2];
        box = [
          box[0] + (box[2] - width) / 2,
          box[1] + (box[3] - height) / 2,
          width,
          height,
        ];
      }
      update();
    });
  let drag = null;
  let dragged = false;
  svg.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    if (
      event.pointerType === "touch" &&
      !svg.hasAttribute("data-zoomed") &&
      !figure.querySelector("dialog").matches(":modal")
    )
      return;
    dragged = false;
    drag = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      box: [...box],
    };
  });
  svg.addEventListener("pointermove", (event) => {
    if (!drag || drag.id !== event.pointerId) return;
    const dx = event.clientX - drag.x,
      dy = event.clientY - drag.y;
    if (!dragged && Math.hypot(dx, dy) < 5) return;
    dragged = true;
    svg.setAttribute("data-dragging", "");
    svg.setPointerCapture(event.pointerId);
    const rect = svg.getBoundingClientRect();
    const scale = Math.max(drag.box[2] / rect.width, drag.box[3] / rect.height);
    box = [
      drag.box[0] - dx * scale,
      drag.box[1] - dy * scale,
      drag.box[2],
      drag.box[3],
    ];
    update();
  });
  const endDrag = () => {
    drag = null;
    svg.removeAttribute("data-dragging");
  };
  svg.addEventListener("pointerup", endDrag);
  svg.addEventListener("lostpointercapture", endDrag);
  svg.addEventListener("pointercancel", () => {
    endDrag();
    dragged = false;
  });
}
