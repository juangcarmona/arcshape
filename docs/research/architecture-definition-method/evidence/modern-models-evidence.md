# CALM y LikeC4: comparación moderna que cambia la recomendación

Consulta: 14 de diciembre de 2026. Fuentes primarias: schemas y documentación de FINOS, API/repositorios oficiales y documentación de LikeC4. No se instaló software, ejecutaron skills externos ni modificaron repositorios. Se descargaron únicamente archivos de referencia a este directorio temporal.

## Dictamen

**No es defendible recomendar ya un nuevo metamodelo estructural propio sin comparar primero FINOS CALM.** CALM cubre una parte sustancial de los elementos que la propuesta necesitaba: identidad local de nodos y relaciones, interfaces, composición separada de despliegue, flujos sobre relaciones identificadas, controles, extensiones mediante schemas, evidencia externa y evolución temporal. LikeC4 demuestra además que vistas proyectadas, tipos configurables y overlays de cambios ya tienen implementaciones actuales.

La contribución específica que todavía parece justificar trabajo propio es el contrato metodológico que une la intención ProductShape, documentación canónica Markdown/arc42, citas de consumidores con digest, decisiones/revisión semántica y cobertura de impacto. Es una conclusión de encaje sobre lo consultado; no una prueba exhaustiva de ausencia de esas capacidades en todo el ecosistema.

Recomendación revisada: **pilotar primero un adaptador CALM desde la autoridad documental vigente y reutilizar el esquema donde encaje; diferir el dictamen sobre motor/almacén propio hasta medir las pérdidas y la complejidad real.** CALM no obliga a convertir su JSON en fuente canónica: puede ser una proyección generada y validada.

## Versiones, procedencia y licencia verificadas

