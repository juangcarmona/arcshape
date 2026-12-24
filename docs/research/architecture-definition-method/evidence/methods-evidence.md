# Arquitectura trazable: métodos, evidencia y límites

Investigación de fuentes primarias, 2026-12-14. Nota de apoyo; propuestas siguientes son síntesis propia para ArcShape, no prescripciones literales de los métodos citados. No se ha consultado agent-toolkit ni se proponen cambios de repositorio.

## Conclusión

Hay una base metodológica de más de treinta años, considerablemente más rica que UML/C4/arc42. El hueco defendible para ArcShape es integrar selección por riesgo, elementos citables, relaciones semánticas pequeñas, decisiones, mappings a implementación, evidencia con alcance y revisión de impacto. No sería defendible presentar trazabilidad, vistas múltiples, evaluación por escenarios o arquitectura como decisiones como invenciones nuevas.

Conviene distinguir cinco objetos: intención arquitectónica, decisión adoptada, descripción del diseño, observación de implementación/operación y juicio de evaluación. Un enlace entre objetos facilita encontrarlos; no prueba que una implementación satisfaga una intención.

## Fuentes primarias y qué aportan

### 1. Kruchten, 4+1 (IEEE Software, 1995)

Fuente del propio autor: https://arxiv.org/abs/2006.04975 ; DOI del artículo original: https://doi.org/10.1109/52.469759 . El depósito de 2020 es un borrador temprano del artículo de 1995, no el nacimiento del método.

Vistas concurrentes lógica, procesos, desarrollo y física; escenarios que las ilustran y validan. Aporta separación de tipos de estructura y correspondencias entre ellas. Una jerarquía única confundiría módulos fuente, objetos lógicos, procesos y nodos de despliegue. No aporta por sí solo IDs persistentes, citas, extracción de código ni inferencia automática de impacto.

### 2. Murphy, Notkin y Sullivan, Reflexion Models (FSE, 1995)

Página de autora: https://www.cs.ubc.ca/~murphy/papers/rm/fse95.html ; artículo: https://www.cs.ubc.ca/~murphy/papers/rm/reflexion_model_fse95.pdf ; DOI: https://doi.org/10.1145/222124.222136 .

Tres entradas: modelo de alto nivel, modelo extraído de fuente y mapping declarativo entre ambos. Resultado: coincidencias, divergencias y ausencias. El artículo consulta además elementos no mapeados; una ausencia puede proceder de un mapping incompleto. Aporta un precedente sólido de comparar diseño y observación sin confundirlos. Su propósito es comparar modelos, no demostrar toda la corrección del sistema. Aplicación ArcShape: conservar procedencia y cobertura de cada mapping, admitir discrepancia como hallazgo y distinguir «no observado» de «prohibido».

### 3. Garlan, Monroe y Wile, Acme (CASCON, 1997)

Resumen del equipo CMU basado en el artículo: https://www.cs.cmu.edu/~acme/docs/language_overview.html ; artículo original: https://www.cs.cmu.edu/afs/cs/project/able/ftp/acme-cascon97/ .

Núcleo con componentes, conectores, sistemas, puertos, roles, representaciones y mappings de representación. Los conectores representan comunicación/coordinación y pueden expresar protocolos. Hay jerarquía y múltiples representaciones, pero el lenguaje no resuelve automáticamente las correspondencias entre vistas. Propiedades extensibles sólo adquieren semántica cuando una herramienta sabe interpretarlas. Aporta la importancia de interfaces/conectores y de preservar extensiones desconocidas; no obliga a convertir ArcShape en ADL formal ni justifica imponer una ontología universal de siete tipos. Advertencia útil: su semántica estructural formal explicita supuestos de mundo cerrado; ArcShape no debería asumirlos sobre repositorios parcialmente documentados.

### 4. ATAM (SEI, 1998/2000 y colección oficial)

Documento histórico 1998: https://www.sei.cmu.edu/library/steps-in-an-architecture-tradeoff-analysis-method-quality-attribute-models-and-analysis/ . Método 2000: https://sei.cmu.edu/documents/629/2000_005_001_13706.pdf . Síntesis oficial: https://www.sei.cmu.edu/library/architecture-tradeoff-analysis-method-collection/ .

