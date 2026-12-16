import { readFile, readdir } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { load as loadYaml } from "js-yaml";

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const examplesRoot = join(packageRoot, "examples", "adr-workflow");

describe("ADR workflow examples", () => {
  it("covers create, supersede, and unknown-decision cases", async () => {
    const guide = await read("README.md");
    expect(guide).toContain("Create a record from a supplied decision");
    expect(guide).toContain("Supersede an existing record");
    expect(guide).toContain("Decision is unknown");

    const created = await read(
      "create/expected/docs/architecture/09-architecture-decisions/ADR-0001-use-sqlite-for-local-session-state.md",
    );
    const createdIndex = await read(
      "create/expected/docs/architecture/09-architecture-decisions/README.md",
    );
    for (const section of [
      "## Context",
      "## Decision",
      "## Alternatives considered",
      "## Consequences",
      "## References",
    ])
      expect(created).toContain(section);
    expect(created).toContain("status: Proposed");
    expect(parseFrontmatter(created)).toEqual(
      expect.objectContaining({
        id: "ADR-0001",
        title: "Use SQLite for local session state",
        status: "Proposed",
        date: "2026-10-17",
        deciders: ["Maintainer"],
      }),
    );
    expect(createdIndex).toContain("ADR-0001");

    const superseding = await read(
      "supersede/expected/docs/architecture/09-architecture-decisions/ADR-0002-use-sqlite-for-session-state.md",
    );
    const supersedingIndex = await read(
      "supersede/expected/docs/architecture/09-architecture-decisions/README.md",
    );
    const previous = await read(
      "supersede/current/docs/architecture/09-architecture-decisions/ADR-0001-use-json-for-session-state.md",
    );
    expect(superseding).toContain("status: Proposed");
    expect(parseFrontmatter(superseding)).toEqual(
      expect.objectContaining({
        id: "ADR-0002",
        title: "Use SQLite for session state",
        status: "Proposed",
        date: "2026-10-17",
        deciders: ["Maintainer"],
      }),
    );
    expect(superseding).toContain("## Supersedes");
    expect(superseding).toContain("ADR-0001");
    expect(supersedingIndex).toContain("Proposed to be superseded by");
    expect(previous).toContain("status: Accepted");

    const unknownRequest = await read("unknown-decision/request.md");
    const unknownResponse = await read("unknown-decision/expected-response.md");
    expect(unknownRequest).toContain("has not stated");
    expect(unknownResponse).toContain("is it accepted or still proposed?");
    expect(unknownResponse).toContain("No ADR file or index change");
  });

  it("reuses an established ADR folder, naming scheme, metadata, and index", async () => {
    const currentIndex = await read(
      "existing-convention/current/architecture/decisions/README.md",
    );
    const existingRecord = await read(
      "existing-convention/current/architecture/decisions/DEC-0042-use-json-for-session-state.md",
    );
    const proposedRecord = await read(
      "existing-convention/expected/architecture/decisions/DEC-0043-use-sqlite-for-session-state.md",
    );
    const updatedIndex = await read(
      "existing-convention/expected/architecture/decisions/README.md",
    );

    expect(parseFrontmatter(existingRecord)).toEqual(
      expect.objectContaining({ id: "DEC-0042", status: "Accepted" }),
    );
    expect(parseFrontmatter(proposedRecord)).toEqual(
      expect.objectContaining({
        id: "DEC-0043",
        title: "Use SQLite for session state",
        status: "Proposed",
        deciders: ["Maintainer"],
      }),
    );
    expect(currentIndex).toContain("DEC-0042");
    expect(updatedIndex).toContain("DEC-0043");
    expect(updatedIndex).toContain("DEC-0042");
    expect(proposedRecord).toContain("## Context");
    expect(proposedRecord).toContain("## Decision");
    expect(proposedRecord).not.toContain("ADR-0001");
  });

  it("ships the portable ADR capability with its safety rules", async () => {
    const skill = await read(
      "../../packages/cli/assets/capabilities/skills/arc-adr/SKILL.md",
    );
    const template = await read(
      "../../packages/cli/assets/capabilities/skills/arc-adr/references/template.md",
    );
    const adrIndex = await readFile(
      join(
        packageRoot,
        "docs/architecture/09-architecture-decisions/README.md",
      ),
      "utf8",
    );
    const sectionNine = await readFile(
      join(
        packageRoot,
        "docs/architecture/09-architecture-decisions/README.md",
      ),
      "utf8",
    );
    expect(skill).toContain("name: arc-adr");
    expect(skill).toContain(
      "`docs/architecture/09-architecture-decisions/README.md`",
    );
    expect(skill).toContain(
      "Copy [`references/template.md`](references/template.md)",
    );
    expect(skill).toContain("ADR-NNNN-title.md");
    expect(skill).toContain("grouped directories");
    expect(skill).toContain(
      "Add the record to the section 09 index with status/date.",
    );
    expect(adrIndex).toContain("alphabetical");
    expect(sectionNine).toContain("canonical Architecture Decision Record");
    expect(sectionNine).toContain("ADR index");
    expect(skill).toContain(
      "Leave new records Proposed unless the authorized maintainer confirms otherwise.",
    );
    expect(skill).toContain(
      "supersede a prior decision only after the replacement is accepted",
    );
    expect(parseFrontmatter(template)).toEqual(
      expect.objectContaining({
        id: "ADR-NNNN",
        title: "Short present-tense decision title",
        status: "Proposed",
        date: "YYYY-MM-DD",
        deciders: [],
      }),
    );
    expect(adrIndex).toContain("sorted alphabetically by ADR title");
    expect(adrIndex).toContain("Include every record, regardless of status");
    for (const section of [
      "## Context",
      "## Decision",
      "## Alternatives considered",
      "## Consequences",
      "## References",
    ])
      expect(template).toContain(section);
  });

  it("keeps example paths stable", async () => {
    const topLevel = await readdir(examplesRoot);
    expect(topLevel.sort()).toEqual([
      "README.md",
      "create",
      "existing-convention",
      "supersede",
      "unknown-decision",
    ]);
  });
});

async function read(path) {
  return readFile(join(examplesRoot, path), "utf8");
}

function parseFrontmatter(document) {
  const match = document.match(/^---\s*\n([\s\S]*?)\n---\s*\n/);
  expect(match, "ADR should start with YAML frontmatter").not.toBeNull();
  return loadYaml(match[1]);
}
