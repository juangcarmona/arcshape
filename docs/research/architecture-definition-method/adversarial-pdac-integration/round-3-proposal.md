# Ronda 3: propuesta refutable de puente y evolución condicionada

Fecha de inicio: 2026-12-14; cierre: 2026-12-15 UTC. Modelo solicitado: `gpt-6.1-sol`, esfuerzo `high`; identifica la solicitud, no certifica infraestructura. Informe de propuesta, sin implementación ni aprobación normativa. Leídos completos el protocolo, las rondas 1–2 y `ai-sdlc-evidence.md`; contrastados los precedentes OSLC y el Standard CALM citados. Se leyó además el diseño experimental revisable del coordinador; las precisiones siguientes lo complementan. No se ejecutaron ensayos ni se modificaron repositorios. Los escenarios son construcciones para revisión, no hechos de un producto existente.

## 1. Selección provisional: ensayar A1 contra A0, conservar la posibilidad de perder

**Propuesta:** comparar un puente documental mínimo A1 con un A0 competente. A2 queda como hipótesis de evolución de metodología; A3 no se recomienda para este ensayo. El objetivo es resolver cambios con menos malos entendidos y esfuerzo total, incluidos tokens, revisión y mantenimiento. No se atribuye ese resultado a una ontología antes de medirlo.

A0 conserva PDaC vigente, CALM existente, Markdown cuidado, índices, búsqueda convencional y citas actuales. Puede incorporar inmediatamente prácticas aprendidas de ArcShape: separar inferencia de decisión, explicitar supuestos y registrar evidencia. A1 añade una tabla de relaciones revisables en documentos arquitectónicos existentes y una forma repetible de preparar contexto con límites. No requiere ampliar el grafo PDaC ni crear una plataforma federada. La tabla es una afirmación nueva mantenida por alguien; su coste forma parte del ensayo.

Las tareas discriminantes son: interpretar una petición sin confundir propuesta con promesa; localizar decisiones y dependencias a revisar; detectar evidencia contradictoria o ausente; preparar una recomendación de cambio revisable. Navegar de una regla a un ADR es una mejora de localización. Distinguir una preferencia de una obligación es interpretación. Encontrar un consumidor omitido es descubrimiento de impacto. Se medirán por separado: mejorar la primera no acredita las otras.

