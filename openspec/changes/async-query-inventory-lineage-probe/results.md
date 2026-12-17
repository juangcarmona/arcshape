# Experiment result

The private async-lineage prototype completed focused stable-input parity checks, but the bounded component comparison was substantially slower than the synchronous transaction. **Decision: do not adopt the probe, change the default, or treat it as S/L qualification.** The current CLI path remains synchronous.

## Observed comparison

The comparison called `runArchitectureGraphQueryTransaction` in-process on cache-backed S and L fixtures. Each call used the same `{}` selection, source-byte capture, and metadata/capture digest callback. The callback's inventory and capture summarization is included in each measured interval; module imports are excluded. The schedule contained four warmups total and twelve observations: three paired rounds per profile, with balanced mode order.

| Profile | Mode                | Observation times (ms)       | Median (ms) |
| ------- | ------------------- | ---------------------------- | ----------: |
| S       | Sync                | 417.90, 459.94, 433.64       |      433.64 |
| S       | Async-lineage probe | 934.06, 978.70, 990.51       |      978.70 |
| L       | Sync                | 4,072.49, 3,958.63, 4,051.94 |    4,051.94 |
| L       | Async-lineage probe | 8,893.74, 9,206.56, 9,094.32 |    9,094.32 |

The probe median was 125.7% slower on S and 124.4% slower on L in this run.

Each profile's three paired outcomes matched across the inventory fingerprint/order, graph scope and inventory fingerprints, graph node/edge counts, and captured source identities. All calls loaded from cache. The fixtures each had 1,213 S or 12,013 L inventory/capture entries. Pre- and post-run manifest, authored-file, config, and cache hashes and byte counts matched.

## Evidence and limits

The compact observations are in [component-observations.json](evidence/component-observations.json). It binds the source, test, driver and full raw receipt hashes, all sixteen invocations, fixture snapshots, and elapsed/RSS-before/RSS-after values. The full raw receipt and command logs remain in `/home/juan/.cache/arcshape-133-async-lineage/diagnostic/`.

This was one Linux x64 run on Node v22.22.1 using generated S/L component fixtures. It does not measure a spawned CLI command, isolate imports, qualify the reference environment, establish an SLO result, or establish platform parity. RSS was sampled before and after each call; per-observation peak RSS was not captured. The broader injected callback-settlement and replacement/config/external-evidence matrix was not run, so the prototype is not a production-qualified alternative.

Focused tests passed: `tests/architecture-queries.test.mjs` stable transaction parity and unsupported symlink/alias/cycle fallback, **2 passed, 74 skipped**. This experiment's negative performance result is sufficient to stop further measurements; no rerun is planned.
