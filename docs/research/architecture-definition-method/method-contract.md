# Contrato metodológico propuesto

**Estado: diseño de investigación, versión `v0-research`.** Los esquemas, tokens y comandos descritos aquí no están implementados en ArcShape. Este documento concreta la propuesta para poder discutirla, probarla y reducirla antes de convertirla en un cambio de producto.

El contrato expresa una **semántica candidata**, no una selección definitiva de formato. El sobre Markdown es una representación de investigación. Debe compararse con un perfil/adaptador CALM conforme a [representation-comparison.md](representation-comparison.md) antes de cerrar una implementación estructural propia. Las reglas de citas, autoridad y revisión se evalúan también sobre esa alternativa.

## 1. Autoridad y mundo abierto

Una base arquitectónica es una colección identificada de registros publicados en el repositorio canónico. No equivale al sistema real completo. El índice conoce los registros declarados; la implementación puede contener partes, dependencias y comportamientos todavía no registrados.

Cada informe declara `baseline`, `scope`, fuentes incluidas/excluidas, cobertura, versión de esquema y versión de política. No puede concluir «sin impacto» si faltan importaciones necesarias, documentos esperados sin clasificar o extracción relevante. Puede concluir «sin candidatos dentro del alcance examinado», acompañándolo de sus límites.

Autoridades distintas:

| Conocimiento | Autoridad |
| --- | --- |
| Intención y obligaciones de producto | ProductShape o la fuente de producto establecida por el proyecto |
| Diseño y restricciones arquitectónicas aceptadas | Registros y decisiones revisados por el responsable autorizado |
| Realización observada | Código, configuración, infraestructura y observación identificados |
| Resultado de verificación | Ejecución o revisión concreta, con objeto, alcance, entorno y resultado |
| Índices, matrices, diagramas derivados | Proyecciones regenerables de las fuentes anteriores |

Una fuente puede contradecir otra. La contradicción es un hallazgo con identidad y responsable; no se resuelve tomando siempre el archivo más reciente.

## 2. Identidad: modelo, entidad, registro y vista

La referencia lógica es el par `(model-id, local-id)`. `model-id` se asigna una vez y no cambia al renombrar un repositorio. Debe ser único en la federación real; los ejemplos `urn:example:...` de este dossier son únicamente datos sintéticos. `local-id` es único dentro del modelo, estable, sensible a mayúsculas y restringido inicialmente a ASCII.

La ruta es un localizador, no la identidad. El ID no contiene el número de sección arc42 ni el host donde se despliega. Un cambio de nombre humano o un movimiento de archivo conserva identidad. Dividir una entidad crea sucesores explícitos; fusionarlas no recicla IDs. Un registro retirado conserva un tombstone o manifest de retirada con sucesores, revisión y motivo.

Se distinguen:

- **Entidad:** una parte, contrato, regla, decisión o escenario del que hablamos.
- **Registro:** una definición o afirmación versionada sobre esa entidad.
- **Representación:** la aparición de la entidad o de una relación en una vista.
- **Resultado:** evidencia de una ejecución o revisión específica.

Para el primer corte, una entidad tiene **un registro canónico propietario**. No se propone un sistema general de afirmaciones arbitrarias por párrafo. Las observaciones y resultados se enlazan sin sustituir el registro de diseño. Se documenta aparte cualquier caso que requiera varias afirmaciones incompatibles sobre la misma entidad.

Las decisiones ya identificadas como `ADR-0001` conservan su ID y su contrato de estado; no se exige renombrarlas `ARC-ADR-...`. El namespace del modelo evita colisiones entre repositorios.

### Sobre proyección y duplicación

Un alias de diagrama identifica una aparición y se mapea al ID canónico. Dos apariciones de una misma entidad no crean dos definiciones. Una vista manual sigue siendo una fuente de representación y necesita una tabla o metadatos de mapping revisables. Mientras no haya adaptador que contraste esa representación, solo se puede verificar la resolución de sus referencias, no su fidelidad visual ni la totalidad de sus relaciones.

