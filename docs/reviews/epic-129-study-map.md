---
title: Mapa del estudio del Epic #129 (ArcShape)
status: analysis
date: 2026-12-24
---

# Mapa del estudio del Epic #129

Resumen de todo el trabajo de mejora de ArcShape de la semana del 14 al 19 de diciembre de 2026 y de dónde se quedó. Es análisis, no autoridad aceptada: la intención de producto sigue en `docs/product/` y la arquitectura en `docs/architecture/`.

## Cómo se elaboró y qué límites tiene

Seis agentes haiku redactaron un bloque cada uno (secciones 1 a 6) leyendo repositorio, `gh` y worktrees en modo solo lectura. Después se contrastó cada sección con lo ya verificado y se corrigieron dos afirmaciones sin respaldo. Aun así:

- Los números y citas vienen de los documentos fuente, no se han vuelto a medir.
- La sección 1 declara que parte de su lectura fue por encabezados y extractos, no íntegra.
- No se leyeron los comentarios de las PR ni las conversaciones de esa semana.
- Los documentos fuente son de momentos distintos (15 al 19 dic); el estado actual de las issues es el de la consulta del 24 dic.

## Resumen en diez líneas

1. **El epic:** #129, «artefactos de arquitectura Markdown trazables, upgrades seguros y Architecture Explorer». 18 issues hijas y unas 80 PRs mergeadas (#144 a #180).
2. **Base:** investigación del método (14-15 dic) y planificación R2/R3 (15 dic), ambas en `/srv/workspaces`, ahora commiteadas en local.
3. **Construido y cerrado:** contrato de artefactos (#130), plantillas (#131), grafo e índice (#132), citas (#134), proveedor ProductShape (#135), `validate` (#136), `upgrade` (#138), compatibilidad (#141).
4. **Abierto:** consultas acotadas (#133), impacto (#137), publicación (#139), Explorer (#140), cualificación (#142), adopción (#143), perfiles (#174), vistas formales (#175), navegación C4 (#176), retirada de Archify (#179).
5. **Giro del 18-19 dic:** R6, «Direction B acotada», a partir de la revisión independiente de la PR #181.
6. **Primera entrega acotada:** arc42 sección 05, vista de Componentes UML, seleccionar *Orders* y volver al mismo punto. Cubren #140, #175 y #179.
7. **Pendiente tuyo:** la revisión como propietario (5 pasos en `owner-review.md`, 0 de 6 lectores). Hasta entonces no se amplía nada.
8. **Rendimiento:** el CLI sigue fallando todos los objetivos de latencia.
9. **Retenido:** release, versión y tag; la PR #146 «Version Packages» sigue abierta.
10. **WIP sin cerrar:** PR #182 (con un check de Windows en fallo), cuatro worktrees de Codex con cambios sin commit y dos stashes.

## Índice

1. Investigación previa del método
2. Planificación del epic #129
3. Análisis técnicos de entrega
4. Lo construido
5. Revisiones, análisis y Product Changes
6. Estado abierto y WIP
7. Cómo retomar
8. Dónde está cada cosa

## 1. Investigación previa del método

**Pregunta planteada.** ¿Puede construirse una definición de arquitectura citable, relacionada y contrastable sobre ArcShape, reutilizando las citas de ProductShape/PDaC y conceptos de arc42 y CALM? Tras las rondas adversariales, la pregunta se amplía: ¿conviene estudiar primero un método común antes de decidir qué implementan ArcShape o ProductShape? (`docs/research/architecture-definition-method/README.md`; `adversarial-pdac-integration/README.md`).

**Resumen por documento** (ruta base `docs/research/architecture-definition-method/`)

- `README.md`: propuesta de investigación (14 dic 2026, borrador). Considera viable un método con citas verificables e impacto útil. Propone conservar ProductShape para la intención, arc42 para la organización, C4 para las vistas, e incorporar un núcleo arquitectónico tipado. Acotación del mantenedor (15 dic): priorizar artefactos Markdown granulares con frontmatter; sin tecnología CALM ni ADaC.
- `method-contract.md`: contrato `v0-research`, no implementado. Define autoridad por tipo de conocimiento, identidad `(model-id, local-id)`, tipos de registro, catálogo de relaciones, citas con digest SHA-256 del registro completo, seis dimensiones de resultado y un algoritmo de impacto basado en candidatos directos.
- `representation-comparison.md`: comparación documental. Dictamen: CALM debe ser alternativa de primer orden antes de diseñar un formato propio. No se instaló CALM ni LikeC4 ni se probó ningún adaptador. Incluye una prueba de selección de seis criterios.
- `research-register.md`: procedencia y límites. Fija las bases consultadas (ArcShape `00937e2b…`, CALM schema v1.4, ProductShape `73206cd…`) y lista preguntas abiertas.
- `artifact-templates.md`: plantillas originales de elemento, contrato, regla, ADR con relaciones y escenario de calidad.
- `arc42-artifacts/README.md`, `templates.md`, `worked-example.md`: propuesta vigente. Árbol de artefactos Markdown por sección arc42, con frontmatter, plantillas y relaciones. Adopta conceptos de CALM como convenciones Markdown (p. ej. `part-of`, `owner` en contratos). Toma como punto de partida el ahorro de contexto observado por el mantenedor.
- `worked-example.md`: cadena de trazabilidad de la integración de citas de ArcShape con cinco cambios ilustrativos (A–E).
- `evidence/methods-evidence.md`: 13 fuentes primarias (4+1, Reflexion Models, ATAM, QAW, Views and Beyond, OSLC, PROV, SACM, entre otras). Recomienda empezar por identidad y citas estables, tres plantillas, una ficha de elemento y un reporte de impacto directo.
- `evidence/standards-evidence.md`: ISO/IEC/IEEE 42010:2022, C4, arc42, TOGAF, ArchiMate y Views and Beyond. Concluye que no conviene trasladar un árbol único de producto a arquitectura.
- `evidence/modern-models-evidence.md`: CALM schema v1.4, CLI 1.75.0 y LikeC4 1.61.1. Dictamen: no es defendible recomendar un metamodelo propio sin comparar CALM antes.
- `evidence/productshape-evidence.md`: mecanismo de citas de PDaC y sus límites. Descarta usar ProductShape como modelo canónico de arquitectura. Depender directamente de `@prodshape/core` se considera no recomendable como solución permanente.
- `adversarial-pdac-integration/README.md`: síntesis de las cuatro rondas. Hipótesis que merece continuar: un método común para razonar sobre cambios de producto y arquitectura, con contexto derivado por tarea. No demuestra ahorro de tokens, reducción de errores ni ROI.
- `round-1-research.md`: separa el método PDaC de ProductShape. Extensibilidad conceptual no equivale a conformidad disponible.
- `round-2-evaluation.md`: ocho críticas ordenadas por gravedad. Entre ellas: ausencia de relaciones no equivale a ausencia de impacto; confusión de autoridad y tipo; deduplicación sin autoridad asignada.
- `round-3-proposal.md`: selecciona ensayar A1 (puente documental mínimo) frente a A0 (fuentes actuales bien hechas). A2 queda como hipótesis y A3 no se recomienda para el ensayo.
- `round-4-challenge.md`: retos P0–P2. Retira la idea de «puente documental mínimo» tal como se formuló y reduce el ensayo a una afirmación humana en un ADR.
- `study-protocol.md`, `experiment-design.md`, `ai-sdlc-evidence.md`: protocolo, diseño de evaluación (brazos A0, A1a, A1b; tareas de evaluación y de revisión de cambio) y evidencia sobre contexto para IA.
- `proof/README.md`, `results.json`, `test-output.txt`: prueba conceptual en Node (kernel y ejemplo con datos sintéticos).
- `verification.json`: comprobación documental (29 archivos, 43 enlaces locales, 0 errores). Declara `ai_sdlc_experiment_executed: false`, `calm_mapping_delivered: false` y `tracked_source_changes: false`.

**Conclusiones y recomendaciones**

1. Es viable una definición de arquitectura con unidades identificables y relaciones validables. ISO 42010 y las vistas de SEI dan fundamento previo.
2. Mantener la autoridad de cada afirmación: intención en ProductShape, decisiones en ADRs, estructura en la fuente que gobierne el repositorio, observaciones con su evidencia.
3. Antes de un formato propio, comparar CALM (`representation-comparison.md`). Con la acotación del 15 de diciembre, ArcShape se enfoca en Markdown granular.
4. Ejecutar el ensayo reducido (round 4 y `experiment-design.md`) antes de cualquier fusión, nuevo vocabulario normativo o cambio de fuente canónica.
5. Empezar por identidad, citas locales y un reporte de impacto directo, con cobertura declarada.

**Desacuerdos entre rondas y documentos**

- Coste de A1: la ronda 3 lo presenta como la vía reversible más barata; la ronda 4 advierte que puede convertirse en un metamodelo local más caro que un núcleo común.
- CALM canónico: la ronda 4 señala que contradice el requisito `FR-ARC42-DOCUMENTATION`, que fija Markdown canónico. El README inicial pedía comparar CALM antes de decidir.
- Interoperabilidad: la ronda 3 exigía una prueba de interoperabilidad para A2. La ronda 4 la considera demasiado dura para estudiar un método común.
- Las rondas no son independientes: comparten fuentes y encuadre del coordinador, y los modelos son solicitados, no verificados.

**Qué demostró la prueba conceptual**

`proof/`: 24 de 24 pruebas pasan (Node v22.22.1). El ejemplo sintético cambia un contrato, marca como obsoleta una cita, obtiene cuatro candidatos directos y reporta cobertura incompleta por dos documentos sin clasificar. No hay parser de Markdown ni YAML, ni federación, ni evaluación de calidad arquitectónica.

**Preguntas abiertas**

- Subconjunto mínimo de tipos y relaciones que produce valor medible (`research-register.md`, §5).
- Ruido del digest de registro completo frente a cambios semánticos.
- Publicación de contratos que cruzan repositorios y organizaciones.
- Mappings a código y diagramas con bajo coste.
- Cuándo extraer un núcleo técnico compartido con ProductShape.
- Qué parte del proceso puede automatizarse sin atribuir autoridad de aprobación al agente.
- Umbrales, muestra, presupuesto humano y adjudicación independiente, pendientes de fijar antes de observar resultados.
- Dónde viven las propuestas arquitectónicas, pendiente de decidir con el modelo de producto y la integración SDD existentes.

## 2. Planificación del epic #129

Fuentes: `/srv/workspaces/juangcarmona/arcshape/architecture-artifacts-epic/docs/planning/architecture-artifacts-r3.md` (R3), `.../docs/planning/architecture-artifacts-epic/README.md`, `epic.md`, `a01.md`–`a15.md`, `adversarial-r2.md`, `refinement-review.md`, `verification.md` y `reviews/` (en la misma carpeta `architecture-artifacts-epic/`).

**Resultado y alcance.** Evolucionar ArcShape hacia un flujo de arquitectura trazable sobre su base Markdown/frontmatter: identidades estables, plantillas, relaciones tipadas, contexto acotado, citas con firma de contenido, impacto explicable, un Explorer visual de escritorio y una ruta de actualización segura para adoptantes existentes. ArcShape sigue funcionando sin ProductShape; si existe una definición de producto aceptada, la cita en vez de duplicarla. La planificación es especificación: ninguna funcionalidad está implementada ni verificada.

**Estado.** Revisión R3 (2026-12-15), épica #129 con 15 hijos nativos (`epic.md`). R1–R8 pasan; R9 se cumple sobre la rama aplicada (PR #144); R10 sigue pendiente. El propietario aceptó Q1 y Q2 excluyendo Safari/WebKit. El Product Change `CHG-ARCHITECTURE-ARTIFACTS` tiene 18 adiciones, 12 modificaciones y ninguna eliminación, con 55 artefactos y 0 errores/0 advertencias (ProductShape 0.26.0).

### Paquetes de trabajo (a01–a15)

| Id | Issue | Título | Propósito |
| --- | --- | --- | --- |
| a01 | #130 | Define the versioned architecture artifact and relationship contract | Contrato Markdown/frontmatter: identidad, tipo, metadatos, estados y relaciones |
| a02 | #131 | Ship granular arc42 templates and a complete related example | Plantillas por familia y un ejemplo completo (F-CORE) |
| a03 | #132 | Compile Markdown artifacts into one deterministic architecture graph | Compilador del grafo e índice derivado (`index`, `index --check`) |
| a04 | #133 | Add artifact inspection, metadata discovery and bounded context commands | `artifacts list/show`, `graph`, `context` con presupuesto |
| a05 | #134 | Add architecture citations and versioned content signatures | Citas `arcshape:cite` con firma `sha256-v1` |
| a06 | #135 | Make ProductShape references an optional provider with explicit authority | Proveedor opcional de ProductShape |
| a07 | #136 | Extend arcshape validate for artifact graphs, citations and strict policy | Ampliar `validate`, sin segundo validador |
| a08 | #137 | Add explainable impact and architecture revision comparison | `impact` con rutas explicables y comparación de propuestas |
| a09 | #138 | Add a safe adoption upgrade command and resumable migration plans | `upgrade --dry-run/--apply/--rollback` |
| a10 | #76 | Make ArcShape authoring and upgrade skills standalone and graph-aware | Guía standalone y acotada, sin agent-toolkit |
| a11 | #139 | Build the Architecture Explorer data pipeline and reader navigation | Dataset versionado y navegación desde el lector |
| a12 | #140 | Design the Architecture Explorer tiles, details and neon relationship interactions | Mosaicos, detalle, grafo y accesibilidad |
| a13 | #141 | Preserve Markdown, ADR, diagram and external documentation compatibility | Compatibilidad con ADR, diagramas y exportaciones |
| a14 | #142 | Qualify clean installs, adopter migrations and the complete architecture workflow | Cualificación, rendimiento y evidencia humana |
| a15 | #143 | Publish adoption guidance and prepare a versioned rollout | Guías de adopción y release versionada |

Mapeo a issues confirmado en `epic.md` (tabla de work breakdown) y en `issues.json`.

### Decisiones asentadas (R2/R3)

- Markdown/frontmatter es canónico: un artefacto tipado por fichero. Metadatos obligatorios: id, type, title, summary (máx. 240 code points), arc42-section y status.
- Estados: draft, proposed, current, superseded, retired. Las propuestas quedan fuera de las consultas y publicaciones por defecto.
- Relaciones con formas fijas (part-of, owner, connections, uses-interfaces o steps, deployment, applies-to, decides-for, concerns, affects). `applies-to: ["*"]` se evalúa en consulta sin materializar un grafo completo. Aplicabilidad ausente = desconocida, nunca "no aplica".
- Índice derivado y desechable en `.arcshape/cache/index-v1.json`, ignorado por Git. Sin base de datos, demonio ni embeddings.
- Presupuesto interactivo: 20 resultados y 16 KiB serializados; `--max-bytes` mínimo 1 KiB.
- Citas: `<!-- arcshape:cite id="..." hash="sha256-v1:..." -->`. Hash sobre bytes con CRLF/CR normalizados a LF, BOM conservado, sin trim. No modifica `pdac:cite`.
- Explorer: espacio de escritorio con rail de 240 px, lienzo flexible y detalle de 360 px a 1440×900 y 1920×1080. Grafo inicial de 120 nodos/300 aristas. Carpeta con interacción completa; HTML único con lectura, lista y detalle.
- Objetivos de rendimiento (p. ej. consulta S ≤250 ms p95, L ≤750 ms) son **propuestas no medidas**.
- Q1 (propietario): Chromium y Firefox son obligatorios; Safari/WebKit quedan fuera.
- Q2 (propietario): la estabilidad exige el protocolo de comprensión (3 técnicos + 3 no técnicos, 5 tareas, al menos 4/5 cada uno), salvo revisión explícita de la política.

### Revisiones adversarias y cambios

- **R2 (`adversarial-r2.md`):** revisión individual de 15 issues con 100 aserciones futuras; añadió la clase local `context-definition`, el overlay de propuesta, la caché, el presupuesto de 16 KiB y el upgrade con checkpoints.
- **Segunda pasada (`reviews/claude-second-pass-2026-12-15/second-pass-report.md`):** 58 hallazgos RV01–RV58. Resultado: 5 confirmados, 32 parcialmente confirmados, 2 ya cubiertos, 16 alternativas o decisiones pendientes y 3 refutados. Siguen siendo importantes RV11, RV17, RV27, RV43, RV48 y RV54.
- **Disposición Codex (`reviews/codex-disposition-2026-12-15/`):** propuso C0–C19. Su propuesta de incluir WebKit en la matriz automática queda superada por Q1.
- **R3 incorpora:** metadatos de enrutado determinista (RV11); aplicabilidad desconocida que impide `reviewComplete` (RV17); base esperada para reemplazos y retiradas (RV27); generador de rendimiento en `A14-PERF-SEED` (RV54); matriz de navegadores explícita (RV48); separación entre implementación, cualificación y estudio humano (RV43). Revisa la regla digest de R2 y califica `stat`/ctime como optimización no concluyente.

### Orden de entrega

1. Admitir el registro de #130 y materializar el contrato.
2. En paralelo: #131 (plantillas/F-CORE), `A05-DIGEST-CONTRACT` de #134, `A14-PERF-SEED` y matriz de #142, y borrador de guía de #143.
3. #132 compila el índice. Sus guardas de propuesta usan el digest temprano y sus mediciones, el generador temprano.
4. #133 (consultas), #134 (verificador completo) y #139 (pipeline) con slices revisados. #135 completa la integración opcional sin bloquear lo nativo.
5. #136, #137 y #140 con sus entradas. Después #138, #76 y #141.
6. #142 cualifica el paquete exacto y registra la evidencia humana por separado. #143 completa la reproducción de guías y la elegibilidad de release.

**Límites.** Ninguna aserción de funcionalidad, rendimiento, navegador o estudio humano se ha ejecutado. Hay 115 aserciones futuras sin ejecutar (`architecture-artifacts-epic/README.md`). Antes de cada tarea, R10 exige verificar los slices de entrada.

## 3. Análisis técnicos de entrega (A03, A06, A07, A11-A13, paquete, release)

Base: `/srv/workspaces/juangcarmona/arcshape/architecture-artifacts-epic/docs/delivery/epic-129/`. Son análisis preparatorios; no admiten implementación ni cualificación.

### A03 — diseño de límites y grafo (`a03-design-analysis.md`, 2026-12-15)
- **Pregunta:** qué límites de módulo (resolveScope, discoverSources, compileSnapshot, loadFreshSnapshot, overlay) y qué reglas de inventario, proposals guardados y frescura del caché deben seguir a R3.
- **Hallazgos:** salida JSON canónica, huella por bytes clasificados, sin cuerpos en caché; proposals con guardas `PROPOSAL_BASE_STALE`; solo ciclos de composición y supersesión fallan; cursor de A04 ligado a versión y huella.
- **Decisión:** planning input. No es evidencia de implementación ni de cualificación.

### A03 — rendimiento, diagnóstico (`a03-performance-analysis.md`, 2026-12-15, commit 337f283)
- **Pregunta:** por qué las cifras de rendimiento son altas y qué opciones seguras existen.
- **Hallazgos (L = 10.000 artefactos, 2.000 consumidores, 64.146.362 bytes):** `runArchitectureIndex` 12.307 ms; `loadProjectScope` 1.923 ms; carga cacheada 5.195 ms; caché JSON de 59.388.466 bytes. Defectos: un symlink de configuración escapa la raíz, y un symlink de directorio en bucle no termina (exit 124).
- **Decisión:** corregir primero contención y ciclos. Los objetivos de 250 ms (S) y 750 ms (L) no se cumplen; las mediciones no son controladas.

### A03 — opciones v2 (`a03-performance-options-v2.md`, 2026-12-16)
- **Pregunta:** qué opciones por etapas quedan tras revisar R3.
- **Hallazgos:** `loadProjectScope` en L tardó 14.041 ms con 12.000 entradas; `lstat` aislado sobre 12.000 rutas: 443 ms secuencial, 101 ms en lotes de 32.
- **Decisión:** orden por etapas: (1) corrección de guardas, (2) caché compacta versionada, (3) trabajo de sistema de archivos acotado, (4) ruta portable primero, (5) atajo de sistema de archivos cualificado, opcional y desactivado por defecto.

### A03 — coste de linaje (`a03-lineage-cost-analysis.md`, candidato 6d90842)
- **Pregunta:** dónde se gasta el tiempo de descubrimiento y lectura.
- **Hallazgos:** S un escaneo 906,6 ms; L 7.605,2 ms (descubrimiento 3.085,4 ms; lectura y hash 4.419,2 ms). L: 402.376 `lstat`, 178.159 `realpath`. La carga de caché hace dos escaneos completos.
- **Decisión:** el siguiente experimento será un token de linaje por directorio. No hay objetivo de latencia alcanzado.

### A03 — linaje por descriptores (`a03-descriptor-lineage-research.md`, 2026-12-16)
- **Pregunta:** si anclar directorios por descriptor (solo Linux, `/proc/self/fd`) reduce el coste sin perder garantías.
- **Hallazgos (3 procesos, `taskset -c 0-3`):** prototipo 353,40 ms (mediana) frente a 6.552,42 ms del escaneo portable; mismos bytes en 12.002 archivos; no se comprobó equivalencia semántica.
- **Decisión:** no promover el prototipo. Hace falta plan nativo, respaldo portable y pruebas de carrera que de verdad disparen el hook, más revisión de Sol.

### A03 — esquema de proyecto (`a03-precompiled-project-schema-research.md`, 2026-12-16)
- **Pregunta:** si precompilar el validador de esquema de proyecto reduce el arranque.
- **Hallazgos:** importar y validar por primera vez: mediana 141,42 ms (5 procesos); validador AJV generado: 4,76 ms; código CJS generado de 10.795 bytes.
- **Decisión:** seguimiento acotado; extender el generador con `--check`; no se ha medido el ahorro en la consulta completa.

### A03 — completitud de relaciones (`a03-relationship-completeness-analysis.md`, estado plan-ready-source-pending)
- **Pregunta:** qué relaciones prometidas faltan en el registro.
- **Hallazgos:** `source`/`destination` no tienen inverso; el test de veinte inversos no lo detecta. Un binding CTX válido a `productshape:CAP-RESERVATIONS` desaparece del grafo.
- **Decisión:** refinamiento en la rama `c5f765eb`; falta revisión del plan por Sol y la implementación de Luna.

### A03 — cualificación de marcas temporales (`a03-timestamp-qualification-research.md`, analysis-only)
- **Pregunta:** si un perfil stat/ctime puede sustituir la lectura de bytes.
- **Hallazgos:** ni racy-git ni multigrain de Linux bastan; ext4 en v7.0 puede usar granularidad de 1 s.
- **Decisión:** ningún perfil habilitado. Se usa la lectura de bytes; cualquier perfil necesitará calibración explícita.

### A06 — proveedor PDaC (`a06-provider-analysis.md`, 2026-12-15 y seguimiento 2026-12-16)
- **Pregunta:** cómo integrar `@prodshape/cli` 0.26.0 de forma segura.
- **Hallazgos:** `citations verify` con solo estado stale sale con código 0, así que 0 no implica verificado. Un FIFO en la configuración bloquea (timeout 1.500 ms, `ETIMEDOUT`). Con `maxEnvelopeBytes=4537`, el contexto devuelve 8.966 bytes completos. En macOS aparece `custom-bin-mismatch` por alias canónico. Se corrigió `js/file-system-race` en `0da12d7`.
- **Decisión:** reparaciones encoladas para Luna y revisión posterior de Sol; no están implementadas.

### A07 — observaciones de marcas públicas (`a07-public-provider-marker-observations.md`)
- **Pregunta:** qué reconoce el proveedor público frente a la regla nativa de comentarios HTML.
- **Hallazgos:** 12 citas: 11 actuales y 1 con digest inválido (PRODUCT042). El proveedor reconoce marcas en prosa, bloques de cita, HTML, código; no aplica la regla nativa de solo comentarios vivos.
- **Decisión:** #135 conserva el informe público tal cual; #136 usa el límite compartido de Markdown a HTML, no el grep.

### A07 — política de validación (`a07-validation-policy-analysis.md`)
- **Pregunta:** qué comprueba `validate` en modo compatibilidad y en modo estricto.
- **Propuesta:** flags `--strict`, `--links`, `--citations`; esquema `arcshape/validation-v1`; salida 0 (ok), 1 (hallazgos o fallo de carga), 2 (invocación inválida). Se corrige la etiqueta "verified" de stale.
- **Decisión:** propuesta, no admitida.

### A11-A12 — publicación y explorador (`a11-a12-publication-interface-analysis.md`)
- **Pregunta:** cómo publicar cuerpos y cómo organizar el espacio de trabajo del explorador.
- **Hallazgos:** prueba en Chromium 156.0.8078.47 y Firefox 157.0 (file:// y hosting estático): bootstrap inline con hash y `script-src 'self'` funciona en los cuatro casos. Diseño: rail de 240 px, detalle de 360 px, tope de 120 nodos y 300 aristas, puntos de corte 768x1024 y 360x800. Safari/WebKit queda fuera por decisión del propietario.
- **Decisión:** probar un registro de datos local de script clásico con política `self`. A11 y A12 aún deben cualificar CSP, sanitización y rendimiento.

### A13 — inventario de consumidores (`a13-consumer-inventory.md`, candidato f9a5cff)
- **Pregunta:** qué consumidores ejecutables seleccionan y transforman contenido.
- **Hallazgos:** nueve consumidores (site, validate, confluence, obsidian, etc.). DOMPurify elimina el marcador de cita en Confluence; el enlace legible sobrevive.
- **Decisión:** seguimiento en #139, #136 y #141. No hubo publicación real.

### Paquete (`package-budget-analysis.md`, issue #142)
- **Pregunta:** si el tamaño empaquetado cabe en el límite de test.
- **Hallazgos:** 400 archivos, 4.502.967 bytes sin comprimir y 1.002.416 comprimidos. El test exige menos de 420 archivos y menos de 4.500.000 bytes: falla actualmente. Diferencia con `c987797`: 390.141 bytes en 83 archivos.
- **Decisión:** propuesta de techo de 5 MiB (5.242.880 bytes) para revisión de Sol; el límite de 420 archivos se mantiene.

### Release (`release-isolation.md`, 2026-12-15)
- **Pregunta:** qué puede integrarse en la rama de release.
- **Decisión:** solo publicación estable desde Version Packages o despacho de recuperación protegido; `.changeset/pre.json` suprime la estable. Las ramas de funcionalidad #147, #148 y #149 quedan aisladas. Sin estabilidad hasta el protocolo de seis lectores (Q2).
- **Nota:** el documento dice que #144 "puede fusionarse"; `run.json` registra posteriormente que ya está fusionado (merge `c987797`).

### Ficheros JSON y evidencias
- **`run.json`:** épica 129; CHG-ARCHITECTURE-ARTIFACTS aplicado, PR #144 fusionado (`c987797`); 204 tests; 55 artefactos, 0 errores; 26 documentos, 193 actuales, 0 obsoletos. PR #150: macOS 24 cancelado por capacidad, pendiente de reintento. PR #149: pendiente de refresco.
- **`acceptance-evidence.json`:** revisión R3, 115 aserciones: 20 `passed`, 9 `partial`, 86 `unrun`. Issues 76 y 130-143.
- **`environment-inventory.json`:** Linux 7.0.0-38, 20 CPU visibles, Node v22.22.1; Firefox 157.0 solo con smoke test sin recorrido de producto.
- **`evidence/`:** 46 ficheros en grupos: sondas de escaneo (`anchored-scan-*`, `portable-scan-*`); aceptación de contrato y grafo; sondas sol132/138/141; proveedor; diagnósticos de paquete, coste, arranque y caché; explorador.

## 4. Lo construido

Rango de fechas: PRs fusionados del 2026-12-15 al 2026-12-19; issues cerradas del 2026-12-16 al 2026-12-17. Fuente: `gh issue view` y `gh pr list --state merged` sobre `juangcarmona/arcshape`.

### Issues cerradas del epic #129

- **#130 Contrato versionado de artefactos y relaciones** (cerrada 2026-12-16). Publica el contrato Markdown/frontmatter de artefactos de arquitectura: ID estable, tipo, lifecycle, campos obligatorios y opcionales, transiciones de estado y comportamiento ante versiones no soportadas. Define familias de artefactos, relaciones con cardinalidad y derivación de inversas, y fixtures mínimos de conformidad. No incluye compilador ni Explorer.
- **#131 Plantillas y ejemplo completo** (cerrada 2026-12-16). Una plantilla por familia de artefacto, guía de extracción/fusión y un ejemplo sintético completo (interfaz de reserva, escenario de reintento, concepto de idempotencia, ADR, escenario de calidad, despliegue y riesgo) con vistas estructural, runtime y de despliegue. Los README de sección existentes siguen siendo compatibles.
- **#132 Compilador compartido de grafo** (cerrada 2026-12-17). Descubrimiento, parser y compilador comunes sobre las raíces configuradas. Resuelve IDs independientes de rutas, diagnostica duplicados, metadatos malformados, destinos desconocidos y versiones no soportadas, deriva inversas sin escribirlas y genera JSON determinista. Incluye `index` / `index --check` con frescura por contenido.
- **#134 Citas de arquitectura con firma de contenido** (cerrada 2026-12-16). Define un portador de citas propio de ArcShape (no extiende `pdac:cite`), con firma de contenido publicada y fixtures multiplataforma. Añade `arcshape citations create` y `arcshape citations verify`. Los resultados distinguen current, stale, missing, malformed, unsupported y unavailable. La verificación es de solo lectura y nunca reancla pins.
- **#135 Proveedor opcional de ProductShape** (cerrada 2026-12-16). Define un resolver opcional que vincula motivaciones, resúmenes de requisitos y términos de dominio a artefactos de producto mediante citas PDaC existentes. ProductShape no es prerrequisito y no se copian definiciones de producto. La disponibilidad del proveedor y el estado de revisión se exponen de forma uniforme.
- **#136 Extensión de `arcshape validate`** (cerrada 2026-12-16). Amplía el comando existente, sin segundo validador, con esquema, identidad, relaciones, ciclos, lifecycle, enlaces y citas sobre el compilador compartido. Incluye modo de compatibilidad, política estricta para CI y salida JSON con códigos estables. Nunca edita artefactos.
- **#138 Upgrade de adoptantes** (cerrada 2026-12-17). Añade `arcshape upgrade --dry-run` y la aplicación explícita de un plan (`--apply <plan-file>`), con precondiciones de versión, detección de conflictos e idempotencia. Separa transformaciones deterministas de extracción semántica y preserva identidades, historial de ADR y enlaces.
- **#141 Compatibilidad con Markdown, ADR, diagramas y documentación externa** (cerrada 2026-12-17). Audita los consumidores (reader, diagramas, colección de ADR, sync de Obsidian y export de Confluence) y adapta los que proceden para conservar identidad, relaciones y procedencia de citas. Las exportaciones son opt-in y no escriben en espacios externos reales.
- **#145 Gates de seguridad** (es un PR mergeado el 2026-12-15, no una issue): `fix(security): restore baseline audit, license and SAST gates`, que restaura los gates de auditoría, licencias y SAST necesarios para integrar el epic.

### PRs fusionados #144-#180

| Fecha | PR | Título | Tema |
|---|---|---|---|
| 12-15 | #144 | Accept architecture artifacts product scope and R3 delivery plan | Planificación |
| 12-15 | #145 | fix(security): restore baseline audit, license and SAST gates | Seguridad |
| 12-16 | #147 | feat: define architecture artifact and content digest contracts | Contrato/grafo |
| 12-16 | #151 | Add architecture artifacts and the Architecture Explorer | Explorer |
| 12-16 | #152 | perf(architecture): reuse verified query and index sources | Contrato/grafo |
| 12-17 | #153 | fix(impact): honor metadata filters and preserve review context | Contrato/grafo |
| 12-17 | #154 | fix(graph): count relations once and keep selections visible | Contrato/grafo |
| 12-17 | #155 | perf(architecture): streamline focused review and adoption | Contrato/grafo |
| 12-17 | #156 | perf(reader): streamline snapshots and keep graph targets visible | Explorer |
| 12-17 | #158 | test(cli): qualify standalone and ProductShape packed workflows | Cualificación/CI |
| 12-17 | #159 | test(cli): qualify export scope and unsupported providers | Cualificación/CI |
| 12-17 | #160 | fix(explorer): keep small selected neighborhoods readable | Explorer |
| 12-17 | #161 | fix(explorer): stabilize counts and verify standalone workflows | Explorer |
| 12-17 | #162 | fix(explorer): avoid resetting previews between graph nodes | Explorer |
| 12-17 | #163 | fix(architecture): preserve Windows identities and prepare qualification | Contrato/grafo |
| 12-17 | #164 | test(architecture): automate complete CLI performance qualification | Cualificación/CI |
| 12-17 | #165 | feat(129): review ArcShape through its own architecture | Planificación |
| 12-17 | #166 | fix(explorer): keep maps visible and keyboard previews stable | Explorer |
| 12-17 | #167 | fix(explorer): clarify node titles and compact routes | Explorer |
| 12-18 | #168 | test(architecture): add supplemental query observations | Cualificación/CI |
| 12-18 | #169 | fix(explorer): clarify relationship annotations | Explorer |
| 12-18 | #170 | feat(architecture): add reusable metadata snapshots | Contrato/grafo |
| 12-18 | #171 | feat: improve architecture explorer navigation (#140) | Explorer |
| 12-18 | #172 | fix: preserve architecture publications on output failures (#139) | CLI |
| 12-18 | #173 | feat: add authored architecture view presentations (#140) | Explorer |
| 12-18 | #177 | feat: inspect architecture entities from arc42 diagrams | Explorer |
| 12-18 | #178 | feat(explorer): navigate C4 views with stable inspection | Explorer |
| 12-19 | #180 | feat(reader): connect Documentation, Views and Explorer | Explorer |

Notas sobre la tabla:
- Los temas se asignan según el título del PR. No hay ningún PR cuyo título sea explícitamente de **upgrade** o de **provider**. Varios cuerpos de PR (por ejemplo #151, #152, #153, #158, #159, #161) mencionan upgrade o provider, pero esa cobertura no se ha verificado PR a PR.
- No aparecen en la lista de fusionados los números #146, #148-#150, #157, #174-#176 y #179 dentro del rango consultado.
- Los PRs #139 y #140 se citan en los títulos de #171, #172 y #173 como referencias de issue. Su contenido no forma parte de la tabla.

## 5. Revisiones, análisis y Product Changes

Fuentes: `origin/main`, `docs/delivery/epic-129/` y `docs/product/changes/active/`, salvo la revisión independiente, que vive en la rama `docs/129-direction-b-review`. Todos los documentos son análisis o propuestas; ninguno aprueba diseño, publicación ni release.

### 5.1 Revisión independiente Direction B (`docs/reviews/2026-12-direction-b/README.md`)

- **Propósito:** revisión adversarial de Epic #129 y PR #180. Revisa `feat/179-formal-architecture-browser` en `0ddd0a6` frente a `main` en `92ca26a`. Fecha 2026-12-19. No se ejecutó ArcShape.
- **Hallazgos (19: 3 críticos, 8 altos, 5 medios, 3 bajos):**
  - Críticos (F1–F3): las vistas no muestran relaciones; el modelo está acoplado a arc42; la comprensión no está validada (0/6 lectores).
  - Altos (F4–F11): faltan datos, mensajes y estado arquitectónico; el comportamiento de runtime se duplica y no se dibuja; el Explorer muestra el esquema, no el sistema; la vista Component es menos legible que los diagramas que sustituye; la latencia de consulta es alta; el cliente del lector está fuera de las comprobaciones estáticas; hay cinco pilas de diagramas; el proceso de entrega pesa más que el producto.
  - Medios (F12–F16): coste de autoría por relación; ADR fuera del grafo; tres modos de navegación; falta de agregación; "drift" significa drift documental, no arquitectónico.
  - Bajos (F17–F19): inconsistencia con ProductShape; tipos y estados solapados; etiquetas de tipo que compiten con el nombre.
- **Tres direcciones:** A, arc42 anotado (3 de 9 escenarios); B, modelo con proyecciones por viewpoint (9 de 9, recomendada); C, servicio de conocimiento (9 de 9, migración alta, rompe standalone y offline).
- **Roadmap:** seis fases, cada una cerrada por un gate verificable por un lector o un benchmark. Primero medir, después corregir el modelo y luego reconstruir la superficie.
- **Números clave:** 27 PR y tres refinamientos en cuatro días; `docs/delivery` tiene 69 MB en 1.028 ficheros (61 MB previos a la rama); 22.537 líneas de entrega frente a 2.733 de producto; CLI a 1.000 artefactos: 737 ms p95 frente a 250 ms; a 10.000: 5.480 ms frente a 750 ms; Archify vendorizado: 66 ficheros, 42.587 líneas.
- **Estado:** análisis, no autoridad aceptada.

### 5.2 Documentos de Epic #129

- **architecture-browser-design-review.md.** Propósito: diseño del navegador con vistas formales. Separa seis responsabilidades (semántica, proyección, notación, layout, render, interacción). Prototipo: 6 componentes, 1 interfaz, 2 usos. ELK.js 0.9.3 evaluado, ya presente como dependencia transitiva; bundle de 1.606.238 bytes. Pruebas focalizadas 10/10. Abiertos: fallback de imágenes legacy y marcadores del README raíz. Estado: superado en parte por la implementación; aceptación humana pendiente.
- **architecture-description-and-navigation-review.md.** Propósito: una descripción, tres formas de navegar (Documentación, Vistas, Explorer). Base de inspección `94af70e`. Hay un límite de esquema: `c4-level` fuerza perspectiva estática. Propone distinguir tres estados (diseñado, observado, objetivo) para un contrato posterior. Estado: análisis.
- **usability-adversarial-review.md.** Propósito: revisión adversarial del primer vertical Component. Resultados en 1440 px: inspector de 521 px y tiras de herramientas de 67 px y 47 px; 14 hallazgos con disposición. Con 30 miembros el texto baja a unos 10 px a 1600×1000. Estado: revisión del vertical, no aprobación; refinamiento abierto en #140.
- **adversarial-ael-review.md.** Propósito: comparación con AEL (workspace público, revisión c230c43). Mapa de componente seleccionado: 351 px de alto (39 % del viewport) frente a 824 px en AEL. Ocho hallazgos UI01–UI08 con dueños (#139, #140, #142, #174, #175, #176). Estado: correcciones propuestas. El cliente de Archify se retira según #179.
- **qualification-accounting.md.** Propósito: contabilizar 19 filas requeridas de calificación, más Safari y macOS excluidos. Base `930e9b6`, observado 2026-12-18. Por decisión del owner de 2026-12-17, RT-M22 y RT-M24 no aplican. Números: 21 PR de implementación fusionadas; 8 de 15 hijos cerrados; lectores reales 0/6; stable eligibility `false`. Estado: `incomplete-qualification`.
- **owner-review.md.** Propósito: revisión de ArcShape con ArcShape, en dos perspectivas del owner. Fuente `34baa48` / PR #180. Los cinco pasos del owner y la traza técnica no se han ejecutado. Feedback del 2026-12-17: "Me gusta… No podemos darlo por terminado". Seguimiento del 2026-12-18: tiles numéricos poco claros, espacio vacío y acciones difíciles de descubrir. Estado: `review-incomplete`.
- **candidate-progress.md.** Propósito: estado de entrega de la arquitectura. Estado parcial, observado 2026-12-18. PR #177 fusionada en `8292879`. Candidato C4 `db16e1c` pasa 10 journeys por navegador y conserva 60 activos legacy. Aceptación funcional: #132 8/8, #133 8/9, #137 6/7, #76 7/8, #139 7/8, #140 6/8, #141 6/7, #142 1/8, #143 6/7. Índice p95: S 1,76 s y L 10,46 s, frente a 3 s y 15 s. La CLI completa falló en los 12 objetivos. PR #146 retenida.
- **bounded-direction-b.md.** Propósito: alcance acotado del owner para un journey de lectura por secciones. Primer vertical: Orders en la sección 05 de la tienda de ejemplo. Orden: ahora #140, #175 y #179; después #139; antes de expandir, #142; tras la revisión del owner, #174 y #176; en paralelo #133 y #137; retenida #143. Estado: autorizado. Sin versión, tag ni release.
- **arc42-view-guide.md.** Propósito: mapeo aprobado por el owner (2026-12-18) de las 12 secciones de arc42 a niveles C4 y notación UML. El primer entregable es la sección 05 con una proyección UML Component. Archify debe retirarse (#179). Sin paquete ni release.
- **release-isolation.md.** Propósito: aislamiento de la release del Epic #129 (decisión 2026-12-15, reafirmada el 2026-12-16). Los componentes completos y revisados pueden fusionarse a `main`; las superficies incompletas quedan aisladas. No se fusionan Version Packages antes de la calificación stable.
- **adoption-rollout-143.md.** Propósito: evidencia de la guía de adopción (#143). Fuente `fbdd682`; paquete `@arcshape/cli@0.4.0`, SHA-256 `467fa45f…`, 406 entradas. Smoke test del paquete: 1 aprobado en 83,74 s. No se ejecutaron latencias S/L ni los seis lectores. Stable eligibility: `false`.

### 5.3 Product Changes activos

- **CHG-ARCHIFY-RETIREMENT** (`docs/product/changes/active/chg-archify-retirement/change.md`). Estado `proposed`, base `92ca26a`. Modifica siete requisitos (FR-INTERACTIVE-DIAGRAMS, FR-ARCHITECTURE-EXPLORER, FR-READER-VIEW, FR-ASSISTED-WORKFLOWS, FR-CLI-COMMANDS, UC-CREATE-ARCHITECTURE-DIAGRAMS, FR-C4-DIAGRAM-WORKFLOWS). Propone un navegador de conocimiento arquitectónico y retirar Archify. No aprueba diseño ni declara aceptado el piloto.
- **CHG-OWNER-ARCHITECTURE-REVIEW** (`docs/product/changes/active/chg-owner-architecture-review/change.md`). Estado `draft`, base `fd4559d`. Modifica QR-READER-COMPREHENSION: sustituye la puerta de seis lectores por dos recorridos guiados por el owner, uno no técnico y otro técnico. Limita explícitamente la evidencia a una sola persona.

### 5.4 Observaciones

- Los documentos no son del mismo instante: qualification-accounting está observado el 2026-12-18 en `930e9b6`, y candidate-progress registra #142 en 1/8 tras PR #155. El checkpoint público de #142 solo completa el reporte de AC4, según qualification-accounting.
- Ninguna cifra de este apartado ha sido medida de nuevo. Todas proceden de los documentos indicados, con su revisión.

## 6. Estado abierto y WIP

Fuentes: `gh issue view` y `gh pr view` (consulta del 2026-12-24), `git stash list`, `git worktree list` y `git status` de solo lectura en los worktrees indicados. No se ha modificado nada.

### 6.1 Issues abiertos de la épica #129

| Issue | Título | Criterios marcados `[x]/[ ]` en el cuerpo | Último estado declarado |
|---|---|---|---|
| #133 | Add artifact inspection, metadata discovery and bounded context commands | 15/19 | "8/9 functional criteria" (checkpoint 2026-12-16). A04-AC6 (decisión y velocidad S/L) abierto. Ajuste posterior de PR #182: "authored-view queries" implementado y revisado, S/L pendiente. |
| #137 | Add explainable impact and architecture revision comparison | 13/17 | "6/7 functional criteria". A08-AC6 (completitud acotada, latencia F-PERF-L) abierto; la prueba S mide latencias fuera de objetivo. |
| #139 | Build the Architecture Explorer data pipeline and reader navigation | 16/18 | Entregas de publicación y C4 mergeadas (PR #173, #178). Abiertos: A11-R4-AC2 (rutas excluidas/fallback) y la latencia de calificación. |
| #140 | Design the Architecture Explorer tiles, details and neon relationship interactions | 14/22 | Run de navegador citado en el cuerpo (50164863328, marcado como histórico): **R3 FALLIDO, 27/48 métricas PASS, 21 de latencia FAIL**; el cuerpo indica que las latencias CLI siguen abiertas. Abiertos: AC4 y AC6 (tiempos S/L), leyendas y clutter de mapa denso, criterios de la sección 3.x. |
| #142 | Qualify clean installs, adopter migrations and the complete architecture workflow | 11/18 | "AC4 complete; 2/8 → 4/8" en checkpoints posteriores (PR #161 mergeado). Matriz de calificación con filas `blocked` (WEB-*, PERF-REF, PKG-STANDALONE, PS-*). Excluido macOS de CI por decisión del propietario. |
| #143 | Publish adoption guidance and prepare a versioned rollout | 13/17 | "6/7 criteria supported" (2026-12-17). AC7 abierto: replay de la guía sobre el candidato empaquetado y elegibilidad de release. Lectores 0/6. |
| #174 | Define entity profiles and canonical view/notation contracts | 8/13 | A16-AC1 a AC5 pendientes en la lista de aceptación; el resto del trabajo (R5) se describe como "contrato revisado y vertical integrada en #177/#178". |
| #175 | Bind formal architecture views to canonical knowledge | 7/14 | A17-AC1 a AC6 sin marcar. Bindings de sección 05 (CLI) integrados vía #177; el checkpoint de capturas de Chromium/Firefox sigue pendiente. |
| #176 | Navigate declared C4 refinements and related architecture views | 7/12 | A18-AC1 a AC4 con "evidencia candidata" según el checkpoint 2026-12-18; A18-AC5 (teclado/táctil, capturas de dos tamaños, recorrido del propietario) sin cerrar. |
| #179 | Retire Archify through a formal architecture knowledge browser | 2/7 | Primera vertical (Componente UML) integrada según la última sección R6; la retirada completa, la migración de los 15 bundles y la eliminación de activos quedan `[ ]`. Propuesta CHG-ARCHIFY-RETIREMENT sigue como `proposed`. |

Notas de consistencia dentro de los cuerpos:
- #179 contiene una sección anterior que dice "PR #180 ready for review, not merged" y otra más reciente (R6) que dice "PR #180 merged"; el repositorio de worktree de `133-view-context` (`docs/delivery/epic-129/reviews/2026-12-19-claude-handoff/README.md`) también indica #180 fusionado (merge `9b2f0cf`). Se toma como válido el estado más reciente.
- Ningún issue declara versión, tag o release.

### 6.2 Pull requests

- **#146 (Version Packages, rama `changeset-release/main`)**: PR abierta por la acción de Changesets. Propone `@arcshape/cli@0.5.0` con cambios menores (contratos de artefactos, consultas acotadas, Explorer, navegación de vistas C4, plantillas, validación de citas, adaptador ProductShape) y parches. No tiene checks en `statusCheckRollup`. Es `MERGEABLE`. No publicar sin decisión de release.
- **#181 (docs: add independent Direction B review, #129)**: importa 24 archivos bajo `docs/reviews/2026-12-direction-b/` (revisión independiente, ocho mockups y figuras). Solo documentación. Revisión sobre 0ddd0a6; #180 se fusionó después (9b2f0cf), así que parte de los hallazgos puede estar superada. Todos los checks en SUCCESS. Pendiente: reconciliar hallazgos antes de crear alcance de implementación.
- **#182 (feat(context): query architecture inside an authored view, refs #129, #133, #175)**: añade `graph/context --view`. Checks en SUCCESS salvo **`Quality / windows-latest / Node 22` en FAILURE** (cuerpo: "fresh hosted CI is pending"; los fixtures de Windows usan la tolerancia de 20 s). Riesgos declarados: cobertura por vista no es impacto completo; S/L sin calificar.

### 6.3 WIP en worktrees (sin commit)

1. **`/home/juan/.codex/worktrees/arcshape-140-path-near-captions/arcshape`** (rama `codex/140-path-near-captions`, HEAD 93e8c9a). Cambios sin commit en 6 archivos (+278/−54): `openspec/changes/desktop-architecture-explorer/{design,tasks}.md` y `specs/architecture-explorer/spec.md`; `packages/cli/src/arc42-site/shell.mjs` (+138); `packages/cli/src/templates/architecture/families/architecture-view.md`; `tests/architecture-publication.test.mjs` (177 líneas). Implementa la tarea **3.9 nueva**: colocar leyendas de relación en puntos de camino libres de colisiones en mapas compactos, distinguir el localizador de leyenda de las aristas semánticas y añadir guía de autoría de vistas. Carpeta `node_modules` sin seguimiento.

2. **`/home/juan/.codex/worktrees/arcshape-142-browser-measurement/arcshape`** (rama `perf/142-browser-measurement`, HEAD 6cff2e0). Sin cambios en archivos seguidos. Archivo sin seguimiento `scripts/measure-architecture-publication-interactions.mjs`. Qué mide: tiempos de interacción en navegador (Chromium y Firefox, Playwright) sobre la publicación del Explorer en dos modos: carpeta/snapshot por archivo local y estático con ruta base no raíz (`/preview/docs/`). Viewports 1440x900 (archivo) y 1920x1080 (estático). Por cada interacción soportada: 5 calentamientos y 100 muestras brutas. Interacciones: hover y foco sobre nodo del grafo (límites de 120 nodos / 300 aristas), selección de detalle con carga de cuerpo, y detalle de artefacto estático. Mide `performance.now()` desde el evento de entrada hasta el siguiente frame de animación. No atestigua el origen de las salidas ni califica el candidato. Carpeta `node_modules` sin seguimiento.

3. **`/home/juan/.codex/worktrees/arcshape-140-strict-requirement-length`** (rama `docs/140-strict-requirement-length`, HEAD a6107d4). Cambio sin commit de 8 líneas en `openspec/specs/interactive-architecture-diagrams/spec.md` (8 inserciones y 8 borrados), que parece ser un ajuste de redacción de requisitos. No se ha revisado el contenido exacto.

4. **`/home/juan/.codex/worktrees/arcshape-139-a11-current-map`** (rama `docs/139-a11-current-map`, HEAD d0594a7). Sin cambios seguidos. Directorio sin seguimiento `d059-mermaid-payload/` (53 MB). Es otro worktree de Git (su `.git` apunta a `.git/worktrees/d059-mermaid-payload`) con HEAD `ebb8dcd` ("test(package): decode published Mermaid unit payload") y estado limpio. Es trabajo separado sobre payload Mermaid, no un diff pendiente.

5. **`/home/juan/.codex/worktrees/arcshape-133-view-context/arcshape`** (rama `feat/133-authored-view-context`, HEAD b256ed9). Sin diffs seguidos. Sin seguimiento: `docs/delivery/epic-129/reviews/` con un paquete de revisión adversarial para Claude fijado a `review-head 153f114b` (`README.md`, `PROMPT.md`, parches, evidencia, imágenes). Es el documento de entrega para la revisión de #180 y #182. Mismo `node_modules`.

### 6.4 Stashes del repositorio principal

- **`stash@{0}`** (`On feat/133-bounded-context-queries: query-wip-before-profile`, commit 36c6d71, 2026-12-15). Cinco archivos, +151/−3: `openspec/changes/bounded-architecture-context/input-admission.md`, `packages/cli/README.md`, `packages/cli/package.json` (+1), `packages/cli/src/bin/arcshape.mjs` (+27) y `tests/package-smoke.test.mjs` (+110). Contiene admisiones de la consulta de #133 (input-admission), el comando de consulta del paquete de CLI y pruebas de humo del paquete instalado. Previo al perfilado del trabajo de #133.
- **`stash@{1}`** (`On ci/15-risk-based-assurance: arcshape reader design issue 65`, commit 61cfa97, 2026-10-18). Dos archivos, +136/−85: `tools/arc42-site/shell.mjs` (219 líneas tocadas) y `tools/arc42-site/capture-evidence.mjs` (2). Trabajo antiguo sobre el lector arc42 (issue 65), anterior a la épica actual.

### Próximos pasos propuestos

- Resolver el fallo de `Quality / windows-latest / Node 22` de PR #182 antes de integrarla; revisar también la tolerancia de 20 s en los fixtures de Windows.
- Decidir si se mergea PR #181 tras reconciliar sus hallazgos con #180 ya fusionado.
- Decidir sobre el release de PR #146 (Version Packages) sin tag ni publicación hasta una decisión explícita del propietario.
- Para #140: resolver las 21 métricas de latencia fallidas del run 50164863328 y repetir la calificación S/L; cerrar AC4 y AC6.
- Para #133 y #137: completar la calificación S/L (A04-AC6 y A08-AC6) antes de cerrar.
- Para #142: sustituir las filas `blocked` de la matriz de calificación por evidencia real del paquete candidato.
- Revisar y commitear el WIP de `codex/140-path-near-captions` (tarea 3.9) y decidir si el script `measure-architecture-publication-interactions.mjs` de `perf/142-browser-measurement` entra como herramienta de medición.
- Revisar `docs/delivery/epic-129/reviews/2026-12-19-claude-handoff/` contra el código fijado en 153f114b antes de emitir veredicto sobre #182.
- Evaluar si los stashes `stash@{0}` (cambios de #133 previos al perfilado) siguen siendo útiles o deben reaplicarse sobre #182.
- Completar A18-AC5 y A17-AC6 (capturas de Chromium/Firefox a 1440x900 y 1920x1080) para #175 y #176; y la migración de los 15 bundles para #179.

## 7. Cómo retomar

Orden sugerido, de menos a más decisión tuya:

1. **Poner a salvo lo que solo existe en local.** Los commits `8becd07` (rama `research/architecture-methodology`) y `feae10c` (rama `docs/129-refine-architecture-artifacts`) no están en el remoto. Falta decidir si se hace push.
2. **Cerrar o descartar el WIP suelto** de la sección 6.3 y 6.4, y arreglar el check de Windows de la PR #182.
3. **Hacer la revisión como propietario** (`owner-review.md`, 5 pasos). Es lo que desbloquea #174 y #176, y lo que mantiene abiertas #140, #142 y #143.
4. **Decidir qué hacer con la PR #181** (revisión Direction B): mergearla como análisis o reconciliarla antes con #180.
5. **Decidir si se atacan las deudas de rendimiento** (#133, #137, #140, #142) antes de seguir con presentación. La propia revisión independiente recomienda medir primero.
6. **Mantener retenido el release** hasta que lo pidas.

## 8. Dónde está cada cosa

| Qué | Dónde |
| --- | --- |
| Investigación del método | `/srv/workspaces/juangcarmona/arcshape/architecture-method-research/docs/research/architecture-definition-method/` (rama `research/architecture-methodology`, commit `8becd07`) |
| Planificación del epic | `/srv/workspaces/juangcarmona/arcshape/architecture-artifacts-epic/docs/planning/` (rama `docs/129-refine-architecture-artifacts`, commit `feae10c`) |
| Análisis A03 y de entrega | `/srv/workspaces/juangcarmona/arcshape/architecture-artifacts-epic/docs/delivery/epic-129/` (mismo commit) |
| Revisiones y entrega ya en main | `docs/delivery/epic-129/` en `origin/main` |
| Revisión independiente Direction B | PR #181, rama `docs/129-direction-b-review`, `docs/reviews/2026-12-direction-b/README.md` |
| Entrega acotada R6 | `docs/delivery/epic-129/bounded-direction-b.md` y la sección R6 de la issue #129 |
| Product Changes | `docs/product/changes/active/chg-archify-retirement`, `chg-owner-architecture-review` |
| WIP de Codex | `/home/juan/.codex/worktrees/` (unos 285 worktrees) |
| Stashes | `stash@{0}` y `stash@{1}` en `/srv/repos/juangcarmona/arcshape` |