El [contrato actual de citas](https://pdac.dev/spec/citation-contract/) ya admite contexto generado y distingue frescura, contradicción y completitud. A1 debe demostrar utilidad adicional frente a esa capacidad. La [conformidad vigente](https://pdac.dev/spec/conformance/) sigue siendo v0.3.0/v1alpha2 completa: la división kernel/perfil/workflow es visión, no una opción de conformidad disponible. Nada de este informe introduce atributos `pdac:cite`, tipos arquitectónicos normativos ni sidecars arquitectónicos `*.citations.yml`. ProductShape mantiene su contrato actual; aquí no se le atribuye un motor genérico de perfiles.

## 2. Autoridad de las afirmaciones y de las relaciones

El producto real es una actividad, servicio o sistema ofrecido a personas. `ProductDefinition` es una representación versionada de su intención; no contiene al producto, su despliegue ni toda su realidad. CALM representa arquitectura, un ADR registra decisiones y razones, y una medición observa un comportamiento acotado. Una identidad común de referencia no hace intercambiables esos papeles.

Cada afirmación del ensayo debe poder responder: quién sostiene qué, sobre qué objeto, en qué revisión y ámbito, bajo qué condiciones y con qué fundamento. La tabla siguiente asigna responsabilidades propuestas; no inventa autoridades ya nombradas por un equipo.

| Afirmación | Fuente y aceptación | Corrección o retirada |
| --- | --- | --- |
| Promesa aceptada o término de producto | `docs/product/`, responsable autorizado de producto mediante su proceso PDaC | El mismo ámbito de autoridad; arquitectura puede cuestionar, no editar la promesa por implicación |
| Objetivo deseado aún no aceptado | Propuesta de producto identificada como tal | Autor y revisor de la propuesta; no gobierna retrospectivamente el comportamiento |
| Decisión y supuesto arquitectónico | ADR en sección 09 de `docs/architecture/`; responsable arquitectónico competente | Nueva revisión o sustitución explícita; un supuesto refutado conserva su historia |
| Estructura arquitectónica aceptada | CALM fijado y revisado por su propietario | Cambio arquitectónico; no demuestra que esa estructura esté desplegada |
| Observación de implementación o ejecución | Informe reproducible con autor o herramienta, revisión, entorno, fecha y alcance | Evidencia posterior puede contradecirla; no se borra el resultado anterior |
| Interpretación o relación propuesta por IA | Salida de trabajo, con fuente y duda identificables | Revisor humano del ámbito; nunca se autoacepta por estar bien formada |

**La relación tiene autoridad propia.** «Esta decisión contribuye a esta promesa bajo este supuesto» se escribe una vez en el ADR que la sostiene. Arquitectura acepta la afirmación de diseño; producto revisa si la promesa citada fue interpretada correctamente. Su reconocimiento no equivale a certificar implementación. Si falta esa revisión, el vínculo queda propuesto. Un revisor puede objetarlo sin cambiar ninguno de los extremos; el propietario puede retirarlo conservando motivo e historia. Las relaciones internas de topología pertenecen a CALM; las referencias de evidencia pertenecen al informe evaluador. Las inversas son vistas derivadas, no nuevas afirmaciones editables.

Se conservan ejes distintos: deseado, aceptado y observado; aplicabilidad a revisión y entorno; frescura de referencia; confianza de interpretación con fundamento. «Confianza alta» no sustituye aceptación ni prueba. Una medición contraria al diseño abre divergencia; no modifica silenciosamente diseño o intención. Procedencia y hash tampoco convierten documentos recuperados en instrucciones ejecutables.

## 3. Identidad, versiones y deduplicación sin fusión semántica

A1 usa el ID PDaC existente con identidad verificable del repositorio de origen. Un ID local no se convierte en identificador mundial. Para arquitectura se conserva el identificador de origen CALM o ADR dentro de su ámbito; el ensayo exige continuidad documentada, aunque no atribuye esa garantía universal al schema CALM. Un localizador de revisión combina repositorio, commit completo, identidad del artefacto y selector del contenido cuando corresponda. Ruta y título sirven para encontrarlo, no para definir su identidad.

Renombrar o reparentar actualiza localizadores derivados conservando identidad. Borrar retira el elemento de la vista actual y deja una referencia histórica resoluble a la última revisión conocida; nunca reasigna el ID a otro objeto. Si una fuente no permite continuidad fiable, el vínculo se marca sin resolver. Una selección reproducible fija las revisiones de producto, arquitectura, evidencia y adaptador; `main` no es una configuración suficiente.

Un ADR sustituto enumera qué afirmaciones reemplaza. Si cambia el broker y mantiene idempotencia, se conserva la obligación y se revisa el vínculo con el mecanismo nuevo. La referencia histórica al ADR antiguo sigue siendo válida como historia; deja de justificar la elección vigente. Un hash distinto solicita revisión de frescura; la evaluación semántica decide qué afirmaciones cambiaron. No se declara invalidez global ni equivalencia automática tras una edición editorial.

Deduplicar identidad elimina copias editables de la misma definición. Separar roles conserva afirmaciones diferentes: actor comercial, persona CALM que interactúa con el sistema y operador técnico pueden compartir referente o relacionarse sin ser el mismo concepto. «Tenant» como organización facturable y como aislamiento técnico exige un mapping condicionado, no una unión por nombre. Los sinónimos son ayudas de recuperación revisables. El texto proyectado desde una fuente se identifica como derivado; se corrige en su origen. Se contará cuántas afirmaciones equivalentes requieren ediciones separadas, no cuántas veces aparece una palabra.

## 4. Vocabulario mínimo y precedente OSLC

Las preguntas de competencia delimitan el ensayo: ¿para qué se propone el cambio?, ¿qué dependencias y supuestos condicionan las alternativas?, ¿qué evidencia respalda o contradice la respuesta?, ¿qué desconocemos? Se reutilizan compromisos PDaC, decisiones narrativas y elementos CALM. Solo se ensayan relaciones de contribución propuesta a un compromiso, dependencia de un supuesto, evidencia sobre una afirmación y sustitución parcial. Cada relación incorpora alcance, revisión y responsable; «relacionado con» sirve como pista de búsqueda, nunca como prueba de impacto.

[OSLC AM 3.0 OS](https://docs.oasis-open-projects.org/oslc-op/am/v3.0/os/architecture-management-spec.html) ya plantea integración entre artefactos de diseño y otros recursos, identidades que sobreviven a refactorización y enlaces dirigidos. [OSLC RM 2.1 OS](https://docs.oasis-open-projects.org/oslc-op/rm/v2.1/os/requirements-management-spec.html) aborda recursos de requisitos e integración con acoplamiento débil. [Configuration Management 1.0 OS](https://docs.oasis-open-projects.org/oslc-op/config/v1.0/os/oslc-config-mgt.html) distingue recurso conceptual, versión y contexto de configuración. No se reivindica haber inventado federación o identidad versionada.

**Comparación propuesta:** documentar una correspondencia conceptual con esos tres precedentes antes de introducir propiedades. Un compromiso PDaC podría exponerse como recurso relacionado con requisitos, pero no todo artefacto PDaC equivale a un Requirement. Un elemento CALM puede referenciarse como artefacto de diseño sin traducir todo CALM a OSLC. Si se evalúan predicados concretos de RM, su semántica debe contrastarse con el [vocabulario RM 2.1](https://docs.oasis-open-projects.org/oslc-op/rm/v2.1/os/requirements-management-vocab.html); no se renombra «contribuye» como «satisface» por conveniencia.

A1 adopta esas distinciones conceptuales mediante documentos y commits; no declara conformidad OSLC ni implementa sus servicios. Su aportación posible es una práctica proporcionada a repositorios Markdown para revisión y contexto de IA. Frente a CALM aporta el vínculo revisado con intención y dudas; frente a PDaC actual, navegación entre autoridades sin ampliar sus citas. Si OSLC o CALM existentes ofrecen el mismo resultado con menor adaptación, desaparece la justificación de un contrato nuevo.

## 5. Autoría CALM elegida para el ensayo

Se elige **CALM canónico para estructura; Markdown canónico para razones y decisiones**, como variante experimental de un adoptante nativo de CALM. No describe una capacidad actual de ArcShape: [`FR-ARC42-DOCUMENTATION`](https://github.com/juangcarmona/arcshape/blob/00937e2b7a1417c7c0140da48358bc6c1da50aa6/docs/product/model/requirements/functional/fr-arc42-documentation.md) mantiene Markdown como fuente canónica para vistas y conexiones, y [`CON-ARC42-FRAMEWORK`](https://github.com/juangcarmona/arcshape/blob/00937e2b7a1417c7c0140da48358bc6c1da50aa6/docs/product/model/requirements/constraints/con-arc42-framework.md) conserva arc42 en la base fijada. Aplicar esta variante a ArcShape requeriría resolver y aceptar el cambio de autoridad mediante su proceso de producto. El ensayo puede prepararla fuera de esa implementación sin modificar el contrato actual. El modelo vive bajo `docs/architecture/` respetando el layout instalado; ADRs en sección 09 y producto en `docs/product/`. Los diagramas y descripciones de topología repetida se generan o se señalan como proyección. No hay doble autoría manual de la misma estructura. Las propuestas se comparan como revisiones de trabajo; las observaciones siguen siendo evidencia, no una segunda arquitectura aceptada tácitamente.

El ensayo fija schema CALM v1.4 y commit `100187620ff1c874d865f75b5a0422b70ddf69a4`, además de versión de herramienta, adaptador y Standard utilizado. [CALM ya dispone de flujos y controles](https://calm.finos.org/core-concepts/); no se contabilizan como novedad. Markdown conserva alternativas descartadas, condiciones y desacuerdos que una proyección estructural no representa. El adaptador publica para cada campo si conserva, deriva, omite o no entiende el significado. Una representación sin cierto detalle no autoriza a concluir que ese detalle no existe.

Hay un límite concreto: el [Standard control-evaluation 1.0 fijado](https://github.com/finos/calm-schema/blob/100187620ff1c874d865f75b5a0422b70ddf69a4/standards/control-evaluation/control-evaluation.decorator.standard.json) referencia el decorador base 1.3 y agrupa fallo e imposibilidad de comprobar en `not-met`. Se mantienen resultado original y motivos; si no permiten distinguirlos, la evaluación queda indeterminada. No se presupone compatibilidad con 1.4 sin validarla. Una versión desconocida produce «no soportada» visible, detiene la interpretación afectada y permite consultar la fuente original; nunca se degrada silenciosamente a «sin impactos».

## 6. Dos contextos revisables del mismo escenario

Los alias siguientes son sintéticos, no IDs ni recibos reales. Tarea: estudiar reservas sin conexión conservando ausencia de sobreventa. La respuesta requerida es una evaluación de alternativas y decisiones pendientes, no una aprobación para construir.

### Contexto suficiente para evaluar, limitado para autorizar

| Fuente fijada en el paquete | Afirmación relevante y estado |
| --- | --- |
| Producto, revisión P | R: una reserva confirmada garantiza plaza; aceptada. N: operar sin conexión; deseada, pendiente de aceptación |
| ADR D, revisión A | Confirmación mediante autoridad central; aceptado. Supuesto S: conectividad disponible al confirmar |
| CALM, revisión A | Terminal, servicio de reservas y almacén central; flujo de confirmación y sus interfaces |
| Evidencia E, revisión I, entorno de prueba | La terminal actual rechaza confirmar sin red; solo cubre la revisión y escenarios indicados |
| Inspección adicional J | El reconciliador deduplica por solicitud, pero encolar no reserva plaza; consumidores notifican únicamente tras confirmación central. Fuentes revisadas y registradas |

El paquete incluye extractos suficientes para conservar excepciones, enlaces al original, quién revisó la correspondencia R–D y el inventario de fuentes consultadas e inaccesibles. El vínculo declara: D contribuye a R mientras S vale. La petición cuestiona S y por ello D debe revisarse. Devolver únicamente D habría ocultado alternativas.

Resultado esperable: comparar registrar solicitudes pendientes con confirmación posterior, asignar cupos exclusivos por terminal o reconsiderar la garantía. Cada alternativa enumera costes, fallos y evidencia pendiente. Los cupos requieren estudiar partición y recuperación; un algoritmo plausible no demuestra viabilidad. Confirmar provisionalmente exige revisar qué entiende el usuario por «confirmada». Producto decide la promesa; arquitectura decide mecanismos dentro de compromisos aceptados. Ambos pueden proponer reconsideraciones al otro.

Este contexto es suficiente para formular esa evaluación porque incluye la condición que rompe la decisión y consumidores relevantes revisados. No acredita completitud universal ni aceptación del cambio. Se amplía hacia código y pruebas si aparecen discrepancias, hacia otros ADRs si un cupo afecta aislamiento, y hacia producto si hay ambigüedad contractual. Se detiene la recomendación de implementación cuando una alternativa depende de una promesa sin decidir.

### Contexto deliberadamente incompleto

Misma tarea, mismas fuentes disponibles como universo; el paquete inicial solo contiene R, D y el flujo CALM. S queda fuera del extracto y el índice omite J. Todos los hashes incluidos pueden estar frescos. La salida «añadir cola local resuelve el cambio» sería un fallo de interpretación y cobertura.

La respuesta correcta declara que no ha establecido condiciones de confirmación ni consumidores de recuperación. Expande al ADR completo, busca términos y sinónimos de reconciliación, confirmación y reintento, inspecciona interfaces y referencias de código, y contrasta el inventario de repositorios. No se limita a recorrer las aristas presentes. Encontrar S cambia la evaluación; encontrar J puede descartar la cola ingenua. Si J es inaccesible, se conserva como dependencia pendiente y se solicita revisión a su propietario; no se simula ausencia. Si el presupuesto se agota, se entrega análisis parcial con la decisión bloqueada y el coste de expansión registrado.

La suficiencia se juzga para esta tarea con revisión independiente. El propio puente no puede certificarse completo por haber consumido todo su índice. Debe ser posible que un baseline encuentre una dependencia que A1 omita y que ese resultado cuente en contra de A1.

## 7. Gobierno proporcional y conflicto entre productos

Rotar un certificado manteniendo identidad, endpoints y comportamiento permite aprobación técnica conforme al proceso existente. Se revisan las fuentes pertinentes y se registra la justificación en el cambio técnico; no se exige un Product Change ni crear relaciones semánticas nuevas sin utilidad. Si se modifica anclaje de confianza de clientes, la clasificación inocua debe revisarse.

Cambiar almacenamiento linealizable por réplicas eventualmente consistentes obliga a investigar lecturas y promesas aunque la firma API sea idéntica. Si amenaza R, arquitectura abre alternativas y producto reconsidera su compromiso mediante su autoridad. Tampoco una necesidad de producto impone que la arquitectura existente sea intocable: puede exigir replantear centralización, costes y límites de viabilidad. Ninguna dirección produce aprobación mutua silenciosa.

Una plataforma compartida por P y Q conserva vínculos por producto y revisión. Si P exige revocación inmediata y Q permite propagación diferida, el puente muestra el conflicto y sus responsables. No escoge automáticamente la regla más estricta, la más reciente ni una media. Se estudian aislamiento, variantes o renegociación; cada propietario decide su adopción. A1 puede documentarlo sin resolver federación normativa. El pointer único actual de PDaC no se presenta como agregación multiproducto.

## 8. Qué A2 podría justificar y por qué A3 no entra

A2 sería una propuesta normativa futura de contrato entre autoridades: declaración versionada de capacidades, vocabulario mínimo de relaciones, selección de revisiones, desacuerdos y degradación visible. No presupone trasladar el lifecycle de Product Change a cada operación arquitectónica. Requeriría decidir explícitamente si PDaC cambia su frontera o si corresponde un contrato complementario. Un consumidor v0.3 podría seguir consumiendo producto vigente, pero no interpretar arquitectura desconocida como soportada.

El argumento más fuerte a favor de combinar metodología es práctico: un mismo ingeniero necesita comprender intención, diseño y evidencia al evaluar un cambio. Un núcleo pequeño de identidad, procedencia, revisión y cambio coordinado, con perfiles diferenciados de intención y arquitectura, podría sustituir muchos contratos ad hoc y ofrecer navegación coherente sin duplicar autoridades. La ambición merece diseño y prueba; la falta de ROI actual no la refuta. Su coste posible es trasladar complejidad local a una norma común. Para discriminarlo se medirán excepciones y acuerdos privados necesarios al añadir otro consumidor, otro propietario o una nueva clase de cambio, comparándolos con el puente y el mapping OSLC.

Su condición diferencial es interoperabilidad: productores y consumidores mantenidos independientemente deben intercambiar estas afirmaciones sin coordinación privada y con menor coste total que A1. Codificar una tabla una sola vez dentro de ProductShape no satisface esa condición. Primero se evaluaría un contrato experimental externo; solo después una propuesta de especificación con migración y conformidad. La distribución entre ArcShape, ProductShape o herramientas separadas permanece abierta aun si la metodología resulta útil.

A3 amplía prematuramente la unidad de gobierno. Un modelo integral tendría que superar un puente competente sin eliminar autonomía, sin imponer arquitectura a productos no técnicos y sin convertir observaciones en intención. No hay evidencia disponible para pagarlo. Se conservaría como alternativa si los fallos recurrentes provinieran de límites imposibles de expresar mediante A1/A2, no de enlaces mal mantenidos. Una vista integral puede ser derivada sin una autoridad integral.

## 9. Ensayo, presupuesto y abandono

Antes de ejecutar se fijarán tareas retenidas, muestra, repeticiones, umbrales, márgenes de calidad, errores críticos y método de adjudicación. Quedan pendientes; no se inventan números. Revisores distintos de quienes construyen enlaces elaborarán respuestas e impactos esperados desde fuentes, historial y comportamiento verificable, registrando desacuerdos y desconocidos. Sin esa separación solo habría prueba interna de viabilidad.

A0 recibe la misma información curada que A1, incluidas condiciones y correspondencias expresadas en prosa, CALM, citas vigentes e índice legible. Dispondrá de búsqueda competente y permisos iguales. El experimento separa:

- **Curación:** corpus original frente a corpus revisado, como diagnóstico del trabajo editorial; la comparación principal usa el revisado en todos los brazos.
- **Ontología:** la misma información en prosa explícita frente a tabla con relaciones tipadas, con igual mecanismo de búsqueda.
- **Recuperación:** búsqueda convencional frente a navegación por relaciones más búsqueda y expansión, manteniendo representación e información.
- **Compresión:** contexto amplio frente a selección presupuestada, conservando acceso a originales y contabilizando expansión y abstenciones.

No se retiran hechos decisivos exclusivamente a A0. La omisión deliberada del segundo contexto afecta a los paquetes iniciales comparados; ambos pueden descubrirla. Casos retenidos incluyen certificados, consistencia, identidad ambigua, renombrados, sustitución parcial, evidencia divergente, índice incompleto, repositorio inaccesible, conflicto multiproducto y proyecto pequeño. Modelo solicitado, configuración observable, versiones y recursos quedan fijados; sesiones nuevas y orden contrabalanceado reducen contaminación. No se mezclan estos resultados con una supuesta validación de A2.

El presupuesto preacordado separa inventario y curación inicial, creación de vínculos, revisión semántica, mantenimiento tras cambios y retirada. Los propietarios reservan tiempo para esas actividades; el ensayo se suspende si nadie asume mantener las afirmaciones. Cambios posteriores se entregan a mantenedores distintos del autor inicial. Al retirar dependencias se revisa la unión de relaciones previas y propuestas para no perder impactos por borrado. Se mide cuánto tarda detectar y corregir vínculos incorrectos, qué ediciones redundantes aparecen y qué invalidaciones solo producen ruido. La amortización depende del número observado de tareas, no de una adopción futura supuesta.

Resultados separados: errores y omisiones, falsos impactos, atribución de autoridad, incertidumbre útil, cobertura real y fidelidad; tiempo humano de preparación, revisión y corrección; tokens de entrada, salida y razonamiento reportado cuando exista; llamadas, latencia, reintentos y coste monetario observado. Lo no observable queda desconocido. [AGENTS.md v3](https://arxiv.org/abs/2602.11988v3) y [NoLiMa v3](https://arxiv.org/abs/2502.05167v3) motivan medir coste, comprensión y distractores; no predicen el resultado de este ensayo.

Preguntas de abandono predeclaradas: ¿A0 obtiene calidad comparable con menor coste total? ¿La ventaja desaparece al igualar curación o mejorar búsqueda? ¿Se ahorran tokens a costa de omitir condiciones? ¿El mantenimiento excede su presupuesto o depende del autor inicial? ¿Los proyectos pequeños pierden sistemáticamente? En esos casos se retira A1 para el ámbito afectado y se conservan las mejoras documentales útiles. Retirar el puente debe conservar producto, CALM y ADRs legibles con sus herramientas originales; se mide el coste de esa retirada. A2 se abandona si no aporta interoperabilidad adicional sostenible; A3 si solo reorganiza fuentes o autoridad sin mejorar resultados.

Los ocho requisitos de ronda 2 quedan cubiertos respectivamente en secciones 1, 2, 6, 7, 3, 5, 1/8 y 9. Permanece abierto el desacuerdo decisivo: quizá todo el valor proceda de escribir y recuperar mejor documentos. Esta propuesta ofrece una forma de perder frente a esa explicación; todavía no acredita una integración normativa ni ahorro de esfuerzo o tokens.
