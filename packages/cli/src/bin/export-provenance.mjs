/** Render escaped, body-free source evidence for an external Markdown adapter. */
export function renderExportProvenance(projection, selectedSource) {
  const units = projection.units.filter(
    (unit) => !selectedSource || unit.source === selectedSource,
  );
  const rows = units.map((unit) => {
    const observed = projection.observations.get(unit.source) ?? {};
    return `<tr><td>${escapeHtml(unit.source)}</td><td>${escapeHtml(unit.identity)}</td><td>${escapeHtml(unit.lifecycle)}</td><td>${escapeHtml(unit.pin ?? "unchecked")}</td><td>${renderObservation(observed.native)}</td><td>${renderObservation(observed.product)}</td></tr>`;
  });
  const unsupported =
    !selectedSource && projection.unsupported.length
      ? `<h3>Unsupported or unselected architecture units</h3><ul>${projection.unsupported
          .map(
            (unit) =>
              `<li>${escapeHtml(unit.id)} — ${escapeHtml(unit.source)}</li>`,
          )
          .join("")}</ul>`
      : "";
  return `<section><h2>ArcShape source provenance</h2><p>Snapshot <code>${escapeHtml(projection.sourceFingerprint)}</code>; lifecycle selection: ${projection.statuses.map(escapeHtml).join(", ") || "none"}.</p><p>Native ArcShape citations and optional ProductShape checks are independent observations. A current pin reports content identity; it does not report approval or implementation conformance.</p><table><thead><tr><th>Source</th><th>Identity</th><th>Lifecycle</th><th>Pin</th><th>Native</th><th>ProductShape</th></tr></thead><tbody>${rows.join("")}</tbody></table>${unsupported}<p>External exports do not implement qualified ArcShape Explorer artifact routes, desktop interactions, or interactive native-diagram viewers. Native and Mermaid source documents remain readable references; remote target acceptance is not represented as verified. Confluence link fragments are preserved from Markdown; heading-anchor conventions and remote fragment resolution are not verified.</p></section>`;
}

function renderObservation(observation = {}) {
  const details = [
    observation.state ?? "unchecked",
    observation.availability
      ? `availability ${observation.availability}`
      : null,
    observation.asOf ? `as of ${observation.asOf}` : null,
    observation.checked ? `${observation.checked} checked` : null,
    observation.cause ? `cause ${observation.cause}` : null,
    observation.message ?? null,
    ...(observation.citations ?? []).map((citation) => {
      const target = citation.href ?? citation.targetPath ?? citation.id;
      return `${citation.status ?? "unchecked"}${citation.navigationStatus ? ` / navigation ${citation.navigationStatus}` : ""}${target ? ` → ${target}` : ""}`;
    }),
  ]
    .filter(Boolean)
    .map(escapeHtml);
  return `<span>${details.join("; ")}</span>`;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
