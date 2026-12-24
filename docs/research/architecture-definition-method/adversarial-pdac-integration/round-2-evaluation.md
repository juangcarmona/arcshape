# Ronda 2: evaluación adversarial del encaje PDaC–ArcShape–CALM

Fecha: 2026-12-14. Modelo solicitado: `gpt-6-astra`, esfuerzo `high`; atribución de la solicitud, no auditoría de infraestructura. Función: evaluar premisas y alternativas. No se decide integración, fusión, implementación ni evolución normativa. Esta ronda conoce la anterior; no constituye una evaluación ciega o independiente.

## Alcance y conclusión de evaluación

He leído íntegros el protocolo, la ronda 1 y el artículo suministrado «Maybe ProductShape should do less»; consulté también el antecedente `representation-comparison.md` y, al cerrar, la nota del coordinador `ai-sdlc-evidence.md`. Contrasté las páginas primarias indicadas y fuentes CALM. No ejecuté pilotos, validadores ni benchmarks; no utilicé memorias. Los únicos cambios de esta ronda son este informe. Las páginas vivas se observaron hoy; los commits del protocolo fijan los antecedentes, no certifican el despliegue del sitio.

**Inferencia:** existe una pregunta valiosa sobre coordinación entre conocimiento de producto, arquitectura y ejecución. Todavía no existe evidencia que convierta esa pregunta en necesidad de ampliar PDaC. Menos reconstrucción de contexto puede obtenerse mediante mejores documentos, relaciones externas y recuperación de información. Debe localizarse el beneficio incremental antes de atribuirlo a una ontología nueva.

La ronda 1 identifica correctamente las fronteras principales. Su evaluación propuesta necesita reforzarse en tres puntos: distinguir el coste de crear conocimiento del de recuperarlo; evitar que los enlaces elegidos por quien construye la solución definan también la verdad del ensayo; y reconocer que un contexto más corto puede aumentar la confianza en una respuesta incompleta. A0 debe ser un competidor competente; A1 también tiene que justificar sus nuevos vínculos mantenidos.

Las etiquetas **Documento**, **Inferencia** y **Propuesta** separan afirmaciones de las fuentes, consecuencias razonadas y diseños aún no probados. Todos los ejemplos siguientes son contraejemplos conceptuales, no incidentes observados.

## Lo que las fuentes permiten afirmar