Evalúa arquitectura respecto a objetivos de calidad competidores. Encadena drivers, escenarios priorizados, enfoques y análisis; registra riesgos, no riesgos, puntos de sensibilidad y compromisos. Su árbol de utilidad organiza requisitos de calidad, no toda la arquitectura. Aporta una evaluación contextual y razonada antes de construir, no un chequeo sintáctico universal ni un certificado de corrección funcional. ArcShape puede adaptar un recorrido ligero de escenarios de alto riesgo; llamarlo «inspirado en ATAM» si no ejecuta su proceso y roles completos.

### 5. QAW, tercera edición (SEI, 2003)

Informe completo: https://www.sei.cmu.edu/documents/716/2003_005_001_14249.pdf . §3.8, p. 11 impresa, y apéndice A, p. 19, contienen refinamiento y plantilla; p. 4 explica por qué hace falta una medida de respuesta.

Los escenarios refinados registran fuente, estímulo, entorno, artefacto afectado, respuesta y medida, además de objetivos, atributos, preguntas y cuestiones. QAW sirve para descubrir y priorizar requisitos arquitectónicamente relevantes antes del diseño y sus resultados pueden alimentar ATAM. Aporta una plantilla concreta que evita «rápido», «seguro» o «escalable» como requisitos supuestamente verificables. No toda calidad necesita benchmark automático: modificabilidad puede evaluarse mediante un cambio acotado y coste observado. Los objetivos y umbrales pertenecen a los interesados, no al generador de documentos.

### 6. Views and Beyond (SEI, 2002; segunda edición 2010)

Libro y alcance oficial: https://www.sei.cmu.edu/library/documenting-software-architectures-views-and-beyond-second-edition/ . Plantilla publicada 2006: https://www.sei.cmu.edu/library/views-and-beyond-documentation-template/ . Comparación técnica y plantillas explicadas: https://www.sei.cmu.edu/documents/2072/2005_004_001_14498.pdf .

Se eligen vistas según necesidades de lectores; cada vista necesita más que un dibujo. El libro cubre interfaces, comportamiento, estilos, rationale y plantillas. El informe de 2005 distingue documentación de la vista e información transversal: organización documental, visión del sistema, mappings entre vistas, directorio, glosario y contexto/constraints/rationale. Aporta plantillas de artefactos y correspondencias, sin exigir producir todas las vistas en todos los proyectos. ArcShape puede conservar arc42 como navegación y enlazar fichas citables desde ella; el índice del documento no debe definir la ontología del sistema.

### 7. Arquitectura como conocimiento y decisiones

Jansen, tesis autor/universidad, 2008: https://research.rug.nl/nl/publications/architectural-design-decisions/ . Zimmermann, Miksovic y Küster, IBM/JSS, 2012: https://research.ibm.com/publications/reference-architecture-metamodel-and-modeling-principles-for-architectural-knowledge-management-in-information-technology-services . Roeller, Lago y van Vliet, 2006, artículo alojado por coautor: https://www.cs.vu.nl/~hans/publications/y2006/RAAM/JSS-RAAM.pdf .

La primera fuente trata la pérdida de conocimiento tácito y la recuperación de decisiones; la segunda publica un metamodelo orientado al proceso y principios de modelado de decisiones; la tercera estudia supuestos implícitos y su recuperación. Aportan que no basta describir el resultado: hay que retener motivación, alternativas, consecuencias y supuestos. No es conveniente trasladar cada concepto de estos modelos a ArcShape: la unidad práctica puede seguir siendo el ADR, con relaciones explícitas cuando haya una pregunta real que responder.

### 8. ISO/IEC/IEEE 42020 y 42030 (2019)

Fuentes oficiales de alcance: https://www.iso.org/standard/68982.html y https://www.iso.org/standard/73436.html . Previews: https://www.iso.org/obp/ui?_escaped_fragment_=iso%3Astd%3Aiso-iec-ieee%3A42020%3Aed-1%3Av1%3Aen y https://www.iso.org/obp/ui?_escaped_fragment_=iso%3Astd%3Aiso-iec-ieee%3A42030%3Aed-1%3Av1%3Aen . No se ha adquirido ni revisado el texto completo.

42020 proporciona procesos de gobernanza, gestión, architecting y soporte a lo largo del ciclo de vida; no prescribe un formato documental único. 42030 organiza y registra evaluaciones; distingue evaluar arquitectura de evaluar la idoneidad de su descripción. Esa distinción impide que un CLI de documentación verde se convierta en valoración de calidad del sistema. Sirven de encuadre, no de afirmación de conformidad normativa sin revisar todas sus disposiciones.

### 9. Structurizr: modelo, vistas y relaciones derivadas

