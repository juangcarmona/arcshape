# Complete CLI performance protocol: thresholds missed

The [hosted run](https://github.com/juangcarmona/arcshape/actions/runs/50117520035) executed both S and L profiles against `8a508d2f7e9546f5f0d3aef1c989081570e8b861`. Its protocol step completed; the subsequent threshold gate failed. The [compact outcome](outcome.json) retains provenance, workload identities, independently recalculated summaries, correctness-oracle dispositions and output sizes. The [raw artifact](https://github.com/juangcarmona/arcshape/actions/runs/50117520035/artifacts/17155995978) retains every sample.

Each of the sixteen query rows ran five warmups and 100 separately spawned samples, including startup, content freshness and serialization. All ten required query rows miss their p95 target. Six additional diagnostic rows are not compared as qualification results. Both absent-cache construction rows pass, with ten independent builds per profile. Source inventories are unchanged and final indexes are current. Bounded-context omissions remain explicit; measured latency does not make an incomplete review complete.

| Required workload         | S p95 / target, ms | L p95 / target, ms |
| ------------------------- | -----------------: | -----------------: |
| Discovery                 |        737.1 / 250 |      5,479.9 / 750 |
| Selected artifact         |        720.0 / 250 |      5,468.5 / 750 |
| Bounded context           |        726.9 / 250 |      5,502.5 / 750 |
| Decision context          |        728.2 / 500 |    5,495.6 / 1,000 |
| Bounded impact            |        952.6 / 500 |    6,651.4 / 1,000 |
| Absent-cache construction |    1,692.8 / 3,000 |  11,330.3 / 15,000 |

The admitted Linux x64 runner used Node 22.23.5, four available logical CPUs and about 16 GB RAM. OS filesystem caches were warm; they were not flushed. Storage admission uses the GitHub-hosted-runner contract. Guest `ROTA=1` and the absence of independent physical host-isolation evidence remain disclosed. The installed archive has 413 files and SHA-256 `764d5a44dc6c655389fd3c0f72d0d6545860a6fcbf1ced1b91e6b0e0d899e3c3`.

Raw archive SHA-256: `5ba841ae51ee548bb85178df70a6a258588804e722dda111d0916652e839c9e3`. Raw `qualification.json` SHA-256: `92eb3977d3553b44dd4e88f454bb5388c365d892f2c1c38b08948dda460b785e`.

Direct in-process lookup and small-repository/first-query-after-edit measurements are unrun by this runner. Browser, platform, provider, failure-matrix and human acceptance remain separate. No thresholds or sample counts were changed, and no replacement run is claimed. These results require optimization before a performance pass can be recorded.