Las relaciones agregadas al subir de nivel C4 se marcan `derived`, conservan las relaciones que las justifican y no se usan como observaciones adicionales. Una vista puede omitir elementos para responder a su pregunta; el filtro es parte de su definición.

## 3. Forma de un registro

La propuesta evita añadir campos a las portadas `NN-slug/README.md`. Los registros son documentos de apoyo dentro de la sección propietaria. El sobre `architecture` separa metadatos nuevos de campos ya utilizados por ADRs o por otros documentos.

```yaml
---
id: ARC-ELEM-CITATION-ADAPTER
title: Adaptador de verificación de citas de producto
architecture:
  schema: arcshape-architecture/v0-research
  kind: element
  record-state: draft
  basis: observed
  owner: repository-maintainer
  subkind: module
  relations:
    - id: REL-ADAPTER-CONSUMES-CLI
      type: consumes
      target: ARC-CONTRACT-PRODSHAPE-CLI
---
```

`owner` es un rol resoluble en la política del repositorio, no una identidad humana inventada. Los ejemplos no otorgan permisos a ese rol. La definición de `model-id` pertenece a la configuración del modelo, no se repite manualmente en cada registro.

Campos comunes:

| Campo | Obligación | Significado |
| --- | --- | --- |
| `id`, `title` | Sí | Identidad local y nombre legible |
| `architecture.schema` | Sí | Contrato explícito del registro |
| `kind` | Sí | Tipo semántico; determina campos y relaciones válidos |
| `record-state` | Sí | `draft`, `active`, `deprecated`, `retired`; publicación del registro |
| `basis` | Sí | `proposed`, `accepted-design`, `observed`, `inferred`, `external` |
| `owner` | Sí en una base activa | Rol responsable de revisión y mantenimiento |
| `relations` | Según tipo | Única dirección de autoría de las relaciones |
| Evidencia / referencias de producto | Según afirmación | Localización, revisión y límites de lo afirmado |

`record-state: active` significa que el registro pertenece a la base mantenida; no acredita implementación. `basis: accepted-design` exige una decisión o aprobación identificada. `basis: observed` exige revisión y fuentes. Una inferencia incluye supuestos y responsable de validarla. Una obligación vigente puede tener resultados de verificación fallidos sin dejar de ser la obligación vigente.

Para ADRs, el adaptador conserva `status: Proposed|Accepted|...` y comprueba su coherencia con `basis`. No introduce un segundo campo de aceptación. Un registro nuevo de diseño usa `draft` y `proposed` hasta que exista autoridad suficiente; un registro de investigación basado en observación puede ser `draft` y `observed`, con sus fuentes y revisión.

## 4. Tipos y ubicación editorial

| Tipo | Definición mínima | Sección propietaria típica |
| --- | --- | --- |
| `element` | Responsabilidad, frontera, subkind, partes/interacciones relevantes y fuentes | 03 para externos; 05 para internos |
| `contract` | Proveedores/consumidores, operaciones o mensajes, datos, errores, seguridad y evolución | 05; 08 si es transversal |
| `decision` | Contexto, fuerzas, alternativas, decisión, consecuencias, autoridad y estado | 09 |
| `quality-scenario` | Fuente, estímulo, entorno, objeto, respuesta, medida y supuestos | 10 |
| `rule` | Enunciado comprobable, alcance cerrado o explícitamente parcial, excepciones y verificación | 02 para restricción; 08 para mecanismo o regla transversal |
| `verification` | Afirmación comprobada, método, entradas, alcance, criterio y límites | 10 o subsección de evidencia del elemento propietario |
| `runtime-scenario` | Disparador, participantes, contratos, orden y fallos relevantes | 06 |
| `allocation` | Unidad, destino, entorno, cardinalidad, recursos y fronteras | 07 |
| `risk` / `assumption` | Afirmación incierta, exposición, indicador, responsable y revisión | 11; referencia desde 04 si determina estrategia |
| `viewpoint` / `view` | Pregunta, destinatarios, selección, notación, reglas y mapping | Sección de la vista, con índice opcional en 01 |
| `concern` | Preocupación compartida, interesados, procedencia y criterio de revisión | 01; extensión opcional fuera del piloto mínimo |

