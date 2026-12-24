# Reutilización de CALM y comparación de representaciones

**Dictamen:** FINOS CALM debe ser una alternativa de primer orden antes de diseñar otro formato estructural de arquitectura. El contrato de trazabilidad de este dossier puede implementarse sobre fuentes diferentes; no justifica por sí solo un lenguaje nuevo.

Esta comparación es documental. No se ha instalado CALM o LikeC4, ni se ha probado un adaptador, una importación completa o un round trip. La [nota técnica de modelos actuales](evidence/modern-models-evidence.md) fija fuentes, versiones y límites.

Base concreta consultada: **CALM schema v1.4**, SHA `100187620ff1c874d865f75b5a0422b70ddf69a4`; CLI publicado `1.75.0`; LikeC4 `1.61.1`. Schema, CLI y Standards tienen versiones independientes. [Schema fijado](https://github.com/finos/calm-schema/tree/100187620ff1c874d865f75b5a0422b70ddf69a4), [release del CLI](https://github.com/finos/architecture-as-code/releases/tag/cli-v1.75.0).

## 1. Qué existe ya

CALM es una especificación abierta del proyecto Architecture as Code de FINOS. Sus conceptos incluyen nodos, interfaces, relaciones, flujos y controles; ofrece extensiones y herramientas de validación y documentación. Esto cubre una parte sustancial de los elementos estructurales e interacciones de la propuesta. [Introducción oficial](https://calm.finos.org/introduction/what-is-calm/), [conceptos](https://calm.finos.org/core-concepts/).

Su relación de composición representa agrupación estructural y su relación de despliegue otra dimensión. No se deben traducir todos sus tipos a una arista genérica. Por ejemplo, `interacts` tiene semántica y extremos concretos; no es una licencia para mapear cualquier llamada arbitraria. [Relaciones](https://calm.finos.org/core-concepts/relationships/).

Los flujos referencian relaciones identificadas del modelo. Eso ofrece una forma existente de vincular el recorrido dinámico con la estructura y favorece la consistencia entre vistas. La lectura de esas páginas no demuestra correspondencia con el comportamiento real del sistema. [Flujos](https://calm.finos.org/core-concepts/flows/).

Los decorators permiten separar contexto del núcleo. Su compatibilidad y su ámbito dependen de la versión; la documentación actual distingue versiones 1.2, 1.3 y 1.4. No se debe mezclar un ejemplo antiguo de evidencia con un estándar actual de evaluación ni inferir que un documento de resultado es auténtico por cumplir un esquema. [Decorators](https://calm.finos.org/core-concepts/decorators/).

Las timelines contienen estados y referencias a ADRs. Por tanto, sería incorrecto afirmar que CALM solo tiene cajas y flechas o que carece de historia de decisiones. Es necesario contrastar qué semántica de aceptación, sustitución y aplicación ofrecen esas referencias respecto de las necesidades del proyecto. [Timelines](https://calm.finos.org/core-concepts/timelines/).

Hay capacidades de reutilización más allá de la visualización: `calm diff`, workspaces y un C4 Mapping Standard. Deben evaluarse antes de escribir equivalentes. [Diff](https://calm.finos.org/calm-cli/diff/), [workspaces](https://calm.finos.org/calm-cli/workspace/), [C4](https://calm.finos.org/core-concepts/c4/).

LikeC4 también aporta un antecedente operativo claro: sus vistas son proyecciones de un modelo extensible y contempla vistas dinámicas y de despliegue. Merece un adaptador si un repositorio ya lo utiliza, aunque su amplitud visual no determina por sí sola el contrato de citas que necesita ArcShape. [Vistas oficiales](https://likec4.dev/dsl/views/).

## 2. Restricción del producto actual de ArcShape

`FR-ARC42-DOCUMENTATION` establece que los Markdown del repositorio son la fuente canónica para las vistas del lector y las conexiones documentales. `CON-ARC42-FRAMEWORK` mantiene la guía arc42. Ambas se inspeccionaron en el SHA de ArcShape fijado por el dossier.

Hay que distinguir **usar CALM como proyección/intercambio** de **convertirlo en autoridad estructural primaria**. La primera alternativa puede conservar esa dirección de generación, aunque la nueva capacidad requiera su cambio de producto normal. La segunda necesita resolver explícitamente el contrato de autoridad mediante el proceso ProductShape del proyecto. No se cambia silenciosamente la fuente canónica por una decisión de tooling.

Un caso con CALM ya instalado en un adoptante plantea otra pregunta: qué autoría tiene autoridad en ese repositorio y cómo la preserva ArcShape. El adaptador debe respetar ese contrato, y el producto debe declarar que soporta ese modo. No se generan dos copias manuales equivalentes.

## 3. Mapeo candidato, con pérdidas visibles

La tabla es una hipótesis de adaptación, no una declaración de equivalencia ni un mapping ejecutado.

| Necesidad del método | Candidato en CALM | Qué debe contrastarse |
| --- | --- | --- |
| Elementos identificados | Nodos y sus `unique-id`, con tipo y descripción | Namespace entre documentos, estabilidad al mover/renombrar, propiedad y revisión |
| Descomposición | `composed-of` | Dirección distinta a `part-of`; restricciones de contención y agregación por perfil |
| Asignación/despliegue | `deployed-in` y contexto asociado | Diferenciar entidad, diseño de asignación, instancia observada y entorno |
| Interacción y contrato | Interfaces y `connects`; protocolo y requisitos relacionados | Contrato semántico más amplio que un endpoint; compatibilidad, errores y datos |
| Ejecución | Flows que reutilizan relaciones | Orden, alternativas, concurrencia, fallos y consistencia con participantes |
| Reglas y mecanismos | Controls y Standards | Validez de configuración frente a cumplimiento real; alcance y excepciones |
| Decisiones | Referencias ADR y momentos de timeline | Estado, autoridad, alternativas, sustitución parcial e impacto de contenido |
| Evidencia | Decorators/estándares de evaluación vigentes | Entradas, revisión, aplicabilidad, autenticidad y resultado contextual |
| Cita externa fijada a contenido | Identidad CALM más carrier/resolvedor de ArcShape candidato | Qué bytes se citan; cómo se recuperan; obsolescencia y convivencia PDaC |
| Revisión de cambio | Comparación de revisiones más reglas candidatas del dossier | Unión base/propuesta, candidatos, justificación de no afectación y cobertura |

Extensibilidad no equivale a semántica implementada. Si se introduce un campo en metadata para un escenario o una decisión, se necesita definir sus reglas, validarlas y hacer que las consultas las interpreten. A la inversa, no hay que reimplementar una capacidad nativa equivalente solo por llamarla de otra manera.

Dos incompatibilidades concretas deben entrar en el corpus. Primero, `evidence.json` está deprecado en 1.4: un adaptador nuevo debe estudiar el Standard `control-evaluation`. Segundo, ese Standard usa `not-met` también cuando no puede comprobar; traducirlo siempre a `fail` perdería la distinción con `inconclusive`. El mapping debe conservarla mediante contexto/extensión explícita. [Schema de evidencia](https://github.com/finos/calm-schema/blob/100187620ff1c874d865f75b5a0422b70ddf69a4/schema/evidence.json), [Standard de evaluación](https://github.com/finos/calm-schema/blob/100187620ff1c874d865f75b5a0422b70ddf69a4/standards/control-evaluation/control-evaluation.decorator.standard.json).

## 4. La granularidad del digest es una decisión central

En la variante Markdown, un registro pequeño puede coincidir con un archivo completo; se hereda de forma sencilla el patrón de hash sobre contenido íntegro. En un documento CALM con múltiples nodos, un nodo no coincide necesariamente con un archivo. Hay que comparar al menos tres posibilidades:

1. Citar el documento completo y el ID del objetivo. Es simple y conservador, pero cualquier cambio del documento puede obligar a revisar todas las citas.
2. Definir una proyección canónica del objetivo y sus propiedades. Reduce ruido potencial, pero introduce canonicalización, límites y versión de algoritmo propios; no hereda automáticamente el contrato PDaC.
3. Estructurar fuentes modulares y publicar unidades independientes cuando el modelo y su resolvedor lo permitan. Debe probarse que no rompa relaciones, composición ni referencias entre documentos.

No se elige una opción por intuición. El comparador debe contar invalidaciones útiles e irrelevantes y comprobar que las propiedades significativas no escapen del contenido citado. Una relación derivada o un decorator externo pueden cambiar aplicabilidad sin cambiar los bytes del nodo; eso requiere revisión por relaciones, con independencia de la frescura de su digest.

## 5. Alternativas de integración

| Alternativa | Autoría primaria | Reutilización | Riesgo principal |
| --- | --- | --- | --- |
| Markdown nativo → CALM derivado | Registros y narrativa dentro de arc42 | Validación/intercambio/vistas estructurales mediante una proyección | Mantener el mapping y declarar pérdidas; no editar la salida generada |
| CALM nativo + narrativa enlazada | Estructura CALM y conocimiento narrativo por propiedad explícita | Ecosistema nativo, menos modelo estructural propio | Autoridad actual de ArcShape por resolver, granularidad de citas e integración de significado |
| Markdown nativo + índice mínimo propio | Registros y narrativa arc42 | Reutilización de primitivas neutrales y adaptadores selectivos | Duplicar capacidades que CALM ya resuelve; coste de mantenimiento del modelo propio |
| LikeC4/Structurizr nativo + adaptador | Modelo existente del adoptante más conocimiento enlazado | Preserva inversión y convenciones del adoptante | Identidad/mapping, diferencias de semántica y cobertura de campos adicionales |

La recomendación de esta investigación es **comparar primero las dos primeras y mantener la tercera como alternativa justificada**. El resultado podría ser un núcleo pequeño de trazabilidad ArcShape con varios adaptadores, no un motor estructural universal nuevo. No es autorización para implantar todos los adaptadores.

## 6. Prueba de selección antes de implementar

Tomar el mismo caso de integración del [ejemplo](worked-example.md) y un caso de cambio con despliegue y un atributo de calidad. Fijar versiones de herramientas y esquema. Representarlos en las variantes con una única autoridad por dato. Evaluar:

- Conservación de identidad y significado al mover y dividir archivos.
- Expresividad para contratos, reglas, escenarios y decisiones sin abusar de metadata opaca.
- Número de registros/campos de autoría y coste real de revisión.
- Citas a unidades pequeñas; invalidación por cambios editoriales y cambios de relaciones.
- Capacidad de producir candidatos explicables, incluidos consumidores anteriores de aristas retiradas.
- Pérdidas de exportación, posibilidad de volver a importar si se promete y coste de mantener el mapping.
- Compatibilidad con el lector, las conexiones y la autoridad Markdown actual.
- Comportamiento ante versión no soportada, fuente incompleta, selector global y resultado de evidencia antiguo.

La prueba conceptual incluida en este dossier es neutral respecto del formato y no realiza este comparador. La selección de representación sigue abierta, con criterios concretos. Lo que ya queda fundamentado es la posibilidad del método y la necesidad de no confundir sus garantías con las de una herramienta concreta.
