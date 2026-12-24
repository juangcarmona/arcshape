# Diseño de evaluación: valor metodológico para el SDLC con IA

Estado: diseño revisable del coordinador, sin ejecución. Complementa las cuatro rondas; no constituye un benchmark pasado, una aprobación de integración ni un plan de publicación. Consultas y contraejemplos deben revisarse antes de recoger resultados.

**Acotación tras ronda 4:** comenzar por evaluación y revisión de cambio, un caso histórico revisable, un contraejemplo reservado y una operación técnica inocua. Es un ensayo de mecanismo, no una muestra suficiente para ROI. Conservar las autoridades actuales; un corpus CALM nativo se estudia por separado. Fijar primero información y curación equivalentes, comparar prosa/relaciones con la misma búsqueda y después recuperación sobre la misma representación. El resto de este documento enumera dimensiones y extensiones posibles, no trabajo obligatorio para ese primer ensayo. Véase la [síntesis y sus correcciones](README.md).

## Qué decisión debería ayudar a tomar

La primera comparación pregunta si mantener un pequeño conjunto de relaciones explícitas entre intención y arquitectura mejora tareas concretas frente a documentación clara y herramientas existentes. La segunda, solo si hace falta, pregunta si un contrato interoperable común aporta algo adicional al puente local. La tercera pregunta si ampliar la definición aceptada resulta mejor que conectar fuentes autónomas.

Son preguntas diferentes. Un resultado favorable a recuperar contexto usando enlaces no selecciona automáticamente un perfil PDaC nuevo, una fusión de herramientas o una ontología universal. Una mejora de comprensión sin ahorro de tokens puede seguir siendo valiosa; un ahorro con más errores relevantes puede ser una regresión.

## Hipótesis y falsadores

| Hipótesis | Observación favorable posible | Qué la debilita o refuta para el alcance ensayado |
| --- | --- | --- |
| H1: distinguir obligación, decisión, supuesto y observación evita confusiones | Menos atribuciones erróneas de autoridad y menos cambios de promesas involuntarios | Mismas respuestas con prosa explícita; errores simplemente cambian de lugar |
| H2: relaciones declaradas mejoran recuperación e impacto | Recuperación de impactos relevantes y explicación revisable con menor esfuerzo total | Se omiten dependencias no regaladas al grafo, o búsqueda convencional obtiene resultado equivalente con menor mantenimiento |
| H3: contexto enfocado permite reducir consumo conservando calidad | Menor coste por tarea revisada, incluidos ampliaciones y reintentos | Un paquete corto oculta una excepción, aumenta revisión o desplaza el coste a preparar índices |
| H4: un contrato común mejora interoperabilidad | Dos consumidores reproducen resolución, límites y resultados sin acuerdos privados adicionales | El puente local o un mapping a estándares existentes resuelven lo mismo económicamente |
| H5: definición integral mejora coordinación entre responsables | Se detectan y resuelven conflictos conservando autonomía y responsabilidades | Acoplamiento de cambios, duplicación de aprobaciones o costes sin ventaja respecto de federación |

Un ensayo pequeño puede descartar un diseño o demostrar viabilidad acotada. No acredita ROI general ni seguridad de todas las omisiones.

## Tareas del SDLC seleccionables

| Trabajo | Resultado revisable esperado | Error que importa |
| --- | --- | --- |
| Aclarar una petición | Compromisos, alternativas, incertidumbres y preguntas justificadas | Interpretación técnica convertida en necesidad aceptada |
| Evaluar alternativas | Costes, calidad, supuestos y decisiones afectadas | Alternativa aparentemente barata que rompe una garantía |
| Planificar implementación | Contratos y dependencias que requieren revisión, con su fuente | Tarea omite consumidor o interfaz aunque los tests locales pasen |
| Implementar y verificar | Cambio coherente con compromisos y evidencia aplicable | Resultado de test antiguo presentado como cumplimiento actual |
| Revisar un cambio | Diferencia entre intención, diseño propuesto y código observado | Frescura o conectividad presentadas como corrección |
| Operar y aprender | Desviación observada y propuesta de reconsideración | Producción divergente sustituye silenciosamente la definición aceptada |

Elegir inicialmente pocas familias de tareas evita que un promedio esconda el fracaso de una actividad. Las exclusiones, como plataforma multiproducto, deben permanecer visibles.

## Condiciones comparables

1. **Control competente.** PDaC actual cuando exista, Markdown claro, índice, búsqueda textual y navegación habituales, citas actuales, CALM existente cuando aporte valor. Mismos permisos y fuentes que los demás brazos. No degradar el control mediante documentos deliberadamente caóticos.
2. **Curación sin nuevas relaciones procesables.** Las mismas aclaraciones y correspondencias humanas se presentan en prosa o tabla, con búsqueda competente. Aísla parte del valor editorial.
3. **Puente mínimo.** Las correspondencias anteriores se representan como vínculos explícitos procesables, con autoridad, revisión y límites definidos. Recuperación textual y por relaciones; conserva las fuentes originales.
4. **Contrato común candidato, si se concreta.** Mismo conocimiento y tareas, con capacidades y semánticas interoperables propuestas. No presentarlo como conformidad de PDaC vigente.

El registro de afirmaciones del experimento sirve para distribuir información equivalente entre condiciones. No será automáticamente una nueva fuente canónica del producto ni se entregará como respuesta esperada al agente evaluado.