Una regla arquitectónica puede citar una restricción de producto y precisar cómo la respetará la arquitectura. No modifica la restricción citada. Un escenario técnico puede concretar un requisito de calidad de producto; si cambia su obligación observable, requiere el proceso de producto correspondiente.

Una frontera de confianza o propiedad de datos puede empezar como propiedad de elemento/contrato. Se promueve a registro cuando atraviesa varias partes y requiere referencias independientes. No es obligatorio crear un tipo de primer nivel por cada concepto posible.

El resultado de evidencia usa un esquema separado de los tipos durables: `verification-ref`, digest de la verificación y del objeto, revisión de implementación, entorno, fecha, método/versión, entradas decisivas —configuración, datos, dependencias y supuestos—, resultado `pass|fail|inconclusive|not-run`, cobertura, localizador e integridad. Declara condiciones de aplicabilidad y triggers de reevaluación; mantener intacto el informe no mantiene pertinente la evidencia si cambian esas condiciones. Una fecha no convierte una ejecución en representativa de producción.

## 5. Relaciones: catálogo candidato

Cada entrada declara una dirección de autoría, extremos válidos y una política de revisión. La inversa se calcula. La tabla es un catálogo candidato: el primer piloto puede limitarse a `part-of`, `provides`, `consumes`, `governs`, `motivated-by`, `verifies` y `supersedes`.

En el primer corte, las condiciones semánticas de la última columna orientan el dictamen humano. No autorizan poda automática: se pregunta por los candidatos directos ante un cambio completo del registro. La optimización por facetas requiere una extensión posterior validada. Para `part-of`, la dimensión predeterminada es `software`; otras dimensiones exigen el campo `dimension` y un perfil explícito, sin mezclar módulos con instancias de despliegue.

| Relación canónica | Origen → destino | Restricción | Cuando cambia el destino/origen |
| --- | --- | --- | --- |
| `part-of` | Elemento → elemento | Un padre por dimensión de composición; DAG por dimensión | Revisar agregación si cambia frontera/responsabilidad; no propagar automáticamente todo cambio interno |
| `provides` | Elemento → contrato | Uno o más proveedores según perfil; marcar propiedad externa | Cambio de contrato pregunta al proveedor; cambio del proveedor pregunta al contrato solo si afecta su realización |
| `consumes` | Elemento → contrato | Puede declarar operaciones y versión; consumidores pueden ciclar mediante contratos distintos | Cambio de contrato pregunta al consumidor; no implica que un cambio interno del consumidor cambie el contrato |
| `uses-contract` | Escenario de ejecución → contrato | Participante/proveedor resolubles | Cambio de contrato pregunta al escenario |
| `participates-as` | Escenario de ejecución → elemento | Rol explícito | Cambio de responsabilidad/frontera pregunta al escenario |
| `allocates` | Asignación → elemento | Debe ser desplegable según perfil | Cambio de unidad pregunta a asignación si afecta recursos o realización |
| `targets` | Asignación → elemento de entorno/nodo | Entorno explícito; múltiples destinos permitidos | Cambio del destino pregunta a asignación |
| `governs` | Regla o decisión → elemento/contrato/asignación | Alcance explícito; omisión no equivale a todo el modelo | Cambio de origen pregunta al alcance; cambio del alcance pregunta por aplicabilidad del gobierno |
| `motivated-by` | Decisión/regla/escenario/calidad/elemento → preocupación, riesgo o referencia de producto | Si destino es producto, resolver en su autoridad y fijar revisión | Cambio del motivo pregunta por la vigencia de la elección; no prueba que haya que cambiarla |
| `addresses` | Decisión → escenario de calidad/riesgo | Debe explicar cómo, compromisos y límites | Cambio de escenario pregunta a decisión; cambio de decisión pregunta por la evaluación del escenario |
| `refines` | Regla/escenario/contrato → definición compatible | DAG semántico por perfil; describir lo preservado | Cambio del original pregunta al refinamiento; no inferir satisfacción formal |
| `verifies` | Verificación → regla/contrato/escenario | Objeto y alcance explícitos | Cambio del objeto pregunta a la definición de prueba y sus resultados |
| `assumes` | Cualquier registro de diseño → supuesto | Supuesto con revisión/trigger | Cambio del supuesto pregunta a sus dependientes |
| `supersedes` | Decisión → decisión | DAG; registrar sustitución parcial/total y alcance | Pregunta por vigencia de citas operativas, conserva referencias históricas |
| `selects` | Vista → registro | Selección explícita o query reproducible; sin dependencia técnica | Regenerar/revisar representación, sin propagación a diseño |
| `mentions` | Consumidor → registro | Mención documental, sin garantía de dependencia | Revisar mención si cambia/retira objetivo, sin propagación técnica |

