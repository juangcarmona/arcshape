import { digest, record, model, verifyCitation, reviewCandidates, coverage } from "./kernel.mjs";

const namespace = "urn:example:architecture:arcshape";
const relation = (id, type, target) => ({ id, type, target });
const records = (contract) => [
  record("ARC-CONTRACT-PRODSHAPE-CLI", "contract", contract),
  record("ARC-ELEM-CITATION-ADAPTER", "element", "Consume CLI and preserve diagnostics", [
    relation("REL-ADAPTER-CLI", "consumes", "ARC-CONTRACT-PRODSHAPE-CLI"),
  ]),
  record("ARC-ELEM-PRODSHAPE-CLI", "element", "External provider of citation report", [
    relation("REL-PROVIDER-CLI", "provides", "ARC-CONTRACT-PRODSHAPE-CLI"),
  ]),
  record("ARC-RULE-VERIFICATION-VISIBILITY", "rule", "Unavailable verification cannot count as success", [
    relation("REL-RULE-CONTRACT", "governs", "ARC-CONTRACT-PRODSHAPE-CLI"),
  ]),
  record("ARC-VERIFY-CLI-FAILURES", "verification", "Check unavailable CLI and malformed JSON", [
    relation("REL-VERIFY-CONTRACT", "verifies", "ARC-CONTRACT-PRODSHAPE-CLI"),
  ]),
  record("ARC-VIEW-INTEGRATION", "view", "Select citation adapter contract", [
    relation("REL-VIEW-CONTRACT", "selects", "ARC-CONTRACT-PRODSHAPE-CLI"),
  ]),
  record("ARC-ELEM-UNRELATED", "element", "Unrelated synthetic element"),
];
const before = model(namespace, records("Synthetic JSON envelope v1"));
const after = model(namespace, records("Synthetic JSON envelope v2: changed report shape"));
const citation = {
  model: namespace,
  id: "ARC-CONTRACT-PRODSHAPE-CLI",
  digest: digest(before.byId.get("ARC-CONTRACT-PRODSHAPE-CLI").source),
  use: "dependency",
};
const output = {
  experiment: "Architecture methodology research: synthetic inputs, no repository mutation",
  realSourceContext: "ArcShape 00937e2b7a1417c7c0140da48358bc6c1da50aa6; scenario is hypothetical",
  scope: { parser: "not-implemented", federation: "not-implemented", architectureQuality: "not-evaluated" },
  beforeCitation: verifyCitation(citation, new Map([[namespace, before]])),
  afterCitation: verifyCitation(citation, new Map([[namespace, after]])),
  review: reviewCandidates(before, after),
  populationWithNoClassifications: coverage(["proposal.md", "integration-guide.md"], {}, []),
};
process.stdout.write(`${JSON.stringify(output, null, 2)}\n`);