https://docs.structurizr.com/workspaces ; https://docs.structurizr.com/dsl/implied-relationships ; https://docs.structurizr.com/dsl/cookbook/dynamic-view/ .

Workspace separa modelo de elementos/relaciones, vistas, documentación y ADRs. Una vista dinámica usa instancias ordenadas de relaciones del modelo. Las relaciones implícitas pueden agregarse hacia ancestros y la estrategia es configurable/desactivable. Aporta una implementación real de «mismo elemento, múltiples vistas». No debe confundirse un enlace de contexto inferido para dibujar con una garantía de propagación causal o una decisión aceptada. Si ArcShape materializa aristas derivadas, debe distinguirlas de las declaradas y mostrar la regla/procedencia.

### 10. Fitness functions / arquitectura evolutiva

Autores, editorial, capítulo: https://www.oreilly.com/library/view/building-evolutionary-architectures/9781492097532/ch02.html . Práctica Thoughtworks: https://www.thoughtworks.com/en-us/insights/articles/fitness-function-driven-development . Ejemplo de operacionalización en su playbook, p. 114: https://www.thoughtworks.com/content/dam/thoughtworks/documents/report/thoughtworks-enterprise-architecture-playbook.pdf .

Protegen objetivos arquitectónicos con feedback continuo. Se pueden usar métricas de producción, simulaciones y checks estáticos. Su valor depende de que se revisen y actúe sobre los resultados; un check olvidado no asegura nada. Para ArcShape: definir primero la hipótesis, el umbral y el contexto, después el mecanismo de evaluación y su ejecución. No convertir una suma de checks en una puntuación universal de arquitectura.

### 11. OSLC Architecture Management 3.0 (OASIS, 2022)

https://docs.oasis-open-projects.org/oslc-op/am/v3.0/architecture-management-spec.html , §1.1; índice de estándares: https://www.open-services.net/specifications/ .

Los recursos arquitectónicos son direccionables y conservan identidad tras refactoring. Los enlaces son direccionales y tipados mediante predicados; la fuente es el recurso que conoce y referencia el destino. El dominio conecta diseño con requisitos, pruebas y cambios sin exponer obligatoriamente todo el modelo interno. Aporta el patrón de federación e identidad estable para citas entre soluciones. No es necesario implantar servidores/RDF/REST OSLC para adoptar esas propiedades; la compatibilidad OSLC futura sería una decisión separada, no una pretensión inicial.

### 12. W3C PROV-DM (Recommendation, 2013)

https://www.w3.org/TR/prov-dm/ , especialmente §§2.1, 5.2 y 5.3.

Distingue entidades, actividades y agentes; modela generación, uso, derivación, responsabilidad y tiempo. Es útil para evidencias: un resultado lo generó una ejecución, sobre una revisión/configuración y con un evaluador responsable. El propio modelo advierte que usar un artefacto y producir otro no demuestra derivación: hace falta influencia. Aporta procedencia, no verdad ni corrección del contenido. ArcShape puede guardar un recibo pequeño compatible conceptualmente y exportar PROV después; no necesita todo el vocabulario de inicio.

### 13. OMG SACM 2.1 (2020)

https://www.omg.org/spec/SACM/2.1/PDF , §§1, 4, 11.14–11.15 y apéndice C.6.

Separa claims, argumentos y evidencia con contexto y supuestos. Su AssertedEvidence registra que alguien afirma que un artefacto apoya un claim: el enlace es en sí una afirmación del usuario. Aporta una base rigurosa para que «citado» no signifique «demostrado». Tomar ese principio para evaluaciones sensibles; posponer el metamodelo completo de assurance cases salvo demanda real de safety/security. Un informe de test necesita un argumento de pertinencia antes de sostener una propiedad amplia.

## Núcleo metodológico propuesto (síntesis propia)

### Elegir qué merece identidad y cita

Dar identidad persistente a lo que otro artefacto necesite mencionar de forma inequívoca o cuyo cambio justifique revisar algo: elemento/límite significativo, interacción/contrato importante, escenario de calidad, restricción relevante, decisión y evaluación. Una vista merece identidad como documento, sin duplicar la identidad de las entidades que presenta. Supuestos y riesgos pueden empezar como entradas citables dentro de decisiones/evaluaciones; promoverlos a entidades cuando se compartan o cambien de forma independiente.

No identificar automáticamente cada párrafo, caja ni clase. Prueba de inclusión: «¿quién lo citaría y qué decisión/cambio exigiría revisar esa cita?». Si no hay respuesta, probablemente basta texto o enlace normal. Los detalles reversibles de implementación pueden seguir en código y especificaciones nativas.