Para `governs`, no se permite alcance global por omisión. Un alcance amplio usa selector identificado y versionado; el compilador materializa su población, conserva reglas de inclusión y declara cobertura. Un elemento nuevo debe comprobarse contra esos selectores. Las excepciones incluyen entidad, regla, motivo, aprobador autorizado, revisión y condición de expiración; una excepción no es un resultado satisfactorio de verificación.

Una interacción puede ser una simple relación con contrato al inicio. Si tiene identidad, fallos, seguridad o consumidores independientes, se promueve a contrato/conector. Las relaciones tienen ID interno para justificar candidatos. En el primer corte no son objetivos de cita independientes: se cita su registro propietario, cuyo digest las incluye. Citar directamente una relación requerirá un contrato posterior de identidad, resolución y canonicalización. No se convierten todas las aristas en archivos.

No hay cierre transitivo universal para `consumes`, `governs`, `addresses` o `selects`. Un camino entre nodos puede explicar contexto, motivación o revisión potencial; no demuestra un camino causal de fallo. Los ciclos de interacción son permitidos y se revisan por su significado. Un ciclo de composición o de sustitución total es inválido.

### Perfiles de jerarquía y correspondencias

El núcleo puede comprobar un DAG sin conocer todas las abstracciones de un método. Un perfil añade restricciones de tipos y significado. No se debe llamar «C4 válido» a cualquier árbol de elementos.

| Perfil / dimensión | Relaciones estructurales admitidas | Correspondencias que quedan fuera de la composición |
| --- | --- | --- |
| C4 / `software` | Sistema contiene contenedores; contenedor contiene componentes; los elementos de código se omiten o se generan bajo demanda | Un contenedor se realiza mediante módulos y puede tener varias asignaciones/instancias |
| Módulos / `source` | Módulo puede componerse de submódulos bajo un propietario de composición; reglas de dependencias separadas | Módulo se asigna a una o más unidades de construcción/ejecución mediante un mapping explícito |
| Entorno / `deployment` | Nodos o ámbitos de entorno anidados cuando el perfil lo permita | Unidad desplegable se asigna a destinos; un componente lógico no se convierte en nodo |
| Información / extensión futura | Partes de información y propiedad según perfil explícito | Esquema lógico, almacén de ejecución y repositorio de datos no se identifican solo por compartir nombre |

En C4, un almacén ejecutable puede ser un contenedor especializado; `store` no debe interpretarse automáticamente como un quinto nivel. Una ficha de datos lógicos requiere declarar su perfil y mapping, no reutilizar la identidad del proceso o del nodo que los alberga. Un `module` del catálogo genérico tampoco equivale por defecto a un componente C4.

El primer piloto no necesita implementar todos estos perfiles: puede usar elementos significativos sin composición, o una única dimensión declarada. Las correspondencias muchos-a-muchos se añaden cuando una pregunta de realización o despliegue las necesita, conservando identidades distintas. Un servicio compartido se referencia desde varias vistas/productos; no necesita múltiples padres de composición para expresar varios consumidores.

Si se usa CALM, se debe partir de su C4 Mapping Standard existente y comprobar el encaje de estas restricciones. Esta tabla explica la semántica pretendida; no justifica duplicar un adaptador que ya pueda resolverla.

