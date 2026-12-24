# Evidencia de estándares y propuesta de aprovechamiento

Investigación web del 14 de diciembre de 2026. Solo se usan como fundamento fuentes primarias: organismos, autores de los métodos y documentos de estos autores. No se ha aceptado licencia, creado cuenta ni descargado una edición comercial completa. Los apartados llamados «Propuesta» son elaboración propia, no requisitos ni garantías del estándar.

## Conclusiones para la síntesis

1. Sí se puede construir una definición de arquitectura con unidades identificables y relaciones validables. No hace falta inventar desde cero el fundamento: ISO 42010 reconoce expresamente elementos de descripción identificados y correspondencias; SEI lleva décadas documentando vistas y estructuras simultáneas.
2. No conviene trasladar un árbol único de producto a arquitectura. La estructura de módulos, la cooperación en ejecución, la asignación a infraestructura, la decisión y su justificación son estructuras diferentes. C4 aporta una descomposición útil; arc42 organiza la documentación; ninguna de las dos debe convertirse en la ontología universal.
3. La oportunidad de ArcShape es una síntesis pragmática y verificable: identidad estable, subconjunto tipado, citas externas, evidencia y evolución en Git. No demostraría novedad científica ni conformidad ISO por llevar esas etiquetas.
4. Dos detalles actuales cambian decisiones de diseño: ArchiMate vigente es **4**, no 3.2; y la licencia oficial actual de las plantillas arc42 es **CC BY-SA 4.0**, con separación explícita respecto del contenido propio escrito dentro de ellas.

## ISO/IEC/IEEE 42010:2022

