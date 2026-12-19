---
status: reference-inspiration
language: es
source: owner-provided-attachment
conversation: https://chatgpt.com/c/6b25af28-c568-83eb-8b04-9935afb62d3f
authority: not-an-approved-specification
---

The owner supplied the following document as inspiration. The conversation URL returned a login page during verification; this local copy preserves the supplied text independently. Existing product/architecture authority and the explicit human checkpoint remain in force. Examples below are conceptual, not ArcShape dogfooding evidence.

Pásale este documento como complemento al trabajo que ya está realizando. Contiene la visión, el razonamiento, las categorías, la propuesta técnica y ejemplos de representación.

---

# Arcshape: an architecture browser with formal notation

## 1. Vision

**La oportunidad es construir un navegador de arquitectura con notación formal, no otro generador de diagramas.**

Arcshape ya dispone de los fundamentos necesarios:

- Ontología de artefactos arquitectónicos.
- Identidades canónicas persistentes.
- Markdown y frontmatter como fuente de verdad.
- Grafo semántico y relaciones tipadas.
- Vistas declarativas y navegación C4.
- Citaciones, validación y análisis de impacto.

El siguiente paso consiste en proyectar este conocimiento sobre diferentes representaciones arquitectónicas y permitir su exploración interactiva.

## 2. Separación de responsabilidades

| Capa | Responsabilidad |
|---|---|
| arc42 | Organización documental |
| Ontología Arcshape | Conocimiento arquitectónico |
| C4 | Niveles de abstracción |
| UML | Notación estructural y de comportamiento |
| ELK.js | Posicionamiento y enrutamiento automático |
| SVG | Representación gráfica |
| JavaScript | Interacción y navegación |
| Mermaid / PlantUML | Interoperabilidad y representaciones alternativas |

**El tipo de artefacto determina qué es. La vista determina por qué se muestra. La notación determina cómo se representa.**

## 3. Arquitectura propuesta

```mermaid
flowchart TD
    A["Canonical Markdown Artifacts"]
    B["Architecture Semantic Graph"]
    C["Architecture View"]
    D["Notation Projection"]
    E["Layout Model"]
    F["ELK.js"]
    G["SVG Renderer"]
    H["Interaction Controller"]
    I["Architecture Browser"]

    A --> B --> C --> D --> E --> F --> G --> H --> I

    D --> M["Mermaid Adapter"]
    D --> P["PlantUML Adapter"]

    B --> K["Knowledge Inspector"]
    K --> I
```

La proyección determina qué símbolos y relaciones representan cada entidad. ELK.js calcula posiciones, puertos y recorridos. SVG representa la notación. La interacción utiliza las identidades canónicas.

No debe existir un segundo modelo arquitectónico editable ni un formato intermedio obligatorio de diagramación.

## 4. Clasificación de los 19 tipos de artefactos

No todos los artefactos deben representarse como nodos gráficos.

### Entidades

| Artefacto | Representación |
|---|---|
| `building-block` | Componente, sistema o contenedor |
| `participant` | Actor, sistema externo o participante |
| `interface` | Contrato, puerto o interfaz UML |
| `infrastructure-node` | Nodo de infraestructura |

### Relaciones

| Artefacto | Representación |
|---|---|
| `connection` | Conector, dependencia o interacción |
| `deployment` | Asignación de software a infraestructura |

Las relaciones deben poder seleccionarse e inspeccionarse, igual que las entidades.

### Vistas y comportamiento

| Artefacto | Representación |
|---|---|
| `architecture-view` | Vista navegable |
| `runtime-scenario` | Diagrama de secuencia o actividad |
| `deployment-environment` | Entorno o ámbito de despliegue |

### Conocimiento arquitectónico