## 6. Citas arquitectónicas

### 6.1 Gramática propuesta

Se recomienda comenzar con comentarios de Markdown y un ledger lateral para formatos que no admitan comentarios. Un payload ilustrativo:

El ledger propio se llamaría `<consumer>.arcshape-refs.yaml`. **No** terminará en `.citations.yml` ni `.citations.yaml`, sufijos que ProductShape descubre e interpreta como su propio ledger. Incluso un nombre como `foo.arcshape.citations.yml` provocaría conflicto. El corpus de compatibilidad debe cubrir coexistencia de payload PDaC con ledger de arquitectura, ledger PDaC con payload de arquitectura y ambos ledgers separados.

```text
<!-- arcshape:cite model="urn:example:architecture:arcshape" id="ARC-CONTRACT-PRODSHAPE-CLI" digest="sha256:<64-hex-generados>" use="dependency" -->
```

No es una cita válida para el CLI actual. Los digests se generan a partir de registros reales; nunca se rellenan con valores plausibles. `model` puede omitirse únicamente cuando el resolvedor tenga una única base local explícita. A igualdad de `local-id`, dos modelos distintos no se desambiguan por título o ruta parecida.

Usos propuestos: `reference` —mención— y `dependency` —el consumidor se apoya en la definición— en el primer corte; `historical` —versión deliberadamente histórica— en una extensión. Esta última exige un ledger que fije localizador de snapshot o revisión Git inmutable, ID y digest, y no se habilita hasta poder recuperar/verificar esa revisión. El digest solo no garantiza recuperación. `dependency` no significa «implementa correctamente». En un ledger puede añadirse `purpose` y un localizador de punto de uso. La relación técnica precisa vive en el modelo; el carrier no debería convertirse en un segundo metamodelo arbitrario.

Gramática cerrada y versionada: atributos desconocidos, duplicados, digests mal formados y carriers contradictorios son diagnósticos. El primer corte no añade atributos a `pdac:cite`, cuyo contrato cerrado se conserva. Un documento puede citar producto y arquitectura con sus respectivos carriers, sin copiar el mismo objetivo en dos ledgers.

### 6.2 Digests

Para empezar, el digest cubre el **registro completo** con SHA-256, normalizando CRLF y CR a LF. Se especifican bytes, codificación, normalización, sintaxis y versión del algoritmo, con vectores compartidos donde proceda. No hay normalización semántica implícita de YAML, espacios o Unicode. La política final deberá decidir expresamente tratamiento de entradas no UTF-8; el primer perfil puede rechazarlas.

Esto invalida una cita al cambiar redacción o metadatos. Es un coste conocido y medible. La primera solución es elegir registros pequeños con significado independiente. Los digests por facetas o fragmentos solo se introducirán con límites, canonicalización y reglas de migración propios; no se prometerán como capacidad heredada de las anclas PDaC.

Una cita protege la revisión del contenido referenciado. No cubre transitivamente todos sus objetivos relacionados: si cambia un contrato citado por un elemento cuyo texto permanece igual, la cita al elemento puede seguir vigente. El informe de impacto debe poder detectar esa dependencia por otro camino. Puede ofrecerse más adelante un contexto/manifest de dependencias fijadas, claramente separado del digest del registro.

### 6.3 Dimensiones del resultado

Se recomienda un resultado estructurado con dimensiones separadas, evitando un único `valid: true` ambiguo:

- `integrity`: válida, mal formada o conflicto de carrier.
- `resolution`: resuelta, identidad desconocida, ambigua o fuente no disponible. Una identidad retirada con tombstone sigue resuelta.
- `freshness`: vigente, contenido cambiado o no comprobable.
- `lifecycle`: vigente, deprecated, retired o superseded según tipo.
- `usage`: compatible, necesita revisión o histórico declarado.
- `coverage`: población conocida completa, parcial, no clasificada o truncada.

