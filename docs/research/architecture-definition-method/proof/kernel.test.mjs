import test from "node:test";
import assert from "node:assert/strict";
import {
  digest, record, model, verifyCitation, reviewCandidates,
  acknowledgmentFingerprint, coverage,
} from "./kernel.mjs";

const ns = "urn:example:architecture:arcshape";
const edge = (id, type, target) => ({ id, type, target });
function fixture(contractText = "CLI JSON and exit status v1", adapterText = "adapter") {
  return model(ns, [
    record("CONTRACT", "contract", contractText),
    record("ADAPTER", "element", adapterText, [edge("R1", "consumes", "CONTRACT")]),
    record("PROVIDER", "element", "provider", [edge("R2", "provides", "CONTRACT")]),
    record("RULE", "rule", "fail visibly", [edge("R3", "governs", "CONTRACT")]),
    record("CHECK", "verification", "check failures", [edge("R4", "verifies", "CONTRACT")]),
    record("VIEW", "view", "integration view", [edge("R5", "selects", "CONTRACT")]),
    record("PARENT", "element", "parent"),
    record("CHILD", "element", "child", [edge("R6", "part-of", "PARENT")]),
  ]);
}
const cite = (m, id = "CONTRACT") => ({ model: m.namespace, id, digest: digest(m.byId.get(id).source) });
const verify = (c, m) => verifyCitation(c, new Map([[m.namespace, m]]));

