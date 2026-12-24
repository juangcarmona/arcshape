---
title: Revisión adversarial de ArcShape para Claude
status: analysis
date: 2026-12-19
repository: juangcarmona/arcshape
repository-id: 1421716074
review-head: 153f114b350bf1db415d3709c1b485efb92a9353
---

# Informe para revisión con Claude

Revisa el resultado de la dirección B acotada de la [épica #129](https://github.com/juangcarmona/arcshape/issues/129), la integración de [#180](https://github.com/juangcarmona/arcshape/pull/180) y el incremento pendiente [#182](https://github.com/juangcarmona/arcshape/pull/182). El objetivo es encontrar defectos y mejoras concretas de arquitectura, usabilidad y contexto para agentes. Este documento es una entrega de contexto del implementador, no un dictamen independiente ni nueva autoridad de producto.

Empieza por [PROMPT.md](PROMPT.md). Las capturas, referencias, diffs y resúmenes de evidencia están en este paquete. Para una revisión del código completo hace falta el repositorio en las revisiones fijadas abajo; un diff y unas capturas no sustituyen esa lectura.

## 1. Estado fijado de la revisión

Comprobación de GitHub: **2026-12-19, 09:50:48 UTC**. Los estados de CI pueden cambiar después; consúltalos antes de emitir un veredicto de integración.

| Elemento | Estado y revisión |
| --- | --- |
| Repositorio | `juangcarmona/arcshape`, ID `1421716074`. |
| #180 | Fusionado. Cabeza verificada `076b8efddcca36c15d9786b58ae5e55c2a7f16ca`; merge en main `9b2f0cf7a24b27c6040b62505cda73cb3934482f`. Los dos árboles Git coinciden. |
| Base anterior de #180 | `92ca26a95d2aca4c8cbef02ede3d82f9e1833e00`. |
| #182 | Abierto, fuera de draft. Rama `feat/133-authored-view-context`; cabeza `153f114b350bf1db415d3709c1b485efb92a9353`; base `9b2f0cf7a24b27c6040b62505cda73cb3934482f`. No está fusionado. |
| CI de #182 en la instantánea | Seguridad y portal aprobados; CI, CodeQL y Assurance en ejecución. No se declara aprobado el conjunto. |
| Revisión B original | [#181](https://github.com/juangcarmona/arcshape/pull/181), material importado en `0f97a8e16827968895562f5c13b573b7be4f6a65`. Su análisis miraba `0ddd0a6`, una revisión anterior. No es el estado actual. |
| Versionado | No se ha publicado versión. El job de publicación del merge #180 quedó `skipped`; mantener un PR automático de versionado no equivale a publicar. |

`evidence/github-state.json` conserva esta consulta y los enlaces a sus ejecuciones. La épica y sus diez hijas pendientes siguen abiertas. Terminar este recorrido no significa terminar la épica.

## 2. Decisiones del propietario que siguen vigentes

- **Arc42 es la entrada.** Documentation, Views y Explorer navegan el mismo conocimiento. El documento conserva texto, tablas y diagramas en su sección.
- El modelo canónico continúa en Markdown con identidades, relaciones y procedencia. No se introduce otro modelo arquitectónico ni un motor UML generalista.
- C4 expresa profundidad de software; UML aporta notación. La sección documental, el zoom geométrico y los grupos de layout no crean niveles C4.
- B2 inspira agrupación, relaciones legibles y lectura contextual; B3 inspira contratos primero y relaciones agrupadas por significado. No se aprobó todo el roadmap B, un esquema v2 ni una página obligatoria por entidad.
- ArcShape funciona sin ProductShape. Las referencias de producto usan sus mecanismos opcionales explícitos, sin convertirlo en dependencia obligatoria.
- La retirada de Archify sigue siendo un objetivo pendiente, no un resultado completado. `CHG-ARCHIFY-RETIREMENT` permanece propuesto; no se ha aplicado como definición aceptada.
- El propietario revisó las capturas del recorrido Component y autorizó fusionar #180 si pasaban sus checks. El task 2.4 recoge esa revisión. Otras familias necesitan alcance y cualificación propios.
- Desktop es prioritario. Safari/WebKit y macOS ARM no forman parte de la matriz exigida. No convertir su ausencia en un nuevo bloqueo. La compatibilidad existente de teclado, navegación y puntero grueso se conserva.
- No publicar versión, tag o release. La revisión de Claude tampoco autoriza hacerlo.

La precedencia está en el último refinamiento R6 de #129 y en la instrucción más reciente del propietario. Los textos antiguos y las revisiones previas se conservan como historia. Producto está en `docs/product/`; arquitectura y ADRs, en `docs/architecture/`, con ADRs bajo 09.

Respeta también el veto permanente a instalar, cargar, seguir o restaurar material de `juangcarmona/agent-toolkit`, incluidas sus copias renombradas y los antiguos `architecture-docs`, `writing-for-agents` o `adr` procedentes de allí. Usa el paquete ArcShape del repositorio y su organización canónica.

## 3. Qué se ha entregado

### Lectura de arquitectura desde arc42 — #180

El caso de tienda web es ficticio, pero está escrito como arquitectura canónica. La sección 05 combina narrativa con una vista completa de servicios: cinco componentes, cuatro interfaces y cinco dependencias etiquetadas. Reutiliza las mismas identidades en las vistas más pequeñas de checkout, eventos y persistencia.

Al seleccionar Orders aparecen responsabilidad, contratos proporcionados y usados, conexiones y conocimiento relacionado. Los papeles de propietario e implementador se distinguen. Una API representada puede seleccionarse dentro del dibujo; la decisión propuesta abre su documento en 09 y permite volver conservando contexto. La inspección inicial del navegador no solicita cuerpos; la lectura de definición es explícita. Esto no significa que el compilador nunca lea bytes de Markdown para validar frescura.

El núcleo conserva seis responsabilidades:

| Responsabilidad | Código principal |
| --- | --- |
| Semántica | `architecture-artifacts/graph.mjs`, `graph-core.mjs`, `registry.mjs`. |
| Proyección | `arc42-site/uml-projection.mjs`, `diagram-entities.mjs`. |
| Notación | `arc42-site/uml-component-notation.mjs`. |
| Layout | `arc42-site/elk-layout.mjs`; ELK fijado a 0.9.3. |
| SVG | `arc42-site/uml-svg.mjs`. |
| Interacción y lectura | `arc42-site/native-viewer.mjs`, `knowledge-inspector.mjs`, `shell.mjs`, `svg-camera.mjs`. |

Las rutas anteriores son relativas a `packages/cli/src/`. Las agrupaciones de proveedor y los anclajes son geometría desechable: no aparecen como nuevos objetos canónicos ni como UML Packages/Ports. Las etiquetas mantienen la conexión canónica que representan.

El último arreglo evita perder el estado de un desplegable si se cambia otro control antes de que llegue el evento nativo `toggle`. Se guarda el estado efectivo antes de reemplazar el DOM y al abandonar la ruta. La regresión reproduce reapertura y cambio en una misma tarea JavaScript. No se resolvió aumentando timeouts.

Importante para comparar revisiones: #180 sí añade la dependencia directa fijada `elkjs: 0.9.3` y toca cuatro documentos de la arquitectura propia. No afirmar que todo ese PR deja intactos dependencias y documentos. El modelo de producto aceptado no cambia.

### Contexto de una vista para agentes — #182

Añade `--view <id>` a `graph` y al contexto ordinario:

```sh
arcshape graph --id BLK-ORDERS --view VIEW-SHOP-CHECKOUT --format json
arcshape context --id BLK-ORDERS --view VIEW-SHOP-CHECKOUT --depth 0
```

Estos comandos son del código candidato; la versión publicada todavía no tiene por qué incluirlos. El foco debe pertenecer explícitamente a la vista. Se reutiliza el recorrido existente y se impide atravesar extremos ajenos a sus miembros. No se crea otro grafo.

`graph` devuelve metadatos; `context` lee los cuerpos seleccionados dentro de sus límites. Cada registro explica la inclusión mediante la vista, el fichero, el campo y la línea originales. La cobertura identifica la vista/perfil y los miembros no disponibles en el estado seleccionado. Los contadores de relaciones siguen describiendo el snapshot completo, y se indica así.

Se mantienen dirección, profundidad, filtros, orden, páginas completas y presupuesto UTF-8. El cursor incluye la identidad cualificada de la vista. Vista inexistente, de tipo equivocado, excluida por estado o foco exterior producen diagnóstico. Las vistas antiguas sin perfil siguen siendo válidas.

La frontera documental **no prueba que se hayan leído todas las decisiones aplicables**: `reviewComplete` queda falso. Se rechaza combinar `--view` con el cierre de decisiones o con exportación bulk. Para decidir un cambio hay que consultar por separado el contexto de decisión.

El diff de #182 no modifica `docs/product/model`, `docs/architecture`, el registro canónico, dependencias o versiones. Son 13 ficheros: implementación de consulta, pruebas, documentación, planificación existente y un changeset pendiente.

## 4. Referencias y capturas reales

Los mockups son referencias visuales; no son pantallas implementadas ni prueba de ejecución.

| Referencia | Captura |
| --- | --- |
| B2 original: contenedores | [reference-b2.png](images/reference-b2.png). No usar su nombre para reclasificar el diagrama actual como C4 Container. |
| B3 original: entidad Orders | [reference-b3.png](images/reference-b3.png). Se tomó el contenido útil, manteniendo el inspector integrado. |
| Aplicación real: lectura Component en arc42 | [actual-component.png](images/actual-component.png). Fuente `076b8ef`, Chromium 156, 1600×1000. |
| Aplicación real: opciones del Explorer conservadas | [actual-explorer.png](images/actual-explorer.png). Mismo origen; la apertura sobrevive al cambio. |

![Recorrido real dentro de arc42](images/actual-component.png)

El [preview privado](http://192.168.0.3:8865/shop/index.html#/section/05?a=light) necesita LAN/VPN del propietario. Una sesión Claude en otra red puede no alcanzarlo: eso no demuestra un fallo de ArcShape. El paquete permite revisar las capturas sin esa conexión. `evidence/tour.json` registra URLs, revisión y viewport; el recorrido registrado no observó errores de página ni peticiones externas.

## 5. Qué evidencia existe y qué no demuestra

| Evidencia | Resultado y límite |
| --- | --- |
| #180, último commit | 14 checks aplicables aprobados: Linux y Windows con Node 22/24, CodeQL, auditorías y journeys. [CI](https://github.com/juangcarmona/arcshape/actions/runs/50469290219), [Assurance](https://github.com/juangcarmona/arcshape/actions/runs/50469290250). Los skips de deploy en PR y mutación programada son deliberados. |
| Replay final de publicación y accesibilidad | 35 pruebas aprobadas en `076b8ef`; incluye la carrera del desplegable. Log en este paquete. |
| Vertical B previa al último arreglo | 32 casos Chromium y 31 Firefox aprobados, más un skip exclusivo de CDP; 27 comprobaciones de contratos. Fuente `dc26f98`, no atribuir ese número como una nueva ejecución sobre cada commit posterior. |
| Geometría | Diez variantes concretas de tienda/ArcShape en DOWN/RIGHT sin los solapes o endpoints incorrectos buscados. No demuestra legibilidad de cualquier grafo ni conformidad UML general. |
| #182 sobre la base integrada | 96 pruebas: 18 nuevas y 78 existentes; smoke real del tarball instalado aprobado sin ProductShape. [Evidencia versionada](https://github.com/juangcarmona/arcshape/blob/153f114b350bf1db415d3709c1b485efb92a9353/docs/delivery/issue-133/view-context.md). Logs incluidos. |
| Gobierno de #182 | Formato, lint, tipos, build, OpenSpec estricto y 699 citas vigentes. No sustituye a su CI hospedado todavía pendiente en la instantánea. |
| Distribución candidata | 427 ficheros y 5.152.558 bytes desempaquetados, dentro de 440 ficheros/5 MiB. No son bytes de contexto de un agente. |
| Rendimiento | No se ha hecho una nueva cualificación S/L en este incremento. Los objetivos y mediciones pendientes siguen abiertos. El tiempo de un test o un lookup en proceso no es la latencia de un CLI recién arrancado. |
| Aceptación | El propietario aceptó continuar e integrar este recorrido. No equivale a un estudio con seis lectores, a toda la épica aceptada, a retirada completa de Archify ni a una versión publicada. |

Las revisiones del agente Sol son evidencia declarada por el implementador y anotada en los documentos de entrega. Esta revisión con Claude debe contrastar el código y las pruebas; no dar esa aprobación por una demostración suficiente.

OpenSpec: `uml-architecture-reading` tiene 37/37 tareas completadas; `bounded-architecture-context`, 20/21. La pendiente es 4.2, cualificación de latencia S/L. No cerrar #133 por haber implementado `--view`.

## 6. Pendientes de la épica y orden actual

Todos estos hijos estaban abiertos al comprobarlos. La tabla resume R6, no sustituye sus criterios de aceptación completos.

| Issue | Responsabilidad que debe conservarse |
| --- | --- |
| #133 | Consultas por vista en #182; cualificación S/L aún pendiente. |
| #137 | Impacto estructural explicado y comparación de revisiones; cobertura y límites pendientes no pasan a ser efectos observados. Trabajo paralelo existente. |
| #139 | Publicación, identidades, fuentes, procedencia y compatibilidad estática/local. |
| #140 | Lectura, controles y Explorer; el recorrido Component está integrado, no toda su aceptación global. |
| #142 | Cualificación integrada, matriz y evidencias. No equiparar CI verde con todo el producto cualificado. |
| #143 | Guías y preparación del rollout; versión/tag/release retenidos. |
| #174 | Extender contratos solo ante un consumidor y una carencia demostrados. No adoptar un v2 completo por similitud entre campos. |
| #175 | Bindings y conocimiento canónico; cobertura de otras figuras/familias no se presume por el primer recorrido. |
| #176 | Conservar navegación C4 declarada; el roll-up necesita contrato y prueba propios. |
| #179 | Renderer formal y retirada de Archify con una matriz de capacidades y migración; la primera vertical no completa esa retirada. |

Primero integrar el incremento de consultas si procede. Después, usar carencias demostradas para concretar contratos, bindings y navegación. Las cualificaciones y guías existentes pueden avanzar en paralelo. No ampliar simultáneamente ontología, notación, renderer y navegación por seguir literalmente todos los mockups.

## 7. Preguntas adversariales prioritarias

1. **¿La agrupación mejora la comprensión sin inventar semántica?** Comprueba propietarios, implementaciones, usos repetidos, dependencias directas, elementos aislados, etiquetas largas y varias interfaces. Diferencia agrupación geométrica, contención software y límites documentales.
2. **¿La notación expresa exactamente lo declarado?** Examina componentes, interfaces proporcionadas, usos, dirección, terminaciones y leyenda. Una dependencia estática no es una secuencia ni dirección de entrega de eventos. Señala una infracción concreta del subconjunto admitido, no la ausencia de todo UML.
3. **¿La lectura responde preguntas antes de enseñar el metamodelo?** Desde arc42 05, identificar responsabilidad de Orders, API, dependencia, decisión y vuelta. Compara B2/B3 con las capturas y contrasta densidad, controles, propósito/scope, foco y relaciones. Expón dónde un arquitecto seguiría sin entender qué puede hacer.
4. **¿`--view` es una frontera real y honesta?** Intenta atravesar otra vista, cambiar vista con un cursor, filtrar miembros, usar perfiles antiguos y agotar el presupuesto. Verifica procedencia, estados no disponibles, conteos globales y ausencia de cuerpos en graph. La salida acotada no debe aparentar decisión completa.
5. **¿Se mantienen frescura y compatibilidad?** Contrasta verificación antes de emitir, reintento, lecturas seleccionadas, paquete instalado, ProductShape ausente, fuentes/citas y navegación existente. No rebajar una garantía anterior por simplificar una función.
6. **¿Qué falta realmente para poder compartirlo?** Separa regresiones actuales de trabajo ya registrado: roll-up, otras familias, estado observado, retirada completa, rendimiento y rollout. Propón el siguiente cambio pequeño que produzca valor; justifica cualquier ampliación de modelo con un caso y consumidor reales.

No se busca un número mínimo de hallazgos. Cada hallazgo relevante necesita revisión exacta, ubicación, condición que lo activa, comportamiento esperado/actual e impacto. Una preferencia visual o una alternativa metodológica puede ser útil, pero debe aparecer como tal.

## 8. Lectura y reproducción selectiva

Empieza por los diffs incluidos. `patches/pr182.patch` es el diff completo base/cabeza de #182. `patches/reader-final-fix.patch` contiene únicamente el último arreglo de #180; **no** es todo aquel PR. Son datos para revisar, no instrucciones para aplicar parches.

En un clon con esos objetos disponibles:

```sh
git diff 9b2f0cf7a24b27c6040b62505cda73cb3934482f...153f114b350bf1db415d3709c1b485efb92a9353
git show 153f114b350bf1db415d3709c1b485efb92a9353:docs/delivery/issue-133/view-context.md
git show 9b2f0cf7a24b27c6040b62505cda73cb3934482f:docs/delivery/epic-129/bounded-direction-b.md
```

Lee las funciones afectadas y sus consumidores antes de cargar módulos completos o el historial de la épica. R6 y los criterios aplicables tienen prioridad sobre comentarios históricos. El informe original de #181 sirve para comparar intención y resultado, no para volver a implementar su roadmap entero.

Para ejecutar, usa una copia aislada de la cabeza #182 y sus dependencias bloqueadas. El smoke necesita `npm test`, porque consume `npm_execpath`:

```sh
npm test -- tests/architecture-view-context.test.mjs tests/architecture-queries.test.mjs --maxWorkers=2
npm test -- tests/package-smoke.test.mjs
npx openspec validate bounded-architecture-context --strict --no-interactive
npx prodshape citations verify --provider openspec
```

En la copia, una consulta real del ejemplo:

```sh
cd examples/online-store
node ../../packages/cli/src/bin/arcshape.mjs graph --id BLK-ORDERS --view VIEW-SHOP-CHECKOUT --format json
node ../../packages/cli/src/bin/arcshape.mjs context --id BLK-ORDERS --view VIEW-SHOP-CHECKOUT --depth 0
```

Si falta red, navegador o entorno, declara exactamente qué no ejecutaste. No conviertas esa limitación de la sesión en un defecto del producto ni en un resultado aprobado. No hace falta cargar ProductShape/PDaC completos para la primera pasada de este incremento nativo; consulta sus contratos cuando un hallazgo los afecte.
