# PDaC, arquitectura y SDLC con IA: síntesis de cuatro rondas adversariales

Investigación documental del 14–15 de diciembre de 2026. Propuesta revisable para discusión. Los informes originales de las cuatro rondas se conservan; esta síntesis distingue sus conclusiones de las correcciones del coordinador. No se modifican la especificación, los modelos aceptados ni la implementación de los productos.

**Acotación posterior del mantenedor:** el ahorro mediante subsecciones y frontmatter ya está observado en su práctica; la prioridad es mejorar ArcShape haciendo propios los conceptos útiles de arc42 y CALM, con artefactos Markdown relacionados al estilo de ProductShape. No incorporar CALM ni crear ADaC. La [propuesta concreta de árbol, plantillas y relaciones](../arc42-artifacts/README.md) desarrolla ese alcance. El programa experimental general de este informe queda como antecedente y no como requisito para avanzar en esa mejora.

## Resultado de la revisión

**La hipótesis que merece continuar es una metodología compartida para razonar sobre cambios de producto y arquitectura, con fuentes especializadas y contexto derivado por tarea.** PDaC aporta una base relevante: identidad, relaciones, autoridad, cambio explícito y distinción entre validación mecánica y juicio. ArcShape puede aportar conocimiento y evaluación arquitectónicos; CALM permite reutilizar un modelo estructural existente. El valor diferencial plausible está en reducir reconstrucción de contexto, interpretaciones erróneas y retrabajo a lo largo del SDLC.

La lectura completa de pdac.dev modifica el encuadre inicial del dossier: decidir primero un núcleo exclusivo de ArcShape habría anticipado dónde debe residir una capacidad metodológica que puede ser compartida. También habría sido prematuro ampliar ProductShape por la disponibilidad de su CLI. El método y su utilidad merecen estudiarse antes de distribuir responsabilidades de implementación.

Esta revisión **no demuestra** ahorro de tokens, reducción de errores ni ROI. Tampoco selecciona fusión de repositorios, marca o autoridad universal. La propuesta más pequeña para obtener evidencia conserva las fuentes actuales y estudia pocas relaciones relevantes para una tarea. Un método común puede resultar útil aun cuando varias herramientas lo implementen; un puente local puede resultar más caro que una convención compartida. Ambos resultados siguen abiertos.

## Qué cambió al leer PDaC desde su origen

