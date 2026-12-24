# Segunda pasada de verificación adversarial: épica juangcarmona/arcshape#129

Ejecución: `ARCSHAPE-REV-20261215-OPUS55-A`, segunda pasada, 2026-12-15. Es un informe local: no he modificado nada en GitHub ni en los repositorios.

## 0. Alcance, método y condiciones

**Qué se verificó.** Se revisaron los 58 hallazgos RV01–RV58 de la primera pasada, manteniendo sus identificadores. Cada uno se intentó refutar releyendo la issue afectada, la épica y las demás issues que podían cubrirlo, y comprobando de nuevo la evidencia en el código.

**Versiones consultadas.** Son las mismas que en la primera pasada. Las comprobé de nuevo hoy y siguen siendo el HEAD remoto de `main`:

| Repositorio | Commit |
|---|---|
| juangcarmona/arcshape | `00937e2b7a1417c7c0140da48358bc6c1da50aa6` (base de planificación de la épica) |
| juangcarmona/productshape | `73206cd3f530ead361e73221e17f50f5126f1cce` |
| product-definition-as-code/spec | `b01aca1b511fdc70468bd1badf449cc81f32543b` |

**Issues.** Los cuerpos de las 16 issues (#129–#143 y #76) son idénticos byte a byte a la instantánea de la primera pasada; comparé el sha256 de cada uno. Cada issue tiene un único comentario, el publicado por esta misma ejecución. No hay comentarios de terceros que considerar.

**Organización.** Trabajaron tres verificadores Opus en paralelo, cada uno sobre un bloque y con instrucciones explícitas de intentar refutar:
- A: #130, #131, #134, #135, #76 y R9.
- B: #132, #133, #136, #137, #138 y los datasets de rendimiento.
- C: #139–#143 y el plan de dependencias.

No usaron subagentes Sonnet ni Haiku. Después comprobé personalmente las conclusiones más sensibles:
- RV09: la definición completa de TERM-ARCHITECTURE-VIEW.
- RV20: el experimento de digest con BOM y UTF-8 inválido.
- RV51: `publish.yml`. Con `.changeset/pre.json` presente, el modo pasa a `prerelease` y ningún job publica.
- RV54: la tabla de fixtures de la épica y las entradas de #138.

El detalle completo de cada RV, en inglés, está en los anexos A1–A3. Incluye las secciones consultadas, las diferencias con la primera pasada y la evidencia contraria que se buscó.

**Mediciones.** Todas son indicativas: no se tomaron en el entorno de referencia de la épica, que pide Linux x86_64 con 4 CPU, ≥8 GiB, SSD local y Node 22.x.

- **Bloque B:**
  - Máquina y entorno: i9-10900X limitado a 4 CPU lógicas con `taskset -c 0-3` y Node v22.22.1.
  - Datos: en tmpfs (RAM), no en SSD. La máquina era compartida, con una carga media de 2–4,5.
  - Muestras: 3 rondas de 5 calentamientos más 100 procesos lanzados por separado. No fue posible medir con la caché del sistema de archivos en frío, porque requiere root.
  - Datasets: sintéticos y propios, dentro de los rangos de tamaño de F-PERF-S/L, con un artefacto por fichero y unas 5 aristas por artefacto. No son el generador oficial, que todavía no existe.
  - Scripts: `v2/exp/clusterB/`.
- **Bloque C:**
  - Máquina y navegador: 20 CPU, solo Chromium headless.
  - Corpus: Markdown sintético sin tipar.
  - Firefox y Safari no están instalados ni se instalaron, así que lo que se dice de ellos es inferencia.
  - Scripts: `v2/exp/clusterC/`.
- **Bloque A:** comparación de digests en Node 22, en `v2/exp/clusterA/digest.mjs` y `digest.out`.

Por todo ello, en este informe ninguna cifra se presenta como incumplimiento de un objetivo. Las conclusiones robustas son las relaciones entre variantes (importaciones eager frente a lazy, hash completo frente a `stat`, con caché frente a sin caché), no los valores absolutos.

## 1. Resultado global

**Clasificación de los 58 hallazgos:**

| Clasificación | Nº | RV |
|---|---|---|
| Confirmado | 5 | RV06, RV18, RV27, RV48, RV54 |
| Parcialmente confirmado | 32 | RV01–03, RV07, RV10–12, RV14–17, RV19, RV23, RV25–26, RV31, RV33–34, RV36–41, RV43–45, RV47, RV49, RV51, RV53, RV55 |
| Ya cubierto por otra issue | 2 | RV29, RV52 |
| Propuesta alternativa / decisión pendiente | 16 | RV04, RV05, RV08, RV13, RV20–22, RV24, RV28, RV30, RV35, RV42, RV46, RV50, RV57, RV58 |
| Refutado | 3 | RV09, RV32, RV56 |
| Sin evidencia suficiente | 0 | — (hay sub-afirmaciones concretas sin evidencia suficiente, como la legibilidad a 120 nodos de RV40; se indican en cada caso) |

**Gravedad revisada:**

| Gravedad | Primera pasada | Segunda pasada |
|---|---|---|
| Bloqueante | 0 | 0 |
| Importante | 32 | **6**: RV11, RV17, RV27, RV43, RV48, RV54 |
| Menor | 26 | **44** |
| Ninguna | 0 | **8**: RV09, RV29, RV32, RV46, RV50, RV52, RV56, RV58 |

**Lectura honesta del cambio.** La primera pasada sobredimensionó sistemáticamente la gravedad. Los motivos más frecuentes fueron:
1. Tratar como defecto del plan algo que el plan ya asigna como entregable o como criterio de aceptación todavía no implementado. Ejemplos: RV04, RV23, RV36, RV44.
2. Presentar como defecto una decisión deliberada que la épica toma y justifica. Ejemplos: RV21, RV30, RV35.
3. Leer el texto de una issue de forma más estricta de lo que dice. Ejemplos: RV12 ("dos reglas incompatibles"), la primera mitad de RV49 y RV51.
4. Presentar mediciones locales como incumplimientos.

Lo que sobrevive es más pequeño pero más fiable. Hay **13 causas raíz** (sección 2). Cuatro de ellas tienen consecuencias importantes:
- **CR1:** respuestas de "revisión completa" engañosas en repositorios heredados.
- **CR3:** los datasets de rendimiento no tienen productor.
- **CR4:** hay puertas de cualificación sin dueño o sin definir (el navegador soportado y el estudio con lectores).
- **CR7:** las propuestas no tienen base, así que una copia obsoleta pisa contenido más nuevo.

La quinta causa importante, **CR11**, se debe a un solo criterio de aceptación no determinista (#131 A02-AC5).

**Los comentarios publicados están desactualizados.** Los 16 comentarios de la primera pasada siguen en GitHub con las afirmaciones ahora corregidas. Ejemplos: los 773 ms, la opción (a) de RV51 como vía de prerelease y el enfoque de RV12. Como pediste, no los he tocado. Ver la decisión C0.

## A. Matriz completa de los 58 hallazgos

Títulos tal como quedan tras la verificación (en inglés, como en los anexos). La columna "Causa raíz" remite a la sección A2.

| RV | Issue | Hallazgo (título revisado) | Clasificación | Gravedad 1ª → 2ª | Causa raíz |
|---|---|---|---|---|---|
| RV01 | #130 | Legacy ADR status mapping covers only `accepted` | Parcialmente confirmado | importante → **menor** | CR1 |
| RV02 | #130 | Artifacts per file never stated | Parcialmente confirmado | importante → **menor** | CR5 |
| RV03 | #130 | Product-like meaning in kinds other than CTX | Parcialmente confirmado | importante → **menor** | CR6 |
| RV04 | #130 | Reviewed binding / product references have no representation | Propuesta alternativa / decisión pendiente | importante → **menor** | CR6 |
| RV05 | #130 | Deployment shape underconstrained and costly | Propuesta alternativa / decisión pendiente | importante → **menor** | CR10 |
| RV06 | #130 | Endpoint interface ownership vs one identity across C4 levels | Confirmado | menor → **menor** | CR10 |
| RV07 | #130 | Core field redundancy and spelling | Parcialmente confirmado | menor → **menor** | CR10 |
| RV08 | #130 | Catalog can shrink | Propuesta alternativa / decisión pendiente | menor → **menor** | CR10 |
| RV09 | #130 | "architecture-view" vs TERM-ARCHITECTURE-VIEW | Refutado | menor → **ninguna** | CR10 |
| RV10 | #130 | `.arcshape/` mixes committed and ignored state | Parcialmente confirmado | menor → **menor** | CR10 |
| RV11 | #131 | Non-deterministic "fixture assistant" in acceptance | Parcialmente confirmado | importante → **importante** | CR11 |
| RV12 | #132 | Freshness rule: the epic sets one rule plus a served-bytes check, not two incompatible rules, but it never says how whole-inventory freshness is checked cheaply | Parcialmente confirmado | importante → **menor** | CR2 |
| RV13 | #132 | Cache written only by `arcshape index`; stale-path cost and the "queries never write" choice | Propuesta alternativa / decisión pendiente | importante → **menor** | CR2 |
| RV14 | #132 | `loadDocs` and the configured-root compiler can disagree about which files exist | Parcialmente confirmado | importante → **menor** | CR7 |
| RV15 | #132 | Compiling the base revision for `impact --against` | Parcialmente confirmado | importante → **menor** | CR7 |
| RV16 | #132 | "Never mixes source revisions" | Parcialmente confirmado | menor → **menor** | CR2 |
| RV17 | #133 | `reviewComplete` and unknown applicability in legacy/mixed repositories | Parcialmente confirmado | importante → **importante** | CR1 |
| RV18 | #133 | The CLI dispatcher eagerly imports jsdom and other heavy modules | Confirmado | importante → **menor** | CR2 |
| RV19 | #133 | 20 results vs 16 KiB once relation stubs or long summaries are included | Parcialmente confirmado | menor → **menor** | CR11 |
| RV20 | #134 | sha256-v1 differs from PDaC digest | Propuesta alternativa / decisión pendiente | importante → **menor** | CR5 |
| RV21 | #134 | Pins inside architecture artifacts cascade / cannot converge | Propuesta alternativa / decisión pendiente | importante → **menor** | CR5 |
| RV22 | #134 | Whole-file pins go stale on target metadata growth | Propuesta alternativa / decisión pendiente | menor → **menor** | CR5 |
| RV23 | #135 | Provider contract unnamed; ProductShape public surface constraints | Parcialmente confirmado | importante → **menor** | CR6 |
| RV24 | #135 | Resolve product identity/digests from PDaC files directly | Propuesta alternativa / decisión pendiente | menor → **menor** | CR6 |
| RV25 | #136 | Stale ProductShape citation reported as `status:"verified"` with exit 0 | Parcialmente confirmado | menor → **menor** | CR5 |
| RV26 | #136 | No check × mode × flag table for the new checks | Parcialmente confirmado | menor → **menor** | CR5 |
| RV27 | #137 | Proposal overlay copies carry no base pin | Confirmado | importante → **importante** | CR7 |
| RV28 | #137 | Impact in legacy/mixed repositories reaches almost nothing | Propuesta alternativa / decisión pendiente | importante → **menor** | CR1 |
| RV29 | #137 | Impact command grammar inconsistent across the plan | Ya cubierto por otra issue | menor → **ninguna** | CR13 |
| RV30 | #138 | Upgrade checkpoint/journal/resume/rollback machinery is disproportionate | Propuesta alternativa / decisión pendiente | importante → **menor** | CR12 |
| RV31 | #138 | Adopter profile matrix omits the ProductShape-shaped layout and localized slugs | Parcialmente confirmado | menor → **menor** | CR12 |
| RV32 | #138 | A09-AC5 needs reviewed product bindings that #76 produces later | Refutado | menor → **ninguna** | CR12 |
| RV33 | #76 | `.agents/skills/` starting point vs packaged skills | Parcialmente confirmado | menor → **menor** | CR11 |
| RV34 | #76 | 4 KiB / 2 KiB budgets; routing overview unnamed; taught flow repeats CLI | Parcialmente confirmado | menor → **menor** | CR11 |
| RV35 | #139 | Folder vs self-contained capability split; Explorer absent from default output | Propuesta alternativa / decisión pendiente | importante → **menor** | CR8 |
| RV36 | #139 | The hosting reader embeds every body twice | Parcialmente confirmado | importante → **menor** | CR8 |
| RV37 | #139 | Current CSP blocks locally loadable script chunks; file:// behaviour by browser | Parcialmente confirmado | importante → **menor** | CR8 |
| RV38 | #139 | Build provenance vs byte-identical output; dirty worktree mislabel | Parcialmente confirmado | menor → **menor** | CR8 |
| RV39 | #139 | Router and shortcuts collide with Explorer state | Parcialmente confirmado | menor → **menor** | CR9 |
| RV40 | #140 | Three-pane layout vs the 384px reader nav; 120-node legibility | Parcialmente confirmado | importante → **menor** | CR9 |
| RV41 | #140 | Neon/contrast gaps: dimmed neighbours and forced-colors | Parcialmente confirmado | menor → **menor** | CR9 |
| RV42 | #140 | Product Explorer reuse undecided | Propuesta alternativa / decisión pendiente | importante → **menor** | CR9 |
| RV43 | #140 | Human comprehension study gates #140; relation to `docs/reader-study.md` | Parcialmente confirmado | importante → **importante** | CR4 |
| RV44 | #141 | Confluence strips citation markers; Obsidian is a verbatim copy; lifecycle status in exports | Parcialmente confirmado | importante → **menor** | CR7 |
| RV45 | #141 | Obsidian sync would publish `docs/architecture/proposals/` | Parcialmente confirmado | importante → **menor** | CR7 |
| RV46 | #141 | #141 overlaps #139/#138; start inputs too strict | Propuesta alternativa / decisión pendiente | menor → **ninguna** | CR13 |
| RV47 | #142 | Reference environment has no owner; performance gates duplicated | Parcialmente confirmado | importante → **menor** | CR3 |
| RV48 | #142 | "Required browser matrix" undefined; repository tests Chromium only | Confirmado | importante → **importante** | CR4 |
| RV49 | #142 | Two #142 acceptance items not checkable as written | Parcialmente confirmado | menor → **menor** | CR4 |
| RV50 | #142 | #142 packed journey duplicates #143 guide replay | Propuesta alternativa / decisión pendiente | menor → **ninguna** | CR4 |
| RV51 | #143 | No release-train decision; Changesets could publish a half-delivered epic | Parcialmente confirmado | importante → **menor** | CR13 |
| RV52 | #143 | Upgrade guidance in two places | Ya cubierto por otra issue | menor → **ninguna** | CR13 |
| RV53 | #129 | R9 depends on an unpublished draft; IDs uncheckable | Parcialmente confirmado | importante → **menor** | CR13 |
| RV54 | #129 | F-PERF-S/L datasets have consumers but no upstream producer | Confirmado | importante → **importante** | CR3 |
| RV55 | #129 | Dependency plan serialises work where only a contract slice is needed | Parcialmente confirmado | importante → **menor** | CR13 |
| RV56 | #129 | "Conflicting referenced IDs" between a VIEW and its diagram cannot be detected | Refutado | menor → **ninguna** | CR13 |
| RV57 | #129 | F-PERF datasets are 100–1,000× real repositories; the common case is ungated | Propuesta alternativa / decisión pendiente | menor → **menor** | CR2 |
| RV58 | #129 | The plan's own size works against context economy | Propuesta alternativa / decisión pendiente | menor → **ninguna** | CR13 |

### A2. Consolidación por causa raíz

Los RV de una misma fila comparten causa y no deben contarse como problemas independientes. La gravedad consolidada es la máxima entre los RV que siguen vigentes (sin contar refutados ni cubiertos). Quedan 13 causas raíz: 4 importantes (CR1, CR3, CR4, CR7), más CR11 por un único criterio de aceptación.

| Causa raíz | Descripción | RV agrupados | Gravedad consolidada |
|---|---|---|---|
| CR1 | Contenido heredado o sin tipar invisible para perfil de decisiones e impacto | RV17, RV28, RV01 | importante |
| CR2 | Frescura del índice, caché y latencia de arranque | RV12, RV13, RV16, RV18, RV57 | menor |
| CR3 | Producción de datasets y entorno de rendimiento | RV54, RV47 | importante |
| CR4 | Puertas de cualificación sin dueño o no comprobables | RV43, RV48, RV49, RV50 | importante |
| CR5 | Semántica de citas, pins y firmas | RV20, RV21, RV22, RV02, RV25, RV26 | menor |
| CR6 | Frontera con ProductShape y vínculos revisados | RV03, RV04, RV23, RV24 | menor |
| CR7 | Propuestas, alcance de descubrimiento y publicación | RV27, RV45, RV14, RV15, RV44 | importante |
| CR8 | Formato de salida, datos y CSP del Explorer | RV35, RV36, RV37, RV38 | menor |
| CR9 | Ubicación, maquetación e interacción del Explorer | RV40, RV39, RV41, RV42 | menor |
| CR10 | Precisión del contrato de artefactos | RV05, RV06, RV07, RV08, RV09, RV10 | menor |
| CR11 | Contexto acotado y guía para agentes | RV11, RV19, RV34, RV33 | importante |
| CR12 | Upgrade: alcance y perfiles | RV30, RV31, RV32 | menor |
| CR13 | Estructura del plan: autoridad, dependencias, release y tamaño | RV53, RV55, RV46, RV51, RV52, RV29, RV56, RV58 | menor |

## B. Enmiendas concretas agrupadas por issue

Solo para hallazgos confirmados o parcialmente confirmados. El texto de cada enmienda está en inglés, listo para pegar. Los hallazgos de tipo "decisión pendiente" no llevan enmienda: están en la sección C. Algunas enmiendas van a una issue distinta de la que dio origen al RV; por ejemplo, RV27 va a #132 y RV39 a #140.

### #129

#### RV47: Reference environment has no owner; performance gates duplicated (Parcialmente confirmado, menor)

Ubicación: epic "Performance and context acceptance targets", append

> The binding measurement is #142's run on the named reference runner (e.g. GitHub-hosted ubuntu-latest, 4 vCPU, Node 22.x, exact image recorded). Feature ACs run the same harness as a smoke check and report results; a miss is reported to #142 rather than independently declared met or failed.

**Criterio de aceptación observable:** There is one harness and one named environment. #142 AC5 holds the only binding p95 table, and child ACs link harness output.

**Otras issues/dependencias a ajustar:** #132, #133, #137, #140 AC wording; RV54 (dataset producer, other cluster).

#### RV53: R9 depends on an unpublished draft; IDs uncheckable (Parcialmente confirmado, menor)

Ubicación: #129, Product definition and boundaries

> Mapping of CHG-ARCHITECTURE-ARTIFACTS to children: every one of the 18 additions and 12 modifications is listed with exactly one owning child (or "no child: product text only"). Until the draft is published under docs/product/changes/active/, R9 may be satisfied only by bounded slices that name the accepted artifacts they rely on.

**Criterio de aceptación observable:** the table has 30 rows with no orphans, and `prodshape change validate CHG-ARCHITECTURE-ARTIFACTS` passes once the draft is published.

**Otras issues/dependencias a ajustar:** the children receiving the 6 untraced IDs.

#### RV54: F-PERF-S/L datasets have consumers but no upstream producer (Confirmado, importante)

Ubicación: #129 fixture table, new row; and #142

> F-PERF-S/L generator | #142 (early slice, start input #130 only) | Deterministic, seeded generator using the #130 registry, producing the R2 sizes, kinds, cross-section paths, UTF-8, runtime cycles and negative mutations. Consumed by #132, #133, #137, #139, #140. F-LARGE is its L output, not a separate fixture.

**Criterio de aceptación observable:** One generator with a fixed seed produces byte-identical S and L datasets within 6–8 MiB and 48–64 MiB. #132, #133, #137, #139 and #140 reference it in their evidence records.

**Otras issues/dependencias a ajustar:** #140 (F-LARGE wording), readiness matrix (slice as start input of #132/#133).

#### RV55: Dependency plan serialises work where only a contract slice is needed (Parcialmente confirmado, menor)

Ubicación: epic matrix and the affected children's Start inputs lines

> Start inputs name the required slice: #139 ← #132 graph envelope, #134 citation-state contract; #140 ← #139 dataset/route contract + #131 F-CORE; #134 ← #132 ID-resolution API. Delivery order step 4 may begin design/prototype work once those slices are accepted.

**Criterio de aceptación observable:** Each matrix start input names a contract or slice, and R10 admission records that slice's revision.

**Otras issues/dependencias a ajustar:** #134, #139, #140, #141 start-input lines.

### #130

#### RV01: Legacy ADR status mapping covers only `accepted` (Parcialmente confirmado, menor)

Ubicación: #130, Refined decisions

> The legacy ADR adapter maps status case-insensitively: Accepted→current, Proposed→proposed, Deprecated→retired, Rejected→retired (reason `rejected`), `Superseded by <ID>`→superseded. The `supersedes` relation is owned by the newer ADR; an authored `superseded_by` is read as a compatibility hint and diagnosed if it disagrees. Unknown legacy status values produce a diagnostic, never an inferred state. Migration and validation never change an ADR's authored status.

**Criterio de aceptación observable:** F-LEGACY contains one ADR per legacy status value and one `superseded_by`-only pair. A01-AC3 asserts the expected lifecycle and exactly one derived `supersedes` edge for each.

**Otras issues/dependencias a ajustar:** #138 (assert that status is never rewritten; A09-AC6 fixture). Owner: decide ADR-0002/0003 status separately (see Owner decisions).

#### RV02: Artifacts per file never stated (Parcialmente confirmado, menor)

Ubicación: #130

> A typed artifact is exactly one Markdown file whose leading frontmatter carries `id` and `type`; the file is the citation and hash unit. A file contains at most one typed artifact; a file without `type` is untyped narrative.

**Criterio de aceptación observable:** F-INVALID has a file with a second frontmatter-like block declaring `id`/`type` after the first. The expected diagnostic names the file and line.

**Otras issues/dependencias a ajustar:** #134 vectors reference the same unit, and #142's F-PERF generator emits one file per artifact.

#### RV06: Endpoint interface ownership vs one identity across C4 levels (Confirmado, menor)

Ubicación: #130

> An endpoint interface must be owned by the endpoint element or by one of its `part-of` ancestors (delegation). Impact traverses that delegation explicitly.

**Criterio de aceptación observable:** F-CORE adds a child block, and the component-level connection that uses the parent's interface validates. F-INVALID still rejects an interface owned by an unrelated block.

**Otras issues/dependencias a ajustar:** #132 (resolution), #137 (impact path through delegation).

#### RV07: Core field redundancy and spelling (Parcialmente confirmado, menor)

Ubicación: #130

> Inside a section folder, `arc42-section` is optional and, when present, must equal the folder's section; a mismatch is an error. Section READMEs keep `description`; typed artifacts use `summary`; the two are not aliases.

**Criterio de aceptación observable:** an F-INVALID mismatch case yields one diagnostic naming the field and folder.

**Otras issues/dependencias a ajustar:** #132.

### #131

#### RV11: Non-deterministic "fixture assistant" in acceptance (Parcialmente confirmado, importante)

Ubicación: #131 A02-AC5

> Input/action: Resolve the route for task "update interface IF-RESERVE" from the shipped machine-readable routing/catalog index. Expected: the route lists only interface, runtime-scenario and concept references; deployment and other family bodies are absent; the summed UTF-8 size of routed files is reported. Any LLM walkthrough is recorded as non-gating evidence.

**Criterio de aceptación observable:** a unit test over the routing index asserts the exact file list and byte total.

**Otras issues/dependencias a ajustar:** #76 (state that "scripted" means deterministic in A10-AC3/AC6), #142 (evidence type).

### #132

#### RV10: `.arcshape/` mixes committed and ignored state (Parcialmente confirmado, menor)

Ubicación: #132

> `arcshape index` creates `.arcshape/cache/.gitignore` containing `*` so the cache ignores itself; ArcShape never asks adopters to ignore `.arcshape/` as a whole. #143 documents which `.arcshape/` files are committed.

**Criterio de aceptación observable:** in a fresh Git fixture, after `arcshape index`, `git status --porcelain` shows no cache entries, and the root `.gitignore` is unchanged.

**Otras issues/dependencias a ajustar:** #143 (documentation).

#### RV12: Freshness rule: the epic sets one rule plus a served-bytes check, not two incompatible rules, but it never says how whole-inventory freshness is checked cheaply (Parcialmente confirmado, menor)

Ubicación: paste into #132, "Refined decisions and constraints"

> Snapshot validity always covers the whole configured inventory, including files that contribute reverse edges and files that are not returned. Checking only returned bytes is never sufficient for freshness; it is an additional consistency check on served content. A per-file stat fingerprint (size, mtime-ns, ctime-ns, inode, device) may stand in for re-hashing unchanged files. Files whose fingerprint changed, files modified within the racy window (mtime ≥ index build time) and every returned file are re-hashed. Platforms without a trustworthy change time fall back to content hashing, and the query report records which method ran.

**Criterio de aceptación observable:** Extend A03-AC5. (a) Mutate a **non-returned** file that contributes a reverse edge to the queried unit, keeping the same size and restoring its mtime; `context --id <unit> --purpose decision` must reflect the change or report the snapshot stale. (b) Report the freshness method (`stat+hash` or `full-hash`) in the query envelope.

**Otras issues/dependencias a ajustar:** #133 (A04-AC6 reports the method), #142 (protocol records which method was measured, and whether ctime is trusted on each OS).

#### RV13: Cache written only by `arcshape index`; stale-path cost and the "queries never write" choice (Propuesta alternativa / decisión pendiente, menor)

Ubicación: #132

> `arcshape index` writes the cache atomically (temporary file plus rename in the same directory). Concurrent runs may race, but the last complete write wins and a reader never sees a partial file. A stale cache is reused incrementally in memory where per-file fingerprints still match; queries never write it.

**Criterio de aceptación observable:** Run two concurrent `arcshape index` processes while a reader loops `artifacts list --format json`. Every read must be valid JSON, and none may report a snapshot older than the sources as current. #142 reports "first query after a one-file edit (stale cache)" p95 as its own row.

**Otras issues/dependencias a ajustar:** #142 (extra row); #138 unchanged (A09-AC1 already forbids cache writes during dry-run).

#### RV14: `loadDocs` and the configured-root compiler can disagree about which files exist (Parcialmente confirmado, menor)

Ubicación: #132, Deliverables

> The compiler's discovery result is the single file inventory. Existing `loadDocs` consumers (site reader, Obsidian and Confluence sync) either read it, or report typed artifacts present in the graph that they cannot render. `validate --docs <dir>` overrides configured `architecture-roots` for that invocation and is reported in the result scope.

**Criterio de aceptación observable:** F-MIXED adds a typed ADR in a non-`NN-` directory. Graph, site build and both sync dry-runs either include it or list it under an explicit "not rendered by this output" diagnostic.

**Otras issues/dependencias a ajustar:** #141 (agreement rule in its audit), #139 (reader deep-link target).

#### RV15: Compiling the base revision for `impact --against` (Parcialmente confirmado, menor)

Ubicación: #132 or #137

> A revision comparison compiles the base from Git objects without changing HEAD, the index or the worktree, using the base revision's own `.arcshape/config.yaml` and contract version, with the legacy adapter where needed. A missing `git` binary or missing objects make the comparison unavailable.

**Criterio de aceptación observable:** F-HISTORY adds a base revision whose config root differs from the current one. `impact --against <base>` reports moves and changes, not a full add/remove set, and A08-AC4's byte checks still pass.

**Otras issues/dependencias a ajustar:** none beyond #137.

#### RV27: Proposal overlay copies carry no base pin (Confirmado, importante)

Ubicación: #132, Refined decisions

> A proposal artifact that replaces a current ID declares `replaces: {id, hash: sha256-v1:<digest>}` for the current unit it was derived from. Validation and impact report `PROPOSAL_BASE_STALE` (non-successful) when current content differs, and never present the replacement as clean.

**Criterio de aceptación observable:** After a proposal is created, edit current IF-RESERVE. `validate --proposal` and `impact --proposal` return PROPOSAL_BASE_STALE naming IF-RESERVE.

**Otras issues/dependencias a ajustar:** #136 (A07-AC5), #137 (A08-AC5), #134 (digest reuse), #76 (playbook), #143.

### #133

#### RV16: "Never mixes source revisions" (Parcialmente confirmado, menor)

Ubicación: #133, A04-AC7 expected result

> Every served byte equals the bytes hashed for the reported snapshot. A post-pass fingerprint recheck of the inventory finds no change; otherwise the query retries once and then returns SOURCE_CHANGED.

**Criterio de aceptación observable:** A test hook edits a non-returned file between the read pass and the recheck; the query retries, then reports SOURCE_CHANGED if the edits continue.

**Otras issues/dependencias a ajustar:** #132 (same wording for rebuild).

#### RV17: `reviewComplete` and unknown applicability in legacy/mixed repositories (Parcialmente confirmado, importante)

Ubicación: #133, Refined decisions

> The decision profile also lists, as compact stubs, in-scope current ADRs, constraints and concepts that have no applicability declared (`unknownApplicability`), plus untyped section documents under 02, 04, 08 and 09 (`unclassifiedSources`). `reviewComplete` is false while either list is non-empty, unless the caller passes an explicit acknowledgement, which is echoed in the result.

**Criterio de aceptación observable:** On F-LEGACY plus one typed interface, `context --id <IF> --purpose decision` returns `reviewComplete=false` with the legacy ADRs under `unknownApplicability` and `02-constraints` under `unclassifiedSources`. On F-CORE, where every item is annotated, those lists are empty.

**Otras issues/dependencias a ajustar:** #130 (state that missing applicability is reported as unknown by queries; a global form for ADRs is RV08, cluster A); #76 (stop condition uses these fields); #142 (journey on a legacy fixture).

#### RV18: The CLI dispatcher eagerly imports jsdom and other heavy modules (Confirmado, menor)

Ubicación: #133, Refined decisions

> Query commands (`artifacts`, `graph`, `context`, `impact`, `index`, `citations verify`) are dispatched through lazy `import()` and do not load jsdom, dompurify, marked, mermaid or puppeteer.

**Criterio de aceptación observable:** A test spawns `arcshape artifacts list --format json` with a module-load hook and asserts that none of those packages load. #142 reports bare-Node startup, CLI startup (`--version`) and query time as separate rows.

**Otras issues/dependencias a ajustar:** #142 (separate startup rows), #136 (`validate` benefits equally).

#### RV19: 20 results vs 16 KiB once relation stubs or long summaries are included (Parcialmente confirmado, menor)

Ubicación: #133

> Discovery returns per-relation-type counts rather than stubs, in compact JSON. The item limit applies first and the byte budget second; every omission carries a reason (`limit` or `budget`).

**Criterio de aceptación observable:** On F-PERF-S, the default list returns 20 results under 16 KiB. A fixture with 240-code-point CJK summaries returns fewer, with `omitted.reason="budget"`.

**Otras issues/dependencias a ajustar:** none.

### #135

#### RV03: Product-like meaning in kinds other than CTX (Parcialmente confirmado, menor)

Ubicación: #135 Deliverables; mirror one sentence in #131 templates

> The reviewed local-to-product transition applies to any local artifact whose meaning corresponds to accepted product intent (CTX, and product-motivated CON, SH, PART or QA content), not only CTX. Templates state that CON holds constraints on the solution, while product-level constraints, actors and quality goals are cited from ProductShape when available or recorded as CTX when not.

**Criterio de aceptación observable:** F-PRODUCT includes a local CON whose meaning the maintainer maps to a product constraint. After the reviewed transition, exactly one editable definition remains and the CON ID still resolves. No automatic detection is asserted.

**Otras issues/dependencias a ajustar:** #131 (template routing note), #76 (guidance wording).

#### RV23: Provider contract unnamed; ProductShape public surface constraints (Parcialmente confirmado, menor)

Ubicación: #135 Refined decisions

> The provider uses only read-only ProductShape commands (initially `--version`, `context --format json`, `citations verify --format json`); commands that write generated outputs (e.g. `graph`) are not used. #135 publishes a table mapping each PDaC citation status/diagnostic (current, stale, tampered, unresolved by cause) and each process failure to one ArcShape state.

**Criterio de aceptación observable:** add to A06-AC2/AC3 that, after every provider-backed operation on F-PRODUCT, `git status --porcelain` is empty, and every PDaC status in the fixture maps to its published ArcShape state.

**Otras issues/dependencias a ajustar:** #136 and #139 consume the mapping table.

### #136

#### RV25: Stale ProductShape citation reported as `status:"verified"` with exit 0 (Parcialmente confirmado, menor)

Ubicación: #136, Refined decisions

> In compatibility mode a stale product citation keeps exit 0 and its warning, but `productCitations.status` becomes `stale` (or `verified` plus a non-zero `summary.stale`, recorded in a migration note). Text output never prints a bare "verified" when anything is stale.

**Criterio de aceptación observable:** Compatibility mode with a stale pin: exit 0, `productCitations.status != "verified"` or `summary.stale ≥ 1`, and no bare "verified" in the text. Strict mode: exit 1.

**Otras issues/dependencias a ajustar:** #135 (shared status vocabulary), #143 (migration note).

#### RV26: No check × mode × flag table for the new checks (Parcialmente confirmado, menor)

Ubicación: #136, Deliverables

> Before implementation, publish a check × mode table. Rows: structure, typed graph, links, product citations, architecture citations, coverage. Columns: compatibility default, `--strict`, each explicit flag. `--citations` keeps its current ProductShape-only meaning in compatibility mode unless a migration note says otherwise.

**Criterio de aceptación observable:** A07-AC1 executes every cell of the table, including `validate --citations` on a repository with one stale architecture pin, with the exit code the table states.

**Otras issues/dependencias a ajustar:** #134 (which command verifies native pins by default), #143.

### #138

#### RV31: Adopter profile matrix omits the ProductShape-shaped layout and localized slugs (Parcialmente confirmado, menor)

Ubicación: #138, Refined decisions

> F-LEGACY includes a legacy-flat variant with ADRs in a non-section folder without frontmatter, and a localized-slug variant. Dry-run lists such ADRs as unidentified decision sources (semantic work items), detects sections by number and writes nothing.

**Criterio de aceptación observable:** A dry-run on a copy of ProductShape's `docs/architecture` lists 10 unidentified decision sources and no writes, and does not fail.

**Otras issues/dependencias a ajustar:** #130 (F-LEGACY definition), #131 (materialization).

### #76

#### RV33: `.agents/skills/` starting point vs packaged skills (Parcialmente confirmado, menor)

Ubicación: #76 Starting points

> Canonical source: packages/cli/assets/capabilities/. Repository projections under .agents/ and .claude/ are outputs; regenerate them with `arcshape agents` and replace the legacy `arcshape-c4`/`arcshape-docs-sync` names.

**Criterio de aceptación observable:** a CI check that regenerated projections equal the committed ones (empty diff).

**Otras issues/dependencias a ajustar:** #131 Starting points (same wording). This can be done as an independent small hygiene slice outside the epic gating.

#### RV34: 4 KiB / 2 KiB budgets; routing overview unnamed; taught flow repeats CLI (Parcialmente confirmado, menor)

Ubicación: #76 A10-AC5

> The 2 KiB budget applies to the single routing/catalog index shipped by #131; #76 links to it and does not add a second overview.

**Criterio de aceptación observable:** A10-AC5 lists the measured file paths and byte sizes.

**Otras issues/dependencias a ajustar:** #131.

### #139

#### RV36: The hosting reader embeds every body twice (Parcialmente confirmado, menor)

Ubicación: #139, "Refined decisions and constraints"

> Before implementation, record the Explorer page structure: either (a) a separate generated Explorer page linked from the reader navigation, or (b) a reader restructure that is itself metadata-first. State which output mode A11-AC7 measures. The existing reader's full-body embedding is not an Explorer budget item unless option (b) is chosen.

**Criterio de aceptación observable:** A11-AC7 records the opening document's bytes and DOMContentLoaded at F-PERF-L in the stated mode. Selecting a node adds only that node's body bytes (folder mode) or parses only that body (single-file mode, if RV35(b) is chosen).

**Otras issues/dependencias a ajustar:** #140 (layout assumes the page structure), #142 AC5 (reports the stated mode).

#### RV37: Current CSP blocks locally loadable script chunks; file:// behaviour by browser (Parcialmente confirmado, menor)

Ubicación: #139, "Refined decisions and constraints"

> If body resources are separate files, record the CSP change (for example `script-src 'self'` limited to folder output) and its rationale. Inline scripts stay hash-pinned, and no `unsafe-inline`/`unsafe-eval` is added. File:// loading is verified in every browser declared supported in #142.

**Criterio de aceptación observable:** In each declared browser, opening the folder output via file:// and selecting a node records zero `securitypolicyviolation` events, and the body is displayed.

**Otras issues/dependencias a ajustar:** #142 (browser rows), #143 (documented limits).

#### RV38: Build provenance vs byte-identical output; dirty worktree mislabel (Parcialmente confirmado, menor)

Ubicación: #139, Outputs

> Build provenance in published output uses content identities (source fingerprint, HEAD, dirty flag, contract/compiler versions) and no wall-clock time, so identical sources produce byte-identical output.

**Criterio de aceptación observable:** Two builds from identical sources are byte-identical. An uncommitted edit changes the fingerprint and shows "dirty".

**Otras issues/dependencias a ajustar:** #141 (exports use the same identity), optional.

### #140

#### RV39: Router and shortcuts collide with Explorer state (Parcialmente confirmado, menor)

Ubicación: #140, A12-AC2 expected result, append

> Switching appearance and using arrow keys with focus in the graph or relation list neither drops Explorer hash state nor triggers reader section navigation; Esc precedence (dialog → preview → selection) is documented.

**Criterio de aceptación observable:** Set a filter, switch to dark, press Back: filter, selection and appearance are restored. With graph focus, ← does not change the section.

**Otras issues/dependencias a ajustar:** #139 (hash grammar), only if it owns the route format.

#### RV40: Three-pane layout vs the 384px reader nav; 120-node legibility (Parcialmente confirmado, menor)

Ubicación: epic desktop bullet 1, or #140 Refined decisions

> On the Explorer view the 240px Explorer rail replaces (or collapses) the reader section navigation; at 1440x900 the graph canvas is at least 800px wide. The initial neighbourhood is small and expandable up to the 120/300 cap, with zoom/fit; a global (`*`) applicability renders as one aggregate relation entry with a count and a filtered list.

**Criterio de aceptación observable:** A12-AC5 records the canvas width at both desktop sizes and asserts the stated minimum. Selecting a global concept shows one aggregate entry, not N rows.

**Otras issues/dependencias a ajustar:** #139 (page/route structure, see RV36).

#### RV41: Neon/contrast gaps: dimmed neighbours and forced-colors (Parcialmente confirmado, menor)

Ubicación: #140, Refined decisions, append

> Dimming of non-related items applies to transient preview; during persistent selection, interactive labels keep ≥4.5:1 or the same information is available at ≥4.5:1 in the relation list/detail. Under `forced-colors: active`, lit state remains distinguishable by border/stroke width or outline.

**Criterio de aceptación observable:** Playwright `forcedColors: 'active'` shows a measurable computed border/stroke/outline difference between lit and unlit states. A contrast check passes on labels during persistent selection.

**Otras issues/dependencias a ajustar:** none.

#### RV43: Human comprehension study gates #140; relation to `docs/reader-study.md` (Parcialmente confirmado, importante)

Ubicación: #140 A12-AC7, and the epic protocol paragraph

> #140 delivers the task script, F-CORE answer key and facilitator notes (reusing the privacy and timing rules of docs/reader-study.md). Execution is a separately reported human-evidence row in #142 (run / not run, results); it does not gate #140 closure. Whether a miss blocks release is a product-owner decision recorded with QR-READER-COMPREHENSION.

**Criterio de aceptación observable:** #140 can close with automated and design evidence plus the delivered script. #142's report contains a human-evidence row marked run or not run. The protocol text includes no-recording/no-names/no-AI-service rules.

**Otras issues/dependencias a ajustar:** #142 (owns the row), #143 (release claim wording), epic protocol paragraph.

### #141

#### RV44: Confluence strips citation markers; Obsidian is a verbatim copy; lifecycle status in exports (Parcialmente confirmado, menor)

Ubicación: #141, deliverable 4, append

> Exports that drop frontmatter render each typed artifact's ID and lifecycle status (draft/proposed/superseded/retired) visibly; live citation markers are converted to a visible identity/freshness label before HTML sanitisation.

**Criterio de aceptación observable:** In the mocked Confluence fixture, a superseded ADR page shows "superseded", and current/stale/unavailable citations show the target ID and actual state. The Obsidian copy stays byte-identical and the limitation is documented.

**Otras issues/dependencias a ajustar:** #143 (limitations), #134 (the marker form must be machine-replaceable; already true for an HTML comment).

#### RV45: Obsidian sync would publish `docs/architecture/proposals/` (Parcialmente confirmado, menor)

Ubicación: #141, Acceptance, new assertion or extension of A13-AC3

> With `docs/architecture/proposals/x.md` and configured exclusions present, Obsidian and Confluence fixture outputs contain nothing from excluded paths; consumers use the #132 source inventory/exclusion policy.

**Criterio de aceptación observable:** The fixture vault contains no file from `proposals/`.

**Otras issues/dependencias a ajustar:** #132 (exposes the inventory API), #131/#130 F-MIXED (adds a proposals directory).

### #142

#### RV48: "Required browser matrix" undefined; repository tests Chromium only (Confirmado, importante)

Ubicación: #142, Refined decisions

> The supported browser set for static hosting and for file:// opening is declared by the product owner before qualification (e.g. Chromium and Firefox required, WebKit best-effort); each declared browser has a Playwright project and a report row.

**Criterio de aceptación observable:** The qualification report lists named browsers and versions per mode (file://, static), each marked passed, failed or blocked.

**Otras issues/dependencias a ajustar:** #139 (file:// claim), #140, #143 (documented support).

#### RV49: Two #142 acceptance items not checkable as written (Parcialmente confirmado, menor)

Ubicación: #142, Refined decisions bullet 3

> …assert ProductShape is absent from resolution/runtime, no ProductShape installation is attempted, and standalone `arcshape` workflow commands make no network access at runtime (package-manager installation of declared dependencies is out of scope).

**Criterio de aceptación observable:** The packed journey records zero ProductShape resolution and zero outbound connections during `arcshape` command execution.

**Otras issues/dependencias a ajustar:** none.

### #143

#### RV51: No release-train decision; Changesets could publish a half-delivered epic (Parcialmente confirmado, menor)

Ubicación: #143, Refined decisions; and the matrix row A15 start note

> Before the first implementation PR merges, record the release-train policy for the epic window: (a) Changesets pre mode as a publication freeze (add a prerelease publish job only if adopter prereleases are wanted), (b) an integration branch, or (c) new commands hidden/experimental until #142 qualifies them. Implementation PRs include a changeset with a user-facing note or state that none is needed.

**Criterio de aceptación observable:** No stable npm version that exposes an epic command not yet qualified in #142 is published during the epic window. The final changeset carries the adopter upgrade prompt.

**Otras issues/dependencias a ajustar:** every implementation child (changeset line in DoD), #129 matrix note.

## C. Decisiones que requieren criterio del propietario

Las decisiones van ordenadas por impacto. Cada una lleva una recomendación, y la última palabra es del propietario.

**C0 — Comentarios ya publicados (fuera de la épica, decisión del usuario).**
- (a) Actualizar cada uno de los 16 comentarios de esta ejecución con un resumen de la segunda pasada. Hay un mecanismo de PATCH por marcador, así que no se duplicarían.
- (b) Publicar una sola nota de corrección en la épica.
- (c) Dejarlos como están.

Recomendación: (a). Hoy los comentarios contienen afirmaciones corregidas aquí, entre ellas la opción (a) errónea de RV51.

**C1 — Perfil de decisiones con contenido heredado (RV17, D3 de B).**
¿Debe la evidencia sin pin dejar `reviewComplete=false` (lo que exige hoy A04-AC8)?
- (a) Sí. Es estricto y honesto, pero en la práctica el flag quedaría en false casi siempre.
- (b) No; pasaría a ser un contador de avisos visible.
- (c) Configurable, solo en modo estricto.

La enmienda mínima de RV17 (dos listas, aplicabilidad desconocida y fuentes sin clasificar) es independiente de esta decisión.

**C2 — Mecanismo de propuestas (RV27, RV45, RV15).**
- (a) Mantener el overlay y añadir `replaces: {id, hash}` con `PROPOSAL_BASE_STALE`.
- (b) Usar ramas o worktrees evaluados con `impact --against <merge-base>`. Desaparecerían el overlay, `--remove` y la fuga de propuestas hacia Obsidian.
- (c) Ofrecer ambos.

Lo mínimo, se elija lo que se elija, es el pin de base de (a). Falta además definir la "promoción" de una propuesta a arquitectura vigente.

**C3 — Navegadores soportados para `file://` y hosting estático (RV48, RV37).**
- (a) Solo Chromium, documentado.
- (b) Chromium y Firefox obligatorios; WebKit con el mejor esfuerzo posible.
- (c) Los tres obligatorios, lo que requiere evidencia en WebKit/Safari y más CI.

Sin esta decisión, #142 no tiene una matriz que cumplir.

**C4 — Estudio de comprensión con seis lectores (RV43).**
- (a) Una fila de evidencia en #142 que no bloquee; la decisión de release se toma aparte.
- (b) Que bloquee el release, pero no el cierre de #140.
- (c) Mantener el bloqueo de #140 y nombrar un facilitador.

En todos los casos hay que adoptar las reglas de privacidad de `docs/reader-study.md:12`: no grabar y no enviar datos de participantes a servicios de IA.

**C5 — Capacidad del Explorer por formato de salida (RV35–RV37).**
- (a) Mantener la división R2: Explorer completo en la salida de carpeta y lectura de reserva en el fichero único. Hay que cambiar la CSP para permitir chunks.
- (b) Un mismo Explorer en ambas salidas, con datos inertes en línea y renderizado bajo demanda. A11-AC7 cambiaría de "loaded" a "parsed/rendered" y la CSP quedaría igual. El coste es el tamaño: unos 64 MB en F-PERF-L (indicativo).
- (c) Como (b), añadiendo chunks en modo carpeta solo si se mide un incumplimiento.

**C6 — Ubicación del Explorer (RV36, RV40, RV39).** Medidas a 1440×900, con el CSS real:
- (a) Página propia con un rail que sustituye a la navegación del lector: lienzo de unos 840 px.
- (b) Ruta dentro del lector con la navegación plegada: unos 700–770 px.
- (c) Ruta dentro del lector conservando la navegación de 384 px: unos 386–456 px, lo que exige aceptar explícitamente un lienzo estrecho.

Recomendación de C: (a). Evita además las colisiones con el router y los atajos (RV39).

**C7 — Alcance del upgrade frente a I6 (RV30).**
- (a) Como está: plan, journal, checkpoints y `--rollback`.
- (b) Reejecución idempotente como "resume", más recuperación por Git o por pre-imagen; sin `--rollback`.
- (c) Híbrido: plan y precondiciones, sin journal ni rollback, con pre-imágenes solo fuera de Git.

(b) y (c) modifican un invariante explícito del propietario (I6 "resumable/recoverable"), así que no son una corrección técnica.

**C8 — ¿Pueden las consultas escribir la caché desechable? (RV13).**
- (a) No (invariante actual). La caché obsoleta se reutiliza de forma incremental en memoria.
- (b) Sí, de forma atómica y con `--no-cache-write`.
- (c) Ninguna caché persistida en la v1.

Recomendación de B: (a) con reutilización incremental. Medido de forma indicativa, mantiene la primera consulta tras una edición cerca del coste con caché fresca: 238–253 ms en S y 474–488 ms en L.

**C9 — Qué tamaños condicionan la latencia (RV57).**
- (a) Solo F-PERF-S/L, como ahora.
- (b) Añadir como filas evaluables un fixture del tamaño de un repositorio real (unos 50 ficheros y 100 KiB) y la medición "primera consulta tras editar".
- (c) Condicionar al tamaño real y dejar S/L como estrés informativo.

**C10 — Entorno de rendimiento vinculante (RV47).**
- (a) Runner `ubuntu-latest` alojado en GitHub. Según la documentación cumple 4 vCPU y ≥8 GiB; no se comprobó la configuración del repositorio, y es ruidoso.
- (b) Una máquina dedicada con nombre y responsable.
- (c) Ambos: CI como prueba de humo y la máquina dedicada como vinculante.

**C11 — Release durante la épica (RV51).**
- (a) Modo pre de Changesets como congelación. Con el `publish.yml` actual no publica nada, así que si se quieren prereleases para adoptantes hace falta un job nuevo.
- (b) Una rama de integración de larga duración.
- (c) Flags experimentales u ocultos hasta que #142 cualifique.

**C12 — Regla de digest de `arcshape:cite` (RV20).**
- (a) Mantener `sha256-v1`: tolera BOM y exige UTF-8 estricto.
- (b) Adoptar la regla de bytes de PDaC con otra versión de marcador.

Medido: ambas coinciden en LF, CRLF, CR suelto y NFC/NFD, y solo difieren en BOM y en UTF-8 inválido. Ninguno de los 1.094 `.md` del repositorio tiene esos casos. Es una cuestión de coherencia del ecosistema, no de corrección.

**C13 — Pins dentro de la arquitectura (RV21, RV22).**
- (a) Mantenerlos tal como están planificados.
- (b) Mantenerlos y añadir la etiqueta "cambio solo de marcador".
- (c) Prohibirlos y confiar en las relaciones tipadas.

(c) es la más simple, pero pierde la detección de deriva en prosa. Preferencia de A: (b).

**C14 — Lectura de datos de ProductShape (RV23, RV24).**
- (a) Solo mediante subproceso, con una lista blanca de comandos de solo lectura.
- (b) Lectura directa de los ficheros PDaC para identidad, metadatos y digest, con la CLI opcional para la conformidad completa.
- (c) Híbrido, marcado como "parcial" cuando falta la CLI.

Hecho relevante: hoy, un modelo de producto presente sin la CLI hace fallar `validate`. Además, `prodshape graph` escribe en `.product/generated` aunque se use `--format json`, lo que es incompatible con un proveedor de solo lectura.

**C15 — Camino para R9 (RV53).**
- (a) Publicar CHG-ARCHITECTURE-ARTIFACTS en `docs/product/changes/active/`.
- (b) Admitir ya porciones acotadas contra artefactos aceptados con nombre. R9 ya lo permite.
- (c) Ambas.

En cualquier caso hay que trazar los 6 IDs huérfanos: 3 adiciones y 3 modificaciones.

**C16 — Estado de ADR-0002 y ADR-0003 (RV01).**
- (a) Aceptarlas.
- (b) Mantenerlas como `Proposed`, con lo que solo aparecerían como propuestas.
- (c) Sustituirlas por una ADR nueva.

Es un dato del repositorio, no un defecto del plan.

**C17 — Recorte del catálogo antes de las plantillas (RV08, RV05).**
- ¿Unir RISK y DEBT?
- ¿Debe STR tener `applies-to`?
- ¿Se admite DEP multibloque?

Decidirlo ahora es barato; después de #131, caro.

**C18 — Alcance hacia contenido sin tipar (RV28).**
- (a) Declararlo solo como limitación de cobertura (mínimo).
- (b) Añadir un grupo de alcance `links-to` derivado de los enlaces Markdown escritos.
- (c) Esperar a la adopción: tipar mediante #138/#76.

**C19 — Opciones editoriales de bajo impacto.**
- Reutilizar Product Explorer (RV42): copiar, extraer un paquete o reimplementar. Solo es decisión del propietario si se plantea compartirlo entre repositorios.
- Estrechar #141 (RV46).
- Que #143 cite el recorrido de #142 (RV50).
- Quitar texto repetido de las hijas (RV58), que ahorra solo un 5 %.

## D. Hallazgos retirados o rebajados

**Retirados por refutación:**

| RV | Motivo |
|---|---|
| RV09 | TERM-ARCHITECTURE-VIEW define "a presentation of architecture documentation…; not a separate source of architecture truth". Un VIEW es una selección que "never [is] another definition", así que cumple el término. El párrafo *Usage* menciona el lector generado como ejemplo, no como definición exclusiva. Riesgo residual: si el borrador modifica el término, no se puede comprobar (ver RV53). |
| RV32 | No hay ciclo. #135 produce F-PRODUCT con los vínculos revisados, y #135 es entrada de finalización de #138 (#138, "Completion/integration inputs: #130, #131, #132, #135, #136"). |
| RV56 | La épica no exige detectar conflictos entre los IDs de un diagrama y los del VIEW, y la mitigación que proponía la primera pasada ya está en el mismo punto de la épica. |

**Retirados por estar ya cubiertos:**

| RV | Motivo |
|---|---|
| RV29 | La épica asigna a #137 la tarea de fijar la gramática de comandos ("#137 owns comparison semantics"). Queda, como mucho, una corrección de una línea en la documentación. |
| RV52 | El patrón del repositorio (una guía canónica más un enlace desde el changeset) ya resuelve la duplicación, y #143 lo usa. |

**Rebajados de importante a menor (26).** Motivo principal de cada uno:

| RV | Motivo de la rebaja |
|---|---|
| RV01 | El escenario de fallo era incoherente: ninguna ADR tiene `decides-for`, así que la causa real es RV17. Mapear `Proposed` a "propuesta" es correcto. Queda la falta de mapeo para Rejected, Deprecated, `Superseded by` y `superseded_by`. |
| RV02 | Que haya un artefacto por fichero se deduce con fuerza del parser y del hash de fichero completo. Solo falta escribir la regla. |
| RV03 | La regla general (I2, BR-PRODUCT-DEFINITION-AUTHORITY) no es exclusiva de CTX. A01-AC4 cubre la colisión de prefijos. Quedan la transición y la guía de ubicación para otras clases. |
| RV04 | La representación es un entregable de #130/#135, no un hueco del plan. La duplicación (relación tipada más pin) es una decisión de diseño. |
| RV05 | Un elemento por despliegue es práctica establecida (Structurizr). Que INF no dependa del entorno es una elección legítima. |
| RV12 | No hay dos reglas incompatibles: hay una regla de inventario más una comprobación de los bytes servidos. Falta decir cómo se verifica barato; la enmienda permite `stat`+ctime. |
| RV13 | La épica no obliga a desechar la caché obsoleta, y que haya varios escritores no puede servir datos obsoletos como vigentes. Quedan la escritura atómica y una fila de prueba. |
| RV14 | #136, #139 y #141 ya pasan validación, Explorer y auditoría de consumidores al compilador común. Quedan el lector y las dos sincronizaciones. |
| RV15 | El dilema era falso: hay exportaciones de solo lectura de Git y #132 ya admite entradas virtuales. Falta decir qué configuración rige el compilado base. |
| RV18 | El hecho se confirma y se agrava (unos 470 ms de importaciones por proceso, indicativo), pero es un riesgo del código existente que A04-AC6 detectaría. |
| RV20 | La cláusula de "equivalent semantics" solo aplica si se reutiliza código de ProductShape, cosa que I1 impide. `sha256-v1` está totalmente especificado. Solo diverge con BOM o UTF-8 inválido. |
| RV21 | El plan ya prevé el caso de pins mutuos y decide diagnosticarlo (#134, A05-AC4). La cascada es conservadurismo aceptado explícitamente. |
| RV23 | Definir el contrato del proveedor es el primer entregable de #135. Ya están cubiertos el timeout, la raíz configurada y los estados distintos. Quedan la escritura de `prodshape graph` y los estados `tampered`/`unresolved`. |
| RV28 | El plan es honesto sobre la falta de aristas. Lo de `links-to` es alcance nuevo. Queda informar de la cobertura tipada frente a la no tipada. |
| RV30 | I6 es un invariante explícito del propietario. Sustituirlo es un cambio de alcance, no un defecto. |
| RV35 | La división tiene motivo: A11-AC7 ("only needed body resources load") no se puede cumplir con un fichero único. Es una decisión, no un defecto. |
| RV36 | El plan ya exige datos metadata-first y A11-AC7 lo detectaría. La doble incrustación es del lector actual. Falta la decisión sobre la estructura de páginas. |
| RV37 | La incompatibilidad con fetch ya está prevista. El cambio de CSP es pequeño. Solo se probó Chromium. |
| RV40 | El conflicto geométrico solo existe en una de las dos lecturas (Explorer dentro o fuera del lector). No hay evidencia para afirmar que 120 nodos sean ilegibles. |
| RV42 | La épica la plantea como inspiración visual, y #140 ya debe registrar su decisión de diseño. |
| RV44 | Que Confluence elimine los marcadores es código actual que #141 ya obliga a cambiar (A13-AC2/AC5). Queda sin cubrir el estado de ciclo de vida en las exportaciones. |
| RV45 | Hoy no existe `proposals/`. La regla de exclusión de la épica ya obliga, y las propuestas llevan `status: proposed` visible en Obsidian. Falta un AC que lo ejercite. |
| RV47 | Hay un entorno que cumple las especificaciones (runner estándar). Faltan decir qué ejecución es vinculante y cómo se trata el ruido. |
| RV51 | Publicar requiere dos aprobaciones humanas. La opción (a) de la primera pasada era errónea, porque `pre.json` no publica. #143 sí menciona Changesets. |
| RV53 | La opción (b) ya está en R9 y la puerta pendiente es intencional y visible. Queda la trazabilidad de 6 IDs. |
| RV55 | El mecanismo de porciones ya se aplica a toda entrada de inicio y no hay ciclos (R5 se cumple). Queda que la matriz nombra issues en lugar de porciones. |

**Rebajados de menor a ninguna:**

| RV | Motivo |
|---|---|
| RV46 | Es defensa en profundidad, no propiedad en conflicto. |
| RV50 | Es una duplicación deliberada que da una comprobación independiente. |
| RV58 | El texto repetido supone un 5 % y es intencional ("Refinement is recorded in issue bodies…"). |

**Se mantienen como importantes (6).** Para cada uno, lo que cambia respecto a la primera pasada:
- **RV11:** se acota a #131 A02-AC5. En #76, "scripted walkthrough" puede leerse como determinista.
- **RV17:** se elimina el escenario de la evidencia sin pin, que es intencional (A04-AC8). La enmienda se reduce a dos listas.
- **RV27:** se añade un agravante: la promoción de una propuesta no está definida, y una copia obsoleta pisaría sin conflicto en Git.
- **RV43:** el núcleo pasa a ser la autocontradicción. La épica dice "separately assessed", pero A12-AC7 bloquea el cierre de #140. El conflicto con `reader-study.md` se rebaja, porque ese protocolo también es una propuesta y estudia otro objeto.
- **RV48:** sin cambios de fondo.
- **RV54:** sin cambios. Se aclara que #142 podría producir el generador como porción temprana, pero ninguna issue lo dice, y F-PERF-S no tiene productor en ningún caso.

## Revisión de las simplificaciones propuestas

| Simplificación (RV) | Complejidad que elimina | Capacidad o garantía que sacrifica | ¿Respeta los objetivos del propietario? | Veredicto |
|---|---|---|---|---|
| Huella `stat`+ctime en lugar de rehash completo (RV12) | Rehash de unos 58 MiB por consulta en L | Frescura por hash puro donde ctime no es fiable, con vuelta al hash como reserva. No probado en Windows ni macOS. | Sí | **Mantener** como enmienda |
| Generador sembrado único en una porción temprana de #142 (RV54) | Generadores privados duplicados y el alias F-LARGE | Nada | Sí | **Mantener** como enmienda |
| Manifiesto de enrutado determinista en lugar de un asistente (RV11) | Una puerta no reproducible | Nada: el recorrido con LLM queda como evidencia no bloqueante | Sí (R6, contexto acotado) | **Mantener** |
| `reviewComplete` con listas o contadores (RV17) | La ambigüedad de un único flag | Nada (el booleano se conserva como derivado) | Sí ("unknown ≠ non-applicable") | **Mantener**, en la forma reducida |
| Contadores de relaciones en lugar de stubs en el descubrimiento (RV19) | Paginación rutinaria | Los IDs vecinos pasan a requerir un `show` | Sí | **Mantener** |
| Página propia para el Explorer (RV36, RV40) | Rehacer el lector y las colisiones de router y atajos | Dos páginas en lugar de una SPA | Sí | **Mantener** como recomendación dentro de C6 |
| Vecindario por defecto pequeño, con 120/300 como techo (RV40) | Fallos de legibilidad | Nada material | Sí | **Mantener** |
| Estudio humano como fila no bloqueante (RV43) | Una puerta de reclutamiento en #140, #142 y #143 | Se puede publicar sin la evidencia de los seis lectores | Sí ("separately assessed") | **Mantener**; el bloqueo lo decide el propietario (C4) |
| Criterios de rendimiento de las hijas como pruebas de humo, con #142 vinculante (RV47) | Ejecuciones de 100 muestras duplicadas | Las hijas no pueden declarar cumplido un objetivo por su cuenta | Sí | **Mantener** |
| Porciones con nombre en la matriz (RV55) | Serialización percibida | Nada | Sí | **Mantener** |
| Un solo Explorer en ambos formatos, con datos inertes (RV35, RV37) | Un segundo nivel de capacidad y la mitad de las filas de navegador por formato | AC7 pasa de "loaded" a "parsed/rendered", y el fichero único crece con el corpus | Sí; amplía el alcance del Explorer pulido | **Opción del propietario** (C5) |
| Regla de bytes de PDaC para `arcshape:cite` (RV20) | Una de dos reglas casi iguales y el caso especial de BOM | Las ediciones que solo cambian el BOM pasan a contar como deriva; el UTF-8 inválido se puede fijar con pin | Sí (I5 deja PDaC igual) | **Opción del propietario** (C12) |
| Pins solo fuera de la arquitectura (RV21) | Diagnóstico de ciclos, cascada y doble mecanismo | La detección de deriva en dependencias de prosa dentro de la arquitectura | Parcialmente: reduce "signatures detect drift" | **Opción del propietario**; mejor la etiqueta intermedia (C13) |
| Lectura directa de PDaC (RV24) | Subproceso, timeout y matriz de versiones | La conformidad PDaC completa; añade un segundo lector y una segunda regla de digest | Sí con I1 e I2; choca con una lectura estricta de #135 | **Opción del propietario** (C14) |
| Unir RISK/DEBT y `decides-for`/`applies-to` (RV08) | Una clase, una plantilla y un nombre de relación | La distinción de arc42 §11 y la diferencia semántica | Sí | **Opción del propietario** (C17) |
| ENV como raíz de INF, DEP multibloque (RV05) | Número de ficheros DEP | La reutilización de INF entre entornos y una semántica de impacto simple | Sí | **Opción del propietario** (C17) |
| Upgrade como informe más `--apply` idempotente más Git (RV30) | Journal, checkpoints, rollback y A09-AC3/AC4/AC7 | La recuperación integrada fuera de Git | **No** con la letra de I6, sí con su objetivo | **Opción del propietario** (C7) |
| Propuestas en ramas en lugar del overlay (RV27) | Semántica del overlay, `--remove`, `proposals/` y la fuga RV45 | Proponer sin rama (usuarios sin Git, hipótesis rápidas) | Mayoritariamente | **Opción del propietario** (C2); el pin de base es lo mínimo |
| Las consultas escriben la caché (RV13a) | El comando `index` y su paso en la guía | El invariante "las consultas no escriben" y el uso en checkouts de solo lectura | Parcialmente | **Opción del propietario** (C8); para la latencia no es necesaria |
| Sin caché persistida en la v1 (RV13b) | Formato, versionado y corrupción de la caché | Los objetivos de L (sin caché, 1.109–1.162 ms frente a 474–488 ms, indicativo) | No con F-PERF-L | **Opción** solo si C9 = tamaño real |
| Modo pre, rama de integración o flags (RV51) | Publicar comandos no cualificados | (a) congela también las correcciones; (b) coste de merges; (c) código de flags | Sí | **Opción del propietario** (C11), con la descripción corregida |
| `links-to` desde enlaces Markdown (RV28) | Nada: añade capacidad | Nada; añade un tipo de alcance de menor confianza | Sí | **Opción del propietario** (C18) |
| Que #143 cite el recorrido de #142 (RV50) | Un guion | Una comprobación independiente de la documentación | Neutral | **Opción del propietario** |
| Invertir la aplicabilidad a `governed-by` (RV22) | El churn de pins en conceptos populares | La forma global `applies-to: ["*"]`; además mueve el churn a otros pins | Neutral | **Descartar** |
| Quitar `index --check` de la guía (RV34) | Un paso | Ver de antemano si el índice está obsoleto | Sí | **Descartar** |
| Estrechar #141 (RV46) | Un dueño por aserción | Defensa en profundidad | Neutral | **Descartar** (opcional) |
| Quitar texto repetido (RV58) | Unos 3 KB por hija | Que cada hija sea autocontenida | Neutral | **Descartar** |
| Guía canónica más enlace desde el changeset (RV52), diagramas como ilustración (RV56) | — (ya existe) | — | Sí | **Descartar**: ya cubiertas |

## E. Cobertura y huecos que siguen abiertos

### E1. Cobertura de las 15 issues

| Issue | RV verificados | Defectos que sobreviven (confirmados o parciales) | Huecos abiertos |
|---|---|---|---|
| #130 | RV01–10 | RV01, 02, 03 (en #135), 06, 07, 10 (en #132) | Mapeo de estados ADR heredados; regla de un artefacto por fichero; endpoint delegado entre niveles C4; coherencia entre `arc42-section` y carpeta |
| #131 | RV11 | RV11 | A02-AC5 no determinista |
| #132 | RV12–16 | RV12, 14, 15, 16 (en #133) | Cómo verificar la frescura barata; alcance del lector y las sincronizaciones; configuración del compilado base |
| #133 | RV17–19 | RV17, 18, 19 | Aplicabilidad desconocida y fuentes sin clasificar; coste de las importaciones; presupuesto de 20 resultados frente a 16 KiB |
| #134 | RV20–22 | ninguno (todo es decisión) | Solo decisiones C12 y C13 |
| #135 | RV23–24 | RV03, RV23 | Proveedor de solo lectura (`prodshape graph` escribe); estados `tampered`/`unresolved`; transición para clases distintas de CTX |
| #136 | RV25–26 | RV25, 26 | Que la compatibilidad no congele la etiqueta `verified`; matriz de comprobación × modo × flag |
| #137 | RV27–29 | RV27 (enmienda en #132) | Pin de base y promoción de propuestas; informe de cobertura tipada |
| #138 | RV30–32 | RV31 | ADRs fuera de 09 sin frontmatter (ProductShape tiene 10); alcance de I6 (C7) |
| #76 | RV33–34 | RV33, 34 | Proyecciones `.agents/skills` con nombres heredados y sin comprobación contra el paquete (higiene); presupuesto del índice de enrutado |
| #139 | RV35–39 | RV36, 37, 38 | Estructura de página; CSP en modo carpeta; metadatos volátiles frente a salida determinista |
| #140 | RV40–43 | RV39, 40, 41, 43 | Lectura del layout; contraste de etiquetas atenuadas; forced-colors; puerta humana |
| #141 | RV44–46 | RV44, 45 | Estado de ciclo de vida en las exportaciones; AC de exclusión de propuestas en Obsidian |
| #142 | RV47–50 | RV47, 48, 49 | Ejecución vinculante; matriz de navegadores; aserción "no network call" frente a la descarga de puppeteer |
| #143 | RV51–52 | RV51 | Tren de release durante la épica |
| #129 | RV53–58 | RV53, 54, 55 | Trazabilidad de 6 IDs del borrador; productor de F-PERF; porciones con nombre en la matriz |

### E2. Compromisos de la épica

| Compromiso | Dónde se cubre | Estado tras la segunda pasada | Hueco abierto |
|---|---|---|---|
| Autonomía de ArcShape (I1) | #135, #142 (F-STANDALONE), #143 | Bien planteada | Que una instalación limpia descargue el navegador de puppeteer choca con la lectura literal de "no network call" (RV49). Hoy, un modelo de producto sin la CLI hace fallar `validate` (RV24, C14). |
| Integración opcional con ProductShape (I2) | #135, #136 | Bien planteada; el contrato es entregable de #135 | Proveedor de solo lectura y estados (RV23); etiqueta `verified` engañosa (RV25) |
| Markdown granular (I3, I4) | #130, #131 | Cubierto | Regla de un artefacto por fichero sin escribir (RV02); `arc42-section` frente a carpeta (RV07) |
| Contexto acotado para IA | #133, #131, #76 | Cubierto, con presupuestos explícitos | A02-AC5 no determinista (RV11); 20 resultados con stubs superan 16 KiB (RV19), aunque la degradación está prevista; nombre del índice de enrutado (RV34) |
| Relaciones e impacto | #130, #132, #137 | Cubierto para contenido tipado | **Repositorios heredados:** perfil y impacto casi vacíos, que hoy no se distinguen de "nada aplica" (CR1: RV17, RV28). Configuración del compilado base (RV15). |
| Citas y firmas (I5) | #134, #135, #136 | Coherente; las divergencias son decisiones | C12 y C13; matriz de flags (RV26) |
| Validación | #136 | Cubierto | Alcance de descubrimiento del lector y las sincronizaciones frente al compilador (RV14) |
| Upgrade seguro (I6) | #138, #76, #142, #143 | Cubierto; su proporcionalidad es decisión (C7) | ADRs fuera de 09 (RV31); propuestas obsoletas al promocionarse (RV27) |
| Explorer de escritorio (I7) | #139, #140 | Requisitos claros | Estructura de página, layout y CSP sin decidir (C5, C6); navegadores (C3); contraste de etiquetas atenuadas (RV41) |
| Compatibilidad | #141, #139 | Cubierto para citas | Ciclo de vida en exportaciones (RV44); propuestas en Obsidian (RV45); metadatos volátiles (RV38) |
| Prevalencia | Sección "Precedence" de #129 | Ningún hallazgo afecta a la regla de precedencia. No la audité de forma sistemática frente a cada frase de las hijas. | Depende de que el borrador de producto sea revisable (RV53) |
| DoR (R1–R10) | #129 y cada hija | R5 (sin ciclos) se confirma. R9 pendiente de forma intencional y visible. | **R4** no se cumple para F-PERF-S/L (RV54). **R6** falla en A02-AC5 (RV11) y en la aserción de red de #142 (RV49). **R10** se aplica más fácilmente si la matriz nombra porciones (RV55). |
| Rendimiento (objetivos F-PERF) | #132, #133, #137, #139, #140, #142 | Objetivos definidos con protocolo riguroso | Productor del dataset (RV54); ejecución vinculante (RV47); el caso común no se evalúa (C9) |
| Sin toolkit retirado | #129, #76, #143 | **Verificado**: `main` no referencia el toolkit; las proyecciones son de ArcShape, ProductShape y OpenSpec | — |

### E3. Incertidumbre residual explícita

- **Borrador CHG-ARCHITECTURE-ARTIFACTS sin publicar.** No pude identificar los 6 IDs huérfanos ni ver si modifica TERM-ARCHITECTURE-VIEW, así que RV09 y RV53 dependen de esto.
- **Navegadores.** El comportamiento de Firefox y WebKit con `file://` (`'self'` y `<script src>` hacia ficheros hermanos) no se probó. Lo que digan RV37 y RV48 sobre esos navegadores es inferencia.
- **Plataformas.** No se probó la semántica de ctime en Windows (NTFS) ni en macOS (APFS). La recomendación de `stat`+ctime incluye una vuelta al hash como reserva por esa razón.
- **Mediciones.**
  - Ninguna se tomó en el entorno de referencia: hubo tmpfs en lugar de SSD, la máquina estaba cargada y no se midió con caché fría.
  - Los datasets son sintéticos y simples; con YAML más rico, el parseo puede ser más lento.
  - Las consultas no incluyen el recorrido del grafo de perfiles e impacto.
  - No existe ningún Explorer, así que nada mide su disponibilidad.
- **RV40.** No se prototipó la legibilidad a 120 nodos; depende del diseño de layout y zoom.
- **RV51.** No se probó si un dispatch manual `publish-current-stable` con `pre.json` publicaría versiones `-next`, porque requiere interactuar con el registro.
- **RV47.** Se usó el tamaño documentado de los runners estándar de GitHub para repositorios públicos; no se consultó la configuración del repositorio.
- **RV25.** No se ejecutó el resumen JSON del proveedor (no había CLI de ProductShape instalada). Se confirmó por el código y los tests.
- **RV17.** La gravedad supone que el adaptador heredado reconoce las ADRs. Si no las expone, el falso verde es el mismo, pero la enmienda tendría que ir a #130.
- **RV11 en #76.** No se puede confirmar por el texto si "scripted walkthrough" pretendía ser determinista.
- **RV23.** ProductShape se revisó solo en 73206cd; versiones posteriores pueden cambiar su superficie pública.
- **RV20.** No había corpus de adoptantes para saber cuántos usan BOM o UTF-8 inválido.
- **Independencia limitada.** Los verificadores son del mismo modelo que la primera pasada y partieron de sus textos. El encargo adversarial reduce ese anclaje, pero no lo elimina, y no hubo revisión humana ni de otro modelo.

## Anexos

- **A1–A3:** verificación detallada por RV de los bloques A, B y C (en inglés). Para cada hallazgo incluyen las secciones y commits consultados, el cambio respecto a la primera pasada, la evidencia contraria buscada, el escenario, la evidencia con archivo y línea, la enmienda y el criterio de aceptación.
- **Experimentos:** `v2/exp/clusterA`, `clusterB` y `clusterC`.
- **Instantáneas de las issues y comentarios en esta pasada:** `v2/issues/`.


---

# Anexo A1: verificación detallada, bloque A (en inglés)

# Cluster A — second-pass adversarial verification

Scope: RV01–RV11 (#130, #131), RV20–RV22 (#134), RV23–RV24 (#135), RV33–RV34 (#76), RV53 (epic R9 / CHG-ARCHITECTURE-ARTIFACTS).

Baselines: arcshape `00937e2b`, productshape `73206cd3`, PDaC spec `b01aca1b`. Issue bodies were read from `SCRATCH/issues/i<N>.md`; they are unchanged since the first pass. The only comments on the issues are the first-pass review comments. No owner reply exists yet.
Experiments: `SCRATCH/v2/exp/clusterA/digest.mjs` and `digest.out` (Node v22.22.1, Linux x86_64, this host). Everything else was done with read-only grep/diff/git at the commits above, plus one read-only `git ls-remote --heads`.

Line references: "epic L133" means line 133 of `SCRATCH/issues/i129.md`, which is the R2 settled-decisions text.

---

### RV01 — Legacy ADR status mapping covers only `accepted`
- Classification: **Partially confirmed**. Severity: important → **minor**.
- Commits/sections consulted: epic L126–133 (lifecycle states, "Existing legacy ADR status accepted maps to effective current only within the documented legacy adapter") and L145 (decision profile: "Proposed/superseded decisions are shown separately when requested"); #130 Deliverables ("status transitions … version compatibility table", "Document how existing … coexist … including ADR identifiers"); #133 A04-AC6; #138 L31/L46/A09-AC6; arcshape ADR-0001..0004 frontmatter; `09-architecture-decisions/README.md`; `packages/cli/assets/capabilities/skills/arc-adr/SKILL.md:19-35`; `packages/cli/src/arc42-site/native-*.mjs` (native diagrams are implemented).
- Change vs first pass:
  - The failure scenario was internally inconsistent. None of the four repository ADRs has a `decides-for` edge (first-pass leadA F-3 found 0 hits). An edge-following decision profile would therefore return **none** of the ADRs, not "0001 and 0004 but not 0002/0003". The visibility problem is RV17's root cause (unknown applicability, #133) and not a status-mapping problem.
  - Mapping `Proposed` to the `proposed` lifecycle is the honest mapping. "Current means the maintainer's declared current architecture" (epic L127). ADR-0002 and ADR-0003 being Proposed while native diagrams ship (`native-viewer.mjs`, `native-diagrams.mjs` exist; ADR-0003 L19 says "The maintainer approved CHG-NATIVE-DIAGRAM-BUNDLES") is a **repository data issue** for the owner, not a planning defect.
  - What survives: R2 fixes exactly one legacy row. The status vocabulary that ArcShape itself ships (`Rejected`, `Deprecated`, `Superseded by ADR-NNNN`, `superseded_by`) has no settled mapping. `Rejected` has no R2 state. These are within #130's own deliverable ("documented legacy adapter", "status transitions"), so they are an incompleteness to be closed in #130, not a missing owner.
- Contradicting evidence sought:
  - I grepped all 16 bodies for rejected/deprecated/superseded_by/"legacy ADR"/"ADR status" and found only epic L133.
  - #133 A04-AC6 ("historical/proposed states remain explicit") covers *display*, not *mapping*.
  - #138 preserves "ADR numbering/history" but says nothing on status rewriting.
  - Per the orchestrator's question, no issue maps Proposed-but-implemented ADRs.
- Problem and concrete scenario: an adopter using ArcShape's own default ADR vocabulary has `status: Deprecated` and `status: Superseded by ADR-0007` files. The R2 lifecycle (draft/proposed/current/superseded/retired) plus the one-row adapter does not say whether these are errors, `retired`, or unknown. #132 (loader) and #136 (validator) may each pick differently.
- Evidence: epic L133 verbatim "Existing legacy ADR status accepted maps to effective current only within the documented legacy adapter". arc-adr SKILL.md table rows `Rejected`, `Deprecated` and `Superseded by ADR-NNNN`, plus the `supersedes`/`superseded_by` frontmatter fields.
- Consequence: the loader and validator diverge on real adopter ADRs, and authored `superseded_by` would be a second owner of the `supersedes` relation (I3).
- Minimal amendment (#130, Refined decisions):
  > The legacy ADR adapter maps status case-insensitively: Accepted→current, Proposed→proposed, Deprecated→retired, Rejected→retired (reason `rejected`), `Superseded by <ID>`→superseded. The `supersedes` relation is owned by the newer ADR; an authored `superseded_by` is read as a compatibility hint and diagnosed if it disagrees. Unknown legacy status values produce a diagnostic, never an inferred state. Migration and validation never change an ADR's authored status.
- Observable acceptance criterion: F-LEGACY contains one ADR per legacy status value and one `superseded_by`-only pair. A01-AC3 asserts the expected lifecycle and exactly one derived `supersedes` edge for each.
- Other issues/dependencies to adjust: #138 (assert that status is never rewritten; A09-AC6 fixture). Owner: decide ADR-0002/0003 status separately (see Owner decisions).
- Same-root-cause candidates: RV17 (#133, unknown applicability: the actual reason ADRs disappear from decision context).

### RV02 — Artifacts per file never stated
- Classification: **Partially confirmed**. Severity: important → **minor**.
- Commits/sections consulted:
  - epic L45, L126 ("No universal file-per-heading rule") and L137 (cache stores "body locations"); epic L154 ("hashes the entire authored target").
  - #134 Deliverables ("Whole artifacts are the initial citation unit; leave subsection anchors to an explicit later compatible extension") and Refined decisions ("Hash the declared whole authored artifact").
  - #132 A03-AC7.
  - `loadDocs.mjs:27-46` (`parseFrontmatter`: one leading `---` block per file).
- Change vs first pass: the risk of divergence is lower than claimed. "Markdown/frontmatter" with required per-artifact metadata, the existing one-block-per-file parser, and "whole authored target/artifact" hashing together strongly imply one typed artifact per file. No issue proposes an in-body artifact declaration syntax. The rule is still never written down, and "body locations" in the cache leaves room for sub-file ranges.
- Contradicting evidence sought: I grepped for per file / one file / same file / anchor / frontmatter block. Only epic L137 ("body locations") and #134 ("whole artifacts") turned up, and neither states cardinality. No contradiction was found.
- Problem and concrete scenario: an author writes IF-RESERVE and IF-CANCEL in one `interfaces.md` with a second YAML-looking block. Nothing says this must be diagnosed. The second unit silently becomes untyped narrative, and a pin to IF-RESERVE changes when IF-CANCEL is edited.
- Evidence: epic L154 "hashes the entire authored target"; no cardinality sentence anywhere.
- Consequence: the authoring error is silent. The loader and hash unit are probably consistent anyway.
- Minimal amendment (#130):
  > A typed artifact is exactly one Markdown file whose leading frontmatter carries `id` and `type`; the file is the citation and hash unit. A file contains at most one typed artifact; a file without `type` is untyped narrative.
- Observable acceptance criterion: F-INVALID has a file with a second frontmatter-like block declaring `id`/`type` after the first. The expected diagnostic names the file and line.
- Other issues/dependencies to adjust: #134 vectors reference the same unit, and #142's F-PERF generator emits one file per artifact.
- Same-root-cause candidates: RV22 (whole-file hash consequences), RV05 (file count for deployment).

### RV03 — Product-like meaning in kinds other than CTX
- Classification: **Partially confirmed**. Severity: important → **minor**.
- Commits/sections consulted:
  - epic L111–112 (I2: "when accepted ProductShape artifacts exist, cite their product definitions"), L129–130 and L12.
  - #135 Deliverables ("bind architectural motivations, requirements summaries and domain terms") and A06-AC4/AC6.
  - #130 A01-AC4.
  - Product model types at 00937e2: actor×3, constraint×2, domain-term×3, quality-requirement×1; IDs include `CON-ARC42-FRAMEWORK` and `TERM-ARCHITECTURE-VIEW`.
  - BR-PRODUCT-DEFINITION-AUTHORITY.
- Change vs first pass:
  - The general rule already applies to all kinds. I2 and BR-PRODUCT-DEFINITION-AUTHORITY are not CTX-specific, and #135's binding deliverable mentions "requirements summaries".
  - The CON-/TERM- prefix collision is covered by resolver qualification (A01-AC4 "equal-looking IDs … Resolver qualification keeps identities distinct").
  - The first-pass acceptance check ("one binding diagnostic per duplicate") would need name-based duplicate detection, which the epic forbids ("never inferred from names", L112). It must be dropped.
  - What survives: the transition and binding mechanics (#135 A06-AC4/AC6) name only CTX/"domain context", and there is no routing guidance for which kind holds a product-motivated constraint, actor or quality goal.
- Contradicting evidence sought: arc42 §2 legitimately includes organisational and political constraints, and §1.3 lists architecture stakeholders. That means CON and SH are not product duplicates by nature, which supports a guidance fix rather than a schema change.
- Problem and concrete scenario: a standalone adopter records a regulatory constraint as `CON-GDPR`. Later the product model gains an equivalent `CON-…`. #135's transition covers only CTX, so the reviewer has no procedure for CON. The local copy stays editable.
- Evidence: #135 A06-AC6 verbatim "Bind a local CTX or domain context to an accepted product artifact". The epic catalog lists SH, CON, PART and QA alongside CTX.
- Consequence: editable duplicates of product meaning can persist after integration.
- Minimal amendment (#135 Deliverables; mirror one sentence in #131 templates):
  > The reviewed local-to-product transition applies to any local artifact whose meaning corresponds to accepted product intent (CTX, and product-motivated CON, SH, PART or QA content), not only CTX. Templates state that CON holds constraints on the solution, while product-level constraints, actors and quality goals are cited from ProductShape when available or recorded as CTX when not.
- Observable acceptance criterion: F-PRODUCT includes a local CON whose meaning the maintainer maps to a product constraint. After the reviewed transition, exactly one editable definition remains and the CON ID still resolves. No automatic detection is asserted.
- Other issues/dependencies to adjust: #131 (template routing note), #76 (guidance wording).
- Same-root-cause candidates: RV04 (binding representation).

### RV04 — Reviewed binding / product references have no representation
- Classification: **Alternative proposal / pending decision**. Severity: important → **minor**.
- Commits/sections consulted: epic L129 ("Full references distinguish arcshape:<id> and productshape:<id>") and L133 ("Lists contain qualified IDs or local IDs"); #130 Deliverables ("Define external product references separately from local architecture identities"); #135 Deliverables ("Define reviewed transition … navigation preservation") and A06-AC4; ADR-0003 L15/26/29 (`pdac:cite`).
- Change vs first pass:
  - "The relation table has no general product-reference relation" is overstated. Relation lists accept qualified `productshape:<id>` IDs, so ADR `motivated-by`, QA `concerns` and similar can already point at product artifacts, subject to endpoint kinds that #130 must define.
  - The representation of external product references and the navigation-preservation mechanism are explicit **deliverables** of #130 and #135 respectively. Their absence today is unimplemented design, not a planning defect.
  - The remaining question is whether a typed product edge plus a `pdac:cite` pin is a harmful double authoring or two legitimate facts (navigation versus drift evidence). That is a design choice.
- Contradicting evidence sought: PDaC itself pairs prose markers with no typed edge, and R2 makes typed relations and pins separate mechanisms on purpose ("Citation drift and structural validity are separate outcomes", epic L318).
- Reason: covered in substance by #130 (external refs) and #135 (transition, navigation). The `product-refs` field with a marker-consistency check is a reasonable option for #130/#135 to evaluate, not a required fix.
- Same-root-cause candidates: RV03, RV21 point 3 (pins duplicating typed relations).

### RV05 — Deployment shape underconstrained and costly
- Classification: **Alternative proposal / pending decision**. Severity: important → **minor**.
- Commits/sections consulted: epic L37, L57 and L133 ("infrastructure part-of points to infrastructure … Deployment has one software block, target infrastructure node and environment"); #131 F-CORE.
- Change vs first pass:
  - One software element per deployment assignment matches established practice (one Structurizr container instance per container per deployment node). It is not an error.
  - Environment-agnostic INF is a legitimate modeling choice: an INF describes a node type or topology reused across environments, and DEP places it in an environment.
  - What survives: there is no validation rule that prevents a semantically odd ENV/INF pairing if INF *is* meant to be environment-specific, and authoring cost scales as blocks × environments when each DEP is a file (RV02). The cost is an inference and was not measured.
- Contradicting evidence sought: I4 already makes deployment extraction optional ("menu … not a requirement"), so authors can stay with narrative deployment. That reduces the cost concern.
- Reason: the plan states one coherent model. Making ENV the root of the INF tree, allowing `software: [1..n]` and allowing inline `hosts:` are alternatives with trade-offs: they lose environment-agnostic INF reuse and add multi-valued DEP impact semantics. This is for #130 to decide during materialization, or for the owner.
- Same-root-cause candidates: RV02 (file count).

### RV06 — Endpoint interface ownership vs one identity across C4 levels
- Classification: **Confirmed**. Severity: minor → **minor**.
- Commits/sections consulted: epic L133 ("an endpoint interface must belong to that element"); #130 Deliverables ("Preserve a block identity across black/white box and C4 levels").
- Change vs first pass: none.
- Contradicting evidence sought: I checked whether "owner" could be a list or whether part-of inheritance is mentioned. Neither is: "Interface owner is one block/participant/infrastructure node". An author can work around it by moving the connection to the container level, at the cost of white-box runtime precision.
- Problem and concrete scenario: IF-RESERVE is owned by BLK-RESERVATIONS, and the white-box child BLK-RESERVATION-API implements it. A component-level LINK with `destination: {element: BLK-RESERVATION-API, interface: IF-RESERVE}` is invalid under R2.
- Evidence: epic L133 verbatim.
- Consequence: authors either duplicate the interface (violating one identity) or cannot model component-level runtime that uses the container's contract.
- Minimal amendment (#130):
  > An endpoint interface must be owned by the endpoint element or by one of its `part-of` ancestors (delegation). Impact traverses that delegation explicitly.
- Observable acceptance criterion: F-CORE adds a child block, and the component-level connection that uses the parent's interface validates. F-INVALID still rejects an interface owned by an unrelated block.
- Other issues/dependencies to adjust: #132 (resolution), #137 (impact path through delegation).
- Same-root-cause candidates: none.

### RV07 — Core field redundancy and spelling
- Classification: **Partially confirmed**. Severity: minor → **minor**.
- Commits/sections consulted:
  - epic L47 ("ID, kind, title, concise summary, section, tags and lifecycle") versus L126 ("id, type, title, summary, arc42-section and status"); epic L131 ("typed supporting arc42-section is membership, never another section declaration") and L257 (review record: "found the current loader rejects arc42-section in supporting files; assigned typed compatibility to #132").
  - #130 Deliverables and A01-AC6 ("All required spellings … agree").
  - `loadDocs.mjs:12` (`ALLOWED_KEYS` title/arc42-section/description) and `loadDocs.mjs:329-332` (rejection).
- Change vs first pass:
  - The spelling inconsistency is **already covered** by A01-AC6. Epic L47 uses concept words, and the registry spelling is fixed by L126.
  - The loader rejection is **already assigned** to #132 (epic L257).
  - What survives: no rule says what happens when a typed file's `arc42-section` disagrees with its containing folder, and no rule relates `summary` to the existing README `description`.
- Contradicting evidence sought: A01-AC3 ("Section membership never creates a duplicate section") does not cover a mismatch between field and folder.
- Problem and concrete scenario: `05-building-block-view/if-reserve.md` declares `arc42-section: "06"`. It is undefined whether this is an error, whether the folder wins, or whether the field wins.
- Evidence: epic L131; loadDocs.mjs:329-332.
- Consequence: the loader (#132), Explorer tiles (#139) and validator (#136) could group the file differently.
- Minimal amendment (#130):
  > Inside a section folder, `arc42-section` is optional and, when present, must equal the folder's section; a mismatch is an error. Section READMEs keep `description`; typed artifacts use `summary`; the two are not aliases.
- Observable acceptance criterion: an F-INVALID mismatch case yields one diagnostic naming the field and folder.
- Other issues/dependencies to adjust: #132.
- Same-root-cause candidates: none.

### RV08 — Catalog can shrink
- Classification: **Alternative proposal / pending decision** (one sub-point partially confirmed). Severity: minor → **minor**.
- Commits/sections consulted: epic L34 ("solution approaches referencing decisions/concepts"), L129 and L133; #130 Deliverables ("Use categories rather than multiplying kinds without a useful semantic difference").
- Change vs first pass:
  - RISK and DEBT map to arc42 §11's two named concepts. #130 already carries the "categories rather than kinds" principle, so merging is #130's call, not a defect.
  - `decides-for` and `applies-to` carry different semantics (decision scope versus rule applicability). Unifying them is a taste choice.
  - The ADR `"*"` point belongs to RV17.
  - The confirmed sub-point is that STR has no outgoing relation in L133, although the tree comment at L34 says strategies reference decisions and concepts.
- Contradicting evidence sought: I looked for any STR relation in the bodies and found none.
- Reason: these are revisable R2 choices. Only the STR gap is a small inconsistency. Amendment for #130 if accepted: "STR may declare `applies-to` (like CPT) or remains narrative-only; the tree comment is adjusted accordingly."
- Same-root-cause candidates: RV17 (ADR global scope).

### RV09 — "architecture-view" vs TERM-ARCHITECTURE-VIEW
- Classification: **Refuted** (as a defect). Severity: minor → **none**.
- Commits/sections consulted: `docs/product/model/domain/terms/term-architecture-view.md` ("A presentation of architecture documentation … not a separate source of architecture truth"); epic L62 ("Selection of existing identities, never another definition") and L162.
- Change vs first pass: the accepted definition is generic and the new kind satisfies it. A VIEW is a presentation-oriented selection that "never [is] another definition", which is exactly what the term demands. The term's *Usage* paragraph mentions the generated reader, but that is an example, not an exclusive definition. The epic also says the draft modifies 12 existing artifacts, and three of those are untraced (RV53), so the draft may already handle it. That cannot be checked.
- Contradicting evidence sought: I looked for a definitional conflict, such as the term forbidding authored selections. There is none.
- Reason: no conflict with accepted authority. An optional clarification in the draft would be harmless.
- Same-root-cause candidates: RV53 (untraced modifications).

### RV10 — `.arcshape/` mixes committed and ignored state
- Classification: **Partially confirmed**. Severity: minor → **minor**.
- Commits/sections consulted: epic L131 and L137 ("ignored by Git and publication"); #132 A03-AC7 ("Cache is derived/ignored"); `.gitignore` @00937e2 (`.arcshape/sessions/` and `.arcshape/confluence-sync/` listed individually); `agents/lifecycle.mjs:64-67` (`.arcshape/agent-capabilities.json` manifest).
- Change vs first pass: the mix already exists today. The agent-capabilities manifest lives in `.arcshape/` next to ignored state, so config.yaml adds no new class of risk. What survives: the plan requires the cache to be ignored but names no mechanism, and a repository-root `.gitignore` edit would be a write by `index`.
- Contradicting evidence sought: I checked whether `.arcshape/` is ignored as a whole in this repository. It is not.
- Problem and concrete scenario: an adopter adds `.arcshape/` to `.gitignore` to hide the cache and silently stops committing `config.yaml` and the capabilities manifest.
- Evidence: `.gitignore` lines 5–6; lifecycle.mjs:66.
- Consequence: configuration is lost across clones without a diagnostic.
- Minimal amendment (#132):
  > `arcshape index` creates `.arcshape/cache/.gitignore` containing `*` so the cache ignores itself; ArcShape never asks adopters to ignore `.arcshape/` as a whole. #143 documents which `.arcshape/` files are committed.
- Observable acceptance criterion: in a fresh Git fixture, after `arcshape index`, `git status --porcelain` shows no cache entries, and the root `.gitignore` is unchanged.
- Other issues/dependencies to adjust: #143 (documentation).
- Same-root-cause candidates: none.

### RV11 — Non-deterministic "fixture assistant" in acceptance
- Classification: **Partially confirmed**. Severity: important → **important** (only for #131 A02-AC5).
- Commits/sections consulted: #131 A02-AC5 ("Ask the fixture assistant to update IF-RESERVE") and Refined decisions ("Ship a small routing/catalog index"); #76 Outputs ("a scripted walkthrough with human decision points"), A10-AC3 and A10-AC6 ("Run the fixture playbook using only standard filesystem/CLI text/JSON access"); epic L184 and L218 (R6).
- Change vs first pass: #76 is less exposed than claimed. "Scripted walkthrough" and "fixture playbook using only standard filesystem/CLI" can be read as deterministic scripts. A02-AC5 is the clear case: it depends on an unnamed assistant's behavior.
- Contradicting evidence sought: I searched every body for a definition of "fixture assistant", a model, run count or tolerance. None exists. #142 has no assistant evidence type.
- Problem and concrete scenario: two runs of A02-AC5 with different providers, or the same provider twice, load different reference files. The AC passes or fails by chance and cannot be reproduced at a recorded revision.
- Evidence: #131 A02-AC5 verbatim; epic R6 "Falsifiable acceptance".
- Consequence: a closing gate for #131 is not falsifiable, which violates R6.
- Minimal amendment (#131 A02-AC5):
  > Input/action: Resolve the route for task "update interface IF-RESERVE" from the shipped machine-readable routing/catalog index. Expected: the route lists only interface, runtime-scenario and concept references; deployment and other family bodies are absent; the summed UTF-8 size of routed files is reported. Any LLM walkthrough is recorded as non-gating evidence.
- Observable acceptance criterion: a unit test over the routing index asserts the exact file list and byte total.
- Other issues/dependencies to adjust: #76 (state that "scripted" means deterministic in A10-AC3/AC6), #142 (evidence type).
- Same-root-cause candidates: RV34 (routing overview artifact).

### RV20 — sha256-v1 differs from PDaC digest
- Classification: **Alternative proposal / pending decision**. Severity: important → **minor**.
- Commits/sections consulted:
  - PDaC `spec/validation.md` §Digests (L184–186) and `rfcs/0038-digest-bytes.md` @b01aca1.
  - ProductShape `src/packages/core/src/digest.ts:22-25` @73206cd.
  - epic L68, L115 (I5 "architecture has an explicit native citation contract; PDaC remains unchanged") and L154.
  - #134 Deliverables ("Any reused ProductShape logic must have fixture-proven equivalent semantics") and A05-AC5.
- Experiment (indicative, re-run): `node SCRATCH/v2/exp/clusterA/digest.mjs`, Node v22.22.1, Linux. The comparison is a copy of ProductShape's `contentDigestBytes` against a literal R2 reading (fatal UTF-8 decode, strip one BOM, CRLF/CR→LF):

  | Case | Result |
  | --- | --- |
  | plain LF, CRLF, lone CR, NFD text | SAME (`1b53d4d1…`; NFD `7eee906c…`) |
  | BOM | DIFF (PDaC `38e03151…`, v1 `1b53d4d1…`) |
  | double BOM | DIFF |
  | BOM+CRLF | DIFF |
  | invalid UTF-8 | PDaC hashes the bytes; v1 throws `ERR_ENCODING_INVALID_ENCODED_DATA` |

  Prevalence check: 1,094 tracked `.md` files at arcshape@00937e2 contain 0 BOMs and 0 invalid UTF-8 files.
- Change vs first pass:
  1. "Equivalent semantics cannot be met by construction" is a misreading. The #134 clause is conditional on *reusing* ProductShape logic. ArcShape cannot depend on ProductShape at runtime anyway (I1), so it will not reuse `contentDigestBytes`, and the clause simply does not trigger.
  2. RFC 0038's motivation is that two implementations of one *ambiguously specified* rule disagreed. sha256-v1 is fully specified (fatal decode, exactly one BOM stripped), so two ArcShape implementations would agree. The RFC 0038 hazard does not apply as such.
  3. Different prefixes (`sha256-v1:` vs `sha256:`) and attributes (`hash` vs `digest`) prevent cross-namespace confusion. The epic deliberately chose a separate namespace (L68, I5).
  4. The divergence affects only BOM and invalid-UTF-8 files, which are absent in this repository.

  The real cost is softer: two nearly identical digest rules in one toolchain, and a strict decoder dependency in the primitive. There is also a footgun: Node's `TextDecoder` default strips the BOM, but `readFile(...,'utf8')` does not, so implementers must follow the vectors exactly. A05-AC5 already requires fixed vectors for BOM, line endings and invalid UTF-8.
- Contradicting evidence sought: I re-read §Digests and RFC 0038 for any statement that other namespaces must use the PDaC rule. None exists; the rule scopes PDaC citation digests.
- Reason: this is a defensible, explicitly settled design choice with a minor ecosystem-consistency cost. Adopting the PDaC byte rule is a simplification the owner may choose (see Simplifications). If it is kept, a one-line rationale in #134 would prevent re-litigation.
- Same-root-cause candidates: RV24 (if ArcShape computes PDaC digests itself, it needs the PDaC rule too, which would make two rules in one codebase).

### RV21 — Pins inside architecture artifacts cascade / cannot converge
- Classification: **Alternative proposal / pending decision**. Severity: important → **minor**.
- Commits/sections consulted: epic L131 (consumer roots default `docs` plus `openspec`, which includes `docs/architecture`), L154 ("Self/cyclic pinned citations are diagnosed") and L198 (F-CITATIONS "Inside/outside architecture consumers … cyclic pins"); #134 Deliverables ("diagnose self-referential or cyclic pinned citations rather than trying to auto-converge hashes"; "Full-content drift is conservative") and A05-AC4; ADR-0003 L15/26/29.
- Change vs first pass:
  - Scenario 1 (mutual pins never converge) is mathematically true, but the plan **already anticipates it and chooses to diagnose it** (#134, A05-AC4). The first pass reframed a deliberate prohibition as a defect.
  - Scenario 2 (cascade) is real, but it is conservative behavior the plan explicitly accepts ("Full-content drift is conservative; it does not prove semantic breakage"). When ADR-0003's product pin is refreshed after a reviewed FR change, the ADR's bytes did change, and flagging its consumers for review is arguably correct.
  - Restricting pins to consumers outside the architecture roots is a simplification with a real cost. Architecture authors would lose drift detection for intra-architecture prose dependencies, which typed relations do not detect.
- Contradicting evidence sought: no issue claims pins inside architecture converge or that cascades are free. A05-AC4 tests read-only behavior and cycle diagnosis.
- Reason: this is a design trade-off for the owner. A cheap middle option keeps in-architecture pins and has `citations verify` label a target whose only change was within citation markers as "marker-only change". It is a report label, not a hash exclusion.
- Same-root-cause candidates: RV22, RV04 (pins versus typed relations).

### RV22 — Whole-file pins go stale on target metadata growth
- Classification: **Alternative proposal / pending decision**. Severity: minor → **minor**.
- Commits/sections consulted: epic L133 (concept `applies-to` authored on the concept; `"*"` form) and L154 ("Whole-artifact content includes metadata"); #134 ("Full-content drift is conservative"); #138 A09-AC8 ("Migration does not refresh review pins …; source changes and link mappings are reported separately").
- Change vs first pass:
  - The dry-run reporting of invalidated pins is **partially covered** by A09-AC8.
  - Flipping ownership to `governed-by` on blocks would lose the settled `applies-to: ["*"]` global form and move staleness onto block pins instead. That is not clearly better.
  - The consequence (pin fatigue on frequently cited concepts) is real but is an accepted cost of whole-artifact hashing, which RFC 0077 also accepts for PDaC.
- Contradicting evidence sought: whether any AC claims metadata edits leave pins current. None does.
- Reason: this is a known, accepted trade-off. The useful residual is to make A09-AC8 also report the *count* of architecture pins that a migration's metadata additions would make stale. That is optional.
- Same-root-cause candidates: RV21, RV02.

### RV23 — Provider contract unnamed; ProductShape public surface constraints
- Classification: **Partially confirmed**. Severity: important → **minor**.
- Commits/sections consulted:
  - #135 Deliverables, Refined decisions ("Discover configuration only through supported public ProductShape behavior; never hardcode docs/product/model"; "explicit argument arrays, a bounded timeout and bounded captured output; malformed JSON, process failure and timeout are unavailable/invalid") and A06-AC3 ("subprocess exit 0 does not erase stale diagnostics").
  - epic L139 ("Queries/validation/upgrade dry-run never write repository state").
  - ProductShape @73206cd: `cli/package.json` (`exports: null`, version 0.26.1), `commands/graph.ts:38` (`writeGeneratedOutputs` before printing), `commands/context.ts:105` (`context/v1alpha1`), `commands/citations.ts:82-91` (defects reported as warnings), `program.ts:68` (v1alpha1/v1alpha2).
  - ArcShape `product-citations.mjs` (hard-coded `docs/product/model`, no timeout, exit 0 → `verified`) and root `package.json:33` (`@prodshape/cli` 0.26.0).
- Change vs first pass:
  - Defining the provider contract **is** #135's first deliverable ("Define a small optional resolver interface"). It is not supposed to be named yet.
  - Timeout, configured root, the exit-0-stale case and the distinct statuses are **already covered** by #135 Refined decisions and A06-AC3.
  - What survives as useful, verified input: (a) `prodshape graph` writes `.product/generated` even with `--format json`, so a provider built on it would violate the epic's read-only rule, and no AC asserts that provider calls leave the worktree unchanged; (b) PDaC statuses include `tampered` and an `unresolved` that merges several diagnostics, and #135 lists no mapping to ArcShape's six states.
- Contradicting evidence sought: whether the epic's read-only invariant already binds provider subprocesses. It does implicitly (L139), but there is no assertion. Whether `tampered` is addressed anywhere: grep found nothing.
- Problem and concrete scenario: an implementer resolves product metadata via `prodshape graph --format json`. Every `arcshape validate` then rewrites `.product/generated/*` in the adopter's worktree.
- Evidence: productshape `commands/graph.ts:38`; epic L139.
- Consequence: a read-only command mutates the worktree, and product citation statuses map inconsistently across #136 and #139.
- Minimal amendment (#135 Refined decisions):
  > The provider uses only read-only ProductShape commands (initially `--version`, `context --format json`, `citations verify --format json`); commands that write generated outputs (e.g. `graph`) are not used. #135 publishes a table mapping each PDaC citation status/diagnostic (current, stale, tampered, unresolved by cause) and each process failure to one ArcShape state.
- Observable acceptance criterion: add to A06-AC2/AC3 that, after every provider-backed operation on F-PRODUCT, `git status --porcelain` is empty, and every PDaC status in the fixture maps to its published ArcShape state.
- Other issues/dependencies to adjust: #136 and #139 consume the mapping table.
- Same-root-cause candidates: RV24.

### RV24 — Resolve product identity/digests from PDaC files directly
- Classification: **Alternative proposal / pending decision**. Severity: minor → **minor**.
- Commits/sections consulted: #135 Deliverables ("avoid imports of private implementation details"; "Respect ProductShape's supported configuration and public citation contract") and Refined decisions ("Discover configuration only through supported public ProductShape behavior"); `validate.mjs:39-50` (CLI absent with a model present → `unavailable` → `valid: false`); PDaC spec (public).
- Change vs first pass: none on the facts. The current behavior is confirmed: a product model present without the CLI makes `validate` fail. The trade-off needs a sharper statement:
  - Reading PDaC files is "public spec", not "private implementation".
  - But #135's "only through supported public ProductShape behavior" can be read as forbidding it.
  - ArcShape would then re-implement accepted-baseline discovery (`.product/config.yaml` `product-root`, model/ vs changes/) and the PDaC digest rule. That creates two digest rules in one codebase (RV20) and drift risk when PDaC evolves.
- Contradicting evidence sought: whether any accepted authority prohibits reading PDaC files. BR-PRODUCT-DEFINITION-AUTHORITY only prohibits copying or replacing them.
- Reason: this is an owner decision about the meaning of "public contract" (see Owner decisions). It is compatible with I1/I2.
- Same-root-cause candidates: RV20, RV23.

### RV33 — `.agents/skills/` starting point vs packaged skills
- Classification: **Partially confirmed**. Severity: minor → **minor** (borderline none).
- Commits/sections consulted: #76 and #131 Starting points; #76 Refined decisions ("Edit canonical package assets, then regenerate supported installed projections") and A10-AC2; arcshape @00937e2 `.agents/skills`, `.claude/skills`, `packages/cli/assets/capabilities/{skills,legacy-v0.1.1.json}`, `agents/lifecycle.mjs:175-198`.
- Re-verification on the corrected basis: `.agents/skills` and `.claude/skills` hold ArcShape projections (`arc-adr`, `arc-architecture`, `arcshape-c4`, `arcshape-docs-sync`), ProductShape skills and OpenSpec skills. A grep for agent-toolkit references in both trees found none.
  - `diff -r`: `arc-adr` and `arc-architecture` are **byte-identical** to the package in both trees.
  - `arcshape-c4` and `arcshape-docs-sync` differ from `arc-c4` and `arc-docs-sync` **only in the `name:` line**. Their bodies were updated in the same commit as the package (3cf354a).
  - `arcshape-c4` and `arcshape-docs-sync` are the 0.1.1 legacy projection names listed in `legacy-v0.1.1.json`, which the lifecycle removes or flags. There is no `.arcshape/agent-capabilities.json` committed, so these projections are not lifecycle-managed in this repository.
- Change vs first pass: "projections that no longer match the packaged skills" overstated the drift. The content is current; only two directory/skill names are legacy. The risk that implementers read outdated guidance is negligible. The real residual is hygiene: committed projections are hand-maintained, use legacy names, and have no check against the package source.
- Contradicting evidence sought: whether #76 A10-AC2 already covers regeneration. It does at #76 delivery ("regenerate each supported projection … Source/installed adapter semantics agree"), but #76 starts late.
- Problem and concrete scenario: a session in this repository sees `arcshape-c4` while the docs and package name `arc-c4`. A later package edit is not mirrored and drifts silently.
- Evidence: `diff` output above; `legacy-v0.1.1.json` keys `.agents/skills/arcshape-c4/SKILL.md` etc.
- Consequence: low today, with a growing drift risk during the epic.
- Minimal amendment (#76 Starting points):
  > Canonical source: packages/cli/assets/capabilities/. Repository projections under .agents/ and .claude/ are outputs; regenerate them with `arcshape agents` and replace the legacy `arcshape-c4`/`arcshape-docs-sync` names.
- Observable acceptance criterion: a CI check that regenerated projections equal the committed ones (empty diff).
- Other issues/dependencies to adjust: #131 Starting points (same wording). This can be done as an independent small hygiene slice outside the epic gating.
- Same-root-cause candidates: none.

### RV34 — 4 KiB / 2 KiB budgets; routing overview unnamed; taught flow repeats CLI
- Classification: **Partially confirmed**. Severity: minor → **minor**.
- Commits/sections consulted: epic L184; #131 Refined decisions ("Ship a small routing/catalog index with descriptive summaries"); #76 Refined decisions, A10-AC5 and the entry-flow block (`arcshape index --check` first); epic L139 ("A missing/stale/corrupt cache triggers a correct in-memory rebuild or an explicit failure"). Measured `wc -c`: arc-architecture SKILL.md 8,809 B, arc-adr 4,302 B, arc-c4 1,967 B, arc-docs-sync 2,046 B.
- Change vs first pass:
  - "No named artifact" is overstated. #131 names the routing/catalog index as its output, and #76 checks it. Only the filename is undecided, and that is a #131 design detail.
  - The measured budget overruns are real but expected work.
  - The `index --check` redundancy is debatable. An explicit check lets an assistant learn up front that every query would rebuild in memory. It is not a defect.
- Contradicting evidence sought: the ownership boundary between #131's "routing/catalog index" and #76's "on-demand reference routing". There is a slight overlap, but #76 says budgets are "checked by #76/#142", which is consistent.
- Problem and concrete scenario: A10-AC5 measures "the routing overview", but #131 and #76 could each create one (index versus skill-level routing), giving two files and ambiguous measurement.
- Evidence: #131 L45 and #76 L24 ("Owns compact entry guidance, on-demand reference routing").
- Consequence: minor ambiguity in what is measured.
- Minimal amendment (#76 A10-AC5):
  > The 2 KiB budget applies to the single routing/catalog index shipped by #131; #76 links to it and does not add a second overview.
- Observable acceptance criterion: A10-AC5 lists the measured file paths and byte sizes.
- Other issues/dependencies to adjust: #131.
- Same-root-cause candidates: RV11.

### RV53 — R9 depends on an unpublished draft; IDs uncheckable
- Classification: **Partially confirmed**. Severity: important → **minor** (plus an owner decision).
- Commits/sections consulted:
  - epic L221 (R9 text: "or an explicitly bounded non-product slice is grounded in existing accepted authority"), L224 and L325.
  - All 15 child "Proposed product artifacts" lines.
  - `docs/product/changes/active/` @00937e2 (empty) and `docs/product/model/**` (37 artifacts, confirmed by count).
  - `git ls-remote --heads origin`: no branch name suggesting the draft.
- Change vs first pass:
  - Fix option (b) ("declare bounded R9 slices against named accepted artifacts") is **already in R9's own text**.
  - The pending R9 gate is intentional and visibly recorded (L224). It is not a hidden defect.
  - What survives is a **traceability gap**, re-counted by grep. Children cite 15 new IDs: 8 FR, 1 QR, 1 CON and 5 UC. The epic claims 18 additions (2 terms, 6 UC, 8 FR, 1 QR, 1 CON), so 1 UC and both terms are untraced. Children cite 9 existing IDs: 7 FR, QR-READER-COMPREHENSION and UC-LINK-PRODUCT-DEFINITION. The epic claims 12 modifications, so 3 are untraced.
- Contradicting evidence sought:
  - Whether the draft exists anywhere reviewable: no active change and no obvious branch. The epic itself says "Local draft files are not yet published".
  - Whether accepted authority already grounds slices: yes. CON-ARC42-FRAMEWORK "Projects may omit, combine, or adapt sections" (versus `loadDocs.mjs:167-170` requiring all 12), and BR-PRODUCT-DEFINITION-AUTHORITY plus UC-LINK-PRODUCT-DEFINITION.
- Problem and concrete scenario: when the draft is published, 3 additions and 3 modifications have no owning child. If one of them is, for example, a TERM-ARCHITECTURE-VIEW modification (RV09) or a sixth use case, its scope is either silently absorbed or orphaned.
- Evidence: grep counts above; epic L325 verbatim "18 additions and 12 modifications".
- Consequence: R9 cannot be evaluated by anyone but the owner, and the epic-to-draft mapping is incomplete.
- Minimal amendment (#129, Product definition and boundaries):
  > Mapping of CHG-ARCHITECTURE-ARTIFACTS to children: every one of the 18 additions and 12 modifications is listed with exactly one owning child (or "no child: product text only"). Until the draft is published under docs/product/changes/active/, R9 may be satisfied only by bounded slices that name the accepted artifacts they rely on.
- Observable acceptance criterion: the table has 30 rows with no orphans, and `prodshape change validate CHG-ARCHITECTURE-ARTIFACTS` passes once the draft is published.
- Other issues/dependencies to adjust: the children receiving the 6 untraced IDs.
- Same-root-cause candidates: RV09.

---

## Simplifications reviewed

| Simplification (first pass) | Complexity removed | Capability/guarantee sacrificed | Owner objectives respected? | Verdict |
| --- | --- | --- | --- | --- |
| RV20: adopt the PDaC raw-byte digest rule for `arcshape:cite` | One of two near-identical digest rules; decoder dependency; BOM special case | BOM-only edits become drift; invalid-UTF-8 targets become pinnable rather than diagnosed | Yes. I5 keeps PDaC unchanged either way, and the separate namespace and marker remain | **Keep as option for owner** |
| RV21: pins only in consumers outside architecture roots | Cycle diagnostic, cascade, double mechanism (pin plus relation) | Drift detection for prose dependencies between architecture artifacts, which typed relations do not detect | Partly. It reduces the "citations/signatures detect drift" coverage inside architecture | **Keep as option for owner**; the cheaper "marker-only change" label is the preferred middle ground |
| RV22: flip concept applicability to `governed-by` on blocks | Pin churn on popular concepts | Loses the settled `applies-to: ["*"]` global form; moves churn onto block pins | Neutral | **Drop** |
| RV24: resolve product IDs/digests from PDaC files directly | Subprocess, timeout, version matrix, "unavailable" for local models | Full PDaC conformance (tampered projections, provider-aware scans); adds a second PDaC reader to maintain | Yes for I1/I2; conflicts with a strict reading of #135's "only through supported public ProductShape behavior" | **Keep as option for owner** |
| RV08: merge RISK/DEBT; unify `decides-for`/`applies-to` | One kind, one template, one relation name | arc42 §11's explicit distinction; the semantic difference between decision scope and rule applicability | Yes | **Keep as option for owner** (#130's own "categories rather than kinds" rule allows the merge) |
| RV05: ENV-rooted INF, multi-block DEP, inline `hosts:` | Number of DEP files; env/target mismatch | Environment-agnostic INF reuse; simple single-valued impact semantics | Yes | **Keep as option for owner/#130** |
| RV34: drop `index --check` from the taught flow | One step in the playbook | Up-front visibility of a cold/stale index | Yes | **Drop** (debatable; harmless either way) |
| RV11: deterministic routing manifest instead of an assistant run | Non-reproducible gate | None. An LLM walkthrough stays as non-gating evidence | Yes (bounded AI context, falsifiable DoR) | **Keep** (recommended) |

## Owner decisions

1. **ADR-0002/ADR-0003 status** (RV01). They are `Proposed` while native diagrams ship and ADR-0003 records maintainer approval of the related change.
   - (a) Accept them now. The data is fixed and nothing changes in the plan.
   - (b) Keep them Proposed. The decision profile then shows them only as proposed, and that is correct behavior.
   - (c) Supersede them with a new ADR.

   (a) is cheapest; (b) keeps the record honest but hides governing decisions from default context.
2. **Digest rule for `arcshape:cite`** (RV20).
   - (a) Keep sha256-v1 as settled. BOM-tolerant and strict UTF-8, but a second rule in the ecosystem.
   - (b) Adopt the PDaC byte rule under a new marker version. One rule and reusable vectors; BOM edits count as drift.
3. **Pins inside architecture roots** (RV21).
   - (a) Keep, with cycle diagnosis and conservative cascades, as now.
   - (b) Keep, and add a "marker-only change" report label.
   - (c) Forbid in-architecture pins and rely on typed relations. This is the simplest, but loses prose-drift detection.
4. **How ArcShape reads ProductShape data** (RV23/RV24).
   - (a) Subprocess-only, through a whitelisted read-only command set.
   - (b) Direct read of the PDaC files for identity, metadata and digest, with the CLI optional for full conformance.
   - (c) Hybrid: direct read when the CLI is absent, labelled "partial".

   (a) is the safest contract; (b) and (c) better fit the standalone requirement but duplicate PDaC logic.
5. **R9 path** (RV53).
   - (a) Publish CHG-ARCHITECTURE-ARTIFACTS under `docs/product/changes/active/` so that it can be validated and reviewed.
   - (b) Admit bounded slices now against named accepted artifacts, already permitted by R9 (e.g. CON-ARC42-FRAMEWORK grounds partial-section support; BR-PRODUCT-DEFINITION-AUTHORITY grounds cite-don't-copy).
   - (c) Both.

   In every case, map the 3 untraced additions and 3 untraced modifications.
6. **Catalog trimming before templates** (RV08). Merge RISK/DEBT or not, and decide whether STR gets `applies-to`. It is cheap now and costly after #131.

## Residual uncertainty

- **Draft contents** (RV53, RV09): the draft CHG-ARCHITECTURE-ARTIFACTS is local and unpublished. I could not identify the untraced UC, the two terms or the three modifications, nor check whether TERM-ARCHITECTURE-VIEW is among them.
- **Who uses BOMs or invalid UTF-8** (RV20): no adopter corpus beyond this repository was available, which has zero BOM or invalid files. The practical impact of the divergence on real adopters is therefore unmeasured.
- **Deployment authoring cost** (RV05): this is an inference. No representative adopter deployment model was examined.
- **ProductShape command surface after 0.26.1** (RV23): verified at 73206cd only. Later releases may add exports or a read-only graph mode.
- **`index --check` value** (RV34): it depends on the unbuilt rebuild latency (#132/#142). If in-memory rebuild is fast, the step is redundant; otherwise it is informative.
- **RV11 for #76**: whether "scripted walkthrough" was meant as deterministic is an authorial intent I cannot confirm from the text.


---

# Anexo A2: verificación detallada, bloque B (en inglés)

# Cluster B: second-pass verification (RV12–RV19, RV25–RV32, RV54, RV57)

Scope: #132, #133, #136, #137, #138, plus the epic's (#129) F-PERF dataset and scale points.
Sources: issue bodies in `SCRATCH/v2/issues/i<N>.json`. The bodies match the first-pass snapshots, and the only comments are the first-pass review comments, with no owner replies. Posted findings are in `SCRATCH/comments/b1xx.md`, raw first-pass evidence in `SCRATCH/findings/leadB.md`, and the clones in `SCRATCH/src/*` are at the brief's commits (arcshape `00937e2`, productshape `73206cd`).
Experiments: `SCRATCH/v2/exp/clusterB/` (`run.sh`, `scripts/`, `results.txt`, `results-stale.txt`).

## Measurement record (applies to RV12, RV13, RV18, RV57)

**Conditions:**
- Host: Intel i9-10900X, Linux x86_64 (kernel 7.0), 123 GiB RAM, Node **v22.22.1**.
- CPUs: the benchmark process and all spawned children were pinned to **4 logical CPUs** (`taskset -c 0-3`) to approximate the reference "four available logical CPUs". One extra round ran unpinned.
- Storage: data was on **tmpfs (RAM)**, not a local SSD. The brief confines experiments to the scratch folder, which is tmpfs. FS cache warm.
- Load: the host is shared; load average was 2.0–4.5 during runs.
- Compile cache: `NODE_COMPILE_CACHE` was set (one round without it).
- Protocol, per the epic: 5 warm-ups, then 100 separately spawned processes per workload (50 or 30 for the slow ones). This was repeated in 3 pinned rounds; spread across rounds is shown as a range.
- "first" = first spawn of the workload (cold process, warm FS cache). A true cold-FS-cache run was impossible (no root).

**Datasets:** regenerated inside the epic's ranges with the first-pass generator (`scripts/gen.mjs`).
- S: 1,000 files, 7.67 MiB, 5,000 edges.
- L: 10,000 files, 57.9 MiB, 50,000 edges.
- Index JSON: 1.2 MiB (S), 12.2 MiB (L).

The first pass used 8.2 MiB / 66 MiB, slightly above the epic ranges.

**CLI copy:** an exact copy of `packages/cli` @00937e2, with dependencies resolved at the exact `package.json` versions (jsdom 27.4.0, marked 15.0.12, js-yaml 5.4.3, dompurify 3.4.17, mermaid 12.2.0, puppeteer 25.16.0).

| Spawned workload (4 CPUs) | median (3 rounds) | p95 (3 rounds) | unpinned p95 | no compile cache p95 | epic target |
|---|---|---|---|---|---|
| bare `node -e ''` | 113–115 | 135–147 | 160 | 135 | – |
| real `arcshape --version`, eager imports (today) | 609–624 | 671–686 | 738 | 833 | – |
| same dispatcher, lazy `import()` | 140–143 | 175–181 | 184 | 166 | – |
| S query, full re-hash of every file + index parse + select 20 + serialize | 229–231 | 269–276 | 297 | 277 | ≤250 |
| S query, stat inventory + hash 20 returned | 197–201 | 228–238 | 245 | 232 | ≤250 |
| S full re-hash + jsdom import | 580–586 | 643–650 | 683 | 782 | ≤250 |
| S no cache: full read+hash+YAML+adjacency | 317–319 | 351–358 | 366 | 355 | – |
| S **stale cache, 1 file edited (same size, mtime restored), incremental in-memory reuse via size/mtime-ns/ctime-ns/inode** | 206–211 | 238–253 | – | – | – |
| L query, full re-hash | 655–659 | 703–713 | 750 | 704 | ≤750 |
| L query, stat + hash returned | 388–390 | 428–443 | 449 | 437 | ≤750 |
| L no cache: full rebuild | 1,050–1,067 | 1,109–1,162 | 1,188 | 1,168 | – |
| L **stale cache, 1 file edited, incremental reuse** | 433–441 | 474–488 | – | – | – |

Standard deviation within a round was 12–52 ms. Raw data is in `results.txt` and `results-stale.txt`. Reproduce with `cd SCRATCH/v2/exp/clusterB && ./run.sh <tag> 0-3`. The stale run uses `scripts/statmap.mjs`, then a same-size edit with `touch -d` restoring mtime, then `scripts/stale.mjs`. In all 300 stale runs the stat fingerprint detected exactly the one edited file (`"changed":1`).

**Reading:** all of this is **indicative**, not a target pass or miss, because the storage (tmpfs vs SSD) and the shared host differ from the reference environment. The robust conclusions are the ratios:
1. Eager imports in today's dispatcher add about 470 ms per process, about 4× bare-Node startup.
2. Stat-based freshness saves about 40 ms at S and about 270 ms at L compared with a full re-hash.
3. A stale cache reused incrementally costs about the same as a fresh query and is far cheaper than a full rebuild.

Two changes from the first pass: on this more reference-like CPU count, full re-hash at L came in **under** 750 ms p95 (703–713), while S full re-hash was 269–276 ms, above 250. Neither includes graph traversal.


---

### RV12 — Freshness rule: the epic sets one rule plus a served-bytes check, not two incompatible rules, but it never says how whole-inventory freshness is checked cheaply
- Classification: Partially confirmed; Severity: important → minor
- Commits/sections consulted: #129 §"One derived index; fast and fresh queries" (bullet 2), §"Performance and context acceptance targets"; #132 Deliverables bullet 6, "Refined decisions" bullet 3, A03-AC5; #133 A04-AC6/AC7; #137 A08-AC6; #142 Deliverables. Experiments `exp/clusterB/scripts/{query,stale,statmap}.mjs`, `exp/clusterB/ctime/`.
- Change vs first pass:
  - The headline "two incompatible freshness rules" is **refuted**. The paragraph reads: "A snapshot fingerprint binds configured source inventory, normalized scope, source content hashes and contract/compiler versions. Neither mtime/size alone nor a Git commit alone establishes freshness: dirty files, same-size changes and restored timestamps are covered. Check queried/returned source bytes against the fingerprint; detect concurrent changes, retry once, then return SOURCE_CHANGED rather than mixing revisions." The first sentence defines what a snapshot *is* (the whole inventory). The "returned bytes" sentence is an *additional* guarantee for served content, tied to the concurrency clause after the semicolon. It is not an alternative, cheaper freshness rule, and nothing in the text says "returned bytes only". #132 also says to "invalidate caches from source content plus contract/compiler version, not filenames alone".
  - The first pass said A03-AC5 "mutates a returned file". That is overstated. AC5 says "Edit **a source** without changing size and restore its timestamp … add an untracked artifact", which does not restrict the edit to a returned file and already covers the untracked-artifact case. What remains is that AC5 does not *require* the edited file to be a non-returned file that contributes a reverse edge, so an implementation that checks only returned bytes could still pass it.
  - The real gap is narrower. The epic never says **how** whole-inventory freshness is verified on every query. The word "alone" in "neither mtime/size alone" leaves room for a stat-based prefilter, but it does not say whether a stat fingerprint without content hashing (git-index style: size, mtime-ns, ctime-ns, inode, dev, plus racy-window rehash) satisfies "content hashes". If it does not, the only compliant method is re-hashing every source on every query.
  - Latency figures are now **indicative** only (see the measurement record). Re-measured on 4 pinned CPUs with Node v22.22.1, but on tmpfs: full re-hash per query was L p95 = 703–713 ms against ≤750 (under, unlike the first pass's 773 ms) and S p95 = 269–276 ms against ≤250 (above), with no graph work included. Stat+ctime with incremental reuse was L p95 = 474–488 ms. Conditions are not the reference environment (local SSD), so none of this is a measured target miss.
- Contradicting evidence sought: whether another sentence makes "returned bytes only" sufficient (none does); whether A03-AC5 already includes non-returned and untracked cases (untracked yes, non-returned unspecified); whether #142 fixes the freshness method (it fixes only the measurement protocol, "spawned CLI/byte/freshness/UI measures"). Also tested on this host's filesystem whether `touch -d` can hide a same-size edit from a stat fingerprint: size, mtime and inode were unchanged, but ctime changed (`exp/clusterB/ctime/`). A stat+ctime fingerprint therefore detects A03-AC5's restored-timestamp adversary on Linux. Windows and macOS ctime behaviour was not checked.
  - Problem and concrete scenario: An implementer reads "Check queried/returned source bytes against the fingerprint" as the per-query check and validates only the 20 returned files. ADR-7 is then edited, keeping the same size and restoring its mtime, to drop `decides-for: [IF-RESERVE]`. `context --id IF-RESERVE --purpose decision` still lists ADR-7 as applicable, because the reverse edge comes from a file it never rechecked. The opposite misreading is equally possible: an implementer who reads "neither mtime/size alone" as forbidding any stat-based shortcut must re-hash about 58 MiB per L query.
  - Evidence: #129 "One derived index" bullet 2 (quoted above); #132 A03-AC5 "Edit a source without changing size and restore its timestamp"; measurements in `exp/clusterB/results*.txt`.
  - Consequence: Two compliant-looking implementations can diverge on correctness (returned-only) or on latency (full re-hash). Neither outcome is a contradiction in the text; both come from an unstated method.
  - Minimal amendment (paste into #132, "Refined decisions and constraints"):
    > Snapshot validity always covers the whole configured inventory, including files that contribute reverse edges and files that are not returned. Checking only returned bytes is never sufficient for freshness; it is an additional consistency check on served content. A per-file stat fingerprint (size, mtime-ns, ctime-ns, inode, device) may stand in for re-hashing unchanged files. Files whose fingerprint changed, files modified within the racy window (mtime ≥ index build time) and every returned file are re-hashed. Platforms without a trustworthy change time fall back to content hashing, and the query report records which method ran.
  - Observable acceptance criterion: Extend A03-AC5. (a) Mutate a **non-returned** file that contributes a reverse edge to the queried unit, keeping the same size and restoring its mtime; `context --id <unit> --purpose decision` must reflect the change or report the snapshot stale. (b) Report the freshness method (`stat+hash` or `full-hash`) in the query envelope.
  - Other issues/dependencies to adjust: #133 (A04-AC6 reports the method), #142 (protocol records which method was measured, and whether ctime is trusted on each OS).
- Same-root-cause candidates: RV13 (cache lifecycle), RV16 (concurrency wording), RV57 (what is gated).

### RV13 — Cache written only by `arcshape index`; stale-path cost and the "queries never write" choice
- Classification: Alternative proposal / pending decision (owner), with a small confirmed residual; Severity: important → minor
- Commits/sections consulted: #129 "One derived index" bullet 3 ("Queries/validation/upgrade dry-run never write repository state … Only explicit index refresh writes lookup cache"), "Performance" ("Report cold process, missing/stale cache … separately"); #132 Deliverables, A03-AC5/AC7; #76 "Minimal entry flow" and its follow-on sentence; #138 A09-AC1/AC7. Experiment `scripts/stale.mjs`.
- Change vs first pass:
  - The first pass assumed that a stale cache is parsed, thrown away and rebuilt in full (390 ms S / 1,188 ms L). The epic says only "A missing/stale/corrupt cache triggers a correct in-memory rebuild", which does **not** require discarding the still-valid entries. An implementation can reuse entries whose stat fingerprint is unchanged and re-parse only changed or added files, all in memory and with no write. Measured that way, the first query after a one-file edit costs about the same as a fresh query: S p95 = 238–253 ms and L p95 = 474–488 ms, against 351–358 / 1,109–1,162 ms for a full no-cache rebuild (indicative). The claim that "the fast path is rarely hit while editing" therefore depends on the implementation, not on the plan.
  - Concurrent `index` writers cannot produce stale-as-current under the epic's own design. Every query validates the snapshot against the inventory, so a torn or older cache is detected as corrupt or stale and handled by the in-memory path. The residual is a performance and robustness question (atomic replace), not a correctness one.
  - #76 already handles the playbook point: "If the index is missing/stale, rebuild explicitly or use the declared read-only fallback; do not assume the previous result is current."
- Contradicting evidence sought: any text that mandates a full discard on staleness (none); any text giving the stale path a latency target (none: "reported separately"); any AC for concurrent or interrupted `index` writes (none in #132).
- Residual (confirmed, minor):
  - Problem and concrete scenario: Two `arcshape index` runs (for example, an editor hook and a CI pre-step in the same checkout) write `index-v1.json` at the same time. Without write-to-temp-and-rename, a reader can see a truncated file. That is handled correctly as "corrupt" but silently drops every later query to the slow path until someone re-indexes. Separately, the stale path has no target, so a large regression there would pass every gate.
  - Evidence: #129 "Only explicit index refresh writes lookup cache"; #132 A03-AC5 (corrupt/delete cache) has no concurrent-writer case; #129 performance section "missing/stale cache … separately".
  - Consequence: Robustness gap and an ungated latency path. Correctness is preserved.
  - Minimal amendment (#132):
    > `arcshape index` writes the cache atomically (temporary file plus rename in the same directory). Concurrent runs may race, but the last complete write wins and a reader never sees a partial file. A stale cache is reused incrementally in memory where per-file fingerprints still match; queries never write it.
  - Observable acceptance criterion: Run two concurrent `arcshape index` processes while a reader loops `artifacts list --format json`. Every read must be valid JSON, and none may report a snapshot older than the sources as current. #142 reports "first query after a one-file edit (stale cache)" p95 as its own row.
  - Other issues/dependencies to adjust: #142 (extra row); #138 unchanged (A09-AC1 already forbids cache writes during dry-run).
- Owner decision retained: whether read-only queries may refresh the disposable cache (see Owner decisions D1).
- Same-root-cause candidates: RV12, RV57.

### RV14 — `loadDocs` and the configured-root compiler can disagree about which files exist
- Classification: Partially confirmed; Severity: important → minor
- Commits/sections consulted: `packages/cli/src/arc42-site/loadDocs.mjs:13-14, 64-98, 290-335` @00937e2; `validate.mjs:32-38`; #132 Inputs ("existing loadDocs behavior"); #136 Deliverables bullet 1 ("link and citation checks using the shared compiler"); #139 Deliverables bullet 1 ("Explorer dataset from the shared compiler") and A11-AC1 "Graph parity"; #141 Deliverables bullet 1 ("Audit every executable consumer … current reader, … Obsidian sync and Confluence export"); #130 config defaults.
- Change vs first pass:
  - Part of the finding is already covered. #136 says validation integrates "link and citation checks using the shared compiler", so `validate --links` is planned to move onto the shared compiler. #139 builds the Explorer dataset from the shared compiler and checks parity (A11-AC1). #141 explicitly audits the reader, Obsidian and Confluence.
  - What remains is the **site reader and the two syncs**. They keep `loadDocs`'s scope (root `README.md`, `NN-slug.md`, `NN-slug/` with recursive supporting files; other top-level directories ignored). No issue states that they must agree with the compiler's scope or report the difference. Precedence between `validate --docs <dir>` and config `architecture-roots` is also unstated.
  - Correction: `loadDocs` does recurse *inside* section directories (`collectSupportingDocuments`, :290-315). The divergence is limited to typed artifacts outside `NN-` directories (for example ProductShape's real `docs/architecture/decisions/`, or ArcShape's `docs/architecture/evidence/`), plus symlinks.
- Contradicting evidence sought: whether #130's config defaults or the epic tree restrict typed artifacts to `NN-` folders. They do not: "IDs do not encode folder location", and `architecture-roots` defaults to the whole `docs/architecture`.
  - Problem and concrete scenario: An adopter with ProductShape's layout types `decisions/0003-stable-identifiers-over-paths.md` as `ADR-0003`. `context`, `impact` and the Explorer show it. The reader's site build and `sync confluence` do not, because `loadDocs` ignores `decisions/`. A user following an Explorer deep link to ADR-0003 in the reader finds nothing.
  - Evidence: `loadDocs.mjs:70-73, 89-91` (only `SECTION_DIRECTORY` names are read); ProductShape `docs/architecture/decisions/0001…0010` @73206cd; #141 "Audit every executable consumer …" (an audit, with no agreement rule).
  - Consequence: Inconsistent visibility across the outputs that I3 says derive from one source.
  - Minimal amendment (#132, Deliverables):
    > The compiler's discovery result is the single file inventory. Existing `loadDocs` consumers (site reader, Obsidian and Confluence sync) either read it, or report typed artifacts present in the graph that they cannot render. `validate --docs <dir>` overrides configured `architecture-roots` for that invocation and is reported in the result scope.
  - Observable acceptance criterion: F-MIXED adds a typed ADR in a non-`NN-` directory. Graph, site build and both sync dry-runs either include it or list it under an explicit "not rendered by this output" diagnostic.
  - Other issues/dependencies to adjust: #141 (agreement rule in its audit), #139 (reader deep-link target).
- Same-root-cause candidates: RV45 (cluster C, Obsidian proposal leak), RV31.

### RV15 — Compiling the base revision for `impact --against`
- Classification: Partially confirmed; Severity: important → minor
- Commits/sections consulted: #137 Deliverables bullet 2 and constraint "Never reset, checkout, stage, stash or auto-fetch", A08-AC4; #132 "R2 scope clarification: Owns index construction/freshness/envelope and virtual graph overlays", Deliverables bullet 6; #129 fixture table (F-HISTORY → #137).
- Change vs first pass:
  - The dilemma "#137 must either check out files (forbidden) or write a second parser (forbidden)" is false. #132 already owns *virtual* overlays, which means the compiler must accept inputs that are not plain worktree files. A read-only export (`git archive <rev>` into a temporary directory, or `git cat-file --batch` into an in-memory path→bytes map) feeds the same compiler without touching HEAD, the index or the worktree.
  - What genuinely remains is that nobody states **which configuration and contract version** govern the base compile: the base tree's `.arcshape/config.yaml`, or the worktree's. That decides whether moved roots and legacy-adapter use are handled correctly.
- Contradicting evidence sought: whether #137 or #132 already names the base config (neither does); whether A08-AC4 already guarantees no workspace mutation (it does: "HEAD/index/worktree bytes are unchanged").
  - Problem and concrete scenario: The base revision had `architecture-roots: [docs/arch]`, and the current config says `docs/architecture` after a rename. Compiling the base with the current config finds nothing, and every artifact is reported as "added".
  - Evidence: #137 "Compare an explicitly chosen prior repository revision with the working/proposed state"; #132 has no statement about which config the base uses.
  - Consequence: False "all added / all removed" comparisons after configuration or contract-version changes.
  - Minimal amendment (#132 or #137):
    > A revision comparison compiles the base from Git objects without changing HEAD, the index or the worktree, using the base revision's own `.arcshape/config.yaml` and contract version, with the legacy adapter where needed. A missing `git` binary or missing objects make the comparison unavailable.
  - Observable acceptance criterion: F-HISTORY adds a base revision whose config root differs from the current one. `impact --against <base>` reports moves and changes, not a full add/remove set, and A08-AC4's byte checks still pass.
  - Other issues/dependencies to adjust: none beyond #137.
- Same-root-cause candidates: none.

### RV16 — "Never mixes source revisions"
- Classification: Partially confirmed (wording); Severity: minor → minor
- Commits/sections consulted: #129 "One derived index" bullet 2; #133 A04-AC7.
- Change vs first pass: Narrowed. When every served byte is hashed and matches the snapshot's per-file hash, the served set *is* the snapshot's content, however far apart the reads were. A-B-A changes return the snapshot bytes, which is coherent. Mixing can only arise in the **in-memory rebuild** path, when another process writes several files non-atomically during the rebuild. A worktree has no defined "revision" for such an intermediate state, so "never mixes source revisions" is undefined rather than impossible.
- Contradicting evidence sought: whether A04-AC7 already defines coherence operationally ("uses one coherent snapshot or retries once then reports SOURCE_CHANGED"); "coherent snapshot" is not defined.
  - Problem and concrete scenario: `git switch other-branch` rewrites 40 files while `context` rebuilds in memory. Half the parsed files come from each branch, and no file-level check fails.
  - Evidence: A04-AC7 "it never mixes source revisions".
  - Consequence: An untestable absolute in an AC.
  - Minimal amendment (#133, A04-AC7 expected result):
    > Every served byte equals the bytes hashed for the reported snapshot. A post-pass fingerprint recheck of the inventory finds no change; otherwise the query retries once and then returns SOURCE_CHANGED.
  - Observable acceptance criterion: A test hook edits a non-returned file between the read pass and the recheck; the query retries, then reports SOURCE_CHANGED if the edits continue.
  - Other issues/dependencies to adjust: #132 (same wording for rebuild).
- Same-root-cause candidates: RV12.

### RV17 — `reviewComplete` and unknown applicability in legacy/mixed repositories
- Classification: Partially confirmed; Severity: important → important
- Commits/sections consulted: #129 "Minimal authoring" ("Missing applicability is unknown, never proof of non-applicability"; "Explicit applies-to: ["*"]" for concepts/constraints only; "Existing legacy ADR status accepted maps to effective current only within the documented legacy adapter"), journey steps 1 and 4; #130 Deliverables and ACs (grep: no `applicab`/`unknown` handling for queries); #133 Deliverables, A04-AC8; #137 Deliverables bullet 4; #138 Deliverables; #76 "Minimal entry flow"; ArcShape ADR frontmatter `docs/architecture/09-architecture-decisions/ADR-000{1..4}*.md:1-8`; ProductShape `docs/architecture/decisions/0003-stable-identifiers-over-paths.md:1-3`.
- Change vs first pass:
  - Orchestrator question answered. **No child defines unknown-applicability or legacy handling for the decision profile.** #130 defines coexistence of untyped narrative and typed artifacts and section/profile rules, but says nothing about applicability. #133 requires omissions and unresolved references but not unknown applicability. #137 exposes "configured roots, uncovered consumers, unresolved edges", which is about consumers, not applicability. #138 leaves semantic extraction to #76. #76 says "Retrieve omitted required sources before claiming the design is compatible", but an untyped constraint is never "required". The epic principle exists; its application to `reviewComplete` is missing.
  - Failure scenario 2 ("unpinned evidence keeps it false forever") is **not a defect**. It is the epic's explicit intent: "A path without a reviewed pin is unverified evidence", and A04-AC8 expects "reviewComplete remains false" for an unpinned path. Whether that is too strict is an owner choice (Owner decisions D3).
  - Failure scenario 3 (continuation pages) is weakened. Continuation is "snapshot-bound", so the union of pages can be checked against one snapshot. The point stands only as a wording request, and I drop it.
- Contradicting evidence sought: any text that makes legacy ADRs or untyped 02/04/08 narrative visible in the decision profile (none); whether legacy ADRs carry applicability (ArcShape ADRs have `id/title/status/date/deciders` only; ProductShape ADRs have no frontmatter, and "Status: Accepted" is in the body).
  - Problem and concrete scenario: On ArcShape's own repository, after typing only the reader block as `BLK-READER`, `context --id BLK-READER --purpose decision` follows "typed incoming applicability/decision edges and ancestry". It finds none, because ADR-0001…0004 have no `decides-for` and the constraints in `02-constraints/README.md` are untyped. Nothing required is omitted, so the rule "set reviewComplete=false if required applicable … are omitted" never fires, and the result reads as complete.
  - Evidence: #129 journey step 4 "Set reviewComplete=false if required applicable constraints/current decisions … are omitted, stale, unresolved or unverified"; #129 "Missing applicability is unknown, never proof of non-applicability"; ADR-0001 frontmatter (`id`, `title`, `status`, `date`, `deciders`).
  - Consequence: A false-complete pre-decision check in exactly the repositories the owner uses today, which undermines the objective "check applicable decisions before choosing a design".
  - Minimal amendment (#133, Refined decisions):
    > The decision profile also lists, as compact stubs, in-scope current ADRs, constraints and concepts that have no applicability declared (`unknownApplicability`), plus untyped section documents under 02, 04, 08 and 09 (`unclassifiedSources`). `reviewComplete` is false while either list is non-empty, unless the caller passes an explicit acknowledgement, which is echoed in the result.
  - Observable acceptance criterion: On F-LEGACY plus one typed interface, `context --id <IF> --purpose decision` returns `reviewComplete=false` with the legacy ADRs under `unknownApplicability` and `02-constraints` under `unclassifiedSources`. On F-CORE, where every item is annotated, those lists are empty.
  - Other issues/dependencies to adjust: #130 (state that missing applicability is reported as unknown by queries; a global form for ADRs is RV08, cluster A); #76 (stop condition uses these fields); #142 (journey on a legacy fixture).
- Same-root-cause candidates: RV28 (untyped content is invisible to impact), RV01 and RV08 (cluster A).

### RV18 — The CLI dispatcher eagerly imports jsdom and other heavy modules
- Classification: Confirmed (fact); Severity: important → minor (implementation hazard with a known fix; the plan's own AC would catch it)
- Commits/sections consulted: `packages/cli/src/bin/arcshape.mjs:6-11`, `sync.mjs:12-13`, `confluence.mjs:4-7`, `confluence-pages.mjs:13-16` @00937e2; #133 A04-AC6; #129 performance table ("including new process"); #142.
- Change vs first pass:
  - Re-measured **with the actual CLI** rather than a bare `import jsdom`. The exact `packages/cli` copy, with its dependency versions resolved (jsdom 27.4.0, marked 15.0.12, js-yaml 5.4.3, dompurify 3.4.17, mermaid 12.2.0, puppeteer 25.16.0), ran under 4 pinned CPUs. `arcshape --version` (eager imports) took 609–624 ms median / 671–686 ms p95. The same dispatcher with lazy `await import()` (`cli/src/bin/arcshape-lazy.mjs`, generated mechanically) took 140–143 / 175–181 ms, against bare `node -e ''` at 113–115 / 135–147 ms. The eager-import overhead is about 470 ms per invocation, which is larger than the first pass's 357 ms jsdom-only figure. Absolute values are indicative (not the reference environment), but the difference is a fixed per-process cost.
  - Severity lowered because this is an existing-code hazard, not a plan contradiction. The plan already measures "end-to-end p95 including new process" (A04-AC6), which would expose it. The amendment only moves discovery earlier.
- Contradicting evidence sought: whether any issue already constrains the module graph or startup (none); whether `--version` exercises the same import graph as a future subcommand (yes: the imports are static at the top of `arcshape.mjs`).
  - Problem and concrete scenario: A new `artifacts list` branch added to `arcshape.mjs` pays about 470 ms of module loading before doing any work, about 190 % of the 250 ms S budget.
  - Evidence: `arcshape.mjs:6-11` (`import { runSync } from "./sync.mjs"` and others); `confluence.mjs:4` `import { JSDOM } from "jsdom"`; measurements in `exp/clusterB/results.txt`.
  - Consequence: The S target becomes unreachable without restructuring the dispatcher; late discovery at A04-AC6.
  - Minimal amendment (#133, Refined decisions):
    > Query commands (`artifacts`, `graph`, `context`, `impact`, `index`, `citations verify`) are dispatched through lazy `import()` and do not load jsdom, dompurify, marked, mermaid or puppeteer.
  - Observable acceptance criterion: A test spawns `arcshape artifacts list --format json` with a module-load hook and asserts that none of those packages load. #142 reports bare-Node startup, CLI startup (`--version`) and query time as separate rows.
  - Other issues/dependencies to adjust: #142 (separate startup rows), #136 (`validate` benefits equally).
- Same-root-cause candidates: RV57.

### RV19 — 20 results vs 16 KiB once relation stubs or long summaries are included
- Classification: Partially confirmed; Severity: minor → minor
- Commits/sections consulted: #129 "Interactive discovery defaults to 20 results and a 16 KiB total serialized UTF-8 output budget … Include whole selected units, deterministic ordering, omission descriptors"; #133 Deliverables bullet 2 ("relation stubs"); `exp/clusterB/scripts/budget.mjs`.
- Change vs first pass: Re-computed with my own record shape. Twenty records with 150-character summaries and no relations come to 9.3 KB compact. With relation counts and 240-character ASCII summaries: 12.9 KB. With 5 stubs each: 16.5 KB (over). With 10 stubs: 23.7 KB. With 240-code-point CJK summaries and counts: 22.5 KB. Pretty-printing adds 25–55 %. The design already degrades correctly (whole units, omission descriptors), so nothing breaks. "20" just becomes nominal when stubs are included.
- Contradicting evidence sought: whether the epic already says the byte budget wins over the item count (it implies this through "include whole selected units … omission descriptors"); whether stubs are mandatory (#133: "relation stubs").
  - Problem and concrete scenario: With F-PERF's average of about 5 out-edges and 5 in-edges per artifact, a default `artifacts list` returns about 12 items plus a continuation instead of 20.
  - Evidence: `budget.mjs` output (above).
  - Consequence: Routine pagination; no correctness issue.
  - Minimal amendment (#133):
    > Discovery returns per-relation-type counts rather than stubs, in compact JSON. The item limit applies first and the byte budget second; every omission carries a reason (`limit` or `budget`).
  - Observable acceptance criterion: On F-PERF-S, the default list returns 20 results under 16 KiB. A fixture with 240-code-point CJK summaries returns fewer, with `omitted.reason="budget"`.
  - Other issues/dependencies to adjust: none.
- Same-root-cause candidates: none.

### RV25 — Stale ProductShape citation reported as `status:"verified"` with exit 0
- Classification: Partially confirmed; Severity: minor → minor
- Commits/sections consulted: `product-citations.mjs:87-94`, `validate.mjs:86-100`, `tests/product-citations.test.mjs:58-90`, `packages/cli/README.md:47` @00937e2; #136 Deliverables bullet 2, Refined decisions bullet 2, A07-AC2/AC6; #135 A06-AC3.
- Change vs first pass:
  - The fact is confirmed. `status: result.status === 0 ? "verified" : "invalid"`, and the test pins `["stale", …, "PRODUCT061", 0, "verified"]`.
  - Context that was missing: the README *documents* the behaviour ("Stale citations appear as warnings, while unresolved citations or a missing local CLI fail validation"), and the PRODUCT061 diagnostic is still emitted (the test asserts it). Only the **status label** is misleading; the stale signal is not lost.
  - #135 A06-AC3 ("stale public citation … Each has its distinct status; subprocess exit 0 does not erase stale diagnostics") and #136 ("Audit current stale-product-citation handling …") already target the area. The residual is that #136's compatibility clause could be read as freezing the JSON label.
- Contradicting evidence sought: whether a stale result is hidden (it is not; a warning diagnostic is printed); whether a distinct status is already required (yes in #135 A06-AC3, but for the provider report, not for `validate`'s `productCitations.status` field).
  - Problem and concrete scenario: A CI job parses `validate --citations --format json` and gates on `productCitations.status == "verified"`. A drifted pin passes.
  - Evidence: `product-citations.mjs:88`; test lines 60-66; `validate.mjs:90-92` prints "ProductShape citations verified".
  - Consequence: A misleading label for automation (the I5 spirit), with low blast radius because `--citations` is opt-in and the diagnostic is printed.
  - Minimal amendment (#136, Refined decisions):
    > In compatibility mode a stale product citation keeps exit 0 and its warning, but `productCitations.status` becomes `stale` (or `verified` plus a non-zero `summary.stale`, recorded in a migration note). Text output never prints a bare "verified" when anything is stale.
  - Observable acceptance criterion: Compatibility mode with a stale pin: exit 0, `productCitations.status != "verified"` or `summary.stale ≥ 1`, and no bare "verified" in the text. Strict mode: exit 1.
  - Other issues/dependencies to adjust: #135 (shared status vocabulary), #143 (migration note).
- Same-root-cause candidates: RV23 (cluster A, status mapping).

### RV26 — No check × mode × flag table for the new checks
- Classification: Partially confirmed; Severity: minor → minor
- Commits/sections consulted: `validate.mjs:10-13, 36-40, 113-114`; #136 Inputs ("Existing text/JSON and --links/--citations behavior"), Refined decisions, A07-AC1; #134 (no `validate` integration text); #129 "Target command surface" ("Assigned contract owners finalize option/result details before dependent implementation").
- Change vs first pass: Producing this table is #136's own contract work ("#136 owns validation policy/exit/report compatibility"), so its absence today is expected for a plan. The specific trap is not addressed anywhere, though: whether `--citations` (today ProductShape-only) also starts verifying `arcshape:cite`, and whether architecture pins are checked by default. That makes this a valid, small pre-implementation requirement rather than a defect.
- Contradicting evidence sought: whether #134 or #136 already says which flag enables native citation checks (neither does); whether A07-AC1 enumerates flags (it enumerates fixtures × compatibility/strict, not flags).
  - Problem and concrete scenario: An existing CI job runs `arcshape validate --citations`. After #136 ships, `--citations` also checks native pins, and one stale `arcshape:cite` flips the job in compatibility mode. That is a silent policy change.
  - Evidence: `validate.mjs:13` "--citations to verify ProductShape citations when a model is present".
  - Consequence: An unannounced CI behaviour change, or, the other way round, native drift that default validation never checks.
  - Minimal amendment (#136, Deliverables):
    > Before implementation, publish a check × mode table. Rows: structure, typed graph, links, product citations, architecture citations, coverage. Columns: compatibility default, `--strict`, each explicit flag. `--citations` keeps its current ProductShape-only meaning in compatibility mode unless a migration note says otherwise.
  - Observable acceptance criterion: A07-AC1 executes every cell of the table, including `validate --citations` on a repository with one stale architecture pin, with the exit code the table states.
  - Other issues/dependencies to adjust: #134 (which command verifies native pins by default), #143.
- Same-root-cause candidates: RV25.

### RV27 — Proposal overlay copies carry no base pin
- Classification: Confirmed (for option a); option b is an owner decision; Severity: important → important
- Commits/sections consulted: #129 journey step 3 ("a matching current ID intentionally replaces that unit in this explicit overlay"), "Minimal authoring" ("Proposal overlays are excluded from default current queries/publication"); #132 "A proposal with the same ID cannot silently replace current content", A03-AC6; #136 A07-AC5/AC7; #137 A08-AC5; grep of every body for proposal + base/stale/digest/pin/replace.
- Change vs first pass: none in substance. I add one aggravating point: **promotion** of a proposal into current architecture is not defined anywhere ("no new architecture-change language or lifecycle engine is introduced"). In practice it is a manual copy over the current file, and a stale proposal copy would then overwrite the colleague's newer edit. Git reports no conflict, because the proposal lives in a different path.
- Contradicting evidence sought: any base-digest, `replaces` or staleness check for proposal artifacts (none); #132's "cannot silently replace current content" (covers *explicit* replacement, not *stale* replacement); "A source change invalidates prior freshness" (journey step 4; this concerns snapshot freshness, not the proposal's base).
  - Problem and concrete scenario: The IF-RESERVE copy is made in `proposals/x/` on day 1. On day 5 a colleague tightens IF-RESERVE's guarantee in current. On day 8 `validate --proposal x` and `impact --proposal x` evaluate the day-1 copy as the replacement and show nothing about the day-5 change. On promotion, the copy overwrites it.
  - Evidence: #129 journey step 3, quoted above; no ID/digest binding in any body.
  - Consequence: Silent loss of a reviewed change in analysis, and possibly in content.
  - Minimal amendment (#132, Refined decisions):
    > A proposal artifact that replaces a current ID declares `replaces: {id, hash: sha256-v1:<digest>}` for the current unit it was derived from. Validation and impact report `PROPOSAL_BASE_STALE` (non-successful) when current content differs, and never present the replacement as clean.
  - Observable acceptance criterion: After a proposal is created, edit current IF-RESERVE. `validate --proposal` and `impact --proposal` return PROPOSAL_BASE_STALE naming IF-RESERVE.
  - Other issues/dependencies to adjust: #136 (A07-AC5), #137 (A08-AC5), #134 (digest reuse), #76 (playbook), #143.
- Same-root-cause candidates: RV45 (cluster C, publication leak of proposals); RV15 (branch-based alternative uses the same base-compile path).

### RV28 — Impact in legacy/mixed repositories reaches almost nothing
- Classification: Alternative proposal / pending decision; Severity: important → minor
- Commits/sections consulted: #129 "End-to-end acceptance" bullet 3; journey step 2 ("absence of an edge is not evidence that no dependency exists"); #137 Deliverables bullet 4 ("Expose configured roots, uncovered consumers, unresolved edges and query truncation"), A08-AC6; #134 (consumers are `arcshape:cite` markers only); #136 Outputs ("consumer coverage"); #130/#133/#138 (orchestrator question); `validate-links.mjs`; ProductShape `09-architecture-decisions.md:13-24`.
- Change vs first pass:
  - The factual premise holds: today's adopters have zero typed edges and zero `arcshape:cite` markers, and ProductShape's 09 index links each ADR with an ordinary Markdown link.
  - **Honesty is already covered.** The epic says absence of an edge is not evidence, and #137 exposes uncovered consumers and unresolved edges. The end-to-end acceptance names typed F-CORE paths, not legacy repositories, so it is not contradicted.
  - The `links-to` reach type is a **new capability** proposal: useful, but not a defect in the plan. The plan's stated route to useful impact is incremental typing (#131 A02-AC2, #138, #76 semantic extraction).
  - Orchestrator question: #130 and #138 do not define a legacy impact behaviour, and #133 is covered under RV17. The one confirmed residual is that #137 reports consumer coverage but **not** the typed-vs-untyped document coverage in scope. An empty legacy impact result therefore cannot be told apart from a genuinely isolated artifact.
- Contradicting evidence sought: whether "coverage" in #136/#137 already includes untyped documents ("consumer coverage" and "uncovered consumers" only); whether any issue promises useful impact for untyped repositories (none).
- Residual amendment (#137, Refined decisions):
  > Impact results report scope coverage: the number of typed artifacts and of untyped Markdown documents under the configured roots. When untyped documents exist, the result carries the limitation "untyped content not traversed".
- Observable acceptance criterion: On F-LEGACY plus one typed ADR, `impact --id <ADR>` returns the limitation and non-zero untyped counts. Optional (owner): a separate `links-to` group lists the untyped README that links to the ADR.
- Same-root-cause candidates: RV17.

### RV29 — Impact command grammar inconsistent across the plan
- Classification: Already covered by another issue (assigned contract owner); Severity: minor → none (one-line doc fix)
- Commits/sections consulted: #129 "Target command surface" ("Assigned contract owners finalize option/result details before dependent implementation and publish exact help before release"), command list, journey step 3; #137 Outputs ("arcshape impact --id <id> … and optional --against <revision>"), Refined decisions bullet 5.
- Reason: The epic explicitly delegates final option grammar to the contract owner, and #137 owns comparison semantics. The journey's "validate --proposal <directory> and impact --proposal <directory> [--remove <id>]" can be read as `--remove` applying to both, which matches #136 and #137. The epic's command list omitting `--against` is a cosmetic omission. The questions about the root set under `--proposal` alone and the `--against`/`--proposal` combination are legitimate design questions for #137's contract step, not plan defects.
- Same-root-cause candidates: none.

### RV30 — Upgrade checkpoint/journal/resume/rollback machinery is disproportionate
- Classification: Alternative proposal / pending decision (owner, I6); Severity: important → minor (cost/scope, not correctness)
- Commits/sections consulted: #129 I6 ("apply is explicit, preconditioned, conflict-safe, resumable/recoverable and idempotent"), "Target command surface" (`upgrade --rollback <plan-file>`), "Minimal authoring" (legacy adapter, ADR IDs never renamed, optional config); #138 entire body; `init.mjs:25-110`.
- Change vs first pass:
  - The analysis holds. Required metadata includes `summary` (semantic), status mapping happens at read time, legacy layouts stay supported and IDs are never renamed. The deterministic set is small: optional config, an optional flat→directory move, and possibly `type`/`arc42-section` frontmatter on 09 ADRs.
  - However, I6 is an explicit owner invariant ("resumable/recoverable") and the command list names `--rollback`. Replacing them is a scope change only the owner can make; it is not a defect.
  - The failure scenario "checkpoints lost on `git clean -fdx`" is weak, because any ignored state is lost the same way.
  - The better-grounded point is cost: A09-AC3/AC4/AC7 test a journal and checkpoint store for very few deterministic writes.
- Contradicting evidence sought: any deterministic migration in #138/#130 beyond config, moves and metadata (none); whether #138 says the flat→directory move is mandatory (no: "only where mapping is unambiguous").
- Reason: Owner decision D2 below. If the owner keeps I6 as written, nothing in #138 is inconsistent.
- Same-root-cause candidates: RV31, RV32.

### RV31 — Adopter profile matrix omits the ProductShape-shaped layout and localized slugs
- Classification: Partially confirmed; Severity: minor → minor
- Commits/sections consulted: #138 Refined decisions bullet 5, A09-AC6; #129 fixture table (F-LEGACY: "Existing legacy section/root layouts, ordinary narrative, existing ADRs/native/Mermaid links"); `loadDocs.mjs:13-14`; ProductShape `docs/architecture/` @73206cd and `docs/product/changes/completed/chg-arc42-snapshot-001/change.md` ("ProductShape may use ArcShape … for its own architecture documentation"); `examples/starwars-deathstar/es/`.
- Change vs first pass:
  - The localized-slug risk is **mostly refuted**. Today's loader already detects sections by number (`SECTION_FILE = /^(\d{2})-(.+)\.md$/`), and nothing in the plan proposes slug-based detection. I keep it only as a fixture case.
  - The claim that ProductShape "would be classified unknown" is speculative. It is legacy-flat by `loadDocs`'s rules, and `decisions/` is simply ignored.
  - What is confirmed: ADRs **outside 09 with no frontmatter** (ten files in ProductShape, a confirmed ArcShape adopter) are not in any named profile or fixture. #138's matrix "with ADRs" does not say how such ADRs are reported.
- Contradicting evidence sought: whether F-LEGACY already includes external ADR folders (it does not say so); ProductShape's adopter status (confirmed by its own product change).
  - Problem and concrete scenario: A dry-run on ProductShape reports "legacy-flat, no ADRs", because its ten ADRs sit in `decisions/` with "Status: Accepted" in the body. The maintainer is never told that decision sources exist but are unidentified.
  - Evidence: ProductShape `docs/architecture/decisions/0001…0010-*.md`, with `0003…md:3` "Status: Accepted Date: 2026-07-25".
  - Consequence: The upgrade report under-reports semantic work; the decision profile stays blind (RV17).
  - Minimal amendment (#138, Refined decisions):
    > F-LEGACY includes a legacy-flat variant with ADRs in a non-section folder without frontmatter, and a localized-slug variant. Dry-run lists such ADRs as unidentified decision sources (semantic work items), detects sections by number and writes nothing.
  - Observable acceptance criterion: A dry-run on a copy of ProductShape's `docs/architecture` lists 10 unidentified decision sources and no writes, and does not fail.
  - Other issues/dependencies to adjust: #130 (F-LEGACY definition), #131 (materialization).
- Same-root-cause candidates: RV14, RV17.

### RV32 — A09-AC5 needs reviewed product bindings that #76 produces later
- Classification: Refuted (already provided by #135 F-PRODUCT, which is a #138 completion input); Severity: minor → none
- Commits/sections consulted: #138 A09-AC5 ("Upgrade standalone and **product-bound fixtures**"), completion inputs (#130, #131, #132, #135, #136); #129 fixture table (F-PRODUCT, #135: "… authority transition"); #135 A06-AC4/AC6.
- Reason: AC5 consumes *fixtures*, and the reviewed binding / authority-transition fixture is produced by #135 (F-PRODUCT), which is already a completion input of #138. Nothing in #138 says the bindings come from #76's assistant workflow. No cycle exists. At most, a clarifying parenthesis "(F-PRODUCT from #135)" could be added to AC5.
- Same-root-cause candidates: none.

### RV54 — F-PERF-S/L datasets have consumers but no upstream producer
- Classification: Confirmed; Severity: important → important
- Commits/sections consulted: #129 performance table ("Both datasets use the real schema …"), fixture table (no F-PERF-S row; "F-LARGE and UI state protocol | #140 | F-PERF-L presentation case"); #132 A03-AC7; #133 A04-AC6; #137 A08-AC6; #139 AC7; #140 Refined decisions ("F-LARGE is the F-PERF-L presentation fixture") and AC6; #142 Deliverables ("Own the exact F-PERF-S/L protocol"), start input #130; readiness matrix.
- Change vs first pass: none in substance. One refinement: #142's only start input is #130, so #142 *could* deliver an early "dataset generator" slice through the epic's "named prerequisite contract/slice" mechanism. Neither #142 nor the matrix names such a slice, and "protocol" is not "dataset". F-PERF-S has no producer at all.
- Contradicting evidence sought: any row or child that produces F-PERF-S (none); whether #140's F-LARGE is upstream of #132/#133 (no: #140 starts after #139, which starts after #132).
  - Problem and concrete scenario: #132's implementer needs F-PERF-S/L for A03-AC7 and writes a private generator. #133 writes another. #142's numbers later come from a third. The timings are not comparable, and "one canonical fixture source" (#142) is broken.
  - Evidence: #129 fixture table rows quoted above; #132 A03-AC7 "Build F-PERF-S/L".
  - Consequence: Non-comparable performance evidence and duplicate fixture code; R4 ("producers … identify what must exist") is not met for these datasets.
  - Minimal amendment (#129 fixture table, new row; and #142):
    > F-PERF-S/L generator | #142 (early slice, start input #130 only) | Deterministic, seeded generator using the #130 registry, producing the R2 sizes, kinds, cross-section paths, UTF-8, runtime cycles and negative mutations. Consumed by #132, #133, #137, #139, #140. F-LARGE is its L output, not a separate fixture.
  - Observable acceptance criterion: One generator with a fixed seed produces byte-identical S and L datasets within 6–8 MiB and 48–64 MiB. #132, #133, #137, #139 and #140 reference it in their evidence records.
  - Other issues/dependencies to adjust: #140 (F-LARGE wording), readiness matrix (slice as start input of #132/#133).
- Same-root-cause candidates: RV47 (cluster C, reference environment owner).

### RV57 — F-PERF datasets are 100–1,000× real repositories; the common case is ungated
- Classification: Alternative proposal / pending decision; Severity: minor → minor
- Commits/sections consulted: #129 performance section; ArcShape `docs/architecture` (34 .md, 68,384 B) and ProductShape `docs/architecture` (24 .md, 76,146 B), re-counted.
- Change vs first pass: The sizes are re-confirmed. Large stress datasets are a legitimate engineering choice and the epic says so ("do not meet timings using … an unrepresentatively tiny payload"). The epic already *reports* cold-process and missing/stale-cache times. What it does not *gate* is the first query after an edit and real-repository scale. Bare-Node startup alone used 54–59 % of the S budget at p95 here (indicative), so a separate runtime row helps attribute misses. This is a measurement-scope suggestion, not a defect.
- Reason: Owner decision D4 (what to gate). Suggested wording for #142, if accepted:
  > Report three extra rows: bare `node -e ''`, `arcshape --version`, and first query after a one-file edit with a stale cache, at F-PERF-S and at a real-repository-sized fixture (about 50 files / 100 KiB).
- Same-root-cause candidates: RV13, RV18.

## Simplifications reviewed

| First-pass simplification | Complexity removed | Capability/guarantee sacrificed | Owner objectives respected? | Verdict |
|---|---|---|---|---|
| RV13(a): read-only queries refresh the disposable cache atomically; `index`/`index --check` leave the public surface | Two commands, their docs and the playbook step; the "explicitly re-index after every edit" habit | The invariant "queries never write repository state" (the cache is ignored, but it is still a write); predictable no-write behaviour for sandboxed or read-only checkouts | Partly. It conflicts with an explicit epic invariant and needs `--no-cache-write` for read-only mounts | Keep as option for owner (D1). Not needed for latency: incremental in-memory reuse of a stale cache (measured above) gets most of the benefit with no write |
| RV13(b): ship v1 without a persisted cache | Cache format, versioning, corruption handling, A03-AC7 | Index-construction targets, and the fast path at F-PERF-L (no-cache rebuild L p95 1,109–1,162 ms vs fresh-path 474–488 ms, indicative) | Yes at real-repository scale; no at the epic's own F-PERF-L targets | Keep as option for owner, only if D4 makes real-repository scale the gating size |
| RV12: stat+ctime fingerprint instead of full re-hash | Re-hashing about 58 MiB per L query | Pure content-hash freshness on platforms where ctime is untrustworthy (falls back to hashing there) | Yes. A03-AC5's adversary is still detected on Linux | Keep (as the amendment above) |
| RV17: replace the `reviewComplete` boolean with counts | Ambiguity of one flag | Simplicity of a single gate (kept as a derived gate) | Yes. It implements the epic's own "unknown ≠ non-applicable" | Keep, in the smaller form above (two lists plus the boolean) |
| RV19: relation counts instead of stubs in discovery | Routine pagination | Neighbour IDs in the list view (one `show` call away) | Yes ("metadata first, detail on demand") | Keep |
| RV27(b): drop the proposal overlay and use branches plus `impact --against <merge-base>` | Overlay semantics, `--remove`, `docs/architecture/proposals`, publication exclusions, the RV45 leak | Proposing without a branch or worktree (non-Git users, quick what-ifs); explicit removal simulation without deleting files | Mostly. "Decision before change" stays possible via an uncommitted branch, but it is a planned option the owner named | Keep as option for owner (D5); the (a) base pin is the minimal fix either way |
| RV28: `links-to` reach from ordinary Markdown links | Nothing removed; it adds a capability | None. It adds a lower-confidence reach type | Yes (authored links, no inference) | Keep as option for owner (new scope); the coverage-limitation residual is enough to fix the defect |
| RV30: upgrade = read-only report + idempotent apply + Git/pre-image recovery; drop journal, checkpoints and `--rollback` | Versioned plan resume, journal, checkpoint store, rollback conflict logic, A09-AC3/AC4/AC7 | Built-in recovery outside Git beyond single pre-images; resuming multi-group plans | Conflicts with the literal I6 "resumable/recoverable" and the command list; respects the goal "safe upgrade without content loss" | Keep as option for owner (D2) |
| RV54: one seeded generator owned by an early #142 slice | Duplicate private generators; the F-LARGE alias | None | Yes | Keep (as an amendment, not just an option) |
| RV57: gate real-repository size and first-query-after-edit | Nothing removed; it adds rows | None | Yes | Keep as option for owner (D4) |

## Owner decisions

- **D1 — May read-only queries write the disposable, Git-ignored cache?**
  - (a) No (current I-invariant). `index` stays explicit; queries reuse a stale cache incrementally in memory. Most predictable, and needs no write permission. Cost: the cache drifts until someone runs `index`, and every query pays the stat pass plus re-parsing of changed files.
  - (b) Yes, atomically (temp file plus rename) with `--no-cache-write`. Removes the `index` step from the playbook, and later queries are fast. Cost: it breaks a stated invariant, and read-only or concurrent environments need the flag.
  - (c) No persisted cache in v1; add one only after a measured miss. Simplest. Cost: F-PERF-L fresh-path targets are probably unreachable (indicative L no-cache p95 1,109–1,162 ms).
- **D2 — Scope of I6 "resumable/recoverable" for `upgrade --apply`.**
  - (a) Keep as written (plan file, journal, checkpoints, `--rollback`). Strongest built-in recovery; highest spec, test and doc cost for a small deterministic set.
  - (b) Idempotent re-run as "resume", plus Git or per-file pre-image recovery, and drop `--rollback`. Much smaller. Relies on Git for most adopters.
  - (c) Hybrid: keep the plan file and preconditions, drop the journal and rollback, and keep pre-images only outside Git.
- **D3 — Does unpinned evidence make `reviewComplete=false`?**
  - (a) Yes (current A04-AC8). Strict and honest, but likely permanently false in practice.
  - (b) No; unpinned evidence becomes a separate visible warning count. Usable, slightly weaker.
  - (c) Configurable per repository policy (strict mode only).
- **D4 — Which sizes gate latency?**
  - (a) F-PERF-S/L only (current). Stress-grade, but leaves typical use ungated.
  - (b) Add a real-repository-size fixture and "first query after edit" as gated rows.
  - (c) Gate real-repository size; report S/L as indicative stress results only.
- **D5 — Proposal mechanism.**
  - (a) Keep the overlay and add `replaces: {id, hash}` with PROPOSAL_BASE_STALE.
  - (b) Branch/worktree proposals evaluated with `impact --against <merge-base>`; drop the overlay and `--remove`.
  - (c) Support both: overlay for what-ifs, branches for real changes. Most flexible; largest surface.
- **D6 — Untyped/legacy reach (RV28).**
  - (a) Coverage limitation only (minimal).
  - (b) Add a `links-to` reach group derived from authored Markdown links.
  - (c) Defer to adoption: typing via #138/#76 is the only route to reach.

## Residual uncertainty

- **Reference environment not reproduced.** Measurements ran on an i9-10900X pinned to 4 logical CPUs (`taskset -c 0-3`), Node v22.22.1, with the data on **tmpfs**, not a local SSD. The host is shared and was not idle (load average 2–4.5 during the runs, with other agents active). Experiments were confined to the scratch folder, which is tmpfs, so SSD/ext4 was not tested, and dropping the page cache needs root, so no cold-filesystem-cache run was possible. "First" sample = first spawned process after a period of other work (cold process, warm FS cache). Absolute values are therefore **indicative only**. Ratios (eager vs lazy imports, full-hash vs stat, no-cache vs cache) are the robust conclusions.
- The synthetic generator (one artifact per file, about 5 out-edges each, ASCII-dominant bodies) is mine and the first pass's, not the not-yet-existing F-PERF generator. Real F-PERF datasets with richer YAML may parse more slowly.
- ctime semantics on Windows (NTFS change time through libuv) and macOS (APFS) were not tested. The stat+ctime recommendation carries a fallback for that reason.
- The query scripts approximate the planned commands (inventory, freshness, select, serialize). They do not include graph traversal for decision profiles or impact, which have separate, looser targets.
- The RV25 provider JSON summary (whether it already exposes a `stale` count) was not executed, because no ProductShape CLI was installed in the clone. The behaviour was confirmed only through the test assertions and source.
- RV17's severity assumes legacy ADRs are recognised as ADRs by the "documented legacy adapter". If the adapter does not surface them at all, the false-green is the same but the amendment should target #130.



---

# Anexo A3: verificación detallada, bloque C (en inglés)

# Cluster C — second-pass verification (RV35–RV52, RV55, RV56, RV58)

Scope: #139–#143 and the epic (#129) dependency plan and size. Baselines as in the brief (arcshape `00937e2`, productshape `73206cd`). Issue bodies read from `SCRATCH/issues/i<N>.md` (unchanged per brief). The only comments on #129/#139–#143 are the first-pass review comments themselves; there are no owner replies.

Experiment host for every measurement below: Linux, 20 logical CPUs, 123 GiB RAM, Node 22.22.1, Playwright Chromium 156.0.8078.4 headless, pages opened via `file://`, warm OS file cache, 3 page loads per case. This host is **not** the epic's reference environment (4 logical CPUs). All timings are **indicative**. Scripts are in `SCRATCH/v2/exp/clusterC/` (`genS.mjs`, `parts.mjs`, `load.mjs`, `geom.mjs`, `mk.mjs`/`run.mjs`, `dp.mjs`, `inert.mjs`/`loadi.mjs`, `g.py`). Large outputs were deleted after measuring. Firefox and WebKit are not installed on the host. I did not install them (brief: no installs), so every Firefox/Safari statement below is inference.

Summary of classifications: Confirmed 1 · Partially confirmed 13 · Alternative proposal / pending decision 5 · Already covered 1 · Refuted 1 · Insufficient evidence 0.

---

### RV35 — Folder vs self-contained capability split; Explorer absent from default output
- Classification: **Alternative proposal / pending decision**. Severity: important → **minor** (owner decision).
- Commits/sections consulted: epic I7 ("Full graph interaction belongs to the folder site; self-contained output retains a useful readable fallback"); epic "Architecture Explorer desktop…" bullets 4 and 6; #139 deliverable 3, A11-AC3/AC5/AC7; `site.mjs:31-38` (default `snapshot` → `docs/architecture-site/index.html`); `generate.mjs:1-16`; `shell.mjs:1063, 1110, 1124`; `pages.yml` and `assurance.yml` (both build `--format interactive`); productshape `explorer.ts:6-19`.
- Change vs first pass:
  - The first pass said nothing motivates the split. That is wrong. The split follows from A11-AC7, "Metadata suffices for overview; **only needed body resources load**". A single file cannot load bodies separately, so the AC as written can only be met by the folder output. The split is a deliberate R2 choice recorded as an inherited invariant (I7), not an oversight.
  - The split is also a floor, not a ceiling. "Self-contained output retains a useful readable fallback" does not forbid a richer single file.
  - New measurement (indicative): a single HTML file with 10,000 synthetic bodies (~6.3 KB HTML each) in one inert JSON block plus a separate metadata block (`inert.mjs`). The file was 64.4 MB. DOMContentLoaded was 0.70–0.73 s, parsing the metadata took 12–14 ms, and parsing the whole body block on demand took about 80 ms. A Product-Explorer-style single file is therefore plausible at F-PERF-L on this host, but it loads every body byte at open. That contradicts A11-AC7 as worded.
- Contradicting evidence sought: whether any issue justifies the split (none states a rationale explicitly; AC7 implies one), and whether the default output is meant to change (the epic says "preserve the current default output locations/diagram options").
- Reason: This is a legitimate product choice between two coherent designs:
  - (a) the current plan: folder output has full interaction and on-demand bodies;
  - (b) one Explorer in both outputs, with bodies embedded inertly and rendered on demand. Option (b) requires rewording AC7 from "only needed body resources load" to "only needed bodies are parsed/rendered".

  The observation that the default `site build` gives adopters no graph is factually correct. It follows from the explicit "preserve defaults" rule, so it is not a defect.
- Same-root-cause candidates: RV36, RV37, RV48 (browser/file:// scope), RV40 (page structure).

### RV36 — The hosting reader embeds every body twice
- Classification: **Partially confirmed**. Severity: important → **minor**.
- Commits/sections consulted: `shell.mjs:1110` (`<noscript>` with every body), `shell.mjs:1124` (`#arc42-data` inert JSON), `shell.mjs:1091-1093` (static nav items); epic bullets "Expose Explorer from the existing reader navigation" and "generated metadata/body chunks are locally loadable"; #139 "Refined decisions" ("Generate a metadata-first dataset with locally loadable optional body resources") and A11-AC7; #139 "Existing generated reader defaults remain compatible".
- Re-measured, reproducing the first pass with the current `generate.mjs` at `00937e2`. The fixture is synthetic: README, 12 section READMEs and N **untyped supporting docs** of about 6 KiB each. It has no frontmatter types, no edges and no diagrams. Build: `/usr/bin/time`. Load: Chromium `file://` at 1440×900.

  | N docs | Markdown on disk | Build wall / max RSS | `index.html` bytes | of which `#arc42-data` | of which `<noscript>` | nav `<a>` | DCL (3 runs) |
  | --- | --- | --- | --- | --- | --- | --- | --- |
  | 1,000 | 7.9 MiB | 2.98 s / 286 MiB | 13,060,881 | 6,358,092 | 6,204,068 | 1,017 | 298–406 ms |
  | 10,000 | 59 MiB (inside F-PERF-L's 48–64 MiB band) | 17.06 s / 1.13 GiB | 127,576,881 | 63,580,092 | 62,040,068 | 10,017 | 1,523–1,745 ms |

  Reproduce with `node genS.mjs N && node cli/src/arc42-site/generate.mjs fs/docs --out outN/index.html && node parts.mjs outN/index.html && node load.mjs outN/index.html`.

  Limits: these are reader pages, not an Explorer. No typed artifacts or edges are present. The `<noscript>` copy is raw text to a JS-enabled parser, so it costs bytes and tokenizer time, not DOM nodes. The host is faster than the reference.
- Change vs first pass: The plan already specifies the target behaviour. The Explorer dataset is to be metadata-first with optional body resources, and A11-AC7 fails any build that preloads every body. If the Explorer lived inside today's reader page unchanged, AC7 would catch it. So the double embedding is pending implementation and an unrecorded page-structure decision, not a plan that "rules out" metadata-first. What the plan does leave open:
  - whether the Explorer is a route inside the reader page or its own page;
  - which output mode AC7 runs in;
  - whether the reader itself must also become metadata-first. It is currently unbudgeted at F-PERF-L, and #139 says reader defaults remain compatible.

  The "127.6 MB" figure describes the existing reader at 10k untyped documents. It is not a measured Explorer miss.
- Contradicting evidence sought: whether any child already decides the page structure (none does) and whether any budget applies to the reader (none does; the browser budgets are for the Explorer).
- Problem and concrete scenario: An implementer adds an `#/explore` route to the existing reader shell, because "hash-based ID routes" and "expose from the existing reader navigation" read naturally that way. At F-PERF-L the page then already carries about 127 MB of bodies. AC7 fails late, after the UI work in #140 has been built on that structure.
- Evidence: #139 "Generate a metadata-first dataset with locally loadable optional body resources and hash-based ID routes"; epic "Expose Explorer from the existing reader navigation"; `shell.mjs:1110, 1124`.
- Consequence: The page structure is discovered late, and #140 layout work (RV40) depends on it.
- Minimal amendment (#139, "Refined decisions and constraints"):
  > Before implementation, record the Explorer page structure: either (a) a separate generated Explorer page linked from the reader navigation, or (b) a reader restructure that is itself metadata-first. State which output mode A11-AC7 measures. The existing reader's full-body embedding is not an Explorer budget item unless option (b) is chosen.
- Observable acceptance criterion: A11-AC7 records the opening document's bytes and DOMContentLoaded at F-PERF-L in the stated mode. Selecting a node adds only that node's body bytes (folder mode) or parses only that body (single-file mode, if RV35(b) is chosen).
- Other issues/dependencies to adjust: #140 (layout assumes the page structure), #142 AC5 (reports the stated mode).
- Same-root-cause candidates: RV35, RV37, RV40.

### RV37 — Current CSP blocks locally loadable script chunks; file:// behaviour by browser
- Classification: **Partially confirmed**. Severity: important → **minor**.
- Commits/sections consulted: `shell.mjs:1063` (CSP `default-src 'none'; img-src data:; [frame-src 'self';] script-src 'sha256-…'; …`); epic bullet 4 ("without fetch-only file-URL assumptions"); #139 A11-AC3/AC5 ("zero external runtime requests"); `playwright.config.mjs` (`browserName: "chromium"`); `assurance.yml` (installs Chromium only).
- What was actually tested (re-run, Chromium 156 headless, file://, `mk.mjs`/`run.mjs`):
  - Current CSP plus `<script src="chunk.js">`: **blocked** (console CSP violation).
  - CSP plus `'self'`: **loaded**.
  - CSP hash of the chunk plus SRI `integrity`: **blocked** (SRI check fails on file://).
  - `fetch('chunk.js')`: **"Failed to fetch"**.
- What is inference, not tested:
  - Firefox and Safari/WebKit behaviour of `'self'` on `file:` pages and of `<script src>` to sibling files. Firefox's per-file origin policy is known to affect fetch/XHR, but whether it affects `'self'` matching for classic scripts was **not** verified.
  - The claim that an implementer would "silently loosen" the CSP is speculation.
- Change vs first pass:
  - The `fetch` failure is already anticipated by the plan ("no fetch-only file-URL assumption"), so only the CSP part is new.
  - The fix is small: add `script-src 'self'` in folder mode, or emit bodies as inert JSON in per-artifact HTML. It does not justify "important".
- Contradicting evidence sought: any CSP mention in #129/#139–#143 (none, searched for "CSP" and "Content-Security"), and whether the epic already constrains the loading mechanism (only "no fetch-only").
- Problem and concrete scenario: The folder Explorer loads body chunks through `<script src>`. Under the unchanged reader CSP they are blocked. The CSP must change, and the plan does not record that this change is allowed or what its security rationale is.
- Evidence: `shell.mjs:1063`; experiment output in `SCRATCH/v2/exp/clusterC/` (re-runnable with `node mk.mjs && node run.mjs`).
- Consequence: The CSP change is an unreviewed security decision made during implementation. Browser coverage of the file:// claim is unknown (see RV48).
- Minimal amendment (#139, "Refined decisions and constraints"):
  > If body resources are separate files, record the CSP change (for example `script-src 'self'` limited to folder output) and its rationale. Inline scripts stay hash-pinned, and no `unsafe-inline`/`unsafe-eval` is added. File:// loading is verified in every browser declared supported in #142.
- Observable acceptance criterion: In each declared browser, opening the folder output via file:// and selecting a node records zero `securitypolicyviolation` events, and the body is displayed.
- Other issues/dependencies to adjust: #142 (browser rows), #143 (documented limits).
- Same-root-cause candidates: RV35, RV36, RV48.

### RV38 — Build provenance vs byte-identical output; dirty worktree mislabel
- Classification: **Partially confirmed**. Severity: minor → **minor**.
- Commits/sections consulted: `generate.mjs:13` ("Generation is deterministic"), `:92-102` (`git rev-parse HEAD` only), `:299` and `:373` (revision passed to the shell), `:390-396` (skip write if bytes are equal); `shell.mjs:1012-1014` (`revshort` label); #139 deliverable 1 ("Record build provenance and deterministic ordering"), Outputs ("volatile build metadata is separate from canonical graph comparison"), Refined decisions ("Label build/source fingerprint"); epic "One derived index" (fingerprint covers "dirty files, same-size changes and restored timestamps"); #132 ("Deterministic canonical data excludes volatile run timestamps").
- Change vs first pass:
  - **Dirty tree: already covered for the Explorer.** #139 requires labelling with the build/source fingerprint, and the epic defines the fingerprint as content-bound, covering dirty files. The HEAD-only label is a fact about the *existing reader* (`generate.mjs:92-102`). It is a pre-existing limitation, not a plan defect.
  - **Timestamps: valid residual.** #139 explicitly allows "volatile build metadata" kept separate from graph comparison. If that metadata goes into the HTML, the existing skip-if-identical behaviour (`:390-396`) and deterministic output break.
- Contradicting evidence sought: whether any issue requires byte-identical HTML (none says so explicitly; generate.mjs promises determinism), and whether the reader label is in scope (#139 "Preserve existing reader modes").
- Problem and concrete scenario: A wall-clock "built at" stamp in the Explorer HTML makes every CI/Pages rebuild produce a diff and defeats `already up to date`.
- Evidence: `generate.mjs:13, 390-396`; #139 Outputs.
- Consequence: Churn in generated outputs, and loss of an existing determinism property.
- Minimal amendment (#139, Outputs):
  > Build provenance in published output uses content identities (source fingerprint, HEAD, dirty flag, contract/compiler versions) and no wall-clock time, so identical sources produce byte-identical output.
- Observable acceptance criterion: Two builds from identical sources are byte-identical. An uncommitted edit changes the fingerprint and shows "dirty".
- Other issues/dependencies to adjust: #141 (exports use the same identity), optional.
- Same-root-cause candidates: none in this cluster.

### RV39 — Router and shortcuts collide with Explorer state
- Classification: **Partially confirmed**. Severity: minor → **minor**.
- Commits/sections consulted:
  - `shell.mjs:806-810`: `setAppearance` keeps only `hash.split('?')[0]` and appends `a=`.
  - `shell.mjs:886-895`: Esc closes the keys dialog; ←/→ and PgUp/PgDn are global section navigation, suppressed only while typing.
  - `shell.mjs:1101`: the keys help lists ←/→ as section navigation.
  - Epic: "preserve filters, breadcrumbs and selected identity through back/forward and shareable hash-based deep links".
  - #140: "Escape clears preview/selection according to documented state behavior".
- Change vs first pass: The code facts are exact. However, the plan already states the required outcome (state preserved through hash links and history), so this is an implementation hazard in existing code rather than a planning gap. It is still worth one acceptance line, because no AC exercises theme switching or arrow keys alongside the reader's global shortcuts.
- Contradicting evidence sought: whether A11-AC2 or A12-AC2 already cover the theme toggle or arrow-key conflicts. They do not: A11-AC2 covers back/forward and narrative links, and A12-AC2 covers input parity.
- Problem and concrete scenario: With a filter in the hash, switching to Dark drops the filter. Pressing → while the graph has focus jumps to the next arc42 section.
- Evidence: as above.
- Consequence: Deep links and keyboard traversal break in ways the current ACs do not detect.
- Minimal amendment (#140, A12-AC2 expected result, append):
  > Switching appearance and using arrow keys with focus in the graph or relation list neither drops Explorer hash state nor triggers reader section navigation; Esc precedence (dialog → preview → selection) is documented.
- Observable acceptance criterion: Set a filter, switch to dark, press Back: filter, selection and appearance are restored. With graph focus, ← does not change the section.
- Other issues/dependencies to adjust: #139 (hash grammar), only if it owns the route format.
- Same-root-cause candidates: RV36/RV40 (whether the Explorer shares the reader shell decides whether the collision exists at all).

### RV40 — Three-pane layout vs the 384px reader nav; 120-node legibility
- Classification: **Partially confirmed**. Severity: important → **minor**.
- Commits/sections consulted:
  - `shell.mjs:301-307`: `#shell` flex; `aside.nav` 24rem; `main#main` padding 1.4rem 2.2rem.
  - `shell.mjs:364`: collapsed nav 4.25rem.
  - `shell.mjs:440-447`: overlay at ≤900px.
  - `shell.mjs:236`: `box-sizing: border-box`.
  - Epic desktop bullets 1, 5 and 6.
  - #139 deliverable 2 ("Integrate an Explorer entry into existing static reader/folder-site generation").
  - #140 A12-AC5/AC6.
  - Product Explorer `explorer.ts` (zoom is present; 18 occurrences).
- Geometry re-derived from the actual CSS and measured in Chromium (`geom.mjs`, 1,000-doc reader page; nav width is fixed CSS, independent of content):

  | Viewport | Header | Reader nav | `main` content width (minus 2.2rem padding each side) | Canvas = content − 240 − 360 |
  | --- | --- | --- | --- | --- |
  | 1440×900, nav expanded | 53 px | 384 px | 985.6 px (1,056 without padding) | **≈386 px** (456 if the Explorer ignores main padding) |
  | 1440×900, nav collapsed | 53 px | 68 px | 1,301.6 px | ≈702 px (772) |
  | 1440×900, reader nav replaced by the Explorer rail | — | 0 | 1,440 | **840 px** × ≈847 px |
  | 1920×1080, nav expanded | 53 px | 384 px | 1,465.6 px | ≈866 px (936) |

  The first pass's 456 px is the no-padding variant. With the reader's actual `main` padding the canvas is about 386 px.
- Replace or sit inside? The plan does not say:
  - The epic says "Expose Explorer from the existing reader navigation", which describes an entry point.
  - It also asks for "a 240px navigation/filter rail", which reads as the Explorer's own navigation.
  - #139 asks for "hash-based ID routes" and "Integrate an Explorer entry into existing static reader".

  Both readings are reasonable. The 240px rail plausibly *is* the Explorer's navigation, which would mean the reader nav is replaced on that view. That reading is not written down.
- Change vs first pass:
  - The geometric conflict exists only under one of two readings, so the real defect is an unstated layout decision.
  - The legibility claim (73×73 px per node at 120 nodes) is **insufficient evidence**. No layout was prototyped, the reference Product Explorer has zoom, and "initial cap 120 nodes" is a ceiling, not a required default density.
  - The global `applies-to: ["*"]` point is partly covered: the epic already says global applicability is "evaluated at query time without materializing an all-to-all graph", and the neighbourhood is bounded "with explicit hidden counts". Only the relation-list bound is unstated.
- Contradicting evidence sought: whether #140 asks for a reviewed prototype first. It does: Outputs "Reviewed UI states/prototype", and "A task owning a contract/design decision completes that bounded decision first". The prototype review would likely expose a 386 px canvas before implementation, which lowers the severity.
- Problem and concrete scenario: The Explorer is implemented as a reader route that keeps the 384px reader nav. A12-AC5 ("remain visible together") passes with a canvas of about 386 px.
- Evidence: CSS lines above; A12-AC5 checks only "remain visible together".
- Consequence: A usable desktop workspace is not guaranteed by the ACs.
- Minimal amendment (epic desktop bullet 1, or #140 Refined decisions):
  > On the Explorer view the 240px Explorer rail replaces (or collapses) the reader section navigation; at 1440x900 the graph canvas is at least 800px wide. The initial neighbourhood is small and expandable up to the 120/300 cap, with zoom/fit; a global (`*`) applicability renders as one aggregate relation entry with a count and a filtered list.
- Observable acceptance criterion: A12-AC5 records the canvas width at both desktop sizes and asserts the stated minimum. Selecting a global concept shows one aggregate entry, not N rows.
- Other issues/dependencies to adjust: #139 (page/route structure, see RV36).
- Same-root-cause candidates: RV36, RV39.

### RV41 — Neon/contrast gaps: dimmed neighbours and forced-colors
- Classification: **Partially confirmed**. Severity: minor → **minor**.
- Commits/sections consulted:
  - productshape `explorer.ts:600` (`opacity: var(--dim)`); `--dim` is 0.28 (light) and 0.24 (dark) per the appearance table near `:125-152`.
  - `explorer.ts:599` (`.mchip.lit { border-width: 2px 2px 2px 4px }`) and `:545` (lit edges `stroke-width: 2.4` vs `1.3`).
  - No `forced-colors` rule in either repository.
  - Epic bullet 3 (4.5:1 text, 3:1 cues, "glow is never the sole meaning") and bullet 2 ("Neon highlights nodes and labelled/directed edges using shape/text as well as color").
  - #140 deliverable 5 ("high contrast"), A12-AC3.
- Change vs first pass:
  - The **forced-colors** gap is smaller than stated. The reference pattern already changes border width for lit chips and stroke width for lit edges, and both survive forced colors. The epic already requires "shape/text as well as color". Only lit `fbox`/`dot` rely on shadow and border colour. An explicit forced-colors test is still missing.
  - **Dimming is confirmed as a real tension.** Labels at 0.24–0.28 opacity on interactive, non-lit items fall well below 4.5:1. #140 asks to reuse Product Explorer's visual vocabulary *and* to meet 4.5:1, without saying which wins for dimmed labels. A12-AC3 ("Readable contrast/focus") would probably surface this at review.
- Contradicting evidence sought: a WCAG exemption. Inactive components are exempt, but dimmed items here remain clickable, so they are not inactive.
- Problem and concrete scenario: During a hover preview, unrelated node labels become unreadable. During persistent selection that state lasts indefinitely.
- Evidence: `explorer.ts:600` plus the `dim` values.
- Consequence: Possible contrast non-conformance during selection.
- Minimal amendment (#140, Refined decisions, append):
  > Dimming of non-related items applies to transient preview; during persistent selection, interactive labels keep ≥4.5:1 or the same information is available at ≥4.5:1 in the relation list/detail. Under `forced-colors: active`, lit state remains distinguishable by border/stroke width or outline.
- Observable acceptance criterion: Playwright `forcedColors: 'active'` shows a measurable computed border/stroke/outline difference between lit and unlit states. A contrast check passes on labels during persistent selection.
- Other issues/dependencies to adjust: none.
- Same-root-cause candidates: RV42 (reuse of the Product Explorer vocabulary).

### RV42 — Product Explorer reuse undecided
- Classification: **Alternative proposal / pending decision**. Severity: important → **minor**.
- Commits/sections consulted: #140 deliverable 1 ("Reuse the visual vocabulary of Product Explorer without a runtime dependency on ProductShape"); #140 Inputs ("Product Explorer is visual inspiration, never a runtime dependency"); epic protocol ("A task owning a contract/design decision completes that bounded decision first and records the reviewed output"); productshape `explorer.ts` (4,314 lines, Apache-2.0); arcshape `packages/cli/package.json` (Apache-2.0, `dagre-d3-es` 7.0.14 as a runtime dependency).
- Change vs first pass: The plan already frames Product Explorer as *visual* inspiration, which excludes a runtime dependency, and it already requires #140 to record its design decision before implementing. Choosing copy, extraction or rewrite is ordinary implementation design inside #140. It becomes an owner matter only for option (c), a shared package across repositories. Effort impact is real but not a defect.
- Contradicting evidence sought: whether any issue forbids copying (none) and whether licences allow it (both Apache-2.0; NOTICE must be preserved).
- Reason: This is a pending decision, already owned by #140 through the "decision first" rule. Optional clarification for #140: "Record whether Product Explorer code is copied (with attribution), extracted to a neutral shared package, or not reused, and where layout is computed (build time vs browser)."
- Same-root-cause candidates: RV41.

### RV43 — Human comprehension study gates #140; relation to `docs/reader-study.md`
- Classification: **Partially confirmed**. Severity: important → **important**.
- Commits/sections consulted:
  - Epic "Proposed human comprehension protocol for #140/#142".
  - Epic End-to-end acceptance: "Packed install and representative adopter/browser evidence support the release; **human comprehension remains separately assessed**".
  - Epic admission protocol: "no person is assigned".
  - #140 A12-AC7.
  - #142 Refined decisions: "Human comprehension evidence remains distinct…"; A14-AC4: "CI/packaging/publication/human review are separate states".
  - Matrix: #142 and #143 completion inputs include #140.
  - `docs/reader-study.md:1-62`.
  - `docs/product/model/requirements/quality/qr-reader-comprehension.md` (`status: active`; "question set, audience coverage, and pass threshold require product-owner decisions").
- Change vs first pass:
  - "Conflicts with the existing protocol" is **overstated**. `reader-study.md` is itself "proposed until the product owner accepts them" (line 3), and it targets ArcShape's own published site, not F-CORE in the Explorer. They are two proposed protocols for different subjects, and the epic's version is explicitly a draft overlay gated by R9.
  - The first pass did not cite the strongest evidence. The plan **contradicts itself**: the epic says human comprehension is "separately assessed" from release evidence, and #142 keeps human review as a separate state, but A12-AC7 makes six passing participants a closure condition of #140. That closure then gates #142 and #143 through the matrix.
  - The privacy rules point stands: `reader-study.md:12` has no recording, no participant data in an AI service, and audience group only. The epic protocol asks to "Record actual answers/observations/times" without those rules.
- Contradicting evidence sought: an owner statement that the study must block the release. The epic says the opposite ("separately assessed").
- Problem and concrete scenario: #140's UI is complete and its automated evidence passes, but six participants have not been recruited, or one critical confusion requires retesting. #140 stays open, so #142 and #143 cannot close. That blocks the release, which the epic's end-to-end section says should not depend on the study.
- Evidence: A12-AC7 verbatim: "Execute the five-task reader protocol … with three technical and three non-technical participants. Expected: Each reader answers at least four tasks correctly…"; epic "human comprehension remains separately assessed".
- Consequence: The release schedule depends on recruiting people nobody owns. Participant-data handling is unspecified.
- Minimal amendment (#140 A12-AC7, and the epic protocol paragraph):
  > #140 delivers the task script, F-CORE answer key and facilitator notes (reusing the privacy and timing rules of docs/reader-study.md). Execution is a separately reported human-evidence row in #142 (run / not run, results); it does not gate #140 closure. Whether a miss blocks release is a product-owner decision recorded with QR-READER-COMPREHENSION.
- Observable acceptance criterion: #140 can close with automated and design evidence plus the delivered script. #142's report contains a human-evidence row marked run or not run. The protocol text includes no-recording/no-names/no-AI-service rules.
- Other issues/dependencies to adjust: #142 (owns the row), #143 (release claim wording), epic protocol paragraph.
- Same-root-cause candidates: RV47/RV48 (evidence rows that need an owner or environment).

### RV44 — Confluence strips citation markers; Obsidian is a verbatim copy; lifecycle status in exports
- Classification: **Partially confirmed**. Severity: important → **minor**.
- Commits/sections consulted:
  - `confluence.mjs:169-183` (`marked` → `DOMPurify.sanitize`) and `confluence-pages.mjs:365-374` (same).
  - `confluence-pages.mjs:387-389` (frontmatter dropped).
  - `sync.mjs:49, 80, 264-276` (Obsidian copies `.md` from the docs root).
  - #141 deliverables 2 and 4; Refined decisions ("If a target cannot preserve a marker … retain a readable label, source identity/location and review/freshness information through the documented mapping"); A13-AC2, A13-AC5.
- Re-measured (`dp.mjs`, the repository's marked 15.0.12 and DOMPurify 3.4.17): after `marked` both comments are present; after `sanitize` the output is `<p>Uses <a href="../05/if-reserve.md">Reserve API</a> </p>`, with both `arcshape:cite` and `pdac:cite` gone. **Confirmed.**
- Change vs first pass:
  - The marker stripping is a fact about *current code* that #141 already requires changing. A13-AC2 and AC5 would fail against today's Confluence path, so this is pending implementation, not a plan defect.
  - Obsidian is covered by #141's "explicit limitation" language: the marker survives verbatim, and freshness is simply not shown, which is a documentable limitation.
  - The genuinely uncovered part is **artifact lifecycle status** (proposed/superseded/retired) in exports. #141 talks only about *citation* freshness. Confluence drops frontmatter, so a superseded ADR renders like current content.
- Contradicting evidence sought: lifecycle or "superseded" wording in #141 (none; it appears only in #139 and #140 for the Explorer). Obsidian shows frontmatter properties natively, so lifecycle status remains visible there. The gap is Confluence-only.
- Problem and concrete scenario: A superseded ADR is exported to Confluence. Its frontmatter is dropped and the page reads as the current decision.
- Evidence: `confluence-pages.mjs:387-389`; #141 has no lifecycle wording.
- Consequence: Exports can present non-current architecture as current, which runs against the epic's "never stale-as-current" principle.
- Minimal amendment (#141, deliverable 4, append):
  > Exports that drop frontmatter render each typed artifact's ID and lifecycle status (draft/proposed/superseded/retired) visibly; live citation markers are converted to a visible identity/freshness label before HTML sanitisation.
- Observable acceptance criterion: In the mocked Confluence fixture, a superseded ADR page shows "superseded", and current/stale/unavailable citations show the target ID and actual state. The Obsidian copy stays byte-identical and the limitation is documented.
- Other issues/dependencies to adjust: #143 (limitations), #134 (the marker form must be machine-replaceable; already true for an HTML comment).
- Same-root-cause candidates: RV45 (export consumers bypass shared policy).

### RV45 — Obsidian sync would publish `docs/architecture/proposals/`
- Classification: **Partially confirmed**. Severity: important → **minor**.
- Commits/sections consulted:
  - `sync.mjs:49` (docs root `docs/architecture`), `:80` and `:264-276` (`collectMarkdown`, recursive, no exclusions).
  - Epic: "Proposals stay under docs/architecture/proposals and are excluded from current/default publication"; config "exclude … unselected architecture proposals".
  - Epic precedence item 3 (epic guarantees prevail over children).
  - #132 ("Respect configured roots/exclusions"); #141 deliverable 1 (audit every consumer, including Obsidian sync).
- Change vs first pass:
  - The code fact is confirmed, but today no `proposals/` directory exists. The defect appears only once #137 introduces proposals while sync is unchanged.
  - The epic-level exclusion rule already binds every child, and #141 already audits the Obsidian consumer. The gap is only that no AC exercises it.
  - "Reads like real architecture" is overstated: proposal artifacts carry `status: proposed` in frontmatter, and Obsidian displays frontmatter properties.
- Contradicting evidence sought: whether `--include` or Confluence paths are affected. Confluence single-page uses `loadDocs`, which reads only `NN-` directories (first pass, not re-verified). `confluence-pages --include` is an explicit opt-in.
- Problem and concrete scenario: After #137 lands, `arcshape sync obsidian` copies proposal overlays into a team vault, including ones with duplicate IDs.
- Evidence: `sync.mjs:264-276`.
- Consequence: Proposals are published by default, contrary to the epic.
- Minimal amendment (#141, Acceptance, new assertion or extension of A13-AC3):
  > With `docs/architecture/proposals/x.md` and configured exclusions present, Obsidian and Confluence fixture outputs contain nothing from excluded paths; consumers use the #132 source inventory/exclusion policy.
- Observable acceptance criterion: The fixture vault contains no file from `proposals/`.
- Other issues/dependencies to adjust: #132 (exposes the inventory API), #131/#130 F-MIXED (adds a proposals directory).
- Same-root-cause candidates: RV44; RV14 (#132, other cluster).

### RV46 — #141 overlaps #139/#138; start inputs too strict
- Classification: **Alternative proposal / pending decision**. Severity: minor → **none**.
- Commits/sections consulted: #141 A13-AC1/AC4/AC6; #139 A11-AC2; #138 A09-AC6; matrix row A13; epic R10 ("Dependency preparation work may proceed only within its declared design scope").
- Change vs first pass: The three assertions test the same property through different consumers: reader routes (#139), migration planning (#138) and export/legacy rendering (#141). That is defence in depth, not conflicting ownership. On start inputs, R10 already lets preparation work such as the consumer audit proceed within the design scope, and the slice mechanism applies (see RV55). The proposed narrowing is a reasonable simplification but fixes no defect.
- Reason: Optional streamlining. Keep only as an owner option.
- Same-root-cause candidates: RV55.

### RV47 — Reference environment has no owner; performance gates duplicated
- Classification: **Partially confirmed**. Severity: important → **minor**.
- Commits/sections consulted: epic "Reference qualification environment: Linux x86_64, four available logical CPUs, at least 8 GiB RAM and local SSD, Node 22.x"; #132 A03-AC7 ("construction has measured R2 limits"); #133 A04-AC6 ("R2 end-to-end p95 is reported"); #137 A08-AC6 ("meets the R2 bounded latency target"); #140 A12-AC4/AC6; #142 A14-AC5 and "Own the exact F-PERF-S/L protocol"; `ci.yml` (GitHub-hosted runners).
- Change vs first pass:
  - "A machine that nobody provides" is overstated. The specification is concrete hardware, and GitHub-hosted standard `ubuntu-latest` runners for public repositories (this repo publishes Pages and npm, so it is public) provide 4 vCPU, 16 GB RAM and SSD. A qualifying environment is available at no cost.
  - Two points remain unstated: which run is binding, and how runner noise is handled.
  - Not every child AC says "meets". #133 AC6 only requires the p95 to be *reported*.
  - The first pass's hashing micro-measurement (0.38–0.45 s per spawned process at 10k files) was **not re-run** here and belongs to RV12/RV18 (other cluster).
- Contradicting evidence sought: an explicit runner choice in any issue (none).
- Problem and concrete scenario: #137 claims "meets target" from a developer laptop while #142 measures a miss on a CI runner. Which result counts is unclear.
- Evidence: the quoted child ACs and the epic environment paragraph.
- Consequence: Conflicting or unverifiable performance claims.
- Minimal amendment (epic "Performance and context acceptance targets", append):
  > The binding measurement is #142's run on the named reference runner (e.g. GitHub-hosted ubuntu-latest, 4 vCPU, Node 22.x, exact image recorded). Feature ACs run the same harness as a smoke check and report results; a miss is reported to #142 rather than independently declared met or failed.
- Observable acceptance criterion: There is one harness and one named environment. #142 AC5 holds the only binding p95 table, and child ACs link harness output.
- Other issues/dependencies to adjust: #132, #133, #137, #140 AC wording; RV54 (dataset producer, other cluster).
- Same-root-cause candidates: RV54, RV48.

### RV48 — "Required browser matrix" undefined; repository tests Chromium only
- Classification: **Confirmed**. Severity: important → **important** (owner decision).
- Commits/sections consulted: #142 A14-AC4 ("Compare report rows to required platform/browser/provider matrix"); epic fixture table (#142 "Actual supported OS/Node/provider/browser matrix"); epic browser targets ("record browser/build/fixture versions"); `playwright.config.mjs` (`browserName: "chromium"`); `assurance.yml` (`npx playwright install --with-deps chromium`); no Firefox, WebKit or Safari mention anywhere in #129–#143 or #76 (searched).
- Change vs first pass: none in substance. RV37 is now framed so that only Chromium behaviour is measured and other browsers are unknown, which strengthens the need for a declared set.
- Contradicting evidence sought: whether "required" is defined elsewhere. #142 says "Use the actual currently supported platform/runtime CI matrix", which defines platform and runtime but not browsers.
- Problem and concrete scenario: #142 passes on Chromium alone. #143 then has to state browser support for a file:// Explorer meant for non-technical readers, without evidence for Firefox or Safari.
- Evidence: as above.
- Consequence: Release notes either overclaim or omit browser support. The file:// behaviour in other browsers is unknown (RV37).
- Minimal amendment (#142, Refined decisions):
  > The supported browser set for static hosting and for file:// opening is declared by the product owner before qualification (e.g. Chromium and Firefox required, WebKit best-effort); each declared browser has a Playwright project and a report row.
- Observable acceptance criterion: The qualification report lists named browsers and versions per mode (file://, static), each marked passed, failed or blocked.
- Other issues/dependencies to adjust: #139 (file:// claim), #140, #143 (documented support).
- Same-root-cause candidates: RV37, RV47.

### RV49 — Two #142 acceptance items not checkable as written
- Classification: **Partially confirmed**. Severity: minor → **minor**.
- Commits/sections consulted: #142 A14-AC7, Refined decisions bullet 3, A14-AC1; `packages/cli/package.json` (`puppeteer` 25.16.0, whose package has `postinstall: node install.mjs`, a browser download; checked in the local node_modules at the same version).
- Change vs first pass:
  - **Item 1 is refuted.** A14-AC7 says "Replay **the epic coverage matrix**, desktop sizes and complete assistant decision journey", not "replay the conversation". The heading "Conversation coverage" refers to the epic's "Conversation-to-delivery coverage — R2" table, which is in the repository's issue. It is checkable.
  - **Item 2 is confirmed.** "assert it is absent from resolution/runtime and no auto-install/network call occurs" is ambiguous. Read literally, it fails on a clean `npm install` of the packed CLI because puppeteer downloads a browser.
- Contradicting evidence sought: the context of the sentence is ProductShape isolation, which supports the narrower reading. Ambiguity remains.
- Problem and concrete scenario: A qualifier runs a clean install with network monitoring and records a failure caused by puppeteer's browser download.
- Evidence: #142 "…assert it is absent from resolution/runtime and no auto-install/network call occurs."
- Consequence: A false failure, or an ad hoc reinterpretation.
- Minimal amendment (#142, Refined decisions bullet 3):
  > …assert ProductShape is absent from resolution/runtime, no ProductShape installation is attempted, and standalone `arcshape` workflow commands make no network access at runtime (package-manager installation of declared dependencies is out of scope).
- Observable acceptance criterion: The packed journey records zero ProductShape resolution and zero outbound connections during `arcshape` command execution.
- Other issues/dependencies to adjust: none.
- Same-root-cause candidates: none.

### RV50 — #142 packed journey duplicates #143 guide replay
- Classification: **Alternative proposal / pending decision**. Severity: minor → **none**.
- Commits/sections consulted: #142 A14-AC1; #143 A15-AC1/AC5.
- Reason: The two ACs serve different purposes. One qualifies behaviour; the other checks that the documentation is accurate. Running them separately catches drift between the guide and the qualification, which the first pass presented as the risk. Generating #142's journey from the guide's commands is a sensible efficiency option, not a defect fix.
- Same-root-cause candidates: none.

### RV51 — No release-train decision; Changesets could publish a half-delivered epic
- Classification: **Partially confirmed**. Severity: important → **minor** (owner decision).
- Commits/sections consulted (repository facts at `00937e2`):
  - `.changeset/config.json`: `baseBranch: main`, standard changelog, no `ignore`, no pre config.
  - `.changeset/README.md`: "reviewed and merged **when the maintainer wants to publish** the accumulated changes".
  - `publish.yml:28-46`: release-mode is `prerelease` if `.changeset/pre.json` exists.
  - `publish.yml:48-71`: `version-pr` always maintains the PR.
  - `publish.yml:73-80`: `publish-stable` runs only in **stable** mode, on a Version Packages commit, in the protected `npm-publish` environment.
  - `docs/releasing.md:24-26`: "Merging that reviewed commit is the release decision".
  - `docs/releasing.md:59-61`: environment "must have its required human reviewer configured".
  - `docs/releasing.md:41-44`: adopter upgrade steps go in the changeset.
  - `git log`: frequent `chore(release): version packages` commits.
  - #143 deliverable 3, Inputs ("Existing Changesets workflow"), Refined decisions ("Record the semver decision…"); epic ("Release readiness, package publication … remain separate outcomes").
- Change vs first pass:
  1. Publication needs **two deliberate human approvals**: merging the Version Packages PR and approving the protected environment. Accidental publication is not the risk. The real risk is that any *intended* release during the epic window, for example an unrelated bug fix, ships whatever epic changesets have accumulated on `main`.
  2. Option (a) as written is **wrong** for this repository. With `.changeset/pre.json` present, release-mode becomes `prerelease` and **no job publishes**, because there is no prerelease publisher. Pre mode therefore acts as a freeze, not as "adopters can test prereleases". A manual `publish-current-stable` dispatch forces stable mode and runs `changeset publish`. Under pre mode that would probably publish `-next` versions under the pre dist-tag. That is inferred from Changesets behaviour and was not tested.
  3. "No child mentions changesets" is inaccurate. #143 names the "Existing Changesets workflow" as an input. No *implementation* child mentions it.
  4. Changeset presence is a documented policy (`.changeset/README.md`), not CI-enforced (no `changeset status` in the workflows).
- Contradicting evidence sought: an existing freeze or feature-flag convention (none found).
- Problem and concrete scenario: Halfway through the epic, the maintainer releases a patch fix. The Version Packages PR includes the pending epic changesets, so `arcshape upgrade --apply` ships before #138 recovery docs and #142 qualification.
- Evidence: `publish.yml:73-80`; `.changeset/README.md`; #143 deliverable 3.
- Consequence: Unqualified commands reach adopters, or the maintainer cannot release fixes for the duration of the epic.
- Minimal amendment (#143, Refined decisions; and the matrix row A15 start note):
  > Before the first implementation PR merges, record the release-train policy for the epic window: (a) Changesets pre mode as a publication freeze (add a prerelease publish job only if adopter prereleases are wanted), (b) an integration branch, or (c) new commands hidden/experimental until #142 qualifies them. Implementation PRs include a changeset with a user-facing note or state that none is needed.
- Observable acceptance criterion: No stable npm version that exposes an epic command not yet qualified in #142 is published during the epic window. The final changeset carries the adopter upgrade prompt.
- Other issues/dependencies to adjust: every implementation child (changeset line in DoD), #129 matrix note.
- Same-root-cause candidates: RV52.

### RV52 — Upgrade guidance in two places
- Classification: **Already covered**. Severity: minor → **none**.
- Commits/sections consulted: `docs/releasing.md:41-44`; `packages/cli/CHANGELOG.md` 0.3.0 and 0.4.0 entries (each has a copyable prompt plus a link to the canonical guide, for example "See the [bundle guide](…docs/diagrams.md)"); #143 deliverable 3 ("under the repository's current release process").
- Reason: The repository's established pattern is already what the first pass proposed: a short prompt in the changeset plus a link to the canonical guide. #143 binds itself to the "current release process". No amendment is needed. Optionally, A15-AC3 could say "release note links the canonical guide".
- Same-root-cause candidates: RV51.

### RV55 — Dependency plan serialises work where only a contract slice is needed
- Classification: **Partially confirmed**. Severity: important → **minor**.
- Commits/sections consulted:
  - Epic matrix rows A05, A11, A12 and A13.
  - Epic "Admission and completion protocol": "A named prerequisite contract/slice may be accepted at a revision while its producer issue remains open for other work; upstream issue closure is neither required in that case nor sufficient by itself".
  - Every child's "Start inputs" line ("Admission requires the named contract/slice at an accepted revision").
  - R10 ("Dependency preparation work may proceed only within its declared design scope").
  - Delivery order.
- Change vs first pass:
  - The slice mechanism the first pass recommends **already applies to every start input**. Start inputs mean "contract at an accepted revision", not issue completion.
  - #139 genuinely needs #134's citation-state contract, because A11-AC1 checks citation-status parity. That contract is an early slice of #134, not the whole issue.
  - So "none of the riskiest unknowns can start before wave 3" is overstated. Design and prototyping of the Explorer page and layout can start as preparation once the #132 envelope and #139 dataset slice are accepted. No circularity was found, so R5 holds.
  - Residual: the matrix lists issue numbers, not the named slices. That invites waiting for whole issues. The "Delivery order" places the Explorer in step 4 and reinforces the impression.
- Contradicting evidence sought: the critical-path claim (#130 → #132 → #134 → #135 → #136 → #138 → #76 → #142 → #143). It is consistent with the completion inputs. #139 → #140 is likewise a contract dependency.
- Problem and concrete scenario: An implementer reads "Start inputs: #139" on #140 and waits for #139's implementation, while only the dataset schema was needed.
- Evidence: matrix row "A12 #140 | … | #139 | #139"; protocol sentence quoted above.
- Consequence: The highest-risk UI design starts later than necessary.
- Minimal amendment (epic matrix and the affected children's Start inputs lines):
  > Start inputs name the required slice: #139 ← #132 graph envelope, #134 citation-state contract; #140 ← #139 dataset/route contract + #131 F-CORE; #134 ← #132 ID-resolution API. Delivery order step 4 may begin design/prototype work once those slices are accepted.
- Observable acceptance criterion: Each matrix start input names a contract or slice, and R10 admission records that slice's revision.
- Other issues/dependencies to adjust: #134, #139, #140, #141 start-input lines.
- Same-root-cause candidates: RV46, RV54.

### RV56 — "Conflicting referenced IDs" between a VIEW and its diagram cannot be detected
- Classification: **Refuted**. Severity: minor → **none**.
- Commits/sections consulted:
  - Epic desktop bullet 5: "An architecture view records the included artifact IDs and its existing diagram/source link. Impact can therefore identify relevant illustrated views without inferring architecture from diagram geometry. … conflicting referenced IDs or documented topology are review discrepancies, not facts silently imported…".
  - #139: "Do not derive topology from diagram geometry".
  - `docs/architecture/06-runtime-view/diagrams/reader-build.archify.json` (participants `{"id":"maintainer",…}`, local IDs).
- Reason:
  - The epic does not require detecting diagram/ID conflicts. It classifies any such conflict as a human review discrepancy and forbids importing it.
  - The behaviour the first pass proposes, impact listing the VIEW through `includes` for review, is already in the same bullet ("Impact can therefore identify relevant illustrated views"). No AC anywhere requires diagram parsing.
  - The fact that diagrams carry only local IDs is correct but does not create a defect.
  - Optional wording nit: "conflicting referenced IDs" could read "any conflict a reviewer finds between diagram content and VIEW includes".
- Same-root-cause candidates: none.

### RV58 — The plan's own size works against context economy
- Classification: **Alternative proposal / pending decision**. Severity: minor → **none**.
- Commits/sections consulted: all 16 bodies (`SCRATCH/v2/issues/i*.json`). Re-measured with `g.py` and an inline Python script.
- Measurements:
  - Total body bytes: 229,012. Epic: 54,180.
  - 26 sentences longer than 60 characters appear in all 15 children.
  - Boilerplate repeated across children is about 44.7 KB in total, about 3 KB per child.
  - Epic plus one child is 65.8 KB (#139) or 66.2 KB (#140).
- Change vs first pass: The figures are confirmed approximately (the first pass's split of repeated sentences differs slightly). The consequence is smaller than implied. Removing the inherited boilerplate saves about 3 KB of a 66 KB read, about 5%, because the epic is the bulk. The repetition is deliberate: the epic says "Refinement is recorded in issue bodies so readers need not reconstruct decisions". The bounded-context objective governs ArcShape's output to assistants, not the planning issues.
- Reason: An editorial preference with marginal benefit. Keep only as an owner option.
- Same-root-cause candidates: none.

---

## Simplifications reviewed

| First-pass simplification (RV) | Complexity removed | Capability / guarantee sacrificed | Respects owner objectives? | Verdict |
| --- | --- | --- | --- | --- |
| One Explorer in both formats, inline inert data, chunks only if a budget is missed (RV35) | Second capability level; half the browser/format rows; less limitation prose | A11-AC7's byte-level "only needed body resources load" becomes "only needed bodies are parsed/rendered". Single-file size grows with the corpus (about 64 MB at F-PERF-L; DCL about 0.7 s on a fast host, indicative). | Yes. It arguably improves "polished Explorer" reach (default output, emailed file) and keeps offline/no-CDN. | **Keep as option for owner** |
| Separate Explorer page rather than a reader route (RV36(a)) | Avoids restructuring the reader; avoids router and shortcut collisions (RV39); frees the layout (RV40) | Two pages instead of one SPA; cross-page navigation back to narrative | Yes ("expose from reader navigation" is satisfied by a link) | **Keep** (as the recommended default inside #139's design decision) |
| Inline data instead of `<script src>` chunks to keep a hash-only CSP (RV37) | No CSP change; works on file:// in any browser that runs inline scripts | Same as RV35 (byte-level on-demand loading) | Yes | **Keep as option for owner** (tied to RV35) |
| Small default neighbourhood, 120/300 as the expansion ceiling, global applicability as an aggregate (RV40) | Fewer legibility failures | None material. The cap stays as a ceiling. | Yes | **Keep** |
| Human study as a non-gating #142 evidence row, one protocol (RV43) | Removes a recruitment gate from #140/#142/#143 | The release can ship without six-reader evidence unless the owner decides otherwise | Yes, consistent with the epic's "separately assessed" | **Keep** (owner decides whether a miss blocks release) |
| Narrow #141 to external targets; earlier start (RV46) | One owner per legacy-link assertion | Loses defence-in-depth through the export path | Neutral | **Drop** (optional) |
| Child perf ACs as smoke checks, #142 binding (RV47) | Removes duplicated 100-sample runs and conflicting claims | Children cannot declare a target met on their own | Yes | **Keep** |
| #142 journey runs guide commands verbatim; #143 cites it (RV50) | One journey script | Loses an independent documentation-accuracy check | Neutral | **Keep as option for owner** |
| Release train via pre mode, integration branch or flags (RV51) | Avoids shipping unqualified commands | (a) freezes all releases, including fixes; (b) adds merge overhead; (c) adds flag code. Note that (a) does not give adopters prereleases without a new publish job. | Yes | **Keep as option for owner** (with the corrected description of pre mode) |
| Canonical guide plus changeset link (RV52) | — (already the repo pattern) | — | Yes | **Drop** (already covered) |
| Use named slices in the matrix (RV55) | Removes perceived serialisation | None | Yes | **Keep** |
| Diagram content as unverified illustration (RV56) | — (already the epic text) | — | Yes | **Drop** (already stated) |
| Strip inherited boilerplate from children (RV58) | About 3 KB per child | Self-contained child bodies; the epic's stated intent | Neutral | **Drop** (or owner option) |

## Owner decisions

1. **Explorer capability per output format (RV35/RV36/RV37).**
   - (a) Keep the R2 split: full Explorer in folder output, readable fallback in the single file. AC7 stays byte-level. Requires a CSP change for chunks.
   - (b) One Explorer in both outputs with inline inert data, rendered on demand. AC7 is reworded to parse/render-level, and the CSP is unchanged. The cost is single-file size at large scale.
   - (c) As (b), with folder-mode chunks only if the F-PERF-L readiness budget is measured as missed. This defers the CSP change until it is needed.
2. **Explorer placement and layout (RV36/RV40).**
   - (a) A separate Explorer page whose rail replaces the reader nav, giving an 840 px canvas at 1440×900.
   - (b) A reader route with the reader nav auto-collapsed, giving about 700–770 px.
   - (c) A reader route keeping the reader nav, giving about 386–456 px. This needs an explicit acceptance of a narrow canvas.
3. **Supported browsers for file:// and static hosting (RV48/RV37).**
   - (a) Chromium only, documented as such.
   - (b) Chromium plus Firefox required, WebKit best-effort.
   - (c) All three required. This needs WebKit and Safari file:// evidence and more CI time.
4. **Human comprehension study (RV43).**
   - (a) A non-gating evidence row in #142, with the release decision taken separately.
   - (b) It gates the release but not #140 closure.
   - (c) Keep the current gate on #140 and name a facilitator or recruitment owner.

   In every case, adopt the privacy and timing rules of `docs/reader-study.md`.
5. **Release train during the epic window (RV51).**
   - (a) Changesets pre mode as a freeze. Add a prerelease publish job only if adopter prereleases are wanted.
   - (b) A long-lived integration branch.
   - (c) Experimental or hidden flags on new commands until #142 qualifies them.
6. **Binding performance environment (RV47).**
   - (a) A GitHub-hosted ubuntu-latest standard runner (meets the 4 vCPU/≥8 GiB spec; noisy).
   - (b) A named dedicated machine (stable; needs an owner).
   - (c) Both: CI as a smoke check, the dedicated machine binding.
7. **Product Explorer reuse (RV42)**, only if cross-repository sharing is considered.
   - (a) Copy with attribution and accept drift.
   - (b) Extract a neutral shared package (a new dependency, ProductShape-independent).
   - (c) Reimplement using the visual vocabulary only.

## Residual uncertainty

- **Firefox/WebKit file:// behaviour** (`'self'` matching on `file:` pages, `<script src>` to sibling files) is untested because those browsers are not installed and the brief forbids installs. The RV37 and RV48 consequences for those browsers are inference.
- **All timings are indicative.** They come from a 20-CPU host, Chromium headless and synthetic untyped Markdown (no typed metadata, edges or diagrams). HTML parse and JSON.parse are largely single-threaded, so the reference 4-vCPU machine may be slower by an unknown factor. No Explorer exists yet, so nothing measures Explorer readiness.
- **RV40 legibility** at 120 nodes was not prototyped. The geometry is measured, but readability at a given canvas size depends on the layout and zoom design.
- **RV51 pre-mode dispatch behaviour.** Whether a manual `publish-current-stable` dispatch with `.changeset/pre.json` present publishes `-next` versions is inferred from Changesets semantics, not tested. It was not tested because the test requires registry interaction.
- **RV45 Confluence safety** relies on the first pass's reading that `loadDocs` ignores non-`NN-` directories (not re-verified here). `confluence-pages --include` can include any repository path explicitly.
- **RV47 hashing cost** (0.38–0.45 s per spawned process at 10k files) was not re-run in this pass and belongs to the other cluster's RV12/RV18.
- **Public-repository runner specification (RV47):** I relied on GitHub's documented standard-runner sizes for public repositories and did not query the repository's runner configuration.
