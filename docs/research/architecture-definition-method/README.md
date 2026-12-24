# Una definición de arquitectura citable, relacionada y contrastable

**Propuesta de investigación para ArcShape · 14 de diciembre de 2026 · borrador para discusión.**

**Acotación vigente del mantenedor, 15 de diciembre:** mejorar sobre todo ArcShape mediante artefactos Markdown granulares, con frontmatter, plantillas y relaciones al estilo de ProductShape. Aprovechar conceptos de arc42 y CALM sin incorporar tecnología CALM ni crear ADaC. El ahorro de contexto observado por el mantenedor se toma como punto de partida. La propuesta concreta actual es el [árbol de artefactos arc42](arc42-artifacts/README.md), con [plantillas](arc42-artifacts/templates.md) y [ejemplo relacionado](arc42-artifacts/worked-example.md). Las alternativas anteriores de este dossier son antecedentes revisables.

**Revisión posterior del alcance:** la lectura completa de pdac.dev y la pregunta por el SDLC con IA abren otra hipótesis: incorporar estos aprendizajes a un método común antes de decidir qué debe implementar ArcShape o ProductShape. Las recomendaciones iniciales de este informe son antecedentes revisables. La [síntesis de cuatro rondas adversariales](adversarial-pdac-integration/README.md) recoge la propuesta revisada, los desacuerdos y un ensayo reducido; conserva el protocolo, los cuatro informes originales y la evidencia sobre IA y ontologías.

Esta propuesta investiga cómo extender a arquitectura las ventajas de las citas de ProductShape/PDaC. No aprueba un cambio de producto, no modifica el modelo vigente y no presenta el método propuesto como una capacidad ya implementada. El término provisional «definición de arquitectura» designa un conjunto mantenible de afirmaciones, elementos, contratos, decisiones y escenarios con identidad estable. No se propone todavía una marca, un acrónimo ni un estándar nuevo.

## Resultado y recomendación

**Es viable construir un método de arquitectura con citas verificables y análisis de impacto útil sobre la base de ArcShape.** La pieza que falta es un modelo de conocimiento arquitectónico pequeño, explícito y tipado que conecte lo que hoy se describe en arc42. Las citas de ProductShape aportan un precedente operativo muy valioso; su gramática y su semántica de producto requieren adaptación.

La recomendación es conservar tres activos existentes y añadir un cuarto:

1. **ProductShape conserva la intención de producto.** La arquitectura referencia los requisitos y las restricciones que la motivan.
2. **arc42 conserva la organización de la documentación.** Sus secciones son lugares de lectura y autoría; no constituyen una ontología de elementos.
3. **C4 y las demás notaciones conservan su función comunicativa.** Describen determinadas estructuras y comportamientos; las vistas se vinculan al modelo.
4. **ArcShape incorpora gradualmente un núcleo de arquitectura con identidad, relaciones, citas, procedencia y reglas de consistencia.** Las decisiones, los contratos y los escenarios relevantes se convierten en objetivos citables.

**Decisión técnica condicionada por la investigación:** FINOS CALM ya ofrece un modelo de arquitectura como código muy próximo al problema estructural. Antes de crear un formato estructural nuevo, hay que comparar un perfil/adaptador CALM con la autoría nativa en Markdown. La semántica de trazabilidad propuesta aquí es candidata; su representación definitiva no está elegida.

Hay que separar dos preguntas: «¿qué versión de una definición utilicé?» y «¿qué consumidores deben revisarse cuando cambia?». Un digest permite responder a la primera. La segunda necesita relaciones con significado, alcance de revisión y evidencia de cobertura. Ninguna de las dos responde por sí sola a «¿la solución cumple sus objetivos de arquitectura?».

### Cómo leer el dossier

| Documento | Contenido |
| --- | --- |
| Este informe | Argumento metodológico, antecedentes, alternativas, adopción y programa de validación |
| [Contrato del método](method-contract.md) | Tipos, identidad, relaciones, citas, impacto y reglas propuestas |
| [Plantillas de artefactos](artifact-templates.md) | Plantillas originales de investigación, ubicadas en las secciones actuales de ArcShape |
| [Ejemplo completo](worked-example.md) | Una cadena de trazabilidad y sus cambios, basada en el adaptador de citas de ArcShape |
| [Comparación de representaciones](representation-comparison.md) | CALM, registros Markdown e integración con fuentes existentes; criterios previos a elegir formato |
| [Registro de investigación](research-register.md) | Fuentes primarias, procedencia local, límites y preguntas abiertas |
| [Prueba conceptual](proof/README.md) | Experimento ejecutable acotado sobre identidad, citas e impacto; no es un CLI de producto |

## 1. Preguntas y método de investigación

La pregunta central es qué debe poder definirse y citarse para que una arquitectura sea navegable, revisable y útil al cambiar una solución. Se han investigado seis preguntas subordinadas:

- Qué hace realmente el mecanismo de ProductShape y qué parte pertenece específicamente a PDaC.
- Qué unidades de definición ya ofrecen los métodos y estándares de arquitectura.
- Qué jerarquías son defendibles y dónde hacen falta relaciones que atraviesen esas jerarquías.
- Qué significa que una cita esté vigente y qué se puede inferir de un camino en el grafo.
- Cómo evitar una segunda fuente de intención de producto y una segunda copia manual de la arquitectura.
- Cómo validar el valor del método antes de ampliar ArcShape o prometer una metodología probada.

