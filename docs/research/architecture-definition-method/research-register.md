# Registro de investigación y procedencia

Fecha de consulta: **2026-12-14**. Este registro permite distinguir hechos comprobados, diseño propio y límites de la investigación. Las fuentes web son primarias: organismos, autores, universidades, mantenedores o repositorios canónicos. No se han utilizado instrucciones, plantillas ni workflows del retirado agent-toolkit.

## 1. Alcance y búsqueda

Se revisaron cuatro conjuntos de preguntas: implementación existente de ProductShape/PDaC; capacidades y restricciones actuales de ArcShape; conceptos y relaciones en métodos de descripción; y métodos de evaluación, contraste y evidencia.

Las búsquedas combinaron términos como `architecture description correspondence 42010 2022`, `Views and Beyond module component connector allocation`, `architecture knowledge design decisions`, `Reflexion Models 1995`, `ATAM QAW quality scenario`, `ArchiMate specification current`, `TOGAF content framework`, `OSLC architecture identity` y `PROV evidence`. Se priorizaron las fuentes originales sobre resúmenes comerciales. La selección busca cubrir alternativas relevantes para este problema; no es una búsqueda exhaustiva reproducida en todas las bases bibliográficas, ni incluye un proceso PRISMA.

Tres líneas de trabajo de apoyo se desarrollaron por separado y se contrastaron durante la síntesis. Se conservaron [notas de ProductShape](evidence/productshape-evidence.md), [estándares](evidence/standards-evidence.md) y [métodos](evidence/methods-evidence.md). Esas notas contienen propuestas de sus autores; el contrato consolidado del dossier prevalece donde se han elegido alternativas más pequeñas o corregido compatibilidad.

La comparación con modelos actuales añadió [CALM y LikeC4](evidence/modern-models-evidence.md) y cambió una decisión de la síntesis: un motor estructural propio deja de ser la recomendación cerrada. Se exige comparar primero la reutilización de CALM. La preferencia inicial por semántica independiente de producto no exige una implementación independiente de todo el modelo estructural.

## 2. Estado de las fuentes locales

| Fuente | Base comprobada | Observaciones |
| --- | --- | --- |
| ArcShape main | `00937e2b7a1417c7c0140da48358bc6c1da50aa6` | Coincide con `git ls-remote origin refs/heads/main` al consultar; CLI declarado 0.4.0, dependencia dev ProductShape 0.26.0 |
| ArcShape checkout inicial | `62ffe75c03133785841d4b3e1996509bdd80ba7c` | Rama anterior, muchos cambios ajenos; preservado |
| Worktree de este dossier | `/srv/workspaces/juangcarmona/arcshape/architecture-method-research` | Rama local `research/architecture-methodology`, desde el main indicado; solo documentos y experimento de investigación nuevos |
| ProductShape main | `73206cd3f530ead361e73221e17f50f5126f1cce` | Coincide con referencia remota; core 0.28.0 y CLI 0.26.1 declarados |
| ProductShape inspeccionado | `/home/juan/.codex/worktrees/ael-research/productshape` | Worktree previo limpio, solo leído; no creado ni modificado por esta investigación |
| PDaC spec main | `b01aca1b511fdc70468bd1badf449cc81f32543b` | Referencia remota consultada y contratos públicos revisados |
| Spec fijada por qualification ProductShape | `197353d4ab82e107ec277458bf81354617d62e7b` | PDaC 0.3.0/v1alpha2; runner fijado 1.1.0; resultado de qualification reportado por el proyecto, no reproducido aquí |
| CALM schema v1.4 | `100187620ff1c874d865f75b5a0422b70ddf69a4` | `finos/calm-schema`; inspección de schemas y Standards; sin ejecutar CLI |

La referencia actual y la referencia fijada por una qualification son hechos diferentes. No se utiliza el resultado reportado sobre una para dar por validado cualquier cambio posterior en la otra. Tampoco se verificaron publicaciones de paquetes en npm.

### Evidencia ArcShape, enlaces inmutables

