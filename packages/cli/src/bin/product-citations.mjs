import { relative, resolve, sep } from "node:path";
import {
  legacyProductCitationResult,
  verifyProductProviderCitations,
} from "../product-provider-v1.mjs";

/** Compatibility adapter for the established validation result fields. */
export async function verifyProductCitations({
  repositoryRoot,
  docsDir,
  productShapeCliPath,
  timeoutMs,
  maxOutputBytes,
}) {
  const root = resolve(repositoryRoot);
  const relativeDocs = relative(root, resolve(docsDir));
  const outsideRoot =
    relativeDocs === ".." ||
    relativeDocs.startsWith(`..${sep}`) ||
    relativeDocs.startsWith(sep);
  if (outsideRoot) {
    return {
      status: "unavailable",
      reason:
        "The selected documentation directory is outside the repository root.",
      citations: [],
      diagnostics: [],
      summary: { total: 0 },
    };
  }
  const outcome = await verifyProductProviderCitations({
    root,
    consumer: relativeDocs.split(sep).join("/") || ".",
    ...(productShapeCliPath ? { cliPath: productShapeCliPath } : {}),
    ...(timeoutMs !== undefined ? { timeoutMs } : {}),
    ...(maxOutputBytes !== undefined ? { maxOutputBytes } : {}),
  });
  return legacyProductCitationResult(outcome);
}
