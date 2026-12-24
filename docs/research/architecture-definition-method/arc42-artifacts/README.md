# De las subsecciones arc42 a artefactos Markdown relacionados

Propuesta concreta del 15 de diciembre de 2026. Prioridad: mejorar ArcShape mediante artefactos Markdown granulares, templatizados y relacionados, siguiendo el patrón útil de ProductShape. PDaC y ProductShape pueden beneficiarse de lo aprendido. arc42 y CALM son fuentes de conceptos; no se propone incorporar el formato, herramientas o dependencias de CALM ni crear otra metodología ADaC. Estos tipos y campos son candidatos, no cambios ya aplicados al contrato actual.

## Punto de partida corregido

El mantenedor ya ha observado ahorro de tokens y mejor selección de contexto al dividir documentación y usar frontmatter. Ese resultado de su práctica se toma como punto de partida. La tarea pendiente aquí es definir unidades arquitectónicas coherentes y sus relaciones, aprovechando arc42 y CALM. No se repite un ensayo general para decidir si la lectura selectiva merece existir.

Las guías instaladas de ArcShape ya permiten leer portadas de sección y seleccionar tips/ejemplos por sus metadatos. Los artefactos propuestos aplicarían esa misma lectura progresiva a **la arquitectura documentada del sistema**. El índice y el frontmatter permitirían descartar documentos antes de cargar sus cuerpos.

## Árbol propuesto

El árbol organiza documentos. Los nombres entre corchetes son familias de artefactos propuestas. Las carpetas intermedias son agrupaciones opcionales, no nuevos tipos. Los nombres concretos son ejemplos, no subsecciones oficiales obligatorias. La tabla posterior identifica conceptos de CALM aprovechables sin incorporar su tecnología.

```text
docs/architecture/
├── README.md                                  índice general
├── 01-introduction-and-goals/
│   ├── README.md
│   ├── requirements-overview.md                [vista de referencias a producto]
│   ├── quality-goals.md                        [selección de objetivos existentes]
│   └── stakeholders/
│       └── operations.md                      [interesado y preocupaciones]
├── 02-constraints/
│   ├── README.md
│   ├── technical/platform.md                  [restricción técnica]
│   ├── organizational/operating-model.md       [restricción organizativa]
│   └── conventions/api-versioning.md          [convención]
├── 03-context-and-scope/
│   ├── README.md
│   ├── business-context.md                    [vista de contexto de negocio]
│   ├── technical-context.md                   [vista de contexto técnico]
│   └── neighbours/
│       ├── customer.md                        [participante]
│       └── payment-provider.md                [sistema externo]
├── 04-solution-strategy/
│   ├── README.md
│   └── modular-monolith.md                    [enfoque; referencias a ADR/conceptos]
├── 05-building-block-view/
│   ├── README.md
│   ├── booking/
│   │   ├── README.md                          [bloque: caja negra + enlaces a interior]
│   │   ├── api.md                             [bloque: servicio]
│   │   ├── store.md                           [bloque: almacén]
│   │   └── interfaces/
│   │       ├── reserve.md                     [interfaz/contrato]
│   │       └── storage.md                     [interfaz/contrato]
│   └── connections/
│       └── api-to-store.md                    [interacción con extremos]
├── 06-runtime-view/
│   ├── README.md
│   ├── create-reservation.md                  [escenario con pasos referenciados]
│   ├── retry-reservation.md                   [escenario]
│   ├── startup.md                             [escenario operativo]
│   └── storage-unavailable.md                 [escenario de fallo]
├── 07-deployment-view/
│   ├── README.md
│   └── production/
│       ├── README.md                          [entorno + vista de despliegue]
│       ├── app-host.md                        [infraestructura]
│       ├── data-host.md                       [infraestructura]
│       └── api-on-app-host.md                 [asignación software–infraestructura]
├── 08-crosscutting-concepts/
│   ├── README.md
│   ├── authentication.md                      [concepto transversal]
│   ├── idempotency.md                         [concepto transversal]
│   ├── event-handling.md                      [concepto transversal]
│   ├── persistence.md                         [concepto transversal]
│   └── observability.md                       [concepto transversal]
├── 09-architecture-decisions/
│   ├── README.md
│   ├── ADR-0001-single-writer.md               [decisión con relaciones]
│   └── ADR-0002-idempotency-window.md          [decisión]
├── 10-quality-requirements/
│   ├── README.md
│   ├── quality-overview.md                    [vista/árbol de calidad por referencias]
│   └── scenarios/
│       ├── reservation-latency.md             [escenario de calidad]
│       ├── retry-same-reservation.md          [escenario de calidad]
│       └── add-payment-provider.md            [escenario de modificabilidad]
├── 11-risks-and-technical-debt/
│   ├── README.md
│   ├── idempotency-window.md                  [riesgo]
│   └── duplicated-adapters.md                 [deuda técnica]
└── 12-glossary/
    ├── README.md
    └── idempotency-key.md                     [término técnico]
```

