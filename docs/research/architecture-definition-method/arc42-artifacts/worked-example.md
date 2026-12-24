# Un cambio que atraviesa artefactos de ArcShape

Ejemplo sintético, con campos propuestos. Son artefactos Markdown de ArcShape; no implementa CALM, añade dependencias o amplía la gramática normativa PDaC. En estos extractos se omiten los campos comunes `title`, `summary`, `tags` y `status` para destacar las relaciones. Una instancia real los incluiría como muestra la [plantilla común](templates.md).

## Estructura: un bloque y su interfaz

Archivo candidato `05-building-block-view/booking/api.md`:

```yaml
id: BLK-API
type: building-block
arc42-section: "05"
category: service
part-of: BLK-BOOKING
```

El cuerpo explica la responsabilidad de la API. Su composición lógica es independiente de la carpeta o máquina donde se ejecute. `BLK-BOOKING` sería el bloque padre, documentado una sola vez.

Archivo candidato `05-building-block-view/booking/interfaces/reserve.md`:

```yaml
id: IF-RESERVE
type: interface
arc42-section: "05"
owner: BLK-API
```

El contrato explica operaciones, errores y garantías: en este diseño propuesto, repetir la misma clave durante 24 horas recupera el mismo resultado. Una pérdida de respuesta no permite deducir que la reserva no se confirmó.

## Mecanismo compartido

Archivo candidato `08-crosscutting-concepts/idempotency.md`:

```yaml
id: CONCEPT-IDEMPOTENCY
type: crosscutting-concept
arc42-section: "08"
applies-to: [BLK-API, IF-RESERVE]
```

El cuerpo explica el mecanismo de asociación entre clave y resultado, persistencia, expiración y tratamiento de reintentos. El contrato publica la garantía; el concepto explica cómo se consigue. Son afirmaciones diferentes y se relacionan.

## Decisión y razones

Archivo candidato `09-architecture-decisions/ADR-0001-idempotency-window.md`:

```yaml
id: ADR-0001
type: architecture-decision
arc42-section: "09"
decides-for: [CONCEPT-IDEMPOTENCY]
motivated-by: [QUAL-RETRY]
```

El ADR propone 24 horas frente a otras alternativas y registra coste de almacenamiento, supuestos y consecuencias. Es un borrador de ejemplo, no una aceptación real.

## Ejecución y calidad

Archivo candidato `06-runtime-view/retry-reservation.md`:

```yaml
id: RUN-RETRY
type: runtime-scenario
arc42-section: "06"
uses-interfaces: [IF-RESERVE]
```

El cuerpo describe primera solicitud, confirmación, pérdida de respuesta y repetición. Puede tener pasos referenciados, alternativas y fallos; no necesita redefinir los bloques.

Archivo candidato `10-quality-requirements/scenarios/retry.md`:

```yaml
id: QUAL-RETRY
type: quality-scenario
arc42-section: "10"
concerns: [IF-RESERVE]
uses-scenario: [RUN-RETRY]
```

El cuerpo concreta contexto, estímulo, respuesta y medida: una repetición dentro de 60 segundos debe recuperar el mismo identificador y evitar una segunda reserva. Si ese criterio ya está en ProductShape, se cita allí y aquí se mantiene solamente la asignación arquitectónica que falte.

## Riesgo

Archivo candidato `11-risks-and-technical-debt/late-retry.md`:

```yaml
id: RISK-LATE-RETRY
type: risk
arc42-section: "11"
affects: [CONCEPT-IDEMPOTENCY, QUAL-RETRY]
```

El cuerpo trata reintentos posteriores a la ventana y medidas posibles. Documenta una limitación; no cambia silenciosamente la garantía del contrato.

## Qué reúne una tarea

Petición: «ampliar la ventana de idempotencia». El frontmatter permite seleccionar interfaz, concepto, ADR, escenario y riesgo por tema y relaciones. Los índices devuelven las referencias inversas sin mantenerlas a mano. El contexto puede incorporar esos cuerpos y los del bloque/almacén pertinentes, dejando fuera despliegue, autenticación u otras subsecciones si no son relevantes.

La tarea pone en cuestión el contrato, el mecanismo, la justificación del plazo y la limitación conocida. No implica que haya que reescribir todo lo seleccionado. Si el mismo bloque aparece en runtime o despliegue, conserva su ID. Este es el patrón concreto a trasladar desde ProductShape a ArcShape: artefactos identificados, descripción seleccionable, relaciones explícitas y citas a revisiones cuando proceda.