**Documento.** El manifiesto distingue método e implementación y separa validez estructural, intención aceptada, correspondencia de entrega y resultados. Su visión de kernel, perfil y workflow sustituibles expresa una dirección metodológica. No demuestra que esa extensibilidad exista en el contrato actual. [Manifiesto](https://pdac.dev/manifesto/).

**Documento.** La especificación declara que aquella agrupación no crea subconjuntos de conformidad. v0.3.0/v1alpha2 sigue siendo el contrato aplicable. [Especificación](https://pdac.dev/spec/). Un repositorio contiene una definición; un consumidor admite como máximo un pointer al repositorio de modelo. La conformidad requiere hechos de aceptación que las fixtures no observan. [Conformidad](https://pdac.dev/spec/conformance/).

**Documento.** Los límites publicados mantienen cerrado el vocabulario, reconocen costes de mantenimiento y no establecen ROI general. [Límites](https://pdac.dev/known-limits/). El contrato de citas ya distingue frescura, contradicción semántica y completitud, permite contextos generados con presupuesto y conserva la propiedad del workflow consumidor. Por ello, «contexto enfocado» no es una capacidad que solo pueda aparecer mediante una ampliación arquitectónica. [Contrato de citas](https://pdac.dev/spec/citation-contract/).

**Documento.** CALM contiene estructura, interfaces, flujos y controles; sus timelines incluyen referencias a ADRs. Reducirlo a diagramas estáticos fabricaría una diferencia competitiva. Las páginas actuales ilustran capacidades, no un mapping ya validado contra el schema fijado. [Conceptos](https://calm.finos.org/core-concepts/), [timelines](https://calm.finos.org/core-concepts/timelines/).

**Documento.** La investigación formal concluida dejó v0.3 intacta tras no superar su comparación prevista. No estableció ahorro neto de gobierno ni fidelidad completa de intención. **Inferencia:** exige controles fuertes en esta investigación, pero no refuta por analogía una hipótesis arquitectónica diferente. [Resultado publicado](https://pdac.dev/formal-verification/), [recomendación fijada](https://github.com/product-definition-as-code/spec/blob/b01aca1b511fdc70468bd1badf449cc81f32543b/docs/research/v0.4.0/gates/final-recommendation.md).

## Objeciones ordenadas por gravedad

### Crítica 1: convertir ausencia de relaciones en ausencia de impacto

**Inferencia.** Un recorrido exhaustivo de un grafo incompleto sigue siendo incompleto respecto del sistema. El problema aumenta cuando el resultado se entrega a IA como «el contexto necesario»: desaparece la señal de que había otras fuentes por consultar. Declarar límites de cobertura es indispensable, pero declararlos tampoco los completa.

**Contraejemplo C7/C10/C12.** El paquete contiene una regla de reservas y el servicio de disponibilidad, ambos con hashes frescos. Omite un job de reconciliación que admite sobreventa durante recuperación. El agente cambia la política y genera pruebas correctas sobre el subconjunto recibido. Ninguna cita está obsoleta; falla la selección. Si el repositorio del job resulta inaccesible, «sin dependencias» y «dependencias desconocidas» deben producir respuestas distintas.

**Condición refutable.** La integración debe recuperar dependencias relevantes que no se hayan regalado mediante sus propios enlaces, o reconocer incertidumbre y ampliar la búsqueda. Si solo funciona sobre relaciones completas construidas para el ejemplo, acredita navegación, no descubrimiento fiable de impacto.

### Crítica 2: confundir autoridad, tipo y veracidad

**Inferencia.** Etiquetar un texto como regla, ADR o evidencia ayuda a interpretarlo; no le concede aprobación, aplicabilidad ni verdad. Un diseño aceptado no autoriza a rebajar una promesa de producto. Una observación operativa puede refutar la implementación sin reemplazar el objetivo aceptado.

**Contraejemplo C11/C13.** Un ADR afirma «los clientes deberían ver saldo actualizado». Un extractor transforma «deberían» en obligación fuerte. El ADR está aceptado, su hash es vigente y la réplica tiene retraso medido. Hay cuatro preguntas distintas: significado de la frase, autoridad para prometerlo, diseño elegido y comportamiento observado. Un único estado `verified` destruiría información necesaria.

**Propuesta para evaluar.** Exigir que cada resultado explique quién afirma qué, sobre qué objeto, revisión, entorno y supuesto; conserve desacuerdos; y no permita que el agente convierta una interpretación en aprobación. No presupone un formato universal: una tabla narrativa explícita puede bastar en A0.

### Crítica 3: prometer deduplicación sin asignar autoridad por afirmación

**Inferencia.** Una sola base de datos no garantiza una sola definición; tres documentos pueden no duplicar nada si responden preguntas diferentes. «Cliente» como actor contractual y una persona CALM que representa un operador no son idénticos por compartir etiqueta. Tampoco una regla y el mecanismo elegido para cumplirla son duplicados.

**Contraejemplo C3/C14.** Una plataforma llama «tenant» al límite de aislamiento; el producto comercial lo usa para una organización facturable. Fusionarlos elimina la posibilidad de varias organizaciones bajo un aislamiento. Un sinónimo aparente genera falsa identidad, aunque los IDs sean estables.

**Condición refutable.** Debe disminuir el número de afirmaciones equivalentes que se editan por separado sin perder diferencias de alcance. Contar archivos o términos repetidos no mide ese resultado. La evidencia de equivalencia necesita revisión; no basta un embedding ni coincidencia nominal.

### Alta 4: introducir acoplamiento de gobierno en cambios técnicos

**Contraejemplo C2/C9.** Rotar un certificado manteniendo identidad, endpoints y comportamiento es una operación técnica. Sustituir almacenamiento linealizable por réplicas eventualmente consistentes puede cambiar una garantía aunque la API sea idéntica. «Técnico» no implica inocuo, pero tampoco obliga a un Product Change por cada modificación.

**Inferencia.** La clasificación inicial será falible. El método debe permitir investigación técnica y escalar cuando encuentre una promesa afectada, sin fingir que toda topología es intención de producto ni tratar la ausencia de enlace como exención. El artículo plantea separar producto y delivery y someter su composición a experimento; no demuestra que OpenSpec haya resuelto esa separación. [Artículo fijado](https://github.com/product-definition-as-code/product-definition-as-code.github.io/blob/657954d35ec3dba6c394255a757a9266079861d9/src/content/docs/articles/maybe-productshape-should-do-less.md).

**Condición refutable.** Si un refactor sin consecuencias requiere artefactos semánticos adicionales sin mejorar revisión ni detección, hay coste de gobierno atribuible a la propuesta.

### Alta 5: trasladar restricciones de un producto a una plataforma multiproducto

**Contraejemplo C5.** Una plataforma de identidad sirve al producto hospitalario P y al portal Q. P promete cierre inmediato de sesiones; Q tolera propagación diferida. Un ADR compartido aumenta la caché. Los propietarios discrepan y sus modelos residen en repositorios distintos. Un servicio no puede resolver el conflicto escogiendo el modelo más reciente ni aplicando automáticamente el requisito más estricto: incluso esa elección puede afectar costes o comportamiento autorizado.

**Inferencia.** La identificación global del elemento solo resuelve direccionamiento. Faltan responsabilidad, negociación, versiones aplicables y estados de adopción por producto. El pointer actual no debe presentarse como federación multiproducto resuelta. Una vista conjunta puede ser útil sin convertirse en dueño conjunto de las decisiones.

**Condición refutable.** Una alternativa fracasa para este ámbito si exige cambiar todos los productos de manera atómica o si el propietario de plataforma puede reescribir sus promesas. Es legítimo excluir el caso inicialmente, siempre que se limite la reivindicación de valor.

### Alta 6: atribuir a la ontología lo que produce el trabajo editorial

**Inferencia.** Para crear relaciones alguien descubre dependencias, aclara términos y resuelve contradicciones. Si A2 recibe ese conocimiento y A0 conserva documentos desordenados, el ensayo mide limpieza, no valor del perfil. También un buscador mediocre puede hacer parecer imprescindible un grafo mayor.

**Condición refutable.** Compartir entre condiciones la misma información revisada; variar únicamente representación y recuperación. Además, medir por separado cuánto costó producirla. Cuando el beneficio aparece solo después de una curación artesanal que el equipo no mantiene, no se ha demostrado una mejora sostenible del SDLC.

### Alta 7: perder significado en mappings y sustituciones

**Contraejemplo C6/C8.** Un ADR nuevo sustituye la elección de broker, pero mantiene un contrato de idempotencia. Invalidar toda referencia histórica provoca ruido; conservar toda asociación ignora el cambio. La relación debe distinguir historia, justificación actual y obligación conservada. Renombrar o reparentar requiere continuidad de identidad, no identidad derivada de una ruta.

**Documento e inferencia.** En el Standard CALM fijado, `not-met` incluye tanto comprobación fallida como imposibilidad de comprobar. Convertirlo siempre en fallo demostrado inventaría certeza. El adaptador necesita conservar la razón o declarar pérdida. [Standard control-evaluation 1.0 en revisión fijada](https://github.com/finos/calm-schema/blob/100187620ff1c874d865f75b5a0422b70ddf69a4/standards/control-evaluation/control-evaluation.decorator.standard.json).

### Media 8: olvidar coste cognitivo, salida y confianza de las fuentes

**Inferencia.** Una ontología amplia puede exigir más consultas, campos y excepciones de los que ahorra. La salida también puede crecer: el agente explica relaciones irrelevantes y el revisor comprueba su clasificación. Un proyecto pequeño puede perder aunque cada consulta consuma menos tokens. Además, contenido fresco puede contener instrucciones maliciosas; hash y procedencia técnica no convierten documentación en autoridad ejecutable. El contrato de consumo debe preservar esa frontera sin venderla como problema ya resuelto.

## Cuatro decisiones que no deben confundirse

| Capa | Pregunta propia | Evidencia necesaria |
| --- | --- | --- |
| Método | ¿Qué significado, propiedad y revisión deben conservarse? | Casos resueltos y excepciones comprensibles para responsables humanos |
| Ontología | ¿Qué distinciones y relaciones necesitan representación explícita? | Consultas o errores que una distinción concreta permite resolver |
| Herramienta | ¿Qué parser, CLI, adaptador o interfaz ejecuta el contrato? | Interoperabilidad y comportamiento reproducible, con versiones fijadas |
| Recuperación de contexto | ¿Qué debe leer el agente para esta tarea y qué falta? | Cobertura, fidelidad, expansión y abstención frente a tareas retenidas |

**Inferencia.** Compartir infraestructura entre ProductShape y ArcShape podría reducir mantenimiento de software sin justificar un cambio de método. Inversamente, un contrato metodológico compartido podría implementarse mediante herramientas separadas. Tampoco hace falta una ontología global para mejorar recuperación: etiquetas de autoridad y algunos vínculos explícitos pueden ser suficientes. Cada distinción adicional debe pagar su coste mediante un caso discriminante.

## Comparación A0/A1/A2/A3

| Alternativa | Supuesto que debe demostrar | Ventaja posible | Coste o límite decisivo |
| --- | --- | --- | --- |
| A0: control vigente | Documentos claros y búsqueda competente cubren lo necesario | Menor migración y libertad de gobierno | Reconstrucción repetida de relaciones externas |
| A1: puente externo | Algunos vínculos mantenidos mejoran consultas concretas | Ensayo reversible conservando autoridades | Nueva fuente de afirmaciones sobre correspondencia y completitud |
| A2: perfil opcional futuro | Un contrato común aporta interoperabilidad que A1 no consigue económicamente | Reutilización entre implementaciones y reglas explícitas | Nueva normativa, compatibilidad, adopción y mantenimiento del perfil |
| A3: definición integral | La fragmentación causa daños que la integración elimina mejor que la federación | Revisión coordinada de compromisos relacionados | Acoplamiento de propietarios, scope creciente y pérdida de especialización |

**Evaluación.** A0 no es abandono: permite aprender de ArcShape sobre evidencia y documentación sin ampliar vocabulario. A1 es un experimento plausible, pero el manifiesto externo puede convertirse en un segundo modelo costoso; no merece selección automática. A2 necesita un problema repetible entre productores y consumidores independientes, no solo conveniencia interna de ProductShape. A3 tiene la carga de prueba mayor: un solo repositorio o interfaz no resuelve conflictos semánticos y organizativos.

Las cuatro alternativas pueden usar CALM cuando corresponda; su presencia no define la alternativa ganadora. Para cada caso hay que escoger y declarar autoridad estructural: CALM nativo, narrativa canónica con proyección, u otra fuente existente. Probar todos los modos simultáneamente diluiría la evaluación. A2/A3 pueden seguir como hipótesis de diseño sin ensayarse mediante un cambio normativo real.

## Experimento honesto contra un baseline fuerte

**Propuesta.** El objetivo primario sería resolver tareas correctamente con impactos relevantes y límites explícitos; el ahorro sería secundario y condicionado a calidad. El experimento necesitaría dos comparaciones separadas: coste inicial para preparar conocimiento y coste recurrente para usarlo y mantenerlo. No se ejecutó aquí.

El corpus combinaría cambios históricos con resultados revisables y casos adversariales retenidos: modo sin conexión; cambio de consistencia sin cambio de firma; operación técnica inocua; dependencia borrada; ADR parcialmente sustituido; servicio multiproducto; término ambiguo; repositorio inaccesible; implementación contraria al diseño; proyecto pequeño. El caso sin conexión debe permitir cuestionar una decisión centralizada y expresar alternativas, sin convertir viabilidad técnica en aprobación de producto.

Un grupo humano distinto de los autores de mappings prepararía obligaciones e impactos esperados desde fuentes, historial y comportamiento verificable. Registraría desacuerdos y respuestas legítimamente desconocidas. Si no existen esos revisores, la prueba seguirá siendo de viabilidad interna; cuatro modelos no sustituyen esa condición. Las relaciones de evaluación no se extraerían únicamente del propio grafo candidato.

A0 recibiría Markdown revisado, índice legible, búsqueda textual competente, citas PDaC existentes y CALM existente. A1 añadiría vínculos externos definidos. A2/A3 solo entrarían si tienen contratos suficientemente concretos para ejecutar tareas equivalentes. Todos accederían a la misma información y permisos; ningún brazo recibiría respuestas humanas exclusivas. Se compararían también documentación curada sin grafo adicional y selección con búsqueda más relaciones, para aislar contribuciones.

Se fijarían modelo solicitado, configuración observable, versiones, tareas y recursos. Las sesiones serían nuevas, el orden contrabalanceado y las tareas repetidas lo suficiente para describir variabilidad; tamaño y márgenes se decidirían antes de ver resultados, sin inventar potencia estadística. La caché y el trabajo previo se contabilizarían. El sistema podría buscar más o abstenerse: ocultar esos costes favorecería artificialmente la compresión.

Las métricas conservarían dimensiones separadas:

- Calidad: omisiones relevantes, falsos impactos, interpretación incorrecta, contradicciones no detectadas, atribuciones de autoridad erróneas y utilidad de las abstenciones.
- Contexto: fuentes efectivamente recuperadas, fidelidad al original, información decisiva omitida y trazabilidad de por qué se incluyó cada elemento.
- Coste técnico: tokens de entrada y salida, razonamiento reportado por el proveedor cuando exista, llamadas, latencia, reintentos y coste monetario observado. Lo no observable quedaría desconocido.
- Coste humano: preparación, revisión de respuestas, corrección, mantenimiento tras cambios y adjudicación de conflictos; también fallos descubiertos tarde.

El ensayo longitudinal introduciría cambios que alteran enlaces, propietarios y vocabulario, con mantenimiento por personas distintas del autor inicial. Incluiría la unión de relaciones anteriores y propuestas al analizar borrados. Mediría el ruido provocado por invalidaciones editoriales y el trabajo de retirar la integración. Sin esta fase solo se demostraría una fotografía preparada.

**Criterios refutables propuestos.** El ahorro deja de contar como éxito si aumenta errores críticos u omisiones fuera del margen preacordado. A1 pierde su justificación local si A0 obtiene calidad comparable con menor coste total. A2 no gana derecho a estandarizarse por empatar A1: debe acreditar utilidad adicional del contrato interoperable. A3 debe superar un puente competente sin eliminar autonomía necesaria. Un resultado negativo para cierto tamaño de proyecto debe conservarse, no compensarse mediante promedios de proyectos mayores.

## Contraste adicional: precedentes y novedad real

**Documento.** OSLC Architecture Management 3.0 contempla integrar recursos de diseño con requisitos, pruebas y cambios, preservando su identidad después de refactorizaciones. Configuration Management 1.0 trata recursos conceptuales, versiones y contexto de configuración. Son precedentes directos para la coordinación entre herramientas; no se ha probado su adopción en este entorno. [AM 3.0](https://docs.oasis-open-projects.org/oslc-op/am/v3.0/os/architecture-management-spec.html), [Config 1.0](https://docs.oasis-open-projects.org/oslc-op/config/v1.0/os/oslc-config-mgt.html).

**Inferencia.** «Conectar intención, arquitectura y evidencia» no basta como reivindicación de novedad. La posible aportación estaría en una adaptación proporcionada a repositorios Markdown, revisión humana y recuperación de contexto para tareas de IA. Esa aportación también necesita medición; implementar todo OSLC sería otro coste, no un requisito automático. La ronda 3 debería comparar conceptos reutilizables antes de inventar identidades, relaciones y configuraciones equivalentes.

**Documento.** Evaluating AGENTS.md v3 encuentra ausencia de mejora general en éxito y aumento medio del coste en sus tareas y agentes evaluados. Estudia archivos de contexto de repositorio, no PDaC ni perfiles arquitectónicos. [Estudio, versión 29-09-2026](https://arxiv.org/abs/2602.11988v3). **Inferencia:** refuerza el control de calidad y coste total; no demuestra que documentar sea contraproducente ni que esta integración vaya a fallar.

**Documento y propuesta.** Noy y McGuinness utilizan preguntas de competencia para acotar una ontología. [Guía de Stanford](https://protege.stanford.edu/publications/ontology_development/ontology101-noy-mcguinness.html). Aquí conviene exigir preguntas concretas como «¿qué decisiones deben revisarse cuando deja de valer este supuesto?» y «¿qué fuentes faltan para responder?». Si un tipo nuevo no mejora una respuesta verificable frente a texto y búsqueda, debe quedar fuera del experimento. La nota del coordinador amplía precedentes W3C y estudios de recuperación; no interpreto su incorporación como evidencia de beneficio ni como aceptación de un stack semántico.

## Evidencia pendiente y requisitos para ronda 3

Faltan datos de tareas reales repetidas, mantenimiento humano, completitud revisada de dependencias, interoperabilidad independiente y adopción externa. También falta un mapping ejecutado para la versión CALM fijada y una política comprobada de recuperación cuando las fuentes no están disponibles. Ninguna lectura documental acredita ahorro de tokens, reducción de errores ni ROI.

La ronda 3 debe entregar propuestas acotadas que respondan explícitamente a lo siguiente:

1. Identificar las tareas cuyo resultado cambia y la mejora esperada frente a A0/A1; distinguir navegación, interpretación e impacto.
2. Asignar autoridad por afirmación y relación, incluyendo quién puede aceptarla, corregirla o retirarla. Separar hechos observados, supuestos, objetivos y decisiones.
3. Describir dos ejemplos completos de contexto: uno suficiente y otro deliberadamente incompleto, con expansión o abstención explicable.
4. Resolver el cambio técnico inocuo y el cambio técnico que amenaza una promesa; declarar el tratamiento del conflicto multiproducto.
5. Especificar identidad, revisiones, borrado y sustitución parcial sin convertir nombres o rutas en identidad estable.
6. Elegir un modo de autoría CALM para el experimento, declarar pérdidas y rechazar versiones desconocidas de manera visible.
7. Delimitar qué puede hacerse hoy bajo v0.3 y qué sería una propuesta normativa futura; mantener explícita la reversibilidad.
8. Presentar presupuesto de mantenimiento, baseline fuerte y criterios de abandono anteriores al ensayo.

**Resultado de esta ronda:** la hipótesis merece una propuesta experimental acotada; no dispone todavía de evidencia para preferir integración normativa. El desacuerdo central que debe seguir abierto es si el valor nuevo procede de un contrato entre autoridades o simplemente de documentar y recuperar mejor conocimiento que ya existía. Un metamodelo universal no resuelve por sí mismo esa pregunta.
