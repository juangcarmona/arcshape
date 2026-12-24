---
title: Epic #129, resumen corto
status: analysis
date: 2026-12-24
---

# Epic #129, resumen corto

Es el trabajo de mejora de ArcShape del 14 al 19 de diciembre: artefactos de arquitectura en Markdown, trazables, con upgrades seguros y un Architecture Explorer. Son 18 issues hijas y unas 80 PRs mergeadas (#144 a #180). Es análisis, no autoridad aceptada. La versión larga con fuentes está en [epic-129-study-map.md](epic-129-study-map.md).

## Cómo avanzó

```mermaid
flowchart LR
    A["14-15 dic<br/>Investigación del método"] --> B["15 dic<br/>Planificación R2/R3<br/>15 paquetes a01-a15"]
    B --> C["16-19 dic<br/>~80 PRs<br/>núcleo + Explorer"]
    C --> D["19 dic<br/>Revisión independiente<br/>PR #181"]
    D --> E["R6<br/>Direction B acotada"]
    E --> F{{"Tu revisión<br/>como propietario"}}
    F -.->|pendiente| G["#174 contrato<br/>#176 roll-up C4"]
```

## Estado de las issues

```mermaid
flowchart TB
    subgraph cerradas["Cerradas"]
        direction LR
        c130["#130 contrato"] --- c131["#131 plantillas"] --- c132["#132 grafo e índice"] --- c134["#134 citas"]
        c135["#135 ProductShape"] --- c136["#136 validate"] --- c138["#138 upgrade"] --- c141["#141 compatibilidad"]
    end
    subgraph abiertas["Abiertas"]
        direction LR
        o133["#133 consultas"] --- o137["#137 impacto"] --- o139["#139 publicación"] --- o140["#140 Explorer"]
        o142["#142 cualificación"] --- o143["#143 adopción"] --- o174["#174 perfiles"] --- o175["#175 vistas formales"]
        o176["#176 C4"] --- o179["#179 retirar Archify"]
    end
    classDef ok fill:#d9f2d9,stroke:#2e7d32
    classDef pend fill:#fff3cd,stroke:#b8860b
    class c130,c131,c132,c134,c135,c136,c138,c141 ok
    class o133,o137,o139,o140,o142,o143,o174,o175,o176,o179 pend
```

## Lo que dice la revisión independiente

La PR #181 reúne 19 hallazgos: 3 críticos, 8 altos, 5 medios y 3 bajos. Los críticos son tres.

- Las vistas C4 muestran cajas sin relaciones.
- El modelo está atado a arc42: `arc42-section` es obligatorio en los 19 tipos.
- La comprensión no se ha validado: 0 de 6 lectores.

Compara tres direcciones y recomienda la B.

```mermaid
quadrantChart
    title Direcciones (estimación cualitativa de la revisión)
    x-axis "Coste de migración bajo" --> "Coste alto"
    y-axis "Cubre pocos escenarios" --> "Cubre los 9"
    quadrant-1 "Mucho valor, mucho coste"
    quadrant-2 "Mucho valor, poco coste"
    quadrant-3 "Poco valor, poco coste"
    quadrant-4 "Poco valor, mucho coste"
    "A arc42 anotado": [0.15, 0.33]
    "B modelo + viewpoints": [0.55, 0.95]
    "C servicio": [0.9, 0.95]
```

La A cubre 3 de 9 escenarios, la B cubre 9 de 9 y la C también, pero rompe el uso standalone y offline. Las posiciones del gráfico son orientativas: la revisión solo da el número de escenarios y un coste bajo, medio o alto.

## R6: lo que se decidió

R6 acota la Dirección B a una sola entrega. Tiene que funcionar este recorrido:

```mermaid
flowchart LR
    s["arc42 sección 05"] --> v["Vista de Componentes UML"]
    v --> o["Seleccionar Orders"]
    o --> k["Responsabilidad,<br/>contratos, pares"]
    k --> r["Justificación<br/>y definición"]
    r --> b["Volver al mismo<br/>punto"]
```

Lo hacen #140, #175 y #179. #139 integra la publicación y #142 la cualifica con capturas. Quedan fuera: schema v2, fusión de tipos, nuevos modos de navegación, MCP o servidor, y release.

## Lo que sigue abierto

- **Tu revisión:** los 5 pasos de `owner-review.md` siguen sin ejecutar. Bloquean #174 y #176 y mantienen abiertas #140, #142 y #143.
- **Rendimiento:** el CLI falla todos los objetivos de latencia (737 ms frente a 250 ms con 1.000 artefactos; 5,5 s frente a 750 ms con 10.000).
- **Release:** retenido. La PR #146 «Version Packages» sigue abierta.
- **PR #182** (consultas dentro de una vista): tiene un check de Windows en fallo.
- **PR #181:** se escribió sobre `0ddd0a6`, antes de que #180 se fusionara, y parte de sus hallazgos puede estar superada.

## WIP sin cerrar

| Dónde | Qué hay |
| --- | --- |
| Worktree `140-path-near-captions` | 6 ficheros modificados (+278/−54): leyendas de relación en el mapa compacto (tarea 3.9) |
| Worktree `142-browser-measurement` | Script nuevo que mide interacciones del Explorer en Chromium y Firefox |
| Worktree `140-strict-requirement-length` | 8 líneas en `interactive-architecture-diagrams/spec.md` |
| `stash@{0}` | Trabajo de #133 anterior al perfilado (+151/−3) |
| `stash@{1}` | Trabajo antiguo del reader, de octubre (issue 65) |

## Dónde está cada cosa

| Qué | Dónde |
| --- | --- |
| Investigación del método | rama `research/architecture-methodology`, commit `8becd07`, solo local |
| Planificación y análisis A03 | rama `docs/129-refine-architecture-artifacts`, commit `feae10c`, solo local |
| Revisión independiente | PR #181, `docs/reviews/2026-12-direction-b/README.md` |
| Alcance R6 | `docs/delivery/epic-129/bounded-direction-b.md` en `origin/main` |

## Para retomar

1. Decide si haces push de las dos ramas locales.
2. Haz tu revisión de propietario.
3. Arregla el check de Windows de #182 y decide qué hacer con #181.
