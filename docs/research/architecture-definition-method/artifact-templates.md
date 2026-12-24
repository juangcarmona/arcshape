# Plantillas propuestas de artefactos

Estas plantillas son originales de esta investigación. Son una propuesta de estructura mínima, informada por los conceptos citados en el dossier; no son copias de plantillas de TOGAF, de un toolkit retirado ni una distribución nueva de la plantilla arc42. No están instaladas como skills o assets de ArcShape.

El sobre `architecture` pertenece al contrato experimental [v0-research](method-contract.md). Ningún ejemplo implica una decisión aceptada, un objetivo aprobado o una prueba ejecutada. Los textos entre `<...>` se sustituyen con evidencia o decisiones reales. Los nombres de roles se resuelven mediante la política del repositorio.

Estas son las plantillas de la variante Markdown. Si el comparador selecciona CALM para la fuente estructural, se conservarán allí los datos que le pertenecen y estas fichas enlazarán esa fuente; no se rellenarán dos copias manuales equivalentes.

## 1. Elemento significativo

Ubicación sugerida: `docs/architecture/05-building-block-view/elements/<id>.md`; un sistema externo puede pertenecer a sección 03.

```markdown
---
id: ARC-ELEM-<ID>
title: <Nombre del elemento>
architecture:
  schema: arcshape-architecture/v0-research
  kind: element
  record-state: draft
  basis: proposed
  owner: <rol>
  subkind: <system|container|component|module|store|external-system>
  relations: []
---

# <Nombre>

## Responsabilidad y frontera
<Qué responsabilidad concentra; entradas y salidas relevantes; qué queda fuera.>

## Contratos e interacciones
<Referencias a contratos provistos/consumidos; operaciones relevantes.>

## Datos y confianza
<Datos que posee o procesa; identidad, permisos y frontera de confianza.>

## Decisiones y reglas aplicables
<Referencias, sin copiar sus cuerpos.>

## Mapping a realización
<Fuentes, revisión y alcance; distinguir módulo, proceso y despliegue.>

## Incertidumbres
<Qué está observado, inferido, propuesto o pendiente de confirmar.>
```

Se puede reducir a responsabilidad, contratos y evidencia si los demás apartados no aportan información. No se crea una ficha por cada clase. La ficha de un módulo no se reutiliza como ficha de una instancia de ejecución.

## 2. Contrato de interacción

Ubicación: sección 05 junto al elemento responsable, o sección 08 si es transversal. Si ya existe OpenAPI, AsyncAPI, protobuf u otro contrato nativo, la ficha explica propiedad, semántica y evolución y referencia la fuente; no vuelve a copiar su esquema.

```markdown
---
id: ARC-CONTRACT-<ID>
title: <Nombre del contrato>
architecture:
  schema: arcshape-architecture/v0-research
  kind: contract
  record-state: draft
  basis: proposed
  owner: <rol proveedor>
  relations: []
---

# <Nombre>

## Propósito y alcance
<Acuerdo estable que necesitan proveedor y consumidores.>

## Fuente y participantes
<Esquema/protocolo nativo, revisión, proveedor autorizado y consumidores conocidos.>

## Operaciones, mensajes y semántica
<Datos, invariantes, orden, idempotencia, transacciones y garantías relevantes.>

## Errores y fallos
<Timeouts, reintentos, cancelación, disponibilidad parcial y compensación.>

## Seguridad y propiedad de datos
<Autenticación, autorización, límites de divulgación y autoridad sobre los datos.>

## Compatibilidad y evolución
<Qué cambio se considera incompatible; versiones coexistentes; retirada.>

## Verificación y límites
<Referencias a comprobaciones; obligaciones todavía no evaluadas.>
```

Una firma API igual puede ocultar un cambio de latencia, seguridad o consistencia. El contrato registra las garantías arquitectónicamente relevantes, aunque no figuren en el esquema de mensajes.

## 3. Regla o restricción arquitectónica