### Relaciones mínimas por preguntas

Separar relaciones de estructura (`part-of`, `realizes`/mapping, `deployed-on`, `interacts-via`), de motivación (`addresses`, `constrained-by`, `decided-by`), de evaluación (`evaluates`, `supports`, `contradicts`) y de consumo (`cites`). No es propuesta de nueve predicados obligatorios: cada perfil admite sólo los necesarios para consultas demostradas. Dirección, tipos permitidos, alcance y condición han de estar definidos; `relates-to` no debe activar reglas de impacto.

Un ADR puede afectar muchos elementos y escenarios. Un escenario puede depender de varios elementos y decisiones. El grafo puede tener ciclos de interacción y dependencias; sólo algunas relaciones necesitan restricciones de árbol/DAG, por ejemplo containment sin ciclos o sucesión de decisiones sin bucles. La semántica pertenece a cada relación, no a una regla universal «todo es jerárquico».

### Plantillas compactas

* Elemento/interacción: identidad, responsabilidad, límite/alcance, dueño, interfaces/dependencias significativas, decisiones aplicables, mappings a fuente/runtime, estatus y revisión.
* Escenario de calidad: fuente, estímulo, entorno, artefacto afectado, respuesta, medida; procedencia del objetivo, prioridad/riesgo, límites de validez y estrategia de evaluación. Cuando el objetivo venga de ProductShape, citar el original y añadir sólo su refinamiento arquitectónico.
* ADR: problema y fuerzas, alternativas, decisión, consecuencias/compromisos, supuestos, entidades y escenarios afectados, condiciones para reconsiderar, sucesión.
* Vista: lector/preocupación, selección y nivel, notación, alcance, entidades/relaciones mostradas, contexto omitido y mappings entre vistas cuando sean necesarios.
* Evaluación: pregunta/claim, criterios, método, entradas inmutables, entorno/configuración, resultados, evidencia, limitaciones, discrepancias y juicio con responsable. La revisión de un diseño y la medición del sistema ejecutado son evaluaciones distintas.

No copiar plantillas externas enteras sin revisar licencia. Los campos propuestos son una composición propia de conceptos, adaptable al layout canónico ArcShape.

### Dos ejes de estado independientes

Estado de gobierno: propuesto, aceptado, retirado/sustituido. Estado de evidencia, por claim y contexto: no evaluado, soportado por evidencia aplicable, refutado/contradicho, necesita reevaluación. Un ADR puede estar aceptado aunque no se haya verificado su hipótesis; un benchmark puede dar resultado favorable para una alternativa no aceptada. La evaluación temporal no debe reescribir la historia de una decisión.

## Impacto: resultados explicables y límites

La entrada es un cambio concreto con facetas: identidad, nombre/editorial, contrato, comportamiento, topología, despliegue, seguridad, objetivo de calidad o supuesto. La salida es una lista de candidatos a revisión, cada uno con ruta y regla, nunca «todos estos artefactos deben cambiar».

1. Resolver identidad y baseline antes/después.
2. Detectar cambios mecánicos y pedir clasificación para los semánticos ambiguos.
3. Seguir sólo relaciones cuya regla y condición se activen para esa faceta.
4. Separar cita directa que debe seguir resolviendo, dependencia que necesita inspección y evidencia cuya aplicabilidad debe reconsiderarse.
5. Mostrar dónde se detuvo el recorrido y por qué; el truncado por profundidad es un límite del análisis, no ausencia de impacto.
6. Confirmar con revisión humana y registrar afectado, sin efecto justificado o desconocido. Una exclusión no debería borrar la ruta que la motivó.

Contraejemplos:

* Renombrar un componente mantiene su identidad; puede requerir refrescar una leyenda sin cambiar interfaces ni decisiones.
* Cambiar almacenamiento local por remoto altera latencia, seguridad y fallos aunque la firma API sea idéntica. La faceta «contrato» sola no basta.
* Una feature cita un ADR como contexto histórico: la retirada del ADR obliga a señalar la situación de la cita, no demuestra incumplimiento de la feature.
* Un servicio compartido atiende dos productos; la jerarquía de repositorios no permite inferir dueño único ni propagación completa.
* Dos contenedores dependen del mismo pool de conexiones; el cambio de uno puede perjudicar al otro sin enlace directo entre ellos. El grafo sólo lo mostrará si ese recurso/limitación está modelado o lo revela una observación.
* El borrado de una flecha del diagrama no elimina una dependencia real. La fuente modelada y el sistema observado deben poder discrepar.
* Un test de aislamiento estático verde no prueba segregación de datos en runtime. Un benchmark de staging no prueba el SLO de producción.
* La ausencia de una llamada en un trace no prueba que no exista; un extractor tampoco cubre necesariamente reflexión, configuración, SQL, red o ejecución dinámica.