**Fuentes:** [registro ISO](https://www.iso.org/standard/74393.html); [preview ANSI](https://webstore.ansi.org/preview-pages/iso/preview_iso%2Biec%2Bieee%2B42010-2022.pdf); [preview del texto normativo alojado por iTeh](https://cdn.standards.iteh.ai/samples/74393/fc7b7f103d8446a4b87a3261e31370d3/ISO-IEC-IEEE-42010-2022.pdf).

**Hechos verificados, resumen limitado:** segunda edición, noviembre 2022; reemplaza 2011. Regula descripciones y sus conceptos, no exige un método, herramienta ni formato. El elemento de descripción es una parte identificada o nombrada. Una correspondencia relaciona dos o más elementos; también puede relacionar descripciones. Sus ejemplos incluyen refinamiento, dependencia, trazabilidad y satisfacción. La edición 2022 sustituye «architecture model» por «architecture view component», que admite partes no basadas en modelos. Las partes basadas en modelos tienen model kinds; las demás también necesitan leyenda. Un viewpoint gobierna una o más views. El preview permite verificar estas definiciones y cambios, pero no leer todos los requisitos de conformidad de las cláusulas 6–8.

**Propuesta:** el núcleo de ArcShape puede alinearse conceptualmente con «elementos de descripción + correspondencias» y declarar explícitamente el alcance de su perfil. Las citas de PDaC serían una forma de localizar tales elementos, sin que localizar implique que el consumidor satisface lo citado. Registrar también la identidad de determinadas relaciones permite citar una dependencia o regla, además de cajas del sistema.

**Propuesta:** separar tres niveles: la entidad arquitectónica; el artefacto que afirma algo sobre ella; y su representación en una vista. Un componente puede aparecer en tres diagramas sin adquirir tres identidades. Una afirmación puede tener una justificación y varias evidencias. Un extracto narrativo puede ser citable sin introducir una clase de elemento para cada párrafo.

**Límite:** «compatible con los conceptos de ISO 42010:2022» es una intención revisable; «conforme» necesita revisar todos los requisitos aplicables con acceso autorizado. Tampoco una descripción internamente consistente demuestra que el sistema real tenga esa arquitectura.

## C4

**Fuentes:** [abstracciones](https://c4model.com/abstractions), [diagramas](https://c4model.com/diagrams), [notación](https://c4model.com/diagrams/notation), [FAQ de diagramas](https://c4model.com/diagrams/faq).

**Hechos verificados:** su jerarquía estática va de sistema a contenedores, componentes y elementos de código; las personas usan sistemas. No hace falta usar los cuatro niveles: contexto y contenedores bastan para muchos equipos. Añade diagramas de paisaje, dinámicos y despliegue. Es independiente de notación; recomienda tipos y responsabilidades explícitos, flechas unidireccionales con significado claro, y protocolo en relaciones entre contenedores. El autor admite representar dependencia o flujo, siempre que la etiqueta y dirección sean coherentes. Recomienda omitir o generar bajo demanda el nivel de código por su cambio frecuente. Sitio y diagramas de ejemplo llevan CC BY 4.0.

**Propuesta:** usar sus niveles como perfil estructural inicial, optativo por profundidad. Conservar «container» como unidad de ejecución/aplicación o almacenamiento, sin confundirlo con Docker. Dar identidad al elemento del modelo y producir las vistas desde ese modelo o validar sus referencias a él.

**Propuesta:** no codificar una flecha genérica `uses` para todo. Una relación de invocación, una publicación de eventos y una dependencia de compilación deben permitir consultas distintas, aunque una vista las agregue visualmente. El resumen de relaciones al subir de nivel debe conservar que es derivado y su procedencia; no es una nueva observación directa.

**Límite:** C4 proporciona abstracciones y comunicación, no un catálogo completo de riesgos, decisiones, cualidades, contratos o semántica de impacto. La jerarquía estática no basta para decidir qué servidores, capacidades o pruebas cambian cuando cambia una interfaz.

## arc42

**Fuentes:** [estructura](https://arc42.org/overview/), [building blocks](https://docs.arc42.org/section-5/), [conceptos transversales](https://docs.arc42.org/section-8/), [decisiones](https://docs.arc42.org/section-9/), [calidad](https://docs.arc42.org/section-10/), [licencia](https://arc42.org/license/).

**Hechos verificados:** las doce secciones incluyen contexto, estrategia, estructura, ejecución, despliegue, conceptos, decisiones, calidad y riesgos. La sección 5 documenta descomposición jerárquica mediante cajas negras/blancas. La sección 8 contempla conceptos que afectan varios bloques y recomienda seleccionar los necesarios. La 9 recoge decisiones significativas con razones, alternativas y consecuencias, evita duplicación y admite ADR. La 10 concreta calidad en escenarios medibles y permite referenciar los objetivos de la sección 1 en vez de repetirlos.

**Licencia verificada:** la página oficial actual permite uso privado/comercial. La plantilla y las adaptaciones distribuidas fuera de la organización llevan atribución y CC BY-SA 4.0. El contenido arquitectónico propio conserva sus derechos y licencia. Esto distingue publicar plantillas derivadas de publicar la arquitectura de un cliente. La página es resumen; remite al texto CC como autoridad.

**Propuesta:** conservar `docs/architecture/` y sus secciones como dirección editorial. Dentro de ellas introducir artefactos pequeños con IDs estables, sin convertir «sección 5» en una clase padre de todos los bloques. Una vista de ejecución pertenece editorialmente a sección 6, pero sus participantes remiten a elementos definidos en sección 5. Una regla transversal puede aplicarse a varios bloques sin copiarse a cada uno.

**Propuesta:** el vínculo a producto debe preservar la autoridad de `docs/product/`. Calidad arquitectónica puede citar una obligación de producto y añadir un escenario técnico que la concreta; no reescribirla como una segunda autoridad independiente.

## TOGAF

**Fuentes:** [registro oficial C220](https://publications.opengroup.org/c220), [explicación oficial](https://help.opengroup.org/hc/en-us/articles/32726995273362-Understanding-the-TOGAF-Standard), [relación TOGAF/ArchiMate](https://help.opengroup.org/hc/en-us/articles/32115987894930-How-the-ArchiMate-Language-and-the-TOGAF-Standard-Complement-Each-Other), [plantillas disponibles I094](https://help.opengroup.org/hc/en-us/articles/21726647171730-Are-There-Any-Template-Deliverables-for-the-TOGAF-Standard), [guía oficial de uso comercial](https://help.opengroup.org/hc/en-us/articles/4416348999057-What-do-I-need-to-do-in-order-to-use-the-TOGAF-Standard-commercially-with-my-clients).

**Hechos verificados:** sigue en 10th Edition; el registro C220 aplica Technical Corrigendum 1 en mayo 2025 y fecha la publicación actual el 19 de mayo de 2025. Separa contenido fundamental y guías de configuración. TOGAF aborda método, estructuración del trabajo, capacidades y gobierno; no es simplemente un lenguaje de cajas. El estándar se desarrolla desde 1995. Existen plantillas de entregables de 10th Edition en I094. La documentación oficial exige atender licencia al usarlo comercialmente con clientes; las descargas necesitan registro/licencia.

**Propuesta:** considerar como ideas de práctica el gobierno proporcional, la distinción entre estado actual y objetivo, y la planificación de transición. No importar el ADM entero a cada repositorio. Investigar un mapeo opcional hacia artefactos empresariales cuando un cliente lo exija. Cada estado objetivo debe poder justificarse por un cambio autorizado y tener trazabilidad al estado previo; no debe borrar el histórico.

**Límites de acceso y reutilización:** no se han usado las plantillas I094 ni copiado su contenido. C220 y C260 muestran restricciones específicas para uso con IA en la licencia personal de descarga; no se ha aceptado esa licencia. Una implementación de plantillas derivadas o compatibilidad comercial requiere revisar las condiciones aplicables. Esta nota no concluye que cualquier idea general de arquitectura sea propiedad exclusiva de The Open Group.

## ArchiMate

**Fuente principal:** [registro oficial C260](https://publications.opengroup.org/c260). [FAQ oficial de certificación](https://help.opengroup.org/hc/en-us/articles/32115890396562-ArchiMate-Certification-Exam-Q-As) sirve para distinguir la versión certificada de la versión del lenguaje.

**Hechos verificados:** ArchiMate **4**, publicado 27 de abril de 2026, Adopted, sustituye 3.2. Es un lenguaje de modelado de relaciones entre dominios empresariales. El registro anuncia cambios importantes, entre ellos paso de layers a domains, elementos comunes de comportamiento y multiplicidad en relaciones. La ayuda de certificación aún referencia 3.2; no demuestra que esa sea la última especificación. La edición completa requiere licencia/registro; esta investigación no valida las tablas normativas actuales de relaciones.

**Propuesta:** aprovechar la necesidad de vocabulario de relaciones explícito, matrices de origen/destino válidos y separación entre representación y significado. Si se exporta a ArchiMate, declarar versión y mapeo, con pérdida de información y extensiones visibles. No llamar ArchiMate a un grafo propio que usa algunos nombres similares. No importar un listado de relaciones de 3.2 como si se hubiera verificado el de 4.

**Límite:** adoptar un lenguaje empresarial completo como requisito mínimo de todo repositorio arriesga coste editorial elevado. Un perfil pequeño y extensible puede ser más apropiado para ArcShape; la interoperabilidad debe probarse con ejemplos, no prometerse por similitud terminológica.

## SEI Views and Beyond: antecedente decisivo

**Fuentes:** [colección oficial](https://www.sei.cmu.edu/library/views-and-beyond-collection/), [nota técnica de 2004](https://resources.sei.cmu.edu/asset_files/TechnicalNote/2004_004_001_14351.pdf), [comparación con IEEE 1471 en 2005](https://www.sei.cmu.edu/library/comparing-the-seis-views-and-beyond-approach-for-documenting-software-architectures-with-ansi-ieee-1471-2000/).

**Hechos verificados:** documenta vistas relevantes y la información transversal. La nota de 2004 diferencia vistas de módulos, de componentes/conectores y de asignación. Un viewtype define tipos de elementos, relaciones y propiedades. La elección de vistas responde a su utilización y destinatarios. Esto prueba antecedentes directos para estructuras múltiples y relaciones tipadas, no solo diagramas UML o niveles C4.

**Propuesta:** tomar esta separación como freno a la confusión de identidades. Un módulo de código puede implementarse en varios procesos y desplegarse en varios nodos; un proceso puede incorporar varios módulos. Las relaciones de asignación son muchos-a-muchos, mientras que la descomposición puede exigir aciclicidad. No inferir identidad por compartir nombre.

## Hipótesis de perfil mínimo, elaboración propia

La unidad citable inicial debe ser la que tenga responsabilidad, regla, decisión o afirmación arquitectónica que otro artefacto necesite mencionar de forma estable. La promoción a artefacto depende de su utilidad, no de que cada concepto posible del estándar tenga su archivo.

Tipos iniciales propuestos: elemento estructural, interfaz/contrato, escenario de ejecución, unidad de despliegue, concepto/regla transversal, decisión, escenario de calidad y riesgo. Contexto, stakeholder y preocupación pueden empezar como entradas identificadas dentro de un artefacto, sin exigir un documento por entrada. Referenciar producto evita duplicar requisitos.

Familias de relaciones propuestas, con semántica independiente:

- Composición: `part-of`; restricciones de tipo y aciclicidad declaradas por perfil.
- Refinamiento: `refines`; no sustituirlo por composición.
- Ejecución: `calls`, `publishes-to`, `subscribes-to`, `reads-from`, `writes-to` según necesidad; incorporar contrato, protocolo y escenario cuando corresponda.
- Asignación: `deployed-on`, `implemented-by`, `owned-by`; no tratarlas como herencia.
- Justificación: `decides`, `constrained-by`, `addresses`, `realizes-product-intent`.
- Evidencia: `verified-by`, `observed-in`, `supported-by`; registrar alcance, fecha/revisión y resultado.
- Evolución: `supersedes`, `replaces`, `deprecates`, `introduced-by-change`.
- Presentación: `shown-in` o membresía en vista; mostrar no significa dependencia.
- Cita externa: `cites` como mención; no inferir cumplimiento ni dependencia técnica.

El núcleo no tiene por qué arrancar con todos estos predicados. Pilotar un pequeño vocabulario y permitir relaciones especializadas con definición explícita. Evitar `relates-to` salvo captura provisional señalada.

Las consultas de impacto deben producir rutas explicables y distinguir «mención documental», «consumo de contrato», «dependencia directa» e «impacto potencial por camino transitivo». No hay regla universal que convierta toda relación en propagación de impacto. Un escenario afectado puede exigir revisión, no probar que su respuesta ya falló.

La garantía automatizable es incremental: existencia de identidad, resolución, tipos y cardinalidades; coherencia entre vistas; cobertura de reglas explícitas; evidencia de pruebas. Quedan fuera de esas garantías la suficiencia del diseño, la verdad de toda afirmación y la aceptación del cliente.