La investigación combina inspección de código y contratos, contraste de fuentes primarias y diseño de contraejemplos. Se distingue entre **observación del software existente**, **afirmación de una fuente**, **propuesta de este dossier** e **hipótesis pendiente de validación**. No es una revisión sistemática de toda la literatura ni una evaluación empírica de treinta proyectos.

La experiencia positiva de PDaC en más de treinta proyectos procede del mantenedor y es un antecedente de campo relevante. No se ha auditado aquí esa población, su distribución ni sus resultados. El método arquitectónico propuesto tampoco hereda automáticamente esa validación.

## 2. Qué existe hoy y qué falta

### 2.1 ArcShape

La base actual se ha contrastado contra `origin/main`, SHA `00937e2b7a1417c7c0140da48358bc6c1da50aa6`, coincidente con la referencia remota consultada. Declara `@arcshape/cli` 0.4.0 y `@prodshape/cli` 0.26.0 como dependencia de desarrollo del repositorio. Estos números describen el código inspeccionado; no verifican publicación ni adopción en npm.

El checkout original estaba en `62ffe75c03133785841d4b3e1996509bdd80ba7c`, con cambios ajenos y versiones anteriores. Se ha conservado. Este dossier se redacta en un worktree separado desde la base actual.

ArcShape ya dispone de:

- Documentación canónica en `docs/architecture/`, doce secciones arc42 y documentos de apoyo dentro de su sección.
- ADRs en la sección 09, con identidad y estado propios. La decisión ADR-0001 fija esa ubicación.
- Un validador de estructura, enlaces locales y citas de producto.
- Delegación real de `--citations` a `prodshape citations verify`; errores de resolución y ausencia de CLI fallan, y la ausencia de modelo se comunica como omisión de la comprobación.
- Sesiones de inventario y revisión de evidencia con clasificación, cambios, preguntas y pistas. El CLI registra el trabajo; no interpreta por sí mismo el repositorio.
- Un lector y una canalización de diagramas. En la base actual hay material nativo y compatibilidad con Mermaid; no hace falta imponer un motor visual nuevo para introducir trazabilidad.

La inspección de los comandos y módulos actuales no encuentra un registro semántico general de elementos arquitectónicos, un resolvedor de citas hacia esos elementos ni un motor de impacto arquitectónico. Los nombres `arcshape graph`, `arcshape impact` y los nuevos comandos de citas que aparecen en los ejemplos de este dossier son propuestas, no comandos existentes.

La delegación actual puede devolver `verified` y salida 0 aunque haya citas obsoletas, porque estas son advertencias por defecto. Además, su invocación no usa un proveedor de población de consumidores: comprueba las citas encontradas en el destino, sin acreditar que todos los documentos esperados estén vinculados.

El contrato de las portadas de sección es deliberadamente estricto: `title`, `arc42-section` y `description`. Añadirles una colección de campos de dominio rompería el validador actual. Los documentos de apoyo admiten frontmatter sin convertirse en secciones; el lector actual no convierte esos metadatos en un grafo semántico. Esto favorece una ampliación mediante documentos de apoyo, con un contrato nuevo explícito, preservando las portadas.

### 2.2 ProductShape y PDaC

ProductShape separa artefactos de definición, relaciones tipadas, grafo derivado, citas en consumidores y cambios propuestos mediante overlays. Su mecanismo de citas identifica el artefacto y la revisión de contenido mediante un digest; la verificación encuentra referencias sin resolver y referencias cuyo contenido ha cambiado. Existe una diferencia esencial entre integridad de la cita, impacto estructural y revisión semántica.

El motor no es un resolvedor universal listo para cambiarle el prefijo. Tiene tipos y convenciones de producto, rutas de modelo, contratos de cambios, extractores de consumidores y anclas específicos. El contrato público v0.3 contempla anclas de verificación `verification[].id`; su digest sigue siendo el del artefacto completo. No permite asumir que cualquier párrafo o elemento de un diagrama ya sea una unidad citable independiente.

Por tanto, conviene reutilizar **el patrón y las piezas técnicas con contratos compatibles**, y definir la semántica arquitectónica en ArcShape. El detalle de procedencia y las limitaciones de ejecución de ProductShape están en el registro de investigación y en su nota técnica adjunta.

## 3. Lo que aporta la tradición de arquitectura

La arquitectura tiene una base metodológica mucho más amplia que UML, C4 y arc42. Hay propuestas de vistas concurrentes y de contraste entre código y modelos desde 1995, lenguajes de descripción arquitectónica desde los noventa y métodos consolidados de evaluación y documentación desde hace más de dos décadas. El espacio de innovación está en la composición y la experiencia operativa del método.

### 3.1 Mapa de aportes