| Hallazgo | Fuente |
| --- | --- |
| Comandos existentes y ausencia de comandos nuevos de grafo/impacto | [arcshape.mjs](https://github.com/juangcarmona/arcshape/blob/00937e2b7a1417c7c0140da48358bc6c1da50aa6/packages/cli/src/bin/arcshape.mjs) |
| Invocación del CLI local ProductShape, modelo convencional y estados | [product-citations.mjs, líneas 6–104](https://github.com/juangcarmona/arcshape/blob/00937e2b7a1417c7c0140da48358bc6c1da50aa6/packages/cli/src/bin/product-citations.mjs#L6) |
| Resultado agregado de validación documental y de citas | [validate.mjs, líneas 6–58](https://github.com/juangcarmona/arcshape/blob/00937e2b7a1417c7c0140da48358bc6c1da50aa6/packages/cli/src/bin/validate.mjs#L6) |
| Portadas con claves cerradas y documentos de apoyo | [loadDocs.mjs, líneas 265–351](https://github.com/juangcarmona/arcshape/blob/00937e2b7a1417c7c0140da48358bc6c1da50aa6/packages/cli/src/arc42-site/loadDocs.mjs#L265) |
| Sesiones con inventario, clasificaciones y preguntas | [session.mjs, líneas 16–39 y 86–107](https://github.com/juangcarmona/arcshape/blob/00937e2b7a1417c7c0140da48358bc6c1da50aa6/packages/cli/src/bin/session.mjs#L16) |
| Ubicación canónica de ADRs | [ADR-0001](https://github.com/juangcarmona/arcshape/blob/00937e2b7a1417c7c0140da48358bc6c1da50aa6/docs/architecture/09-architecture-decisions/ADR-0001-colocate-adrs-with-architecture-section-09.md) |
| ProductShape conserva autoridad de producto | [BR-PRODUCT-DEFINITION-AUTHORITY](https://github.com/juangcarmona/arcshape/blob/00937e2b7a1417c7c0140da48358bc6c1da50aa6/docs/product/model/business-rules/br-product-definition-authority.md) |
| Diagramas nativos en la base actual | [Vista de bloques](https://github.com/juangcarmona/arcshape/blob/00937e2b7a1417c7c0140da48358bc6c1da50aa6/docs/architecture/05-building-block-view/README.md) |

### Evidencia ProductShape y PDaC

| Hallazgo | Fuente inmutable |
| --- | --- |
| Vocabulario y familias de artefactos | [artifact.ts](https://github.com/juangcarmona/productshape/blob/73206cd3f530ead361e73221e17f50f5126f1cce/src/packages/core/src/artifact.ts) |
| Relaciones, dirección y polaridad de impacto | [relationships.ts](https://github.com/juangcarmona/productshape/blob/73206cd3f530ead361e73221e17f50f5126f1cce/src/packages/core/src/relationships.ts) |
| Grafo derivado y recorrido estructural | [graph.ts](https://github.com/juangcarmona/productshape/blob/73206cd3f530ead361e73221e17f50f5126f1cce/src/packages/core/src/graph.ts), [impact.ts](https://github.com/juangcarmona/productshape/blob/73206cd3f530ead361e73221e17f50f5126f1cce/src/packages/core/src/impact.ts) |
| Contabilidad de impacto base/propuesta v1alpha2 | [impact-accounting.ts](https://github.com/juangcarmona/productshape/blob/73206cd3f530ead361e73221e17f50f5126f1cce/src/packages/core/src/impact-accounting.ts) |
| Normalización de bytes y SHA-256 | [digest.ts](https://github.com/juangcarmona/productshape/blob/73206cd3f530ead361e73221e17f50f5126f1cce/src/packages/core/src/digest.ts) |
| Gramática cerrada, anclas, sidecars y estados | [citations.ts](https://github.com/juangcarmona/productshape/blob/73206cd3f530ead361e73221e17f50f5126f1cce/src/packages/core/src/citations.ts) |
| Contrato de citas de la metodología | [citation-contract.md](https://github.com/product-definition-as-code/spec/blob/b01aca1b511fdc70468bd1badf449cc81f32543b/spec/citation-contract.md) |
| Contrato de relaciones de la metodología | [relationships.md](https://github.com/product-definition-as-code/spec/blob/b01aca1b511fdc70468bd1badf449cc81f32543b/spec/relationships.md) |

La inspección encontró tres significados distintos de «impacto»: recorrido estructural; candidatos directos según polaridad; y contabilidad de revisión del cambio. Los reversos se derivan. El sistema es un grafo, también en producto: no debe describirse PDaC como un árbol universal que arquitectura necesitaría imitar.

La verificación de citas no equivale a cobertura de toda la población. La implementación diferencia el escaneo de marcadores y los proveedores de consumidores esperados. El contrato de arquitectura preserva esa distinción.

## 3. Bibliografía comentada y nivel de acceso

| Fuente primaria | Acceso revisado | Aporte a la decisión metodológica |
| --- | --- | --- |
| ISO/IEC/IEEE 42010:2022, [registro ISO](https://www.iso.org/standard/74393.html), [preview](https://cdn.standards.iteh.ai/samples/74393/fc7b7f103d8446a4b87a3261e31370d3/ISO-IEC-IEEE-42010-2022.pdf) | Registro por el investigador de estándares y vista previa parcial; página ISO no accesible en algunas consultas del coordinador | Conceptos de descripción, perspectivas, componentes de vista y correspondencias; no se auditó conformidad |
| Kruchten, 1995, [4+1, DOI original](https://doi.org/10.1109/52.469759), [depósito del autor](https://arxiv.org/abs/2006.04975) | Resumen y borrador del autor depositado en 2020 | Vistas concurrentes y escenarios; distinguir fecha del artículo y del depósito |
| Murphy, Notkin y Sullivan, 1995, [Reflexion Models](https://www.cs.ubc.ca/~murphy/papers/rm/fse95.html), [artículo](https://www.cs.ubc.ca/~murphy/papers/rm/reflexion_model_fse95.pdf) | Página de autora y texto | Modelo, observación y mapping explícito; divergencias y falta de cobertura |
| Garlan, Monroe y Wile, 1997, [Acme](https://www.cs.cmu.edu/~acme/docs/language_overview.html) | Descripción técnica del equipo autor | Interacciones, puertos y conectores; límites de propiedades sin semántica |
| SEI, [Views and Beyond](https://www.sei.cmu.edu/library/views-and-beyond-collection/), [nota técnica 2004](https://resources.sei.cmu.edu/asset_files/TechnicalNote/2004_004_001_14351.pdf) | Colección y material técnico público | Separar módulos, componentes/conectores y asignación |
| Clements et al., [libro V&B 2.ª edición](https://www.sei.cmu.edu/library/documenting-software-architectures-views-and-beyond-second-edition/), [comparación 2005](https://www.sei.cmu.edu/documents/2072/2005_004_001_14498.pdf) | Página editorial y documento técnico; no libro completo | Documentar interfaces, comportamiento, razones y correspondencias entre vistas |
| Simon Brown, [abstracciones C4](https://c4model.com/abstractions), [diagramas](https://c4model.com/diagrams), [notación](https://c4model.com/diagrams/notation) | Páginas del autor | Perfil estructural y vistas selectivas, con relaciones legibles |
| arc42, [estructura](https://arc42.org/overview/), [sección 5](https://docs.arc42.org/section-5/), [sección 8](https://docs.arc42.org/section-8/), [sección 10](https://docs.arc42.org/section-10/) | Guías oficiales | Organización editorial y conceptos transversales; evitar un segundo árbol de archivos |
| OMG, [UML 2.5.1](https://www.omg.org/spec/UML/2.5.1) | Registro de especificación | Notaciones y semánticas opcionales; no una metodología completa de revisión |
| OMG, [SysML 2.0](https://www.omg.org/spec/SysML/2.0), [anuncio](https://www.omg.org/news/releases/pr2025/07-21-25.htm) | Metadatos y alcance de especificaciones relacionadas; no revisión completa del lenguaje | Integración futura en entornos de sistemas, sin imponer MBSE completo |
| The Open Group, [TOGAF C220](https://publications.opengroup.org/c220), [relación con ArchiMate](https://help.opengroup.org/hc/en-us/articles/32115987894930-How-the-ArchiMate-Language-and-the-TOGAF-Standard-Complement-Each-Other) | Catálogo y ayuda oficial; no descarga de especificación ni plantillas | Gobierno configurable y transición; no adoptar el proceso empresarial entero |
| The Open Group, [ArchiMate 4 C260](https://publications.opengroup.org/c260) | Registro y descripción públicos; no tablas normativas completas | Relaciones disciplinadas e interoperabilidad explícita; evitar asumir vigencia de 3.2 |
| Kazman, Klein y Clements, 2000, [ATAM](https://www.sei.cmu.edu/library/atam-method-for-architecture-evaluation/), [informe](https://sei.cmu.edu/documents/629/2000_005_001_13706.pdf) | Informe y descripción oficial | Evaluar compromisos y riesgos, sin equiparar sintaxis válida con adecuación |
| Barbacci et al., 2003, [QAW](https://www.sei.cmu.edu/library/quality-attribute-workshops-qaws-third-edition/), [informe](https://www.sei.cmu.edu/documents/716/2003_005_001_14249.pdf) | Informe, §3.8 y apéndice A | Escenarios con respuesta y medida, derivados de prioridades de interesados |
| Jansen, 2008, [Architectural Design Decisions](https://research.rug.nl/nl/publications/architectural-design-decisions/) | Resumen institucional | Conservar conocimiento de decisión y evitar rationale implícito |
| Zimmermann, Miksovic y Küster, 2012, [metamodelo de conocimiento arquitectónico](https://research.ibm.com/publications/reference-architecture-metamodel-and-modeling-principles-for-architectural-knowledge-management-in-information-technology-services) | Resumen de autores/IBM | Antecedente de decisiones y modelos de conocimiento relacionados |
| Roeller, Lago y van Vliet, 2006, [supuestos arquitectónicos](https://www.cs.vu.nl/~hans/publications/y2006/RAAM/JSS-RAAM.pdf) | Artículo alojado por coautor | Recuperar y hacer revisables los supuestos compartidos |
| ISO, [42020:2019](https://www.iso.org/standard/68982.html), [42030:2019](https://www.iso.org/standard/73436.html) | Alcance público y previews parciales | Separar proceso, descripción y evaluación; sin conformidad declarada |
| Structurizr, [workspaces](https://docs.structurizr.com/workspaces), [relaciones implícitas](https://docs.structurizr.com/dsl/implied-relationships), [DSL](https://docs.structurizr.com/dsl/language) | Documentación de mantenedores | Modelo y vistas separados; distinguir aristas derivadas de declaradas |
| FINOS, [CALM](https://calm.finos.org/introduction/what-is-calm/), [conceptos](https://calm.finos.org/core-concepts/), [relaciones](https://calm.finos.org/core-concepts/relationships/), [releases](https://github.com/finos/architecture-as-code/releases) | Documentación, schema fijado y publicaciones de mantenedores; sin ejecución del CLI | Alternativa de reutilización estructural, flujos y controles; comparar antes de crear otro formato |
| FINOS, [decorators](https://calm.finos.org/core-concepts/decorators/), [timelines](https://calm.finos.org/core-concepts/timelines/) | Documentación versionada contrastada por investigador | Contexto/evaluación y estados con referencias ADR; no reducir CALM a diagramación |
| LikeC4, [vistas](https://likec4.dev/dsl/views/) | Documentación de mantenedores, sin ejecución | Modelo extensible con proyecciones; alternativa/adaptador en adoptores que lo utilicen |
| Thoughtworks, [fitness function driven development](https://www.thoughtworks.com/en-us/insights/articles/fitness-function-driven-development) | Artículo de práctica original | Feedback continuo sobre propiedades seleccionadas, no puntuación universal |
| ArchUnit, [guía oficial](https://www.archunit.org/userguide/html/000_Index.html) | Manual de mantenedores | Evidencia automatizada acotada sobre dependencias y reglas |
| OASIS, [OSLC Architecture Management 3.0](https://docs.oasis-open-projects.org/oslc-op/am/v3.0/architecture-management-spec.html) | Especificación pública | Recursos con identidad y enlaces direccionales entre disciplinas |
| W3C, [PROV-DM](https://www.w3.org/TR/prov-dm/) | Recomendación pública | Procedencia de entidades, actividades y responsables; no acredita verdad |
| OMG, [SACM 2.1](https://www.omg.org/spec/SACM/2.1/PDF) | Secciones de claims/evidencia y alcance | La pertinencia de una evidencia para una afirmación también necesita argumento |

No se han analizado en profundidad Zachman, RM-ODP, UAF, AADL ni toda la literatura de ADL o de análisis de impacto. Son ampliaciones posibles si un piloto exige clasificación empresarial, sistemas de tiempo real o ingeniería de sistemas especializada. Este dossier no deriva garantías de ellos.

### Licencias y reutilización de plantillas

Las plantillas del dossier son una composición original de campos y preguntas. No se han descargado ni copiado plantillas de TOGAF ni una especificación completa sujeta a registro. La [licencia oficial de arc42](https://arc42.org/license/) distingue plantilla/adaptaciones distribuidas y contenido arquitectónico propio. Las páginas y ejemplos C4 indican CC BY 4.0. Si se amplía el paquete de assets con material derivado de esas fuentes, se conservará su atribución y la licencia aplicable, como ya hace ArcShape en sus referencias. No se presenta esto como un dictamen jurídico sobre el producto.

## 4. Comprobaciones ejecutadas y no ejecutadas

### Ejecutadas

- Procedencia de checkout, remotos, worktrees y referencia remota main de ambos proyectos.
- Lectura de módulos concretos, contratos y documentos de producto/arquitectura; comparación de versiones y de archivos relevantes.
- Consultas de fuentes web primarias para versiones, alcance y antecedentes.
- En ProductShape, comprobaciones pequeñas sobre módulos puros de digest/grafo/impacto: normalización de finales de línea, efecto de BOM y comportamiento direccional de `both`. Véase la nota técnica para el caso exacto.
- Prueba conceptual independiente del dossier: **24/24 casos pasan**, sin skips; casos y resultados en [proof](proof/README.md). Su alcance se expresa en cada caso. Sintaxis Node comprobada en los tres módulos del experimento.
- Los dos diagramas Mermaid se analizaron correctamente con el parser instalado, inicializado en un DOM local. Esto comprueba sintaxis, no una revisión visual de un sitio publicado.
- Enlaces locales del dossier y espacios finales revisados sin incidencias. El worktree solo contiene archivos nuevos bajo `docs/research/architecture-definition-method/`; no hay modificaciones de archivos productivos existentes.
- Revisión cruzada del contrato: corrigió nombres de sidecar incompatibles, resolución histórica incompleta, citas a aristas fuera del primer corte, tratamiento de tombstones y poda semántica prematura.

### No ejecutadas

- No se reprodujo la qualification PDaC reportada de 147/147 casos.
- No se ejecutó el CLI completo de ProductShape: los entornos locales consultados tenían dependencias incompletas (`ajv` y `commander`), y no se instalaron dependencias para reparar checkouts ajenos.
- No se ejecutó `prodshape graph`: la inspección muestra que escribe salidas generadas incluso con `--format json`; no era necesario para la investigación.
- No se efectuó una implementación productiva, migración de adoptores, publicación, despliegue ni validación con usuarios.
- No se ejecutó el comparador de representaciones CALM/Markdown ni se validó un mapping de ida y vuelta; la selección de formato permanece abierta con criterios documentados.
- No se ejecutó un ATAM completo ni se auditó conformidad ISO/TOGAF/ArchiMate.

## 5. Preguntas abiertas para una segunda investigación

1. ¿Qué subconjunto de registros produce valor medible en cada escala de sistema? Validar con pilotos antes de ampliar el vocabulario.
2. ¿Cuánto ruido genera el hash de registro completo? Medir cambios editoriales frente a cambios semánticos antes de crear digests por facetas.
3. ¿Cómo debe publicarse un contrato arquitectónico que cruza repositorios y organizaciones? Probar autoridad, snapshots, actualización y permisos con un caso real.
4. ¿Qué mappings a código/diagramas pueden mantener los equipos con bajo coste? Comparar autoría manual, extracción y fuentes nativas ya disponibles.
5. ¿Cuándo compensa extraer un kernel técnico compartido con ProductShape? Esperar dos adaptadores reales y preservar el corpus de conformidad PDaC.
6. ¿Qué parte del proceso puede automatizarse sin atribuir al agente autoridad de aprobación? Conservar responsable, revisión y hechos de ejecución auténticos.