La política del repositorio traduce estas dimensiones a error/advertencia. Por defecto: malformación, ambigüedad y dependencia sin resolver son errores; cita cambiada requiere revisión; fuente remota no disponible se comunica como desconocida, sin sustituir silenciosamente su snapshot. Una cita histórica se valida contra una revisión histórica fijada y no tiene que «actualizarse» al presente.

Una sustitución parcial conserva el alcance sustituido y el que sigue vigente. Se reporta como relación/alcance y necesidad de revisión del uso, sin marcar automáticamente todo el ADR como `superseded`. Un estado global solo representa una sustitución total según la política del tipo.

### 6.4 Población de consumidores

Una búsqueda de marcadores comprueba los encontrados. La cobertura exige además saber qué consumidores se esperaban. Se propone un manifest de poblaciones: propuestas activas, documentos operativos, guías de integración, pruebas con ledger y otras clases establecidas por el repositorio.

Cada consumidor esperado declara vinculación o exclusión justificada. Cero marcadores encontrados con cero documentos esperados puede ser válido para una población vacía; con documentos esperados sin clasificación es cobertura desconocida o incompleta. Los archivos históricos tienen una política separada de los documentos operativos vigentes. No se exige añadir citas irrelevantes a todos los archivos.

## 7. Impacto: algoritmo y contabilidad

Entradas: grafo base `G0`, grafo propuesto `G1`, registros efectivos antes/después, política de revisión `P`, población de consumidores `C` y cobertura `K`.

1. Calcular el delta efectivo por identidad y digest, no solo por operaciones declaradas.
2. Construir la unión de aristas `G0 ∪ G1`, conservando `existing`, `added` y `removed` y la procedencia de cada una.
3. Obtener candidatos **directos** con reglas explícitas de dependencia/gobierno. Una arista eliminada sigue sirviendo para encontrar a quien dependía de ella en la base anterior.
4. Calcular por separado la obsolescencia de citas y la necesidad de regenerar representaciones.
5. Si se solicita contexto transitivo, devolver caminos y distancia como candidatos potenciales. No convertir automáticamente cada candidato en un nuevo cambio confirmado.
6. Registrar dictámenes semánticos: `affected`, `unaffected-with-reason`, `unknown`. Una modificación posterior de un candidato confirmado puede iniciar otra ronda explícita.
7. Declarar límites de profundidad, fuentes ausentes y poblaciones parciales. Ningún límite silencioso produce un resultado negativo global.

Una justificación de no afectación fija `candidate-id`, digest del candidato, causa, digest anterior y nuevo de la causa, relación, versión de política, motivo y responsable. Si cambia cualquiera de esas entradas relevantes, se reabre. La máquina comprueba su correspondencia; no certifica que el argumento sea bueno.

La primera política es conservadora por registro completo. Las facetas ayudan a explicar y priorizar. En una ampliación, la poda por facetas solo es segura si el clasificador cubre el tipo de cambio; en caso contrario se usa `unknown` y se conserva la revisión. Un agente puede sugerir «solo redacción», sin que su sugerencia sea automáticamente autoridad de poda.

Separar cinco consultas: `neighbors` para vecindario, `dependencies` para dependencia declarada, `review-candidates` para política de cambios, `rationale` para motivación y `conformance` para evidencia. El nombre genérico «impact» debe precisar cuál devuelve. El comportamiento actual de ProductShape `direction: both` no equivale a un recorrido arbitrario de un grafo no dirigido; reutilizarlo sin especificación produciría expectativas erróneas.

## 8. Evolución, propuestas y aprobación

Una propuesta de arquitectura identifica base, intención técnica, registros futuros completos, retiradas, decisiones, preguntas e impacto. El overlay se valida sin materializarlo sobre la base. El diseño no prescribe todavía una nueva carpeta canónica de cambios arquitectónicos: ese destino debe decidirse con el modelo de producto y la integración SDD existentes.

Se conservan estados separados: **propuesto**, **diseño aceptado**, **implementación integrada**, **verificación realizada**, **desplegado**, **observado en el entorno**. No son un enum único, porque pueden coexistir revisiones y entornos distintos. Son hechos/eventos con revisión y autoridad. La aprobación arquitectónica corresponde al responsable definido por el proyecto; no se infiere de un hash ni de la ausencia de errores.