Evitar propagación transitiva indiscriminada: si A motiva B y B cita C, no se puede inferir que A impone C. Tampoco `supports` es automáticamente transitivo: una evidencia parcial de una premisa no demuestra una conclusión cuyo argumento falta. Los enlaces de visualización agregados a ancestros no deben mezclarse con los declarados.

Toda consulta debe declarar universo conocido: repos/baselines indexados, perfiles/relaciones incluidos, exclusiones, fecha y cobertura. «Sin impacto detectado dentro del alcance» es una salida válida; «sin impacto» global no lo es sin universo cerrado justificado.

## CLI: capas que no deben confundirse

1. Integridad documental: sintaxis, unicidad, enlaces resolubles, tipos de extremos, containment acíclico, sucesiones coherentes.
2. Cobertura declarada: escenarios sin decisiones/enfoques, decisiones sin motivación, mappings ausentes, claims sin evaluación. Son huecos según política, no pruebas de mala arquitectura.
3. Conformidad acotada: reglas estáticas o mappings comparados con fuente/runtime, con configuración y cobertura explícitas.
4. Evaluación de adecuación: escenarios, análisis, experimentos, compromisos y aceptación de riesgos por personas responsables.

Los tres primeros pueden producir hallazgos reproducibles. Ninguno autoriza por sí solo un sello de calidad universal. Los informes deben mantener separadas regla ejecutada, evidencia generada e interpretación arquitectónica. Un exit code único puede servir al pipeline bajo una política concreta, pero el reporte tiene que preservar los resultados separados y el alcance de esa política.

## Cómo hacer falsable la propuesta

Piloto previo a expandir ontología, con un proyecto pequeño, uno distribuido y uno brownfield con documentación incompleta. Definir preguntas y criterios antes de observar resultados. Comparar baseline de arc42+ADRs/citas normales con piloto ArcShape mediante revisiones de cambios históricos y cambios preparados de manera independiente.

* Medir tiempo hasta encontrar motivo, contrato y responsables para cambios concretos; medir coste de mantener fichas y enlaces.
* Evaluadores distintos preparan el conjunto de artefactos realmente necesarios para revisión; adjudicar desacuerdos y conservarlos. Medir precisión y recall de candidatos, separados por cambio editorial, contrato, despliegue, supuesto y calidad.
* Inyectar cambios: renombrado sin ruptura; ruptura de protocolo; nueva región de datos; supuesto de carga invalidado; evidencia sobre SHA antiguo; dependencia oculta por configuración. Evaluar falsos negativos además de enlaces rotos.
* Medir si distintas personas clasifican el mismo cambio y enlaces de modo consistente. Si la semántica produce desacuerdos sistemáticos, reducir o aclarar relaciones antes de añadir más.
* Prerregistrar un umbral de utilidad y coste por piloto. No hay cifra universal defendible; debe acordarse con la persona que sufrirá la carga. Si no mejora decisiones/revisión con coste aceptable, la propuesta ha fallado aunque el grafo sea vistoso.
* Mantener proyectos y casos retenidos fuera del diseño del metamodelo; repetir sobre ellos antes de afirmar generalización. La experiencia de ProductShape es motivación y mecanismo candidato, no validación empírica de ArcShape.

La hipótesis principal verificable: «identidad persistente y relaciones pequeñas con reglas de cambio explícitas reducen omisiones y tiempo de revisión respecto al flujo actual, con una carga de mantenimiento aceptable». El resultado también puede ser negativo; deben publicarse límites y casos fallidos.

## Recomendación de alcance inicial

Empezar con identidad/citas estables, tres plantillas de valor alto (escenario, ADR y evaluación), una ficha mínima de elemento/interacción y un reporte de impacto directo explicado. Añadir mappings/conformidad donde haya extractor fiable, sin exigirlo a todos los adoptantes. Usar arc42 como estructura documental y C4 como una familia de vistas, no como árbol único de realidad. Posponer metamodelos completos de TOGAF, PROV, OSLC o SACM; adoptar sus distinciones útiles y preservar una vía futura de exportación. Extender sólo cuando un piloto revele una pregunta imposible de resolver con el núcleo existente.