| Artefacto | Representación |
|---|---|
| `context-definition` | Ficha de contexto |
| `stakeholder` | Interesado y sus necesidades |
| `constraint` | Restricción |
| `solution-approach` | Estrategia arquitectónica |
| `crosscutting-concept` | Concepto transversal |
| `architecture-decision` | ADR navegable |
| `technical-term` | Definición de glosario |

### Evaluación arquitectónica

| Artefacto | Representación |
|---|---|
| `quality-scenario` | Escenario de calidad |
| `risk` | Exposición o riesgo |
| `technical-debt` | Deuda técnica |

El conocimiento y la evaluación enriquecen los diagramas mediante anotaciones, capas e inspectores. No deben convertirse necesariamente en figuras UML.

## 5. Ejemplo: plataforma de reservas

### Vista estructural — arc42, sección 05

```mermaid
flowchart LR
    Client["Cliente"]

    subgraph APP["Aplicación de reservas"]
        API["«component»<br/>API HTTP"]
        IF(("IReservas"))
        Service["«component»<br/>Servicio de reservas"]
        DB["«component»<br/>Persistencia"]

        API --> IF --- Service
        Service --> DB
    end

    Client --> API

    ADR["ADR-007<br/>Transacción local"]
    Risk["RISK-01<br/>Contención de escritura"]
    QA["QA-01<br/>p95 < 200 ms"]
    Concept["CPT-01<br/>Idempotencia"]
    Constraint["CON-01<br/>Sin dobles reservas"]

    Service -.- ADR
    Service -.- Risk
    Service -.- QA
    Service -.- Concept
    Service -.- Constraint

    classDef selected fill:#0891b2,color:#fff,stroke:#0e7490
    classDef knowledge fill:#ecfeff,stroke:#0891b2,color:#164e63
    class Service selected
    class ADR,Risk,QA,Concept,Constraint knowledge
```

El diagrama es una aproximación conceptual mediante Mermaid. La implementación objetivo debe utilizar una notación UML de componentes precisa.

Al seleccionar el servicio de reservas, aparece su conocimiento asociado:

```text
BLK-RESERVAS
Servicio de reservas
───────────────────────────────────
Tipo           building-block
Responsabilidad Gestionar reservas

Interfaces
  IF-RESERVAR    IReservas

Conexiones
  LINK-01        API → Reservas
  LINK-02        Reservas → Datos

Decisiones
  ADR-007        Transacción local

Conceptos transversales
  CPT-01         Idempotencia

Restricciones
  CON-01         Sin dobles reservas

Calidad
  QA-01          p95 < 200 ms

Riesgos
  RISK-01        Contención de escritura

Deuda técnica
  DEBT-02        Reintentos sin backoff
───────────────────────────────────
Ver fuente | Explorar relaciones
```

### Vista de ejecución — arc42, sección 06

```mermaid
sequenceDiagram
    actor C as Cliente
    participant A as API
    participant R as Servicio de reservas
    participant D as Persistencia

    C->>A: POST /reservas
    A->>R: reservar()
    R->>D: comprobar disponibilidad

    alt Recurso disponible
        R->>D: crear reserva
        D-->>R: confirmación
        R-->>A: reserva creada
        A-->>C: 201 Created
    else Recurso no disponible
        R-->>A: conflicto
        A-->>C: 409 Conflict
    end
```

Los participantes reutilizan las mismas entidades canónicas de la vista estructural. La secuencia representa comportamiento adicional explícitamente declarado.

### Vista de despliegue — arc42, sección 07

```mermaid
flowchart LR
    subgraph PROD["ENV-PROD · Producción"]
        subgraph HOST["INF-APP · Host de aplicación"]
            API["BLK-API"]
            RES["BLK-RESERVAS"]
        end

        subgraph DATA["INF-DB · Host de datos"]
            DB[("Base de datos")]
        end

        API --> RES
        RES -->|SQL| DB
    end
```

`BLK-RESERVAS` sigue siendo la misma entidad. La vista añade su asignación a infraestructura mediante el artefacto `deployment`.