Los conflictos entre propuestas se detectan por identidad y revisión base, incluso si los archivos se movieron. La aplicación valida que las fuentes que sustentan el cambio no han variado. Los documentos históricos permanecen fuera de la base vigente, pero accesibles mediante referencias históricas fijadas.

## 9. Federación y reutilización

El primer corte resuelve localmente. Una ampliación entre repositorios necesita: modelo único, fuente autorizada, revisión inmutable, digest de contenido, snapshot disponible sin red, política de actualización explícita y control de qué se exporta. Los nombres de repositorio y las URLs son localizadores mutables.

Cada importación conserva revisión de origen y esquema. Una fuente inaccesible produce `unavailable`; un snapshot fijado puede verificarse offline como snapshot, sin afirmar que es la última revisión del proveedor. El hash acredita integridad respecto de ese contenido, no autoría ni permiso para publicarlo. Un registro exportado es un compromiso de publicación del proveedor y puede omitir detalles privados de implementación.

Los adaptadores UML/SysML/Structurizr/ArchiMate declaran versión, reglas de identidad, pérdidas, extensiones y conflictos. El mapping se prueba con ejemplos de ida y vuelta donde exista esa promesa. Exportar una imagen con etiquetas no equivale a interoperar semánticamente.

## 10. Criterios de aceptación de un primer corte

### Perfil cerrado del piloto local

| Dentro del piloto | Fuera del piloto inicial |
| --- | --- |
| Un modelo local con base Git identificada; registros propietarios completos | Federación y recuperación histórica automática |
| Tipos `element`, `contract`, `rule`, `verification`; adaptar un ADR existente como `decision` si aporta una decisión real | Tipos independientes de preocupación, riesgo, despliegue y perspectiva |
| Relaciones `provides`, `consumes`, `governs`, `verifies`; `part-of` solo si hace falta una descomposición `software` | Selectores globales, excepciones automatizadas y refinamientos formales |
| Citas a registros completos, usos `reference` y `dependency`, dos carriers sin colisión PDaC | Citas directas a aristas, anclas de párrafo y digests por facetas |
| Candidatos directos sobre unión base/propuesta; motivos de no afectación fijados a contenido | Propagación semántica transitiva o poda automática por clasificación |
| Fuentes y resultados enlazados con revisión; cobertura declarada | Adaptadores de verificación, diagramas o despliegue universales |

Las referencias de producto usan PDaC existente. El piloto no necesita crear `concern` ni un grafo de producto paralelo. Un escenario de calidad puede evaluarse narrativamente o referenciar uno ya existente; darle un registro propio es la siguiente ampliación si las preguntas del piloto lo justifican.

Antes de una implementación productiva deben acordarse y probarse al menos:

- Identidad estable tras movimiento; duplicados rechazados; colisiones entre modelos desambiguadas.
- Modelo antiguo válido sin registros nuevos; ADRs existentes conservados; portadas arc42 sin modificación de su contrato.
- Ciclo de composición rechazado y ciclo de interacción permitido.
- Retirada y sustitución con referencias operativas e históricas diferenciadas.
- Contrato modificado con proveedor, consumidor y verificación localizados; arista eliminada no oculta consumidor anterior.
- Cita vigente que no se interpreta como cumplimiento; resultado fallido que no borra el diseño aceptado.
- Población esperada sin citas detectada; fuente inaccesible y recorrido truncado reportados como desconocidos.
- Justificación de no afectación reabierta al cambiar candidato, causa o política.
- Diagramas/vistas sin mapping completo con cobertura parcial visible.
- Salidas deterministas y corpus de compatibilidad que conserve PDaC y las citas actuales de ArcShape.

La prueba conceptual incluida cubre solo una selección de estas reglas. No implementa parser de Markdown/YAML, aprobación, federación ni adaptadores visuales, y no sustituye la validación del primer corte real.