El [manifiesto](https://pdac.dev/manifesto/) distingue metodología e implementación y presenta núcleo, perfil y flujo de trabajo como piezas conceptualmente separables. El [artículo de procedencia](https://pdac.dev/articles/what-product-definition-as-code-puts-together/) reconoce la combinación de prácticas anteriores y sitúa la pérdida de contexto y la divergencia entre copias como parte del problema de entrega con agentes. Esa base hace razonable explorar una especialización arquitectónica.

Hay una diferencia normativa importante: la [especificación actual](https://pdac.dev/spec/) dice expresamente que esa agrupación es una ayuda de lectura y no define subconjuntos de conformidad. v0.3.0/v1alpha2 tiene vocabulario cerrado. Los perfiles arquitectónicos opcionales, la resolución universal de identidades y las relaciones arbitrarias entre dominios no son capacidades actuales de conformidad. Extenderlas sería trabajo metodológico nuevo, no activar una opción existente.

El artículo [Maybe ProductShape should do less](https://github.com/product-definition-as-code/product-definition-as-code.github.io/blob/657954d35ec3dba6c394255a757a9266079861d9/src/content/docs/articles/maybe-productshape-should-do-less.md) cuestiona cuánto workflow debe asumir la implementación. Es una hipótesis editorial, no evidencia de que su experimento se completara. Ayuda a mantener separadas dos decisiones: enriquecer el método y aumentar el alcance de una herramienta.

La investigación formal anterior [concluyó conservando v0.3.0](https://github.com/product-definition-as-code/spec/blob/b01aca1b511fdc70468bd1badf449cc81f32543b/docs/research/v0.4.0/gates/final-recommendation.md). Su resultado negativo exige una comparación honesta, pero se refiere a otra hipótesis. No prohíbe estudiar arquitectura ni autoriza a presentar una integración posible como necesidad normativa probada.

## Cuatro rondas y qué aportó cada una

| Ronda | Modelo solicitado | Aportación determinante | Revisión resultante |
| --- | --- | --- | --- |
| [1. Investigar](round-1-research.md) | `gpt-6.1-terra`, high | Contrasta origen, manifiesto, contrato actual y antecedentes | Método PDaC y producto ProductShape se evalúan por separado; extensibilidad conceptual no equivale a conformidad disponible |
| [2. Evaluar](round-2-evaluation.md) | `gpt-6-astra`, high | Cuestiona falsa completitud, autoridad y atribución del beneficio a una ontología | Control competente, misma información, coste de curación y mantenimiento; calidad condiciona ahorro |
| [3. Proponer](round-3-proposal.md) | `gpt-6.1-sol`, high | Formula autoridades, identidad, ejemplos de contexto y alternativas A0/A1/A2/A3 | Hay una propuesta concreta que se puede criticar y un argumento favorable a metodología común |
| [4. Retar](round-4-challenge.md) | `gpt-6-sol`, high | Detecta que el puente crece hasta parecer un metamodelo; cuestiona atribución causal y condiciones excesivas para explorar | Reducir primer ensayo; separar claridad, representación y recuperación; estudiar método común antes de exigir conformidad interoperable |

Son cuatro identificadores solicitados a la herramienta, no una auditoría de pesos o infraestructura. Las rondas conocen informes anteriores, comparten fuentes y reciben encuadre del coordinador. No constituyen revisión ciega, cuatro muestras independientes ni validación humana o empírica.

Dos críticas finales requieren precisión del coordinador. La ronda 3 ya proponía ablaciones: el defecto es que la comparación principal necesitaba una formulación inequívoca, no que ignorase por completo la causalidad. También calificaba CALM canónico como variante de un adoptante nativo y reconocía el cambio de autoridad pendiente en ArcShape. La advertencia de ronda 4 es válida para evitar mezclar corpus y políticas; no demuestra que esa sustitución se haya realizado. Los informes se conservan sin reescribirlos para fabricar concordancia.

La evidencia de ArcShape utilizada para esta síntesis se fija al worktree en `00937e2b7a1417c7c0140da48358bc6c1da50aa6`. La ronda 1 también consultó documentos del checkout original con cambios y los calificó como indicativos. Esa consulta no acredita capacidades publicadas ni sustituye la base fijada en el dossier inicial y en el protocolo.

## Una propuesta metodológica acotada

La unidad de trabajo es un cambio que alguien necesita comprender, evaluar, implementar o revisar. La documentación conserva las afirmaciones que ayudan a ese trabajo y sus fuentes. La ontología se acota mediante preguntas de competencia; esta práctica tiene precedentes en [Grüninger y Fox](https://eil.mie.utoronto.ca/theory/enterprise-modelling/entmethod/) y [Noy y McGuinness](https://protege.stanford.edu/publications/ontology_development/ontology101-noy-mcguinness.html).

Preguntas iniciales:

1. ¿Qué intención o compromiso aceptado motiva o limita este cambio?
2. ¿Qué decisión y qué supuesto condicionan las alternativas?
3. ¿Qué contratos, elementos y consumidores pueden requerir revisión?
4. ¿Qué evidencia se aplica a esta revisión y este entorno?
5. ¿Qué falta conocer y qué conclusión debe quedar abierta?

Para responder conviene distinguir compromiso, decisión, supuesto, estructura y observación. Son distinciones de lectura y razonamiento; **no se propone añadir cinco tipos obligatorios a todos los repositorios**. Se aprovechan artefactos existentes. Una referencia narrativa puede bastar; se introduce una relación procesable cuando una tarea concreta justifica mantenerla.

Una misma persona puede conversar con negocio, diseñar, programar y revisar. El método conserva la diferencia entre aceptar una promesa, elegir un mecanismo y observar un resultado, sin imponer profesiones o equipos separados. El producto real abarca más que su Product Definition; una plataforma puede servir a varios productos. Esas situaciones aconsejan relaciones y ámbitos explícitos, sin imponer contención universal producto–arquitectura.

El conocimiento de ingeniería se combina con lenguaje del dominio y, cuando haga falta, vocabulario sectorial. Términos aparentemente equivalentes requieren contexto: una organización facturable y un límite técnico de aislamiento pueden llamarse «tenant» sin ser la misma entidad. La adopción inicial no exige una ontología global, RDF, OWL ni un razonador. Tales tecnologías se estudiarían cuando una pregunta y una interoperabilidad concreta las requieran.

## Cómo mejora cada actividad del SDLC, si la hipótesis se confirma

| Actividad | Práctica candidata | Resultado que tendría que mejorar |
| --- | --- | --- |
| Descubrir y aclarar | Registrar intención, alternativas y dudas; distinguir propuesta de compromiso | Menos interpretación técnica convertida en necesidad aceptada |
| Diseñar | Relacionar decisiones con condiciones, alternativas y escenarios de calidad | Evaluación de compromisos y costes, con supuestos visibles |
| Planificar | Derivar trabajo citando fuentes en lugar de mantener paráfrasis independientes | Menos reconstrucción y divergencia entre tareas y definición |
| Implementar | Preparar contexto pertinente con acceso a originales y expansión | Cambios coherentes con contratos y dependencias relevantes |
| Verificar y revisar | Separar resultado de prueba, revisión citada, entorno y cobertura | Menos evidencia antigua o parcial presentada como cumplimiento actual |
| Operar y evolucionar | Registrar divergencias observadas y proponer reconsideraciones | Aprendizaje desde la ejecución sin reescritura silenciosa de intención |

Cada fila es una hipótesis evaluable, no una capacidad implementada. La selección de contexto debe poder ampliarse. Su salida debería explicar qué usa, por qué, con qué revisiones y límites; no afirmar «todo lo necesario» por haber agotado un índice.

## Markdown, CALM y una autoridad por afirmación

| Conocimiento | Autoridad de partida | Tratamiento candidato |
| --- | --- | --- |
| Intención de producto | Modelo PDaC aceptado, en su raíz configurada | Citar su identidad y revisión; preservar el proceso de cambio vigente |
| Razones, alternativas y decisiones | Markdown arquitectónico; ADRs bajo sección 09 | Mantener razones y condiciones legibles, con referencias seleccionadas |
| Estructura | La fuente que gobierne realmente el repositorio | Usar Markdown canónico en ArcShape actual; estudiar CALM nativo en un corpus separado que ya lo trate como autoridad |
| Observación de código o ejecución | Evidencia aplicable con procedencia, revisión y alcance | Conservar resultados, desconocidos y desacuerdos; no convertirlos en intención |
| Índices, vistas y contexto por tarea | Derivados de las fuentes anteriores | Reconstruibles; sin una segunda copia editable equivalente |

CALM [ya representa estructura, interfaces, flujos y controles](https://calm.finos.org/core-concepts/), entre otros conceptos. La hipótesis de valor no consiste en recrearlos. Un repositorio con CALM nativo puede mantener razones en Markdown enlazado y generar vistas. En ArcShape, [`FR-ARC42-DOCUMENTATION` fijado](https://github.com/juangcarmona/arcshape/blob/00937e2b7a1417c7c0140da48358bc6c1da50aa6/docs/product/model/requirements/functional/fr-arc42-documentation.md) mantiene Markdown canónico para las vistas y conexiones. Cambiar esa política requiere una decisión de producto explícita; este dossier no la toma.

Ese mismo requisito ya pide guía por sección y subsección que no deba entrar toda a la vez en el contexto de IA. La selección de contexto es, por tanto, un objetivo existente de ArcShape. La mejora que aquí se estudia es conectar afirmaciones y condiciones entre fuentes, conservar su significado y medir el resultado; no presentar la lectura selectiva como una invención nueva.

Una proyección puede repetir una afirmación sin crear doble autoría. Una regla y el mecanismo que intenta cumplirla son afirmaciones distintas. Un actor y un rol de interacción pueden relacionarse sin compartir identidad. El criterio práctico es poder señalar dónde se corrige cada afirmación y quién puede aceptarla.

La relación también cuesta mantenerla. «D se eligió para R mientras S vale» es una afirmación revisable sobre diseño, no prueba de satisfacción. Su inversa puede derivarse. Si cambia D, puede ser necesario revisar R; eso no concede autoridad para modificar R automáticamente. Si S deja de valer, D se cuestiona. Los recorridos no deben inventar transitividad, equivalencia ni aprobación.

## La prueba que explica el problema

Una reserva confirmada garantiza plaza. Se solicita trabajar sin conexión y el diseño actual confirma mediante una autoridad central. Un contexto útil debe permitir comparar solicitudes pendientes, cupos exclusivos por terminal u otras alternativas, con sus costes y condiciones. La nueva necesidad puede exigir replantear la centralización; una limitación técnica puede exigir reconsiderar qué promete «confirmada». La decisión permanece explícita.

Una cola local no resuelve por sí sola el compromiso. Puede haber un reconciliador, un proceso de caducidad o un consumidor que cambie la conclusión. Todos los documentos incluidos pueden estar frescos y la selección seguir incompleta. Los [dos contextos de ronda 3](round-3-proposal.md) ilustran una selección útil y otra que omite condiciones; ronda 4 añade un proceso desconocido por el índice para evitar que el ejemplo garantice artificialmente su descubrimiento.

Esta distinción es central para IA:

- Resolver una referencia y comprobar su frescura es una operación mecánica.
- Juzgar si una relación interpreta bien su fuente exige revisión semántica.
- Establecer qué fuentes y dependencias se han cubierto es otra pregunta; lo inaccesible o desconocido debe seguir visible.

Un cambio técnico inocuo puede seguir su proceso técnico. Un cambio de consistencia que amenaza una garantía merece evaluación de esa promesa aunque no cambie la firma de la API. El método debe ayudar a distinguirlos sin exigir una nueva Product Change para cada refactor.

## Precedentes y aportación posible

OSLC significa *Open Services for Lifecycle Collaboration*; SDLC es el ciclo de vida de desarrollo que queremos mejorar. [OSLC](https://open-services.net/specifications/) ya enlaza dominios como requisitos, arquitectura, cambios, calidad y configuración. Es un precedente de integración entre fuentes, no una instrucción para instalar su stack completo. Los estándares W3C de procedencia, vocabulario y validación ofrecen otras piezas; sus alcances y límites se recogen en la [nota de evidencia](ai-sdlc-evidence.md).

La aportación plausible consiste en adaptar y combinar esas disciplinas para repositorios legibles, cambios revisables y contexto útil para colaboración con IA, con coste proporcionado. No se reivindica haber inventado trazabilidad, grafos o perfiles. Tampoco se presupone que una documentación más extensa ayude: [Evaluating AGENTS.md v3](https://arxiv.org/abs/2602.11988v3) no encontró una mejora general de éxito y observó mayor coste en su ámbito. Estudia otros artefactos y tareas; justifica evaluar nuestra hipótesis, no predecir su resultado.

## Cómo decidir entre las opciones

| Alternativa | Apuesta | Condición que cambia la decisión |
| --- | --- | --- |
| A0: fuentes actuales y mejor documentación | Claridad, citas y búsqueda ya resuelven suficiente | Si obtiene calidad comparable con menor coste total, conservarla para ese ámbito |
| A1: relaciones externas seleccionadas | Algunas correspondencias mantenidas mejoran tareas | Tiene que compensar preparación, revisión, mantenimiento y errores; evitar un metamodelo local innecesario |
| A2: método común y posible perfil futuro | Convenciones compartidas reducen ambigüedad y contratos ad hoc | Estudiar primero su claridad y reutilización; exigir versiones y lectores interoperables al reivindicar un contrato o conformidad |
| A3: definición aceptada integral | Un ámbito conjunto mejora coordinación más que fuentes conectadas | Demostrar ventaja adicional conservando autonomía y sin imponer arquitectura a quien no la necesita |

La integración metodológica y la fusión de herramientas son ejes diferentes. Compartir principios o un contrato no decide un solo CLI. Una interfaz conjunta tampoco exige una única autoridad sobre todas las afirmaciones.

La recomendación de investigación es **explorar el método común y probar su expresión más pequeña sobre las autoridades existentes**. A1 no es el ganador por defecto; si varias convenciones locales repiten el mismo problema, puede convenir un núcleo compartido. A3 conserva la mayor carga de justificación y no hace falta para el primer ensayo.

## Ensayo reducido y condiciones de avance

El [diseño experimental](experiment-design.md) queda acotado tras la ronda 4:

1. Seleccionar una tarea de evaluación y otra de revisión de cambio, con un caso histórico revisable, un contraejemplo reservado y una operación técnica inocua. Sirven para detectar fallos y estudiar viabilidad; no bastan para estimar beneficio general.
2. Preparar una vez las afirmaciones revisadas y contabilizar ese trabajo. Adjudicar impactos desde fuentes, historial y comportamiento verificable, con revisores distintos de quienes crean vínculos. Conservar desacuerdos; no usar el grafo candidato como verdad de referencia.
3. Comparar prosa clara con relaciones tipadas usando la misma búsqueda. Después, comparar búsqueda y navegación por relaciones sobre la misma representación. Si se ensaya compresión, mantener igual acceso a originales y contar ampliaciones.
4. Introducir un cambio semántico y uno de mantenimiento para otro mantenedor: observar borrados, identidades, sustituciones parciales, enlaces equivocados y desconocidos. No construir de antemano una infraestructura de federación para poder empezar.
5. Registrar errores, omisiones, falsos impactos, ambigüedad, atribución de autoridad, abstenciones, tiempo humano, tokens observables, llamadas, latencia, reintentos y coste. Calidad y gravedad de errores condicionan cualquier ahorro.

Muestra, repeticiones, umbrales, presupuesto humano y márgenes de calidad quedan pendientes de fijar **antes** de observar resultados. No se han ejecutado estas comparaciones ni existe una adjudicación humana independiente. Las cuatro revisiones no reemplazan ese trabajo.

Un resultado favorable a claridad editorial permite publicar prácticas y resultados. Uno favorable a relaciones seleccionadas justifica un patrón con límites. Reutilización entre equipos puede justificar un método común; intercambio técnico exige después contrato, versiones y pruebas. Si los proyectos pequeños pierden, ese resultado debe conservarse en lugar de esconderse en un promedio.

## Qué hacemos con ArcShape, PDaC y ProductShape

PDaC es el lugar para discutir la evolución del método y sus contratos, diferenciando visión de norma vigente. ArcShape aporta el conocimiento arquitectónico, las prácticas de evidencia, las plantillas y los casos con los que poner a prueba esa evolución. CALM aporta un modelo existente donde encaja. ProductShape implementaría las capacidades aceptadas que se le asignen; su acoplamiento actual al perfil de producto exige trabajo explícito, no un simple cambio de prefijos.

La siguiente decisión concreta es sobre **el experimento y las preguntas del método**, con su expresión mínima y sus condiciones de comparación. Fusión, un nuevo vocabulario normativo y cambio de fuente canónica siguen abiertos. El dossier deja una propuesta que puede ganar o perder, con fuentes y críticas conservadas para que otros puedan revisarla y reproducir su evaluación.

## Registro y límites de lo entregado

- [Protocolo y versiones de fuentes](study-protocol.md).
- Cuatro informes originales enlazados en la tabla de rondas.
- [Evidencia sobre IA, ontologías y precedentes](ai-sdlc-evidence.md).
- [Diseño de evaluación](experiment-design.md).
- [Investigación inicial de arquitectura](../README.md), con plantillas, ejemplo y prueba conceptual previos. Sus recomendaciones iniciales son antecedentes, no decisiones aceptadas por esta revisión.

Se ha ejecutado lectura, contraste documental y revisión adversarial. La prueba conceptual anterior de identidad/citas/impacto no mide comprensión de IA ni valida integración CALM. No se ha ejecutado un piloto, demostrado ROI, migrado modelos, publicado una metodología o modificado herramientas. La verificación local del dossier comprueba integridad documental, no esas hipótesis de beneficio.
