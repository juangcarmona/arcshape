import { ARTIFACT_TYPES } from "../../architecture-artifacts/registry.mjs";
import { TEMPLATE_ROUTES } from "./routes.mjs";

const SUMMARIES = Object.freeze({
  "context-definition":
    "Use for a locally owned architecture context; link product meaning only after reviewed binding.",
  "architecture-view":
    "Use to name a structural, runtime, or deployment view over stable artifact IDs.",
  stakeholder:
    "Use to record an actor and the concerns that shape architecture decisions.",
  constraint:
    "Use for a technical or environmental limit and the artifacts it applies to.",
  "solution-approach":
    "Use to explain an architecture choice and its rationale.",
  participant:
    "Use for an actor or external system participating in runtime behavior.",
  "building-block":
    "Use for a responsibility with an independent identity, review boundary, or reusable context.",
  interface:
    "Use for a contract exposed by a block, including compatibility and error behavior.",
  connection: "Use for one declared interaction between architecture elements.",
  "runtime-scenario":
    "Use for an observable flow through declared interfaces or connections.",
  "deployment-environment":
    "Use to describe the purpose and operational boundary of an environment.",
  "infrastructure-node":
    "Use for an infrastructure responsibility and optional containment.",
  deployment:
    "Use to map a software block to an infrastructure target and environment.",
  "crosscutting-concept":
    "Use for a design rule that applies across named artifacts or explicitly everywhere.",
  "architecture-decision":
    "Use for an explicit choice, its state, scope, and supersession links.",
  "quality-scenario":
    "Use for a measurable stimulus, response, and affected quality concern.",
  risk: "Use for an uncertain exposure and the artifacts it can affect.",
  "technical-debt":
    "Use for a known compromise, its cost, and affected artifacts.",
  "technical-term":
    "Use for a technical definition owned by architecture; cite external terminology when appropriate.",
});

const kinds = Object.keys(ARTIFACT_TYPES);
const missingSummaries = kinds.filter((kind) => !SUMMARIES[kind]);
const unknownSummaries = Object.keys(SUMMARIES).filter(
  (kind) => !Object.hasOwn(ARTIFACT_TYPES, kind),
);
if (missingSummaries.length || unknownSummaries.length) {
  throw new Error(
    `Template summary map does not match the artifact registry. Missing: ${missingSummaries.join(", ")}; unknown: ${unknownSummaries.join(", ")}.`,
  );
}

const descriptorFor = (kind) => ({
  kind,
  summary: SUMMARIES[kind],
  path: `families/${kind}.md`,
});

export function listTemplateGuidance() {
  return kinds.map(descriptorFor);
}

export function selectTemplateGuidance(routeId) {
  if (!Object.hasOwn(TEMPLATE_ROUTES, routeId))
    throw new RangeError(`Unknown architecture template route '${routeId}'.`);
  const route = TEMPLATE_ROUTES[routeId];

  return {
    id: routeId,
    task: route.task,
    templates: route.kinds.map(descriptorFor),
  };
}
