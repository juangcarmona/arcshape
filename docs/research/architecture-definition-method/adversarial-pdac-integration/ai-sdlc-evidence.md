# Documentación, ontologías y contexto para el SDLC con IA

Nota del coordinador, incorporada después de la ronda 1 por petición del mantenedor. Investigación y diseño experimental; no contiene un piloto ejecutado ni una extensión normativa de PDaC. Fecha de consulta: 2026-12-14/15 UTC.

## Pregunta de valor

¿Qué representación y qué método de trabajo permiten resolver cambios de software con menos errores de interpretación y menor esfuerzo total, incluidos contexto, herramientas, revisión y mantenimiento del conocimiento?

Los tokens son una medida de consumo, no una medida suficiente de productividad ni de comprensión. La unidad de evaluación propuesta es una tarea resuelta y revisada, con sus consecuencias relevantes identificadas. Un ahorro de contexto que elimina la excepción decisiva empeora el sistema aunque su factura de inferencia disminuya.

La hipótesis merece descomponerse: identidad estable puede mejorar resolución; relaciones tipadas pueden guiar recuperación; procedencia puede permitir revisar afirmaciones; distinciones entre compromiso y observación pueden evitar inferencias indebidas. Ninguna de esas posibilidades demuestra todavía una mejora en el trabajo de Juan o en otros equipos.

## Evidencia primaria y límites

### El tamaño de contexto no demuestra que se use bien