Ubicación: sección 02 para restricciones de diseño y sección 08 para reglas y mecanismos transversales.

```markdown
---
id: ARC-RULE-<ID>
title: <Condición que debe mantenerse>
architecture:
  schema: arcshape-architecture/v0-research
  kind: rule
  record-state: draft
  basis: proposed
  owner: <rol>
  relations:
    - id: REL-<ID>
      type: governs
      target: <ID de elemento o contrato>
---

# <Condición>

## Enunciado
<Condición verificable; evitar «usar buenas prácticas» sin criterio.>

## Motivo y autoridad
<Decisión y/o requisito de producto que la sustentan.>

## Alcance
<Población explícita o selector versionado, inclusiones y exclusiones.>

## Excepciones
<Registro autorizado, motivo, revisión y expiración; o «ninguna registrada».>

## Cómo comprobarla
<Verificación, cobertura y límites; controles manuales necesarios.>
```

Una regla global requiere un selector explícito. No se interpreta una lista ausente como «todo». Si no se conoce la población, la revisión queda parcial.

## 4. ADR con relaciones

Ubicación obligatoria del proyecto: `docs/architecture/09-architecture-decisions/ADR-NNNN-<titulo>.md`; añadirlo al índice al incorporarlo realmente.

```markdown
---
id: ADR-NNNN
title: <Decisión concreta>
status: Proposed
date: "<fecha real>"
deciders: []
architecture:
  schema: arcshape-architecture/v0-research
  kind: decision
  record-state: draft
  basis: proposed
  owner: <rol>
  relations: []
---

# ADR-NNNN: <Decisión concreta>

## Contexto
<Hechos, fuentes, preocupaciones, fuerzas, restricciones y preguntas abiertas.>

## Decisión
<Alternativa seleccionada y alcance. Mientras no haya autorización, propuesta.>

## Alternativas consideradas
<Para cada alternativa: beneficio, coste y motivo de elección/descarte.>

## Consecuencias
<Beneficios, costes, riesgos, atributos que compiten y trabajo necesario.>

## Supuestos y condiciones de revisión
<Qué tendría que cambiar para reconsiderar la decisión.>

## Referencias
<Escenarios, elementos, contratos, producto y decisiones previas.>
```

Se conserva el contrato ADR existente. `Accepted` requiere autoridad real y coherencia de `basis`; no se infiere de la publicación de Markdown. La definición de un contrato vigente evita obligar a todos los consumidores a interpretar el historial completo del ADR.

## 5. Escenario de calidad