| Familia | Aporte aprovechable | Límite para esta propuesta | Uso recomendado |
| --- | --- | --- | --- |
| ISO/IEC/IEEE 42010:2022 | Interesados, preocupaciones, perspectivas, vistas, componentes de vista, correspondencias y reglas de correspondencia | No prescribe nuestro repositorio, nuestras citas ni una metodología completa de diseño | Vocabulario y separación conceptual |
| Views and Beyond | Familias de vistas de módulos, componentes y conectores, y asignación; documentación de interfaces, comportamiento y relaciones entre vistas | Necesita adaptación al coste y formato de cada equipo | Base para separar estructura lógica, ejecución y asignación |
| C4 | Abstracciones estructurales y zoom comprensible; contexto, contenedores y componentes | Una descomposición estructural no representa toda la arquitectura | Perfil de elementos y vistas estructurales |
| arc42 | Estructura editorial, calidad, decisiones, riesgos y conceptos transversales | La presencia de una sección no crea relaciones verificables entre sus afirmaciones | Contenedor canónico y mapa de lectura |
| UML | Semánticas de estructura, interacción, estado y despliegue disponibles cuando hagan falta | Un lenguaje amplio no decide qué conocimiento debe mantenerse ni cómo citarlo | Notaciones y adaptadores selectivos |
| SysML v2 | Identidad, usos/definiciones, relaciones y modelos de sistemas complejos | Coste alto como dependencia conceptual universal para repositorios de software | Interoperabilidad opcional para sistemas que ya lo empleen |
| TOGAF | Preocupaciones, repositorio, catálogos, matrices, building blocks y transiciones entre arquitecturas | Su alcance empresarial y su proceso pueden sobredimensionar el caso de uso | Perfil empresarial opcional; no adoptar el ADM entero |
| ArchiMate | Disciplina de relaciones y vistas entre dominios | Adoptar nombres sin su semántica y restricciones crea falsa interoperabilidad | Mapeo explícito, versionado y opcional |
| SEI QAW / ATAM | Escenarios de calidad, prioridades, riesgos, sensibilidad y compromisos | Documentar escenarios no equivale a realizar una evaluación ATAM | Taller y evaluación proporcionados al riesgo |
| ACME y otros ADL | Componentes, conectores, puertos, roles, propiedades y restricciones | Semántica formal y tooling adicionales; no todo equipo los necesita | Tratar interacciones y contratos como entidades relevantes |
| Reflexion Models | Modelo de alto nivel, extracción de implementación y mapping explícito; acuerdos y divergencias | La precisión depende de extracción y mapping | Contraste entre arquitectura declarada y observada |
| Architectural Knowledge / ADR | Decisiones, alternativas, motivaciones, consecuencias y dependencias | Una colección de ADRs no sustituye la estructura actual del sistema | Grafo de razonamiento y evolución |
| Structurizr | Separación práctica entre modelo y vistas y relaciones identificables | No resuelve por sí solo intención, evidencia y revisión semántica entre documentos | Adaptador posible y antecedente operativo |
| FINOS CALM | Nodos, interfaces, relaciones, flujos, controles, extensiones y evolución de arquitectura como código | Hay que contrastar su contrato concreto con citas por contenido, autoridad y contabilidad de revisión | Primera alternativa de reutilización que se debe comparar |
| LikeC4 | Modelo extensible, vistas como proyecciones y consultas/exportación | No asumir que visualización o extensibilidad resuelven gobierno y evidencia | Comparador y adaptador para repositorios que ya lo utilicen |
| Fitness functions / pruebas de arquitectura | Comprobaciones ejecutables de propiedades seleccionadas | Lo comprobado depende del alcance, entorno y regla | Evidencia automatizada acotada |
| OSLC / W3C PROV | Referencias entre herramientas y procedencia de entidades, actividades y agentes | RDF, servidores y protocolos no son necesarios para una primera versión local | Principios de interoperabilidad y procedencia |

Esta tabla expresa nuestra selección; no implica que todos los métodos sean equivalentes ni que ArcShape deba implementarlos. Cada fila tiene fuentes y alcance de consulta en el [registro](research-register.md).