[Lost in the Middle](https://arxiv.org/abs/2307.03172) estudió recuperación y preguntas sobre documentos, encontrando sensibilidad a la posición del dato relevante. [NoLiMa, v3](https://arxiv.org/abs/2502.05167v3), aceptado en ICML 2025, examinó recuperación con poca coincidencia literal y observó degradación al alargar el contexto en los modelos evaluados. Son motivos para probar distractores, posición, sinónimos y asociaciones entre documentos. No son mediciones de nuestros modelos de diciembre de 2026 ni de nuestra metodología.

### Añadir instrucciones puede imponer trabajo sin mejorar el resultado

[Evaluating AGENTS.md, v3, 29-09-2026](https://arxiv.org/html/2602.11988v3) no encontró una mejora general de resolución con archivos de contexto y sí mayor coste medio. El estudio se centra en tareas de código y repositorios Python; no evalúa PDaC, CALM ni un perfil arquitectónico. Desaconseja usar presencia o longitud de documentación como sustituto de una evaluación. Su versión revisada tampoco justifica afirmar que todos los archivos de instrucciones empeoren todos los agentes.

### Simplicidad y productividad necesitan controles fuertes

[Agentless](https://arxiv.org/abs/2407.01489) es un precedente de resultados competitivos mediante localización, reparación y validación con una organización más simple que muchos agentes de su momento. No se utiliza aquí como clasificación vigente. El [ensayo de METR de 2025](https://arxiv.org/abs/2507.09089v2) mostró una divergencia entre percepción y tiempo observado en su población y herramientas concretas. Justifica medir tareas reales y revisión; no permite concluir que la IA actual sea más lenta en general.

### Un grafo puede ayudar en determinadas preguntas; no prueba un SDLC mejor

[GraphRAG, Microsoft Research, 2024](https://www.microsoft.com/en-us/research/publication/from-local-to-global-a-graph-rag-approach-to-query-focused-summarization/) propone extracción de entidades y resúmenes de comunidades para preguntas globales sobre corpus. Sus resultados sobre síntesis no acreditan precisión de impacto arquitectónico, autoridad de sus relaciones extraídas ni ahorro neto en cambios de software. Un grafo extraído puede servir de candidato de búsqueda sin convertirse automáticamente en una definición aceptada.

## Qué aporta la tradición de ontologías

[Grüninger y Fox, 1995](https://eil.mie.utoronto.ca/theory/enterprise-modelling/entmethod/) y [Noy y McGuinness, 2001](https://protege.stanford.edu/publications/ontology_development/ontology101-noy-mcguinness.html) ofrecen un criterio útil: acotar una ontología mediante escenarios y preguntas que debe poder responder. Esto permite comenzar por preguntas del SDLC y justificar cada tipo o relación por una necesidad. No obliga a adoptar su implementación formal ni garantiza que una ontología sea necesaria para cada pregunta.

Proponemos distinguir tres ámbitos, todavía como decisión de diseño:

1. **Ingeniería de software:** obligaciones, decisiones, interfaces, componentes, verificaciones y cambios. Reutilizar PDaC, CALM y precedentes existentes antes de crear vocabulario.
2. **Dominio del producto:** conceptos y reglas que el equipo debe comprender para hacer un cambio. Un vocabulario compartido no elimina límites de contexto: «cliente» puede significar cosas distintas en facturación y en autenticación.
3. **Sector o regulación, cuando proceda:** extensiones seleccionadas por necesidad, con procedencia y alcance. No universalizar un catálogo de un cliente ni convertirlo en obligación para proyectos pequeños.

No se deduce una jerarquía de contención obligatoria entre los tres ámbitos. Una decisión técnica puede afectar varias promesas de distintos productos y una misma palabra puede designar conceptos diferentes.

Preguntas de competencia candidatas:

- ¿Qué compromiso aceptado permite o impide esta alternativa?
- ¿Qué decisiones dependen del supuesto que acaba de dejar de ser cierto?
- ¿Qué interfaces y consumidores deben revisarse si cambia una garantía sin cambiar la firma de la API?
- ¿Qué dato aparece en esta vista como proyección y dónde se modifica realmente?
- ¿Qué evidencia se aplica a esta revisión y este entorno, y qué parte no fue observada?
- ¿Qué fuentes faltan para responder y qué conclusión debe quedar abierta?
- ¿Puede justificarse un cambio técnico sin fingir una nueva necesidad de negocio?

Estas preguntas deben tener respuestas esperadas y contraejemplos. Un índice capaz de devolver algo para todas ellas no demuestra corrección.

## Estándares que evitan reinventar partes del problema

**OSLC.** El [catálogo actual](https://open-services.net/specifications/) incluye arquitectura, requisitos, cambios, calidad y configuración. [Architecture Management 3.0, OASIS Standard](https://docs.oasis-open-projects.org/oslc-op/am/v3.0/os/architecture-management-spec.html) trata integración de artefactos de diseño y relaciones con otros recursos; no pretende modelar toda la arquitectura. [Configuration Management 1.0, OASIS Standard](https://docs.oasis-open-projects.org/oslc-op/config/v1.0/os/oslc-config-mgt.html) distingue identidad conceptual, versiones y configuraciones. Es un precedente directo para enlazar fuentes conservando herramientas. La especificación de descubrimiento de enlaces entrantes figura como borrador PSD, no como norma aprobada. No se ha implementado OSLC aquí ni demostrado que su stack resulte proporcionado para repositorios Markdown.

**PROV-O.** [W3C PROV-O](https://www.w3.org/TR/prov-o/) ofrece vocabulario extensible de procedencia entre entidades, actividades y agentes. Puede informar un mapping de origen y derivación; procedencia documentada no equivale a veracidad de una afirmación.

**SKOS.** [W3C SKOS](https://www.w3.org/TR/skos-reference/) permite conceptos, etiquetas, relaciones y mappings entre esquemas. Es una referencia para separar sinónimo, correspondencia e identidad. Una etiqueta compartida no justifica fusionar entidades; tampoco conviene importar propiedades de equivalencia sin sus consecuencias semánticas.

**SHACL y OWL.** [SHACL 2017](https://www.w3.org/TR/2017/REC-shacl-20170720/) valida grafos RDF contra condiciones; [OWL 2 Primer](https://www.w3.org/TR/owl2-primer/) explica semántica e inferencia, incluida la suposición de mundo abierto. Son problemas distintos. Para nuestro caso, ausencia de enlace no prueba ausencia de dependencia y pasar un esquema no prueba una decisión correcta. Estas referencias no exigen sustituir Markdown/JSON por RDF ni añadir un razonador.

## Consecuencia metodológica candidata

El valor diferenciador plausible está en una cadena revisable de intención, decisiones, estructura, implementación y observaciones, con contexto recuperable para una tarea concreta. No basta con acumular documentos ni con imponer un grafo universal. Hay que poder cuestionar un enlace, su vigencia, sus condiciones y la cobertura de las fuentes.

Una respuesta a una tarea debería poder señalar: qué afirmaciones usó, en qué revisiones, por qué eran relevantes, qué es propuesta, qué está aceptado, qué se observó y qué no se pudo consultar. Cuando una respuesta depende de un supuesto omitido, el método debe permitir ampliar la búsqueda o mantener una incertidumbre explícita. El formato de ese resultado sigue siendo candidato, no nuevo contrato de conformidad.

El objetivo público defendible hoy es ofrecer un método y un experimento reproducibles. «Reduce tokens», «evita malos entendidos» o «mejora el SDLC» siguen siendo hipótesis que exigen comparación, adopción y medición propias.