## 6. Capas de conocimiento activables

Una misma vista arquitectónica puede admitir múltiples capas sin alterar su notación fundamental.

| Capa | Comportamiento |
|---|---|
| Estructura | Muestra componentes, interfaces y relaciones |
| Decisiones | Resalta elementos afectados por ADRs |
| Restricciones | Muestra límites y reglas aplicables |
| Calidad | Resalta escenarios y propiedades evaluadas |
| Riesgos | Identifica componentes y relaciones expuestos |
| Deuda técnica | Localiza elementos afectados |
| Conceptos transversales | Muestra el alcance de mecanismos compartidos |
| Trazabilidad | Expone referencias a requisitos y evidencias |
| Impacto | Visualiza candidatos a revisión ante un cambio |

El usuario puede activar una capa, seleccionar una entidad y recorrer el conocimiento relacionado.

El resaltado no modifica el significado UML de los símbolos ni las relaciones.

## 7. Una entidad, múltiples representaciones

La identidad arquitectónica es independiente de su representación gráfica.

| Perspectiva | Representación posible de un `building-block` |
|---|---|
| C4 Context | Sistema software |
| C4 Container | Aplicación |
| C4 Component | Componente |
| UML Component | Componente |
| UML Sequence | Participante |
| UML Deployment | Software desplegado |
| Architecture Explorer | Nodo semántico |
| arc42 | Artefacto documental |

Cada representación debe estar explícitamente justificada por el papel de la entidad en la vista. No se debe inferir la semántica a partir de nombres, carpetas o figuras.

## 8. Experiencia de navegación

```mermaid
flowchart LR
    A["Documento arc42"] --> B["Diagrama arquitectónico"]
    B --> C["Seleccionar entidad"]
    C --> D["Inspector de conocimiento"]
    D --> E["ADR / interfaz / riesgo"]
    D --> F["Vista relacionada"]
    D --> G["Architecture Explorer"]
    D --> H["Markdown canónico"]

    F --> B
```

La documentación, los diagramas y el Explorer son diferentes mecanismos para consultar la misma arquitectura.

Deben compartir identidad, selección, navegación, contexto e historial.

## 9. Estrategia tecnológica

Evaluar SVG + ELK.js como núcleo de representación para diagramas estructurales.

Implementar perfiles de notación progresivamente:

1. UML Component.
2. C4 Context, Container y Component.
3. UML Deployment.
4. UML Sequence.
5. UML Class.
6. UML Activity y State Machine.

No imponer ELK.js a todas las familias. Los diagramas de secuencia necesitan una disposición temporal especializada.

Mantener Mermaid y evaluar PlantUML como mecanismos de interoperabilidad y generación alternativa.

## 10. Criterios de diseño

- Una única fuente de verdad.
- Ninguna duplicación de entidades entre vistas.
- Notación formal explícita y validada.
- Separación entre semántica, layout y renderizado.
- Selección de elementos y relaciones.
- Inspección contextual del conocimiento.
- Navegación entre vistas.
- Accesibilidad mediante teclado y dispositivos táctiles.
- Publicación estática sin dependencias externas en ejecución.
- Representación estática cuando JavaScript no está disponible.
- Migración explícita de los diagramas existentes.
- Ninguna pérdida silenciosa de significado.

## 11. Aplicación al trabajo de la épica #129

Utilizar esta propuesta como inspiración arquitectónica, no como una especificación aprobada que sustituya los contratos existentes.

Evaluar su compatibilidad con #129, #174, #175, #176 y #179. Reutilizar todo el trabajo que satisfaga estos principios.

La primera prueba vertical debe realizarse sobre la sección 05 de la propia arquitectura de Arcshape, empleando sus identidades, componentes, interfaces y conexiones reales.

Validar el resultado visual e interactivo antes de extenderlo a otras secciones o familias de diagramas.

**No construir otro Archify. Construir un navegador del conocimiento arquitectónico.**