Una instancia usa las ramas que necesita. El árbol no exige crear archivos vacíos ni un archivo por cada encabezado. Un `README.md` de un bloque puede contener su caja negra y enlazar su descomposición: es el **mismo bloque**, observado desde fuera y desde dentro. Los niveles 1/2/3 son posiciones en la descomposición, no clases distintas ni partes de su ID.

## De dónde sale cada familia

| Sección oficial | Unidad propuesta | Qué justifica extraerla |
| --- | --- | --- |
| [1](https://docs.arc42.org/section-1/) | Vista de requisitos, selección de objetivos, interesado/preocupaciones | 1.1, 1.2 y 1.3 distinguen esos contenidos; el resumen puede referir fuentes existentes |
| [2](https://docs.arc42.org/section-2/) | Restricción o convención | La guía permite agrupar restricciones técnicas, organizativas y convenciones; la clasificación puede ser un campo, no tres tipos |
| [3](https://docs.arc42.org/section-3/) | Vistas de contexto, participante/sistema externo, intercambio/interfaz | 3.1 y 3.2 separan contexto de negocio y técnico; ambos pueden reutilizar los mismos participantes |
| [4](https://docs.arc42.org/section-4/) | Enfoque de solución | Se relaciona con objetivos, escenarios y detalles; las razones de una decisión pueden vivir una sola vez en el ADR |
| [5](https://docs.arc42.org/section-5/) | Bloque, interfaz, interacción, vista de descomposición | Hay plantillas explícitas de caja negra y blanca y refinamiento recursivo; la plantilla de interfaz detallada sería nuestra adaptación |
| [6](https://docs.arc42.org/section-6/) | Escenario de ejecución | La guía propone unidades 6.1…6.n: comportamiento relevante, operación y fallos |
| [7](https://docs.arc42.org/section-7/) | Entorno, infraestructura, asignación de software | Se distinguen infraestructura y mapping de bloques; hay refinamiento y variantes por entorno |
| [8](https://docs.arc42.org/section-8/) | Concepto transversal | Un tema relevante por subsección; afecta a varios bloques. Autenticación, persistencia o eventos son instancias, no nuevos tipos universales |
| [9](https://docs.arc42.org/section-9/) | Decisión arquitectónica | Registro individual con contexto, alternativas/criterios, estado y consecuencias |
| [10](https://docs.arc42.org/section-10/) | Vista de calidad y escenario medible | 10.1 organiza; 10.2 concreta escenarios de uso y cambio. La exigencia existente en producto se cita |
| [11](https://docs.arc42.org/section-11/) | Riesgo o deuda | Un elemento priorizable, relacionado con lo que amenaza y las medidas propuestas |
| [12](https://docs.arc42.org/section-12/) | Término técnico o referencia a término de dominio | Definición reutilizable; si ya está en ProductShape, la referencia evita otra definición editable |

Las subsecciones y ejemplos de arc42 fundamentan las unidades, pero arc42 no prescribe este registro de tipos, estos prefijos o el frontmatter. Esa parte es nuestra propuesta. La guía y ejemplos oficiales son de Gernot Starke y los contribuidores de arc42, con licencia CC BY-SA 4.0. Este documento adapta su organización con atribución; no copia las páginas completas. Las referencias instaladas de ArcShape conservan su propio registro de fuentes y licencia.

## Relaciones que atraviesan el árbol

| Relación candidata | Autoría única | Qué permite recuperar |
| --- | --- | --- |
| Bloque `part-of` bloque | En el hijo | Descomposición y vecinos |
| Interfaz `owner` bloque | En la interfaz | Contratos de un bloque |
| Interacción `source`/`destination` | En la interacción cuando necesita identidad propia | Dependencias y pasos de flujos |
| Escenario `uses-interfaces` o pasos referenciados | En el escenario | Comportamiento que usa interfaces o interacciones ya definidas |
| Despliegue `software` → `target` | En la asignación | Qué bloque va a qué infraestructura |
| Concepto `applies-to` elementos | En el concepto | Elementos sujetos al mecanismo transversal |
| ADR `decides-for` elementos | En el ADR | Razones y decisiones relevantes al cambiar un elemento |
| Escenario de calidad `concerns` elementos | En el escenario | Evaluación de contratos y mecanismos relevantes |
| Riesgo `affects` elementos | En el riesgo | Consecuencias y limitaciones pendientes |

Los sentidos inversos se calculan. `part-of` no equivale a `deployed-in`: un servicio pertenece lógicamente a un sistema y se asigna a una infraestructura. El árbol de carpetas tampoco implica ninguna de esas dos relaciones. Cambiar de carpeta no debe cambiar la identidad ni reescribir topología.

Un cambio de interfaz puede conducir al escenario que la usa, al concepto que la condiciona, al ADR que decidió el mecanismo, a una comprobación de calidad y al riesgo pendiente. Esas relaciones expresan **relevancia para revisión**, no que todos los documentos alcanzados deban modificarse ni que ya se haya demostrado impacto semántico.

## Qué conceptos de CALM hacemos nuestros en ArcShape

La referencia conceptual es la documentación oficial de [CALM: conceptos](https://calm.finos.org/core-concepts/). Se seleccionan las distinciones útiles para nuestro problema y se expresan mediante artefactos y relaciones de ArcShape.

| Artefacto de ArcShape | Concepto aprovechable de CALM | Cómo lo expresamos en nuestros Markdown |
| --- | --- | --- |
| Sistema, servicio, almacén, participante | Elementos identificados y tipados | Artefacto con ID, responsabilidad y categoría; un interesado que solo revisa no necesita ser un participante del sistema |
| Descomposición | Composición diferenciada de otras relaciones | `part-of` en el bloque hijo; caja negra y caja blanca son vistas del mismo bloque |
| Interfaz | Extremo de interacción con identidad propia | Contrato Markdown con `owner`; operaciones, garantías, errores y compatibilidad |
| Interacción | Conexión con origen, destino e interfaces | Referencias entre IDs; se documentan canal y propósito cuando sean relevantes |
| Despliegue | Asignación distinta de composición | Referencias `software`, `target`, `environment`; el bloque lógico conserva identidad |
| Escenario | Pasos que usan relaciones ya definidas | Secuencia en Markdown con IDs, alternativas, fallos y condiciones; no se redefine la topología |
| Control aplicable | Política o condición asociada a elementos | Aprovechar una restricción o concepto existente con ámbito y forma de comprobarlo; crear un tipo solo si tiene utilidad propia |
| Decisión e historia | Referencias a decisiones y estados | ADR existente con relaciones a los elementos afectados; historia y arquitectura vigente se distinguen |
| Calidad, estrategia, riesgo, deuda, glosario | CALM no obliga a reorganizarlos | Se conservan las unidades útiles de arc42 y se relacionan con el resto |

El resultado es un árbol de artefactos de ArcShape y un grafo de relaciones en el mismo patrón de Markdown/frontmatter que ya resulta útil en ProductShape. Tomar estos conceptos no exige adoptar nombres de campos, schemas, JSON, un CLI o una segunda fuente de verdad de CALM. La terminología de la tabla identifica la procedencia conceptual, no una dependencia.

## Frontmatter que permite seleccionar antes de leer

```yaml
---
id: IF-RESERVE
type: interface
title: Confirmar una reserva
summary: Contrato de confirmación y reintento de reservas mediante una clave idempotente.
arc42-section: "05"
tags: [reservations, api, idempotency]
status: draft
owner: BLK-API
---
```

`summary`, `type`, `tags`, ubicación e IDs de relaciones permiten decidir qué cuerpos cargar. Una consulta sobre reintentos puede seleccionar esta interfaz y expandir a concepto, escenario, ADR, calidad y riesgo. Una consulta sobre despliegue puede empezar por sección 07 y traer los mismos bloques por sus IDs, sin cargar conceptos ajenos.

Los campos son candidatos de investigación. El cuerpo sigue siendo necesario para entender las garantías: el frontmatter guía la selección, no sustituye toda la explicación.

Las [plantillas propuestas](templates.md) separan campos comunes y campos por familia. El [ejemplo relacionado](worked-example.md) muestra una interfaz, un concepto, una decisión, escenarios y un riesgo como artefactos Markdown. Sus nombres e instancias son sintéticos.

## Qué merece probar después del encaje estructural

1. **Frontera de granularidad:** una interfaz extensa puede separarse por contrato; dos párrafos siempre consultados juntos pueden permanecer juntos. La unidad depende de identidad, reutilización y selección, no de contar encabezados.
2. **Identidad compartida:** un bloque aparece en estructura, runtime y despliegue con el mismo ID. Las vistas lo referencian; no crean tres copias editables.
3. **Relaciones suficientes:** comprobar que un cambio permite recuperar contratos, escenarios, conceptos y decisiones relevantes, sin tener que abrir secciones completas.
4. **Citas a arquitectura:** fijar unidad y revisión de bloque, interfaz o concepto y comprobar obsolescencia sin extender clandestinamente la gramática `pdac:cite`.
5. **Cambio que atraviesa secciones:** modificar idempotencia y recuperar los artefactos relacionados conservando el resto fuera del contexto inicial.

El siguiente trabajo metodológico concreto consiste en estabilizar las familias, sus plantillas y relaciones a partir de este árbol. La distribución entre PDaC, ArcShape y ProductShape se puede resolver sobre ese material, en lugar de decidirla sobre una abstracción sin artefactos.