test("LF, CRLF and lone CR have the same digest", () => {
  assert.equal(digest("a\nb\n"), digest("a\r\nb\r\n"));
  assert.equal(digest("a\nb\n"), digest("a\rb\r"));
});
test("BOM and textual edits are content changes", () => {
  assert.notEqual(digest("abc"), digest("\uFEFFabc"));
  assert.notEqual(digest("abc"), digest("abc "));
});
test("a matching citation does not assert conformance or approval", () => {
  const m = fixture();
  const result = verify(cite(m), m);
  assert.equal(result.freshness, "current");
  assert.equal(Object.hasOwn(result, "conformance"), false);
  assert.equal(Object.hasOwn(result, "approval"), false);
});
test("moving a file preserves citation freshness", () => {
  const m = fixture();
  const c = cite(m);
  m.byId.get("CONTRACT").path = "moved/contract.json";
  assert.equal(verify(c, m).freshness, "current");
});
test("changing source makes previous citation stale", () => {
  assert.equal(verify(cite(fixture()), fixture("v2")).freshness, "stale");
});
test("model namespaces prevent local-ID collisions", () => {
  const a = fixture();
  const b = model("urn:example:architecture:other", [record("CONTRACT", "contract", "other")]);
  const registry = new Map([[a.namespace, a], [b.namespace, b]]);
  assert.equal(verifyCitation(cite(a), registry).freshness, "current");
  assert.equal(verifyCitation({ ...cite(a), model: b.namespace }, registry).freshness, "stale");
});
test("unknown model is unavailable and freshness is unknown", () => {
  assert.equal(verifyCitation(cite(fixture()), new Map()).freshness, "unknown");
});
test("malformed digest is a different result from missing identity", () => {
  const m = fixture();
  assert.equal(verify({ ...cite(m), digest: "sha256:made-up" }, m).integrity, "malformed");
  assert.equal(verify({ ...cite(m), id: "ABSENT" }, m).resolution, "unresolved");
});
test("retired identity can resolve and retain lifecycle separately", () => {
  const retired = model(ns, [record("OLD", "contract", "tombstone", [], "retired")]);
  const result = verify(cite(retired, "OLD"), retired);
  assert.equal(result.resolution, "resolved");
  assert.equal(result.lifecycle, "retired");
});
test("duplicate local identity is rejected", () => {
  assert.throws(() => model(ns, [record("A", "element", "a"), record("A", "element", "b")]), /duplicate/);
});
test("unresolved relation target is rejected", () => {
  assert.throws(() => model(ns, [record("A", "element", "a", [edge("R", "consumes", "ABSENT")])]), /unresolved/);
});
test("relation endpoint types are checked", () => {
  assert.throws(() => model(ns, [record("A", "element", "a", [edge("R", "consumes", "B")]), record("B", "rule", "b")]), /endpoints/);
});
test("composition cycles are rejected", () => {
  assert.throws(() => model(ns, [
    record("A", "element", "a", [edge("R1", "part-of", "B")]),
    record("B", "element", "b", [edge("R2", "part-of", "A")]),
  ]), /cycle/);
});
test("multiple composition parents are rejected in the pilot dimension", () => {
  assert.throws(() => model(ns, [
    record("A", "element", "a", [edge("R1", "part-of", "B"), edge("R2", "part-of", "C")]),
    record("B", "element", "b"), record("C", "element", "c"),
  ]), /multiple composition/);
});
test("mutual interaction through contracts is permitted", () => {
  assert.doesNotThrow(() => model(ns, [
    record("A", "element", "a", [edge("R1", "provides", "CA"), edge("R2", "consumes", "CB")]),
    record("B", "element", "b", [edge("R3", "provides", "CB"), edge("R4", "consumes", "CA")]),
    record("CA", "contract", "ca"), record("CB", "contract", "cb"),
  ]));
});
test("contract change questions provider consumer rule and verification directly", () => {
  const result = reviewCandidates(fixture(), fixture("v2"));
  assert.deepEqual(result.candidates.map((c) => c.candidate).sort(), ["ADAPTER", "CHECK", "PROVIDER", "RULE"]);
});
test("view refresh is separate from semantic dependency review", () => {
  const result = reviewCandidates(fixture(), fixture("v2"));
  assert.deepEqual(result.representations, [{ view: "VIEW", cause: "CONTRACT" }]);
  assert.equal(result.candidates.some((c) => c.candidate === "VIEW"), false);
});
test("union of before/after retains a removed consumer edge", () => {
  const before = fixture();
  const records = [...fixture("v2").byId.values()].filter((r) => r.id !== "ADAPTER");
  records.push(record("ADAPTER", "element", "adapter", []));
  const result = reviewCandidates(before, model(ns, records));
  assert.equal(result.candidates.find((c) => c.candidate === "ADAPTER" && c.cause === "CONTRACT").disposition, "removed");
});
test("deleting a target still finds before-model consumers", () => {
  const before = model(ns, [record("C", "contract", "c"), record("A", "element", "a", [edge("R", "consumes", "C")])]);
  const after = model(ns, [record("A", "element", "a", [])]);
  assert.equal(reviewCandidates(before, after).candidates.some((c) => c.cause === "C" && c.candidate === "A"), true);
});
test("direct review does not recursively turn candidates into changes", () => {
  const base = [record("C", "contract", "v1"), record("A", "element", "a", [edge("R1", "consumes", "C")]), record("R", "rule", "r", [edge("R2", "governs", "A")])];
  const proposed = base.map((r) => r.id === "C" ? record("C", "contract", "v2") : r);
  const result = reviewCandidates(model(ns, base), model(ns, proposed));
  assert.deepEqual(result.candidates.map((c) => c.candidate), ["A"]);
});
test("acknowledgment is invalidated by candidate cause or policy changes", () => {
  const pick = (after, policy) => reviewCandidates(fixture(), after, policy).candidates.find((c) => c.candidate === "ADAPTER");
  const baseline = acknowledgmentFingerprint(pick(fixture("v2")));
  assert.notEqual(baseline, acknowledgmentFingerprint(pick(fixture("v3"))));
  assert.notEqual(baseline, acknowledgmentFingerprint(pick(fixture("v2", "edited adapter"))));
  assert.notEqual(baseline, acknowledgmentFingerprint(pick(fixture("v2"), "policy-v2")));
});
test("zero found citations does not imply consumer coverage", () => {
  assert.equal(coverage(["spec.md"], {}, []).status, "incomplete");
  assert.equal(coverage(["spec.md"], { "spec.md": { mode: "bound" } }, []).status, "incomplete");
});
test("consumer exemption requires reason and cannot also contain citations", () => {
  assert.equal(coverage(["doc.md"], { "doc.md": { mode: "exempt" } }, []).status, "incomplete");
  assert.equal(coverage(["doc.md"], { "doc.md": { mode: "exempt", reason: "editorial" } }, []).status, "complete");
  assert.equal(coverage(["doc.md"], { "doc.md": { mode: "exempt", reason: "editorial" } }, [{ consumer: "doc.md" }]).status, "incomplete");
});
test("equivalent record order yields deterministic candidate output", () => {
  const a = reviewCandidates(fixture(), fixture("v2"));
  const b = reviewCandidates(model(ns, [...fixture().byId.values()].reverse()), model(ns, [...fixture("v2").byId.values()].reverse()));
  assert.deepEqual(a, b);
});