La edición 2022 de 42010 exige especial cuidado: no se deben copiar sin revisión las cardinalidades y los conceptos de ejemplos basados en 2011. Aquí se usa su marco conceptual y una vista previa parcial; no se afirma conformidad normativa. [Vista previa de 42010:2022](https://cdn.standards.iteh.ai/samples/74393/fc7b7f103d8446a4b87a3261e31370d3/ISO-IEC-IEEE-42010-2022.pdf).

C4 aconseja seleccionar los niveles que aportan valor y ofrece vistas dinámicas y de despliegue además de los cuatro niveles estructurales. Su jerarquía es útil dentro de ese propósito. [Diagramas C4](https://c4model.com/diagrams).

Views and Beyond ofrece precisamente la separación que falta si solo miramos C4: módulos, entidades e interacciones de ejecución, y asignación a entorno. [Colección oficial SEI](https://www.sei.cmu.edu/library/views-and-beyond-collection/).

La gestión de modelos trazables tampoco está congelada en el UML clásico: OMG publica SysML 2.0 y sus especificaciones relacionadas. Su amplitud justifica estudiarlo como integración, sin imponerlo a todos los adoptantes. [Especificación oficial SysML 2.0](https://www.omg.org/spec/SysML/2.0).

### 3.2 Qué tomar de TOGAF y ArchiMate

De TOGAF tomaría tres ideas: distinguir piezas reutilizables de su realización concreta; expresar conocimiento mediante catálogos, matrices y vistas sobre fuentes relacionadas; y hacer visibles baseline, objetivo y transición. Las últimas dos encajan bien con un compilador documental y propuestas superpuestas a una base vigente.

No convertiría su proceso completo, sus dominios empresariales ni sus deliverables en requisitos de entrada para ArcShape. Un repositorio con un ejecutable y una biblioteca puede necesitar una arquitectura rigurosa sin necesitar un proceso empresarial completo. La 10.ª edición consultada incorpora un corrigendum de mayo de 2025. [Registro oficial TOGAF C220](https://publications.opengroup.org/c220).

De ArchiMate tomaría la exigencia de que una relación tenga una semántica definida y de que las vistas combinen dominios cuando una pregunta lo exige. No copiaría automáticamente sus relaciones ni las llamaría compatibles sin un mapping de extremos, dirección, restricciones y versión. El catálogo oficial identifica **ArchiMate 4, C260, abril de 2026**, como sucesor de 3.2. La especificación completa no se ha utilizado: el acceso de descarga observado incluye condiciones específicas de uso. [Registro oficial ArchiMate 4](https://publications.opengroup.org/c260).

### 3.3 Qué tomar de los métodos de evaluación

QAW convierte prioridades vagas en escenarios de calidad concretos; ATAM permite explorar cómo las decisiones afectan atributos que compiten. La adaptación propuesta debe conservar estímulo, entorno, parte afectada, respuesta y medida, además de los supuestos. La existencia de esos campos no permite declarar que se ha ejecutado un ATAM. [QAW](https://www.sei.cmu.edu/library/quality-attribute-workshops-qaws-third-edition/), [ATAM](https://www.sei.cmu.edu/library/atam-method-for-architecture-evaluation/).

Reflexion Models aporta otra disciplina: el mapping entre fuente y arquitectura es una parte explícita del análisis. Una dependencia no encontrada puede significar ausencia, extracción incompleta o mapping insuficiente. Ese principio es necesario al conectar ArcShape a analizadores de código. [Trabajo original de Murphy, Notkin y Sullivan, 1995](https://www.cs.ubc.ca/~murphy/papers/rm/fse95.html).

### 3.4 Modelos actuales: CALM merece una comparación prioritaria

FINOS CALM ya describe arquitectura mediante elementos identificados y relaciones tipadas. Sus flujos reutilizan relaciones del modelo; sus controles y Standards ofrecen extensión estructurada. Además documenta mecanismos separados de contexto y evolución. Por tanto, el vacío no es «falta un lenguaje de arquitectura como código». [Conceptos oficiales CALM](https://calm.finos.org/core-concepts/), [relaciones](https://calm.finos.org/core-concepts/relationships/).

La comparación debe preguntar qué parte de las necesidades de ArcShape puede expresarse sin extensiones, qué requiere un perfil y qué conviene mantener como conocimiento enlazado —ADRs, escenarios y revisión de consumidores—. No basta añadir datos libres en metadata y dar por implementada una semántica. Tampoco se debe atribuir a CALM una carencia solo porque un resumen no la mencione.

Esto deja dos familias de autoría para comparar: registros Markdown pequeños —con CALM como proyección posible—, o una base estructural CALM con conocimiento narrativo enlazado y un adaptador de citas. La segunda debe resolver expresamente la autoridad Markdown vigente del producto antes de adoptarse. En ambos casos cada dato tiene una única fuente propietaria. El [comparador específico](representation-comparison.md) establece mappings, pérdidas, criterios de elección y una prueba previa a implementar el formato.

## 4. La unidad metodológica: un compromiso arquitectónico trazable

La unidad de valor del método es una respuesta revisable a una pregunta de arquitectura: qué se decidió o se afirma, para qué preocupación, sobre qué partes, con qué contratos y bajo qué evidencia. No necesita materializarse como un tipo adicional de archivo: se obtiene enlazando artefactos existentes.

Por ejemplo: «El proceso del CLI debe fallar si un modelo de producto requiere verificar citas y no hay un verificador disponible». Esta afirmación puede tener un requisito de producto que la motive, una decisión de política, un contrato de salida, un elemento responsable, una comprobación y resultados para revisiones concretas. Cada pieza responde a una pregunta distinta.

Para que una definición merezca identidad propia propongo cinco criterios. Debe ser significativa por riesgo, frontera o coste de cambio; poseer significado estable; necesitar referencias o revisión independiente; tener un responsable identificable; y poder describir sus dependencias o sus límites. Una clase interna incidental puede quedarse como evidencia de implementación. Una frontera de confianza o un contrato compartido suele merecer identidad.

Un proyecto no necesita completar un catálogo universal. La regla de selección es: **crear un registro cuando mejore una decisión, una revisión o una referencia que realmente se necesita mantener**. El ejemplo y las plantillas muestran una descomposición posible; el piloto deberá medir su coste.

## 5. La estructura correcta: varias jerarquías dentro de un grafo

Sí es posible jerarquizar elementos de arquitectura, siempre que se nombre la dimensión de la jerarquía. Propongo cuatro estructuras diferentes:

1. **Descomposición:** un sistema contiene contenedores; un contenedor contiene componentes. Un perfil de módulos puede tener su propia descomposición. La composición es acíclica y sus restricciones se verifican por perfil.
2. **Refinamiento:** un escenario o una regla hace más concreta otra definición. Debe explicar qué preserva y qué añade; tener un enlace no prueba una implicación lógica.
3. **Asignación:** una unidad se despliega en entornos y nodos, o un módulo se asigna a un ejecutable. Puede haber múltiples destinos y múltiples instancias; no es composición.
4. **Motivación y evaluación:** preocupaciones, escenarios, decisiones, propiedades, verificaciones y evidencias se relacionan por razones de diseño y contraste. Esa red puede contener dependencias legítimas que no son un árbol.

El mismo almacén puede aparecer en una vista estructural, una vista de información, un flujo de ejecución y una vista de despliegue. Su identidad se conserva. Un nodo de despliegue y un componente que corre sobre él son entidades diferentes. Una «caja» no decide el tipo semántico de lo representado.

```mermaid
flowchart LR
    accTitle: Relaciones conceptuales de una definición arquitectónica trazable
    P[Requisito de producto] -->|motiva| Q[Escenario de calidad]
    Q -->|orienta revisión de| D[Decisión]
    D -->|se aplica a| C[Contrato]
    E[Elemento] -->|provee o consume| C
    S[Escenario de ejecución] -->|utiliza| C
    E -->|se asigna a| A[Despliegue]
    V[Verificación] -->|comprueba| C
    R[Resultado de evidencia] -->|ejecuta| V
    W[Vista] -->|selecciona| E
```

Este diagrama es una explicación conceptual. La dirección editorial de sus verbos no constituye una regla de propagación. El contrato técnico define por separado las direcciones de autoría y de revisión.

## 6. Artefactos y relaciones propuestos

Propongo seis familias iniciales y cuatro ampliaciones selectivas. Las familias expresan qué merece ser independiente; los perfiles deciden cuáles son obligatorias en un caso concreto.

| Familia inicial | Ejemplos citables | Pregunta que responde |
| --- | --- | --- |
| Elemento | Sistema, contenedor, componente, módulo, almacén, sistema externo | Qué parte existe o se propone y de qué es responsable |
| Contrato | API, evento, protocolo CLI, propiedad de datos compartida | Qué acuerdo une partes y qué cambio rompe consumidores |
| Decisión | ADR con alternativas y consecuencias | Por qué se eligió una solución y cuándo revisarla |
| Escenario de calidad | Recuperación, autorización, latencia, portabilidad | Qué respuesta medible importa bajo unas condiciones |
| Regla de arquitectura | Restricción de dependencia, aislamiento, propiedad de datos | Qué condición debe sostenerse y dónde |
| Verificación | Prueba, inspección, análisis o ejercicio operacional | Cómo se comprueba una afirmación delimitada |

Las ampliaciones son **escenarios de ejecución**, **asignaciones/despliegues**, **riesgos/supuestos** y **perspectivas/vistas**. Son necesarias para algunos sistemas desde el comienzo, pero no se deben inventar escenarios o despliegues donde no aporten valor. El resultado de evidencia es un registro de ejecución o revisión, separado de la definición durable de la verificación.

Una preocupación puede ser un registro mínimo en sección 01 o una referencia a un interesado y un requisito de ProductShape. Se hace independiente cuando atraviesa varias decisiones y necesita revisión propia. No se crea una nueva copia arquitectónica de cada requisito.

Las relaciones se agrupan por función: composición, consumo de contratos, asignación, motivación, gobierno, evaluación y representación. «Relacionado con» se tolera como enlace informativo, sin participar en impacto. La semántica ejecutable de cada relación debe declarar extremos válidos, cardinalidad, ciclos permitidos, alcance y dirección de revisión. Véase [el catálogo propuesto](method-contract.md).

## 7. Las citas que merece la pena ofrecer

Los objetivos con más utilidad inicial son contratos compartidos, decisiones vigentes, reglas de arquitectura, responsabilidades de elementos y escenarios de calidad. Permiten usos concretos:

- Una propuesta OpenSpec cita el contrato y el elemento que modificará.
- Una prueba de arquitectura cita la regla que comprueba.
- Un runbook cita la asignación y el escenario de recuperación que operacionaliza.
- Una guía de integración cita la revisión del contrato que describe.
- Otro repositorio cita una definición publicada del sistema proveedor.
- Un ADR cita decisiones anteriores y requisitos de producto, manteniendo cada autoridad.

La cita debe identificar el modelo, la entidad, el tipo de uso y la revisión de contenido. Debe poder decir «se apoya en» y también «referencia histórica». Una cita a una decisión superseded puede ser perfectamente correcta en una historia del sistema; tiene una implicación diferente en una guía operativa vigente.

La actualización de un digest requiere revisar el consumidor. Recalcular hashes en lote puede restaurar una apariencia de vigencia mientras el texto consumidor sigue contradiciendo la arquitectura. El CLI debería producir un plan revisable de cambios y conservar la resolución anterior, con autoridad humana según la política del repositorio.

Los algoritmos, la normalización y el esquema de identidad son más importantes que el prefijo del comentario. Propongo un mecanismo propio de ArcShape, manteniendo las citas `pdac:cite` existentes y su verificación. Si ambos proyectos estabilizan después un protocolo común, podrán compartir un núcleo técnico sin mezclar los dos modelos.

## 8. Impacto útil y honesto

Un cambio en un contrato puede exigir revisar consumidores, verificaciones y guías. Un cambio ortográfico en un ADR puede invalidar su digest sin modificar un contrato. Una rotación de nodos de un entorno puede afectar operación sin cambiar el diseño lógico. El motor debe distinguir estos casos.

Propongo separar cinco resultados:

- **Integridad:** referencias resolubles, tipos correctos, ciclos y cardinalidades válidos.
- **Vigencia de citas:** la revisión citada coincide o difiere de la definición seleccionada.
- **Candidatos de revisión:** artefactos alcanzados por reglas justificadas de dependencia o gobierno.
- **Dictamen de impacto:** revisión de cada candidato como afectado, no afectado con motivo, o desconocido.
- **Evidencia de conformidad:** resultados concretos de verificaciones sobre versiones y entornos identificados.

La primera y buena parte de la segunda son deterministas. La tercera es determinista respecto del grafo y la política, con cobertura limitada. La cuarta necesita juicio semántico y responsable. La quinta depende del método de verificación y no sustituye la aceptación de producto.

El informe de impacto debe incluir camino, relación, origen de cada enlace, versión de política y alcance examinado. Debe usar el grafo anterior y el propuesto: una eliminación puede borrar justamente la arista que permite descubrir al consumidor afectado. Un límite de profundidad o de tamaño debe producir `truncated` o `unknown`, nunca «sin impacto».

La granularidad inicial será el artefacto completo. Clasificar cambios por facetas —contrato, responsabilidad, despliegue, redacción— puede reducir ruido después. Esa clasificación solo podrá podar revisiones cuando su cobertura esté justificada. Una clasificación sugerida por un agente queda como hipótesis hasta la revisión correspondiente.

## 9. Método de trabajo propuesto

### 9.1 Introducir una base sin inventar intención

En un sistema existente se comienza por preguntas concretas y evidencia: fronteras, responsabilidades, contratos, decisiones conocidas, escenarios críticos y zonas desconocidas. El inventario de sesiones actual de ArcShape es reutilizable. Los hechos directamente contrastados se registran como observados; las inferencias se mantienen como inferidas, con sus supuestos. Documentarlas no las convierte en decisiones aceptadas.

Cada registro propuesto debe enlazar su evidencia o declarar la pregunta abierta. El mantenedor valida las decisiones y el alcance de la base. Se mantiene una lista de partes no revisadas y contradicciones. La ausencia de una entidad en el registro no demuestra que esa parte no exista en la solución.

### 9.2 Diseñar o cambiar

El trabajo parte de una preocupación, un cambio de producto aprobado cuando proceda, o un hallazgo técnico que tenga autoridad propia. Se identifican alternativas, se precisan escenarios de calidad y se comparan compromisos. Para decisiones de suficiente riesgo, se celebra una revisión con técnicas de QAW/ATAM adaptadas, identificando explícitamente qué partes de esos métodos se han aplicado.

Una propuesta de arquitectura se revisa como delta sobre una base identificada. Declara artefactos añadidos, modificados y retirados, decisiones, preguntas, candidatos de impacto y verificaciones previstas. El Product Change sigue perteneciendo a ProductShape; la propuesta arquitectónica no inventa intención ni crea una segunda aprobación de producto.

El método de diseño se organiza como un ciclo de preguntas y decisiones, con resultados concretos:

| Paso | Trabajo de diseño | Resultado que permite avanzar |
| --- | --- | --- |
| Delimitar | Identificar sistema, interesados, preocupación y decisión que se necesita tomar | Frontera explícita, autoridad de objetivos y alcance conocido |
| Priorizar | Seleccionar escenarios relevantes por valor, riesgo e incertidumbre | Pocas fuerzas de diseño ordenadas y condiciones pendientes visibles |
| Explorar | Proponer alternativas de estructura, interacción, datos y realización | Opciones comparables sobre los mismos escenarios; incluir mantener lo existente cuando sea razonable |
| Contrastar | Examinar fallos, seguridad, coste, operación, modificabilidad y compromisos | Argumento y/o experimento proporcional al riesgo; desacuerdos conservados |
| Decidir | Elegir con autoridad y explicitar costes y supuestos | ADR o justificación proporcionada; condiciones para reconsiderar |
| Definir | Precisar responsabilidades, contratos, reglas y asignaciones afectadas | Registros coherentes entre estructura, ejecución y despliegue |
| Evaluar | Recorrer escenarios y comprobar correspondencias entre vistas | Riesgos, hallazgos, evidencia aplicable y límites; preguntas sin resolver identificadas |
| Realizar y aprender | Implementar, verificar y observar; comparar con lo decidido | Estado real de realización y propuestas de corrección cuando haya divergencia |

La descomposición recursiva se detiene cuando otro nivel deja de ayudar a las decisiones o puede delegarse a contratos de implementación ya suficientes. No se exige diseñar de arriba abajo siguiendo todos los niveles C4. Un experimento puede preceder a una decisión y una observación puede reabrir el ciclo. Los cambios puramente locales que no afecten compromisos relevantes no necesitan un ADR.

Los papeles son responsabilidades, no puestos obligatorios: quien aporta intención valida los objetivos; el responsable de arquitectura propone y mantiene las decisiones; quien realiza la solución aporta mapping y evidencia; el evaluador contrasta escenarios y límites. Una misma persona puede asumir varios papeles en un proyecto pequeño. En cambios de alto riesgo conviene una revisión adicional, definida por el proyecto. El método no inventa una autorización ni una firma que no existan.

Este ciclo permite usar el grafo para preguntas de diseño, además de consultas de mantenimiento: «¿qué decisiones sostienen este escenario?», «¿qué contratos dependen de este supuesto?», «¿qué partes tienen una regla sin verificación?», «¿qué representa esta caja y dónde se define?» o «¿qué fuentes quedan fuera del análisis?». Las consultas localizan información y huecos; el equipo sigue teniendo que valorar los compromisos.

### 9.3 Aprobar, realizar y contrastar

Se registran por separado aceptación del diseño, integración del código, verificación, despliegue y observación. Un ADR aceptado puede describir una solución todavía no implementada. Una observación en producción puede revelar una divergencia respecto del diseño aceptado. Ambas situaciones son expresables sin cambiar artificialmente el significado de «aceptado».

Después del cambio se revisan definiciones y citas, se ejecutan verificaciones pertinentes y se documentan límites. Cuando sea posible, un adaptador compara dependencias observadas con reglas y mapping mantenidos. Una verificación de importaciones puede detectar una dependencia prohibida; no demuestra la corrección global de la arquitectura. [Guía oficial de ArchUnit](https://www.archunit.org/userguide/html/000_Index.html).

### 9.4 Mantener

Las revisiones se activan por cambios en fuentes, contratos, supuestos, calidad, decisiones o entorno. Las verificaciones con validez temporal se vuelven a ejecutar según riesgo y política del proyecto. Los registros retirados conservan identidad y sucesores. Los informes derivados incluyen su base y se regeneran; no se editan para mantener una segunda verdad.

## 10. Integración en ArcShape y reparto de autoridad

Los archivos de definición se integran en las secciones propietarias; el grafo se compila a partir de sus fuentes canónicas. En la variante Markdown, son registros de apoyo. En la variante CALM, los datos estructurales pueden conservar su fuente nativa y enlazarse desde la narrativa arc42. No se propone trasladar toda la arquitectura a un directorio paralelo obligatorio ni mantener manualmente JSON, Markdown y diagramas equivalentes. Las portadas existentes siguen siendo portadas.

Una primera integración tendría un adaptador de las fuentes elegidas, validación de relaciones y un índice de identidades. Después vendrían citas arquitectónicas y consultas de consumidores. El lector podría añadir navegación a responsabilidades, contratos y decisiones y mostrar el camino por el que se llega a un hallazgo. Las representaciones visuales seguirían la canalización vigente del repositorio.

Conviene evaluar tres opciones técnicas:

| Opción | Beneficio | Coste o riesgo | Dictamen |
| --- | --- | --- | --- |
| Reutilizar ProductShape sin adaptar su modelo | Rapidez aparente | Tipos de producto usados para expresar arquitectura, autoridad confusa, excepciones crecientes | Descartar como modelo canónico |
| Perfil/adaptador CALM con conocimiento narrativo enlazado | Reutiliza un modelo y ecosistema existentes | Mapping, versiones, granularidad de citas y semánticas adicionales por contrastar | Comparación prioritaria antes de elegir formato |
| Registros nativos y motor mínimo en ArcShape, con pruebas compartidas | Semántica clara, evolución acotada | Duplicación de capacidades ya disponibles | Alternativa si el comparador demuestra ventaja o desajustes relevantes de CALM |
| Extraer desde el inicio una plataforma genérica de conocimiento | Reutilización potencial amplia | Abstracción prematura y migración de dos productos antes de validar valor | Posponer hasta tener dos adaptadores reales |

En cualquiera de las variantes se pueden consumir piezas exportadas y estables que realmente sean neutrales. No se deben importar módulos internos de ProductShape como si fueran una API pública. Si hace falta un motor mínimo propio, deberá justificar qué semántica adicional implementa. La extracción posterior debe preservar comandos y gramáticas vigentes, con un corpus de compatibilidad que incluya modelos existentes.

La separación entre metodología e implementación debe mantenerse desde el comienzo: el contrato público describe conceptos, relaciones, estados, invariantes y casos de conformidad del formato; ArcShape implementa operaciones y UX sobre ese contrato. Una futura especificación independiente puede tener sentido, siguiendo la separación PDaC/ProductShape, después de estabilizar el piloto. Publicar una especificación y probar un CLI contra sus ejemplos tampoco valida empíricamente la metodología.

## 11. Programa de validación

La metodología debe demostrar valor en casos heterogéneos antes de presentarse como sucesora arquitectónica de PDaC. Propongo tres pilotos, pendientes de acordar con sus mantenedores: el propio ArcShape, una solución con varios módulos y persistencia, y una integración que cruce repositorios. No se ha ejecutado esa validación en este trabajo.

Al menos uno de esos pilotos debe recorrer la cadena completa: preocupación → escenario con criterio acordado → alternativas y compromiso → decisión → evaluación. Puede hacerlo con registros narrativos existentes, sin añadir tipos al primer motor. Si solo se prueban resolución de IDs y actualización de citas, se habrá validado una herramienta documental, no el valor del método de diseño.

El diseño del estudio compara el trabajo actual de documentación y revisión con el método propuesto sobre cambios equivalentes. Debe incluir revisión independiente de un conjunto de cambios históricos y cambios sembrados con resultado conocido. La selección de proyectos, tareas, tiempo disponible y familiaridad de revisores se documenta para evitar atribuir al método efectos del entrenamiento.

| Hipótesis | Prueba propuesta | Evidencia de fallo |
| --- | --- | --- |
| Se encuentran mejor los consumidores relevantes | Cambios de contratos, reglas y despliegue con conjunto esperado revisado por dos personas | Omisiones críticas o búsqueda manual sin mejora |
| El coste de mantener el modelo es asumible | Tiempo de autoría y revisión por cambio, citas por artefacto y frecuencia de correcciones | Metadatos dominan el tiempo de revisión |
| El grafo produce señales comprensibles | Revisión ciega de candidatos y sus caminos | Muchos candidatos sin acción ni motivo útil |
| La documentación conserva coherencia con implementación | Cambios de código con divergencias sembradas y mapeos parciales | La ausencia de extracción se interpreta como conformidad |
| Las citas reducen deriva | Alterar definiciones, mover archivos y retirar identidades | Actualizaciones automáticas ocultan contradicciones |
| El método escala de pequeño a distribuido | Un proyecto mínimo y uno con fronteras remotas | Exige perfiles irrelevantes o acceso global a todos los repositorios |

Medidas recomendadas: precisión y recuperación sobre el conjunto de revisión acordado; omisiones por severidad; candidatos por cambio; proporción `unknown`; tiempo hasta localizar una definición y sus consumidores; minutos de mantenimiento; desacuerdo entre revisores; y cobertura declarada frente a observada. Los umbrales se fijan **antes** de observar resultados. Como criterios de seguridad del experimento: ningún falso negativo crítico en el corpus sembrado; ningún resultado «sin impacto» cuando falte una fuente necesaria; y ninguna aprobación o evidencia inventada.

Esos criterios no prueban ausencia de fallos fuera del corpus. La recuperación no puede medirse contra todos los impactos reales desconocidos; se calcula contra un conjunto de referencia limitado y explícito. Un resumen de satisfacción del equipo complementa estas medidas, sin reemplazarlas.

### Secuencia de entrega sugerida

1. **Contrato, corpus y comparación de representación.** Acordar tipos mínimos, semántica de relaciones, selección de artefactos y casos negativos; representar el mismo caso en CALM y en registros nativos. Entregable: ejemplos revisables, pérdidas y costes contrastados antes de elegir formato.
2. **Identidad y citas locales.** Registros de apoyo, resolución, digests y consumidores. Entregable: primer corte vertical sobre un contrato, una regla y un ADR existentes.
3. **Impacto y revisión.** Usar base y propuesta, dependencias/gobierno y justificaciones de no afectación. Entregable: un cambio real con informe contrastado manualmente.
4. **Verificación y vistas.** Enlazar comprobaciones y evidencia; proyectar navegación y matrices. Entregable: distinguir diseño, implementación y resultado observado.
5. **Federación y perfiles.** Solo tras los pilotos: referencias entre modelos, fuentes fijadas, contratos de publicación e integraciones especializadas.

Cada fase tiene salida útil sin exigir la siguiente. No se ofrece una estimación temporal antes de decidir el alcance y medir el primer corte.

## 12. Riesgos y decisiones aún abiertas

Los riesgos principales son el exceso de modelado, la duplicación de fuentes, el ruido de invalidación y la falsa confianza que produce un CLI verde. La defensa es un núcleo pequeño, propiedad clara, granularidad suficiente, cobertura explícita y revisión semántica donde corresponda.

Quedan cinco decisiones de diseño que sí necesitan experimentación: cuál es el conjunto mínimo de tipos; qué relaciones de gobierno deben ampliar la revisión directa; si el digest completo genera demasiado ruido en ADRs largos; cómo se mantiene el mapping de vistas editadas manualmente; y qué autoridad publica una definición que consumen varios repositorios. Son decisiones para la siguiente etapa, con alternativas descritas en el contrato y el programa de pilotos.

No recomendaría cerrar ahora un catálogo universal de arquitectura, un lenguaje propio de diagramas, una base de datos de grafos, una puntuación total de «calidad arquitectónica» ni una afirmación de conformidad ISO. La propuesta defendible es más concreta: un método de definición y revisión arquitectónica integrado con la documentación de ArcShape, con identidad estable, relaciones verificables y evidencia acotada. Su mérito deberá demostrarse por las preguntas que permita contestar y por los cambios que ayude a revisar.