- Schema: tag **v1.4**, SHA **100187620ff1c874d865f75b5a0422b70ddf69a4** en `finos/calm-schema`, commit de publicación del 12 de diciembre de 2026. El repositorio indica Apache-2.0 y cada schema declara su `$id` bajo `/release/1.4/meta/`. [Tag](https://github.com/finos/calm-schema/tree/v1.4), [commit](https://github.com/finos/calm-schema/commit/100187620ff1c874d865f75b5a0422b70ddf69a4), [licencia](https://github.com/finos/calm-schema/blob/v1.4/LICENSE).
- Tooling: **CLI v1.75.0**, publicado el 14 de diciembre de 2026 a las 08:13:58 UTC; la release anuncia migración de herramientas al schema 1.4 y exige Node.js 22.18 o posterior. [Release oficial](https://github.com/finos/architecture-as-code/releases/tag/cli-v1.75.0).
- Schema y CLI tienen versiones independientes. La página GitHub Releases de `calm-schema` aparece vacía: no significa que no haya versiones, porque se publican mediante tags/npm y URLs de schemas. El README fijado a v1.4 explica esta separación. [README](https://github.com/finos/calm-schema/blob/v1.4/README.md).
- LikeC4: **v1.61.1**, publicado el 23 de noviembre de 2026; licencia MIT en el repositorio oficial. [Release](https://github.com/likec4/likec4/releases/tag/v1.61.1), [licencia](https://github.com/likec4/likec4/blob/v1.61.1/LICENSE).

**Precaución de versión concreta:** bastantes páginas de CALM todavía usan ejemplos 1.3. Para el adaptador hay que fijar schema, CLI y standards por separado. Un ejemplo antiguo con `protocol` directo en una relación sigue pudiendo pasar por propiedades adicionales, pero 1.4 ya no lo define ni exige que las herramientas lo interpreten: ahora se describe mediante interfaces. El changelog también advierte que las comprobaciones completas del árbol de timeline 1.4 aún no están realizadas por el tooling. No confundir novedad del schema con soporte completo de cada invariancia en el CLI. [Changelog v1.4](https://github.com/finos/calm-schema/blob/v1.4/CHANGELOG.md).

## Qué expresa el core CALM, inspección del schema v1.4

Fuentes exactas: [core.json](https://github.com/finos/calm-schema/blob/v1.4/schema/core.json), [interface.json](https://github.com/finos/calm-schema/blob/v1.4/schema/interface.json), [flow.json](https://github.com/finos/calm-schema/blob/v1.4/schema/flow.json), [control.json](https://github.com/finos/calm-schema/blob/v1.4/schema/control.json).

El core contiene colecciones de nodos, relaciones, flujos, controles, metadatos y enlaces ADR. Los nodos exigen `unique-id`, `node-type`, nombre y descripción. Los tipos de nodo permiten strings propios; no hay que reutilizar `service` engañosamente para modelar un módulo. Las relaciones también exigen ID, y su forma distingue:

| Tipo CALM | Forma del schema | Lectura correcta para el mapeo |
| --- | --- | --- |
| `composed-of` | `container` y lista `nodes` | Descomposición; una relación puede contener varios hijos |
| `deployed-in` | `container` y lista `nodes` | Asignación a despliegue, distinta de composición |
| `connects` | `source` y `destination` de tipo node-interface | Conexión entre nodos; puede precisar interfaces |
| `interacts` | `actor` y lista `nodes` | Participación de actor; no una llamada genérica intercambiable con `connects` |
| `options` | Alternativas de nodos, relaciones y controles | Decisión de configuración/patrón; no equivale por sí sola a un ADR aceptado |

Las interfaces admiten configuración extensible y referencia a definición externa. Una conexión identifica el nodo y, opcionalmente, sus interfaces. **Contrato conceptual y endpoint no son necesariamente uno a uno:** un contrato compartido con dos proveedores exige un mapping explícito, no copiarlo silenciosamente dentro de cada endpoint.

El schema estructural no demuestra por sí solo todos los invariantes semánticos: identidad única entre colecciones, resolución de cada referencia, aciclicidad o cumplimiento en ejecución requieren reglas adicionales. Esto también vale para un metamodelo propio.

## Flujos, controles y extensiones ya existentes

### Flows

Los flujos tienen identidad, nombre, descripción y transiciones que remiten a IDs de relaciones existentes; añaden orden, dirección y descripción funcional. Admiten un vínculo de requisito y controles. Pueden expresarse embebidos o en documento separado con referencia a su arquitectura. Es un antecedente operativo directo para escenarios sobre una estructura compartida; no hay razón para inventar otro formato estructural equivalente antes de probarlo. Un flujo no sustituye un escenario de calidad con entorno, medida y supuestos. [Documentación de flows](https://calm.finos.org/core-concepts/flows/).

### Controls y Standards

Los controles enlazan schema de requisito y configuración, en línea o por URL, y pueden aplicarse a varios niveles. Configuración conforme a un schema y prueba satisfactoria de la propiedad en producción siguen siendo afirmaciones distintas. [Controls](https://calm.finos.org/core-concepts/controls/).

Standards permite schemas JSON Schema 2020-12 que componen los componentes CALM y añaden propiedades/restricciones organizativas. Es una vía existente para responsable, referencias ProductShape, estado de registro, límites de cobertura o clasificación, siempre que se definan semántica y consumidor. Introducir un campo con Standard no hace que toda herramienta CALM lo interprete. [Standards](https://calm.finos.org/core-concepts/standards/).

### Decorators y resultados de evaluación

Los decorators añaden información separada al modelo. Identifican target por ruta/URL y elementos por `unique-id`; tienen tipo y payload ampliable. La versión 1.4 permite omitir `applies-to` para el target completo y añade targets de flujo. Para un perfil ArcShape que prohíbe alcance global implícito habría que endurecer esa opción mediante un Standard. [Decorators](https://calm.finos.org/core-concepts/decorators/).

**No diseñar contra `evidence.json` como formato futuro:** en 1.4 está marcado deprecado y se anuncia su eliminación en 2.0. El sustituto recomendado es el Standard de evaluación de controles. [Schema deprecado](https://github.com/finos/calm-schema/blob/v1.4/schema/evidence.json).

El Standard `control-evaluation` ya identifica arquitectura versionada, elementos en alcance, control/requisito, resultado y fecha. Permite cambio/commit, hash de diff, motor y política, identidades, y localizador/hash del informe. Sus estados son `met`, `not-met` y `not-applicable`; **`not-met` incluye tanto fallo como imposibilidad del motor de comprobar**. No se debe mapear sin pérdida a `fail` de una propuesta que distingue `inconclusive`. Se puede preservar la distinción con una extensión y una tabla de mapping; no inventar una equivalencia nativa. [Standard y campos](https://github.com/finos/calm-schema/blob/v1.4/standards/control-evaluation/README.md), [schema](https://github.com/finos/calm-schema/blob/v1.4/standards/control-evaluation/control-evaluation.decorator.standard.json).

## Evolución, comparación y referencias entre documentos

- CALM timeline describe momentos con referencias a arquitectura y ADR; diferencia histórico, presente y futuro. 1.4 añade ramificación y decisión sobre alternativas. Ya hay un formato para expresar estados y transición, aunque no sustituye aprobación de producto ni debe confundirse un baseline documentado con una observación verificada de producción. [Timelines](https://calm.finos.org/core-concepts/timelines/).
- `calm diff` compara modelos por identidad y reporta cambios en nodos, relaciones y flujos. Esto da una base reutilizable de delta; **no equivale a calcular todos los consumidores documentales que necesitan revisión**. [Diff](https://calm.finos.org/calm-cli/diff/).
- Workspaces mantienen conjuntos de documentos, referencias y versiones; permiten resolver documentos locales antes de publicarlos, ver dependencias y actualizar referencias con bump. Aceptan narrativa Markdown y no requieren copiar siempre los archivos. Esto se solapa con una parte importante del manifest/federación propuestos. Su actualización de referencias no certifica que se haya revisado la semántica de la narrativa consumidora. [Workspaces](https://calm.finos.org/calm-cli/workspace/).
- Las plantillas pueden generar archivos desde CALM y aplicar transformers; URL-to-local mappings permiten resolver localmente referencias. Debe compararse reutilizar ese resolvedor/compilador antes de escribir otro. [Template](https://calm.finos.org/calm-cli/template/).

No encontré en los schemas/CLI consultados un protocolo de cita de consumidor equivalente a `pdac:cite` con digest del objetivo y dictamen semántico de revisión. Eso delimita el alcance de lo examinado, no afirma ausencia universal. Tampoco encontré en el core una ontología completa de `motivated-by`, `addresses`, `supersedes` y dictámenes de no afectación. Los enlaces ADR son strings y `options` no representa todo ese razonamiento.

## C4, vistas y limitaciones

CALM ya publica un **C4 Mapping Standard 1.1**, separado del core. Mapea tipos de nodo a elementos C4; separa la jerarquía `composed-of` del despliegue `deployed-in`, identifica inferencias y conflictos y permite mapping organizativo. Es exactamente el tipo de adaptación que se necesitaba y no procede rediseñarlo de cero. [C4](https://calm.finos.org/core-concepts/c4/), [standard fijado](https://github.com/finos/calm-schema/blob/v1.4/standards/c4/README.md).

El core 1.4 inspeccionado no contiene un tipo de vista/viewpoint completo equivalente a 42010. La petición de vistas de primera clase sigue abierta, lo que prueba discusión pendiente y no ausencia de visualización: las herramientas tienen filtros, widgets y proyecciones. Esta diferencia puede justificar una extensión propia de intención/audiencia/mapping, antes que un grafo estructural alternativo. [Issue abierto #2344](https://github.com/finos/architecture-as-code/issues/2344).

## LikeC4 como segundo comparador

LikeC4 permite definir tipos de elementos y relaciones; las vistas son proyecciones del modelo, con vistas estructurales, dinámicas y de despliegue. Su ventaja comparativa es autoría y navegación visual, no un catálogo empresarial obligatorio. [Views](https://likec4.dev/dsl/views/), [relaciones](https://likec4.dev/dsl/relationships/).

Ya tiene bloques `diff` para cambios planeados sin mutar el modelo base, comparación as-is/to-be, detección de solapamiento y aplicación/descarte. Esto debe reconocerse como antecedente de overlays arquitectónicos. Su aplicación elimina el bloque diff y parte de su contexto textual; conservar razonamiento y decisiones exige un artefacto externo o histórico adecuado. [Model diffs](https://likec4.dev/dsl/diff/).

Los enlaces Markdown a elementos y vistas se resuelven por FQN; el editor advierte de referencias ausentes. Son enlaces navegables, no citas con digest de revisión. La FQN jerárquica tampoco debe adoptarse sin adaptación como identidad externa estable frente a reparentado. [Links](https://likec4.dev/dsl/markdown-links/).

Su API puede enriquecer modelos con fuentes externas y generar DSL. La documentación advierte que el roundtrip pierde comentarios, posición, formato y algunos bloques; no prometer ida/vuelta sin pérdidas por disponer de una API. [Model API](https://likec4.dev/tooling/model-api/edit/).

## Comparación de modos de integración: propuesta, no capacidad validada

La investigación local de ArcShape comunicada por el agente coordinador encuentra una obligación vigente de Markdown como fuente canónica para vistas/conexiones (`FR-ARC42-DOCUMENTATION`) y doce secciones baseline (`CON-ARC42-FRAMEWORK`). Este apartado presupone ese hallazgo; la referencia exacta debe constar en el registro local del dossier.

| Modo | Autoridad de conocimiento | Qué reutiliza | Condición y riesgo | Dictamen provisional |
| --- | --- | --- | --- | --- |
| Markdown → CALM derivado | Registros/secciones Markdown actuales | Schema, validación estructural, flujos, C4, diffs e intercambio | Mapping determinista, IDs preservados, cobertura/pérdidas visibles; CALM generado no se edita | **Primer experimento recomendado**, compatible con autoridad actual |
| CALM nativo + narrativa enlazada | CALM posee estructura/conexiones; Markdown posee razones y narrativa que no duplica esa estructura | Herramientas nativas con menos adaptación estructural | Resolver explícitamente obligación canónica actual mediante Product Change/decisión; definir propiedad por campo, no sincronización bidireccional implícita | Alternativa seria de comparación; no adoptable por omisión |
| Nativo ArcShape sin CALM | Registros Markdown y contrato ArcShape | Máxima libertad semántica; sin obligación runtime CALM | Coste propio de esquema, validación, mapping, proyección e interoperabilidad; duplicación del trabajo ya disponible | Mantener solo si el piloto demuestra pérdidas/coste que lo justifiquen |

No hay modo aconsejable de autoría manual equivalente en Markdown y CALM para el mismo dato. Tampoco un JSON generado debe reemplazar la narrativa canónica cuando el contrato actual la exige. Usar CALM no elimina el problema de identidad de artefactos documentales ni las citas a reglas/decisiones que no son simples nodos físicos.

## Matriz de encaje para un piloto

| Necesidad ArcShape/PDaC | Base CALM | Trabajo restante o pérdida |
| --- | --- | --- |
| Elementos y jerarquía lógica | Nodos + `composed-of`; tipos custom | IDs estables desde Markdown, dimensión de composición y reglas de perfil |
| Despliegue separado | `deployed-in` + decorators | Distinguir destino lógico, instancia, entorno y observación según caso |
| Contrato compartido y participantes | Interfaces + `connects` | Identidad única del contrato reutilizado y autoridad de su schema; mapping potencialmente uno-a-varios |
| Escenario de ejecución | Flows por IDs de relaciones | Fallos, supuestos, concurrencia y medidas que no queden expresados; conservar cobertura |
| Regla/control | Controls + requirement/config + Standards | Producto mantiene autoridad; diferenciar configuración declarada y propiedad observada |
| Resultado verificable | `control-evaluation` decorator | Conservar `inconclusive/not-run`, entorno y digests exigidos por el perfil |
| Vistas C4 | Standard mapping y tooling | Propósito/viewpoint documentado y mapping a Markdown; vistas no portables universales todavía |
| Decisiones/razonamiento | Enlaces ADR, timeline y alternativas | Relaciones de justificación y ciclo de vida de ADR según contrato propio |
| Cita externa con digest | Enlaces y referencias versionadas como sustrato | Carrier, canonicalización, extracción de consumidores, revisión y cobertura PDaC |
| Impacto de cambios | Diff, grafo, flows y workspace dependencies | Política tipada de revisión, unión antes/después, consumidores esperados, dictámenes semánticos |

## Experimento que decidiría entre reutilización y modelo propio

Sin instalar ahora: preparar posteriormente tres fixtures sobre el mismo caso ArcShape, con equivalencia comprobable: un módulo proveedor y un consumidor; contrato con endpoint; regla de fallo cerrado; escenario y verificación; ADR; dos citas consumidoras; cambio que elimina una conexión. Ejecutar el mismo conjunto de preguntas sobre (A) Markdown→CALM, (B) CALM nativo con narrativa y (C) propuesta propia.

Medir campos/relaciones sin equivalente, duplicaciones manuales, líneas de adaptador, diagnósticos perdidos, conservación de identidad y capacidad de reconstruir candidatos tanto desde grafo base como propuesto. Dos contraejemplos necesarios: resultado inconcluso que no puede degradarse a éxito; contrato compartido con dos proveedores que no puede dividirse accidentalmente en dos identidades. El objetivo no es que CALM gane por existir, sino que cualquier decisión de construir otro núcleo tenga evidencia comparativa.

Hasta ejecutar esa prueba, la recomendación rigurosa es **CALM como candidato prioritario de representación e interoperabilidad, Markdown como autoridad vigente y extensión propia delimitada para metodología/citas/revisión**. La decisión del motor queda abierta.