Comparaciones adicionales pueden retirar relaciones tipadas, procedencia o selección enfocada de una en una. Esto ayuda a distinguir qué componente cambia el resultado. No hay que ejecutar todas las variantes para todos los casos si no responden a la decisión.

Una configuración OSLC operativa solo sería un control de herramienta si realmente está disponible y resulta comparable. Hasta entonces es un precedente de diseño e interoperabilidad que debe mapearse documentalmente, no un competidor supuestamente ensayado.

## Casos y fuentes

La muestra puede combinar cambios históricos, tareas actuales autorizadas y fallos sintéticos. Los sintéticos prueban mecanismos seleccionados; deben etiquetarse como tales y no contarse como resultados de clientes. Un diff histórico tampoco contiene necesariamente todos los impactos reales: necesita contraste con fuentes y responsables.

Casos discriminantes: trabajo sin conexión bajo una garantía de unicidad; cambio de consistencia sin cambio de firma; operación técnica sin efecto sobre compromisos; dependencia retirada del grafo; ADR parcialmente sustituido; término idéntico con distinto significado; repositorio inaccesible; evidencia inconclusa; plataforma con compromisos distintos por producto; proyecto pequeño que no necesita modelo arquitectónico completo.

Introducir distractores, cambios de posición, sinónimos y supuestos distribuidos entre documentos. Mantener casos reservados y sus criterios fuera de los contextos de trabajo. Evitar que quien autoriza los vínculos sea la única persona que determina las respuestas esperadas. Si solo hay revisión interna o por modelos, declarar ese alcance.

## Integridad de la evaluación

Fijar tareas, revisiones de fuentes, condiciones, modelos y configuración observable antes de ejecutar. Registrar los modelos realmente solicitados y las respuestas del proveedor; no atribuir independencia o determinismo que no se observe. Hacer sesiones nuevas y contrabalancear el orden. Distinguir familiaridad del mantenedor, contaminación por soluciones conocidas y aprendizajes entre intentos.

Las respuestas esperadas deben incluir alternativas válidas y desconocimientos legítimos. Una abstención puede ser correcta cuando falta una fuente, pero abstenerse siempre no resuelve tareas. Medir ambas cosas. Dar a todos los brazos la posibilidad de consultar más información y contabilizarla; imponer un único paquete cerrado puede sesgar la comparación.

Separar una evaluación de **entendimiento** de una de **ejecución**: comprender correctamente impactos no garantiza producir un cambio correcto, y pasar tests no garantiza haber entendido el compromiso. El revisor necesita criterios de ambas cuando corresponda.

No fijamos ahora un tamaño de muestra ni un margen numérico de equivalencia: requiere conocer variabilidad, gravedad y recursos. Deben acordarse antes de mirar resultados. El informe no debe convertir ausencia de diferencia estadísticamente detectable en equivalencia demostrada.

## Medición sin cambiar una variable por otra

Registrar por tarea: resultado y errores relevantes; impactos correctos, falsos y omitidos; atribución de autoridad; ambigüedades detectadas; correcciones; contexto consultado; fuentes inaccesibles; abstención y su utilidad.

Registrar consumo observado: tokens de entrada, salida y razonamiento solo cuando el proveedor los exponga; llamadas a herramientas, latencia, reintentos, caché y coste monetario real. No inferir tokens ocultos de una respuesta corta. El precio o la caché pueden cambiar el coste aunque el conteo sea igual. Usar ambos datos cuando existan.

Registrar esfuerzo humano: aclarar y preparar documentación, construir mappings, revisar respuestas, corregir errores y mantener vínculos al cambiar fuentes. Contar también resultados fallidos; dividir solo por éxitos puede ocultar un alto coste de intentos descartados. Conservar distribuciones por tipo de tarea y tamaño de proyecto.

La comparación económica puede expresarse como coste de preparación más uso, mantenimiento, revisión y retrabajo observados durante un periodo. Las estimaciones de consecuencias futuras deben marcarse como estimaciones. El punto de amortización depende del número y tipo de tareas; no existe una cifra universal deducible de los tokens ahorrados.

## Mantenimiento y reversibilidad

Después de preparar la primera fotografía, introducir cambios editoriales, semánticos, de ruta, de identidad retirada, de arquitectura y de versión de schema. El impacto debe considerar las relaciones del estado anterior y del propuesto cuando desaparece una dependencia. Observar qué hace un mantenedor distinto del autor inicial y qué señales de incertidumbre sobreviven.

Retirar el puente debe permitir seguir leyendo el producto, CALM y ADRs con sus herramientas originales. Documentar lo que se pierde al retirar el índice o las relaciones; que sean reconstruibles no significa que carezcan de coste. Un formato compartido tampoco debe exigir aceptar simultáneamente cambios de distintos propietarios.

## Salidas públicas posibles según el resultado

- Si gana el control, publicar buenas prácticas de documentación y los resultados negativos del experimento.
- Si ayuda un puente local, publicar el patrón, ejemplos y límites; mantener abierta su distribución entre herramientas.
- Si distintas implementaciones necesitan el mismo contrato, proponer la evolución metodológica y sus pruebas de compatibilidad.
- Si una definición integral aporta ventaja adicional, justificar su alcance y migración con esa evidencia.

El primer entregable compartible es un método de evaluación con fuentes, ejemplos, contraejemplos y resultados reproducibles. La promesa de ahorro y comprensión debe ajustarse a lo realmente observado.
