import { describe, expect, it } from "vitest";
import { execFileSync } from "node:child_process";
import { mkdtemp, mkdir, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  compileArchitectureGraph,
  selectArchitectureLifecycle,
} from "../packages/cli/src/architecture-artifacts/graph.mjs";
import { loadHistoricalArchitectureGraph } from "../packages/cli/src/architecture-artifacts/history.mjs";

const block =
  '---\nid: BLK-RESERVE\ntype: building-block\ntitle: Reserve\nsummary: Reserve work\narc42-section: "05"\nstatus: current\nresponsibility: Reserve requests.\n---\nBody.\n';

function git(root, args) {
  return execFileSync("git", args, {
    cwd: root,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  }).trim();
}

describe("immutable historical architecture sources", () => {
  it("compiles the commit tree through the same graph compiler as filesystem sources", async () => {
    const root = await mkdtemp(join(tmpdir(), "arcshape-history-"));
    try {
      await mkdir(join(root, "docs/architecture/05-building-block-view"), {
        recursive: true,
      });
      await writeFile(
        join(root, "docs/architecture/05-building-block-view/BLK-RESERVE.md"),
        block,
      );
      git(root, ["init", "--quiet"]);
      git(root, ["config", "user.name", "ArcShape Test"]);
      git(root, ["config", "user.email", "test@example.invalid"]);
      git(root, [
        "add",
        "--",
        "docs/architecture/05-building-block-view/BLK-RESERVE.md",
      ]);
      git(root, ["commit", "--quiet", "-m", "seed architecture"]);

      const historical = await loadHistoricalArchitectureGraph(root, "HEAD");
      expect(historical.state, JSON.stringify(historical.diagnostics)).toBe(
        "available",
      );
      const filesystem = await compileArchitectureGraph(root);
      const selected = selectArchitectureLifecycle(filesystem.graph, {
        statuses: ["current"],
      });
      expect(historical.graph).toEqual(selected.graph);
      expect(historical.revision).toMatch(/^[0-9a-f]{40,64}$/);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("returns explicit unavailable history for malformed and unknown revisions", async () => {
    const root = await mkdtemp(join(tmpdir(), "arcshape-history-"));
    try {
      git(root, ["init", "--quiet"]);
      const result = await loadHistoricalArchitectureGraph(root, "missing-ref");
      expect(result).toMatchObject({
        state: "unavailable",
        diagnostics: [
          expect.objectContaining({ code: "HISTORY_OBJECT_UNAVAILABLE" }),
        ],
      });
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("rejects a selected architecture-root symlink instead of accepting an empty graph", async () => {
    const root = await mkdtemp(join(tmpdir(), "arcshape-history-root-link-"));
    try {
      await mkdir(join(root, "docs"), { recursive: true });
      await symlink("missing-architecture", join(root, "docs/architecture"));
      git(root, ["init", "--quiet"]);
      git(root, ["config", "user.name", "ArcShape Test"]);
      git(root, ["config", "user.email", "test@example.invalid"]);
      git(root, ["add", "--", "docs/architecture"]);
      git(root, ["commit", "--quiet", "-m", "seed linked architecture root"]);

      const historical = await loadHistoricalArchitectureGraph(root, "HEAD");
      expect(historical).toMatchObject({
        state: "unavailable",
        diagnostics: [
          expect.objectContaining({ code: "HISTORY_SYMLINK_UNSUPPORTED" }),
        ],
      });
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("rejects a symlink ancestor of a configured historical root", async () => {
    const root = await mkdtemp(join(tmpdir(), "arcshape-history-ancestor-"));
    try {
      await mkdir(join(root, ".arcshape"), { recursive: true });
      await writeFile(
        join(root, ".arcshape/config.yaml"),
        "schema: arcshape/v1\narchitecture-roots: [docs/architecture]\nconsumer-roots: [notes]\n",
      );
      await symlink("missing-docs", join(root, "docs"));
      git(root, ["init", "--quiet"]);
      git(root, ["config", "user.name", "ArcShape Test"]);
      git(root, ["config", "user.email", "test@example.invalid"]);
      git(root, ["add", "--", ".arcshape/config.yaml", "docs"]);
      git(root, ["commit", "--quiet", "-m", "seed linked root ancestor"]);

      const historical = await loadHistoricalArchitectureGraph(root, "HEAD");
      expect(historical).toMatchObject({
        state: "unavailable",
        diagnostics: [
          expect.objectContaining({ code: "HISTORY_SYMLINK_UNSUPPORTED" }),
        ],
      });
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("rejects a symlinked historical configuration path", async () => {
    const root = await mkdtemp(join(tmpdir(), "arcshape-history-config-link-"));
    try {
      await symlink("missing-config", join(root, ".arcshape"));
      git(root, ["init", "--quiet"]);
      git(root, ["config", "user.name", "ArcShape Test"]);
      git(root, ["config", "user.email", "test@example.invalid"]);
      git(root, ["add", "--", ".arcshape"]);
      git(root, ["commit", "--quiet", "-m", "seed linked config path"]);

      const historical = await loadHistoricalArchitectureGraph(root, "HEAD");
      expect(historical).toMatchObject({
        state: "unavailable",
        diagnostics: [
          expect.objectContaining({ code: "HISTORY_CONFIG_UNSUPPORTED" }),
        ],
      });
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("rejects a selected historical Git link", async () => {
    const root = await mkdtemp(join(tmpdir(), "arcshape-history-gitlink-"));
    try {
      git(root, ["init", "--quiet"]);
      git(root, ["config", "user.name", "ArcShape Test"]);
      git(root, ["config", "user.email", "test@example.invalid"]);
      git(root, ["commit", "--quiet", "--allow-empty", "-m", "seed object"]);
      const object = git(root, ["rev-parse", "HEAD"]).trim();
      git(root, [
        "update-index",
        "--add",
        "--cacheinfo",
        `160000,${object},docs/architecture`,
      ]);
      git(root, ["commit", "--quiet", "-m", "seed selected Git link"]);

      const historical = await loadHistoricalArchitectureGraph(root, "HEAD");
      expect(historical).toMatchObject({
        state: "unavailable",
        diagnostics: [
          expect.objectContaining({ code: "HISTORY_GITLINK_UNSUPPORTED" }),
        ],
      });
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("preserves filesystem parity for an excluded historical symlink", async () => {
    const root = await mkdtemp(
      join(tmpdir(), "arcshape-history-excluded-link-"),
    );
    try {
      await mkdir(join(root, ".arcshape"), { recursive: true });
      await mkdir(join(root, "docs/architecture/05-building-block-view"), {
        recursive: true,
      });
      await writeFile(
        join(root, ".arcshape/config.yaml"),
        "schema: arcshape/v1\nexclusions: [docs/architecture/skip]\n",
      );
      await writeFile(
        join(root, "docs/architecture/05-building-block-view/BLK-RESERVE.md"),
        block,
      );
      await symlink("missing-target", join(root, "docs/architecture/skip"));
      git(root, ["init", "--quiet"]);
      git(root, ["config", "user.name", "ArcShape Test"]);
      git(root, ["config", "user.email", "test@example.invalid"]);
      git(root, ["add", "--", ".arcshape/config.yaml", "docs/architecture"]);
      git(root, ["commit", "--quiet", "-m", "seed excluded symlink"]);

      const filesystem = await compileArchitectureGraph(root);
      const historical = await loadHistoricalArchitectureGraph(root, "HEAD");
      expect(filesystem.diagnostics).toEqual([]);
      expect(filesystem.graph.nodes.map(({ id }) => id)).toEqual([
        "arcshape:BLK-RESERVE",
      ]);
      expect(historical.state).toBe("available");
      expect(historical.graph).toEqual(
        selectArchitectureLifecycle(filesystem.graph, {
          statuses: ["current"],
        }).graph,
      );
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("preserves filesystem parity for an excluded historical Git link", async () => {
    const root = await mkdtemp(
      join(tmpdir(), "arcshape-history-excluded-gitlink-"),
    );
    try {
      await mkdir(join(root, ".arcshape"), { recursive: true });
      await mkdir(join(root, "docs/architecture/05-building-block-view"), {
        recursive: true,
      });
      await writeFile(
        join(root, ".arcshape/config.yaml"),
        "schema: arcshape/v1\nexclusions: [docs/architecture/skip]\n",
      );
      await writeFile(
        join(root, "docs/architecture/05-building-block-view/BLK-RESERVE.md"),
        block,
      );
      git(root, ["init", "--quiet"]);
      git(root, ["config", "user.name", "ArcShape Test"]);
      git(root, ["config", "user.email", "test@example.invalid"]);
      git(root, [
        "add",
        "--",
        ".arcshape/config.yaml",
        "docs/architecture/05-building-block-view/BLK-RESERVE.md",
      ]);
      git(root, ["commit", "--quiet", "-m", "seed excluded Git link base"]);
      const object = git(root, ["rev-parse", "HEAD"]);
      git(root, [
        "update-index",
        "--add",
        "--cacheinfo",
        `160000,${object},docs/architecture/skip`,
      ]);
      git(root, ["commit", "--quiet", "-m", "add excluded Git link"]);

      const filesystem = await compileArchitectureGraph(root);
      const historical = await loadHistoricalArchitectureGraph(root, "HEAD");
      expect(filesystem.diagnostics).toEqual([]);
      expect(filesystem.graph.nodes.map(({ id }) => id)).toEqual([
        "arcshape:BLK-RESERVE",
      ]);
      expect(historical.state).toBe("available");
      expect(historical.graph).toEqual(
        selectArchitectureLifecycle(filesystem.graph, {
          statuses: ["current"],
        }).graph,
      );
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });
});