Ubicación: `docs/architecture/10-quality-requirements/scenarios/<id>.md`. Los seis componentes del escenario siguen la tradición de QAW; los apartados de procedencia e impacto son la composición de esta propuesta. [Informe QAW original](https://www.sei.cmu.edu/documents/716/2003_005_001_14249.pdf).

```markdown
---
id: ARC-QS-<ID>
title: <Respuesta importante bajo una condición>
architecture:
  schema: arcshape-architecture/v0-research
  kind: quality-scenario
  record-state: draft
  basis: proposed
  owner: <rol>
  relations: []
---

# <Escenario>

## Procedencia y prioridad
<Cita al requisito de producto o preocupación; quién establece objetivo y prioridad.>

## Escenario
| Parte | Definición |
| --- | --- |
| Fuente | <Quién o qué origina el estímulo> |
| Estímulo | <Evento que exige una respuesta> |
| Entorno | <Condiciones de carga, fallo y operación> |
| Objeto | <Elementos o contratos afectados> |
| Respuesta | <Qué debe hacer el sistema> |
| Medida | <Criterio observable acordado; si falta, marcar pendiente> |

## Enfoque y compromisos
<Decisiones y mecanismos que intentan conseguirla; atributos perjudicados.>

## Verificación
<Método, cargas/condiciones, datos, criterio de aceptación y evidencia esperada.>

## Supuestos y límites
<Cuándo deja de ser representativa la evaluación.>
```

No se inventan umbrales de latencia, disponibilidad o tiempo de recuperación. Si no existen, el escenario es una propuesta con esa decisión pendiente. Un resultado puede ser cualitativo o de coste de cambio, siempre que tenga un criterio acordado y un alcance definido.

## 6. Definición de verificación

Ubicación: sección 10 o subdirectorio de evidencia de la sección propietaria. La definición es durable; sus resultados son registros separados.

```markdown
---
id: ARC-VERIFY-<ID>
title: <Comprobación de una afirmación delimitada>
architecture:
  schema: arcshape-architecture/v0-research
  kind: verification
  record-state: draft
  basis: proposed
  owner: <rol evaluador>
  relations:
    - id: REL-<ID>
      type: verifies
      target: <regla, contrato o escenario>
---

# <Comprobación>

## Pregunta y criterio
<Afirmación que se contrasta y criterio pass/fail/inconclusive.>

## Método e inputs
<Prueba, inspección, simulación o análisis; versiones y datos necesarios.>

## Alcance y cobertura
<Paquetes, rutas, entornos, configuraciones; partes no observadas.>

## Ejecución o revisión
<Procedimiento reproducible o guía de revisión humana.>

## Interpretación y límites
<Qué sostendría un resultado favorable y qué no se evalúa.>
```

## 7. Resultado de evidencia

Formato ilustrativo de recibo. Se genera únicamente al ejecutar o realizar una revisión real; un documento de investigación no lo rellena como si esa revisión hubiera sucedido.

```yaml
schema: arcshape-evidence/v0-research
id: <identidad de resultado real>
verification-ref: <model-id + verification-id>
verification-digest: <digest generado>
subjects:
  - ref: <objeto comprobado>
    digest: <digest del registro>
implementation:
  repository: <repositorio real>
  revision: <SHA real>
environment: <entorno y configuración identificados>
method-version: <versión del evaluador o procedimiento>
decisive-inputs: <configuración, datos, dependencias y supuestos fijados>
performed-at: <fecha real>
performed-by: <identidad de ejecución o revisor autorizado>
result: <pass|fail|inconclusive|not-run>
coverage: <ámbito observado y exclusiones>
artifact: <localizador de informe>
artifact-digest: <digest del informe>
limitations: <límites que deben acompañar el resultado>
reassess-when: <cambios o condiciones que invalidan su aplicabilidad>
```

Un hash permite detectar cambios de contenido; no autentica por sí mismo al evaluador. Un `pass` de staging no acredita producción. Un resultado puede conservar bytes y dejar de ser aplicable por cambios de configuración, carga o supuestos. Si el almacenamiento real de resultados pertenece al CI u otro sistema, ArcShape referencia ese resultado y conserva procedencia, sin duplicar la autoridad del sistema de ejecución.

## 8. Escenario de ejecución

Ubicación: sección 06. Se documentan los caminos de mayor valor por fallo, seguridad, calidad o coordinación.

```markdown
---
id: ARC-RUNTIME-<ID>
title: <Flujo significativo>
architecture:
  schema: arcshape-architecture/v0-research
  kind: runtime-scenario
  record-state: draft
  basis: proposed
  owner: <rol>
  relations: []
---

# <Flujo>

## Disparador y condiciones
<Qué inicia el flujo; entorno y supuestos.>

## Participantes y contratos
<IDs canónicos, roles y acuerdos que utiliza el flujo.>

## Recorrido
<Secuencia o estados; diagramas según la canalización vigente.>

## Fallos y recuperación
<Timeouts, estados parciales, compensación y comportamiento seguro.>

## Calidad y evidencia
<Escenarios que ilustra; observaciones disponibles y cobertura.>
```

## 9. Asignación o despliegue

Ubicación: sección 07. Separa el diseño de topología de las instancias observadas.

```markdown
---
id: ARC-ALLOC-<ID>
title: <Asignación de una unidad a un entorno>
architecture:
  schema: arcshape-architecture/v0-research
  kind: allocation
  record-state: draft
  basis: proposed
  owner: <rol>
  relations: []
---

# <Asignación>

## Unidad y destino
<Elemento desplegable, nodo/servicio y entorno, por IDs.>

## Topología y recursos
<Cardinalidad, aislamiento, red, almacenamiento y límites compartidos.>

## Identidad y seguridad
<Roles de ejecución, fronteras y aprovisionamiento por referencias seguras.>

## Fallos, observabilidad y operación
<Dependencias de entorno, recuperación, runbooks y escenarios.>

## Realización observada
<Revisión de manifiesto y recibo real de despliegue/observación; o desconocida.>
```

Los secretos no forman parte del artefacto. Una réplica nueva no necesita una identidad durable de diseño si solo es un hecho operacional; el resultado de observación puede registrar sus instancias.

## 10. Riesgo o supuesto compartido

Ubicación: sección 11; las decisiones dependientes lo referencian.

```markdown
---
id: ARC-ASSUMPTION-<ID>
title: <Supuesto que condiciona decisiones>
architecture:
  schema: arcshape-architecture/v0-research
  kind: assumption
  record-state: draft
  basis: proposed
  owner: <rol>
  relations: []
---

# <Supuesto>

## Afirmación y fundamento
<Qué se supone, fuentes y grado de incertidumbre.>

## Exposición
<Decisiones/escenarios dependientes y consecuencias si resulta falso.>

## Cómo detectarlo
<Indicador, observación o revisión que lo pondría en cuestión.>

## Respuesta y revisión
<Responsable, mitigación y condición/fecha de reconsideración.>
```

Un riesgo usa el mismo patrón mínimo, explicitando evento, consecuencia y mitigación. No se exige una probabilidad numérica sin datos.

## 11. Vista y perspectiva

Ubicación: sección de la vista. Una perspectiva es una convención de selección e interpretación; una vista aplica esa convención a una base concreta. Es válido empezar con perspectivas implícitas conocidas y documentarlas solo cuando necesiten reglas adicionales.

```markdown
---
id: ARC-VIEW-<ID>
title: <Pregunta que ayuda a responder>
architecture:
  schema: arcshape-architecture/v0-research
  kind: view
  record-state: draft
  basis: proposed
  owner: <rol>
  viewpoint: <perspectiva y versión>
  relations: []
---

# <Vista>

## Destinatarios y preocupación
<Quién necesita la vista y para qué decisión.>

## Selección y alcance
<Base, entidades, relaciones, filtros, agregación y omisiones deliberadas.>

## Notación y mapping
<Leyenda; alias visual → ID canónico; relaciones declaradas/derivadas.>

## Representación
<Fuente visual según formato actual del proyecto o proyección generada.>

## Consistencia y límites
<Qué comprueba el adaptador y qué parte requiere revisión manual.>
```

## 12. Propuesta de cambio e impacto revisado

Se propone un formato conceptual; la ubicación e integración con el proceso SDD deben decidirse antes de incorporarlo al producto.

```markdown
# <Cambio arquitectónico propuesto>

## Base e intención
<Modelo, revisión base, problema, autoridad y relación con cambio de producto si existe.>

## Alternativas y decisión propuesta
<Escenarios de calidad, compromisos y preguntas abiertas.>

## Delta
<Registros futuros completos; añadidos, modificados, retirados y sucesores.>

## Impacto
| Candidato | Causa/camino | Dictamen | Motivo y revisión |
| --- | --- | --- | --- |
| <ID> | <relación y versiones> | <affected/unaffected/unknown> | <responsable y evidencia> |

## Verificación y realización
<Pruebas, revisión, despliegue y observación requeridos; cada estado separado.>

## Aprobación
<Política aplicable y registro auténtico de decisión cuando exista.>
```

El ledger de no afectación fija contenido y política; no basta con que una fila conserve el mismo ID. El CLI propuesto comprobaría esas correspondencias y la presencia de respuesta, sin adjudicarse la valoración del argumento.
