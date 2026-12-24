# Plantillas de artefactos candidatos

Estas plantillas son una propuesta para documentos de apoyo dentro de las secciones arc42. Las portadas actuales `NN-slug/README.md` conservan su frontmatter existente: `title`, `arc42-section`, `description`. El ejemplo está aislado bajo investigación; no añade tipos al modelo PDaC vigente ni instala una extensión de ArcShape.

## Campos comunes

```yaml
---
id: BLK-API
type: building-block
title: API de reservas
summary: Confirma reservas y coordina persistencia y reintentos.
arc42-section: "05"
tags: [reservations, api]
status: draft
---
```

`id` permanece al mover el documento o cambiar su título. `summary` debe explicar cuándo merece la pena abrir el cuerpo. `tags` usa lenguaje de las tareas del equipo. Las relaciones se expresan mediante IDs, con una única dirección de autoría. `status` distingue una propuesta de la documentación aceptada; en el ejemplo todas las instancias son borradores sintéticos.

La unidad de revisión/cita inicial es el documento completo. Si un contrato necesita revisión independiente, puede tener su propio archivo e ID. Una subsección breve que siempre se consulta con su padre puede permanecer en el mismo archivo. Las familias siguientes no son obligatorias en todos los proyectos.

## Campos y cuerpo por familia

| `type` candidato | Campos específicos de frontmatter | Esqueleto del cuerpo |
| --- | --- | --- |
| `architecture-view` | `view-kind`, `includes` | Propósito; selección de elementos; vista/diagrama; explicación de lo visible |
| `stakeholder` | `role`, `concerns` | Expectativas sobre arquitectura; información necesaria; participación en decisiones |
| `constraint` | `category`, `applies-to`, `origin` | Restricción o cita de origen; ámbito; consecuencias; negociabilidad |
| `solution-approach` | `driven-by`, `decisions`, `concepts` | Enfoque; objetivos atendidos; costes; enlaces a detalles mantenidos en su origen |
| `participant` | `category`, referencia opcional a actor existente | Papel en la interacción; intercambios; límite del sistema |
| `building-block` | `part-of`, `category` | Responsabilidad; límites; enlaces a interfaces; interior opcional; relación con código |
| `interface` | `owner`, referencias a contratos técnicos existentes | Operaciones/mensajes; garantías; errores; compatibilidad; enlace al contrato técnico |
| `connection` | `mode`, `source`, `destination`, interfaces opcionales | Propósito de la comunicación; datos; restricciones del canal |
| `runtime-scenario` | `uses-interfaces` en casos simples, o pasos que referencian interacciones | Disparador; precondiciones; secuencia; variantes/fallos; resultado |
| `deployment-environment` | `category`, alcance del entorno | Ámbito del entorno; límites; variantes; enlaces a infraestructura |
| `infrastructure-node` | `part-of`, `category` | Responsabilidad; configuración relevante; capacidad y límites |
| `deployment` | `software`, `target`, `environment` | Asignación y motivos; configuración; diferencia entre diseño y estado observado |
| `crosscutting-concept` | `applies-to`, `uses-terms` | Problema; mecanismo común; reglas de aplicación; excepciones; ejemplos |
| `architecture-decision` | `decides-for`, `motivated-by`, `supersedes` si corresponde | Contexto; alternativas; decisión propuesta; consecuencias; estado |
| `quality-scenario` | `concerns`, `uses-scenario`, origen de producto si existe | Contexto; fuente/estímulo; respuesta; medida; cómo evaluar |
| `risk` / `technical-debt` | `affects`, `priority` | Condición; consecuencia; probabilidad/impacto si conocidos; medidas y seguimiento |
| `technical-term` | Alias opcionales; referencia externa si ya existe definición | Definición técnica y ámbito; ejemplos; límites de significado |

`includes` selecciona elementos para una vista; no significa composición. `part-of` sí declara composición lógica. `deployment` declara asignación a infraestructura. Las interfaces se recuperan inversamente desde `owner`; no se mantiene otra lista manual en el bloque.

## Bloque

```yaml
part-of: BLK-BOOKING
category: service
```

Cuerpo: responsabilidad y límites de la caja negra; enlaces a interfaces derivables del índice; descomposición opcional. Al abrir el bloque como caja blanca se muestran sus hijos mediante `part-of`. No se crea un segundo objeto para esa vista.

## Interfaz

```yaml
owner: BLK-API
```

Cuerpo: firma o referencia OpenAPI; garantías de confirmación, consistencia o idempotencia; errores y compatibilidad. El cuerpo o el contrato técnico ya existente mantiene los detalles; no se introduce otra notación para describir la interfaz.

## Escenario

```yaml
steps:
  - relationship: LINK-CUSTOMER-API
    direction: source-to-destination
    summary: El cliente solicita confirmar la reserva.
  - relationship: LINK-API-STORE
    direction: source-to-destination
    summary: El servicio intenta persistir la reserva.
branches:
  - Si el almacén no responde, se conserva el resultado como desconocido para el cliente.
```

De CALM se toma la idea de que los pasos referencien relaciones ya definidas. La secuencia y sus variantes permanecen en Markdown. La identidad del escenario no depende de la numeración 6.1 o 6.2. Un caso sencillo puede citar interfaces directamente; cuando hay pasos detallados que referencian interacciones, la lista de interfaces se deriva en lugar de mantenerse otra vez a mano.

## Concepto y relaciones transversales

```yaml
applies-to: [BLK-API, IF-RESERVE]
uses-terms: [TERM-IDEMPOTENCY]
```

El concepto define cómo se aplica el mecanismo a esos elementos. Los bloques no duplican su explicación. Un ADR puede apuntar al concepto mediante `decides-for`; un riesgo puede señalarlo mediante `affects`. El árbol editorial los mantiene en secciones diferentes, el grafo permite reunirlos para una tarea.

## Calidad sin segunda definición de producto

Un escenario arquitectónico puede evaluar elementos concretos y asignaciones de presupuesto. Cuando el compromiso ya está definido en ProductShape, se cita su artefacto con el mecanismo vigente en lugar de redactar otra obligación equivalente. El escenario de runtime describe qué ocurre; el de calidad añade condición y criterio medible. Si la verificación de producto ya contiene exactamente ese escenario, una vista arquitectónica puede referenciarlo y añadir únicamente su asignación a elementos.

## Relaciones y citas

Las relaciones anteriores sirven para navegar y seleccionar contexto. Una cita fijada a revisión es otra operación: identifica qué versión se utilizó. El patrón de citas de ProductShape es aprovechable; su extensión a estos objetivos se diseñaría explícitamente y no se presenta como una capacidad ya soportada por el CLI.
