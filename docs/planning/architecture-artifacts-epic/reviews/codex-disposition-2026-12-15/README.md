# Contraste y propuesta de refinamiento tras la revisión de Claude

Estado: propuesta local de refinamiento; no modifica la épica publicada, sus quince hijas ni el producto aceptado. La revisión R2 publicada sigue siendo la referencia histórica. Este expediente propone sus correcciones; no acredita implementación, rendimiento ni aprobación.

Comprobé mediante lecturas independientes de GitHub que las dieciséis issues tienen un único comentario, que contiene la segunda pasada y coincide exactamente con su fichero local. Sus cuerpos coinciden con los espejos R2 al retirar el título Markdown local. Las quince relaciones padre-hija siguen presentes. Véase [lectura de publicación](../claude-second-pass-2026-12-15/publication-readback.json).

La segunda pasada permite avanzar al refinamiento. Sus 58 observaciones no deben convertirse automáticamente en 58 requisitos: hay defectos de planificación, precisiones, riesgos de implementación ya sujetos a aceptación y alternativas a decisiones deliberadas.

## Qué propongo corregir primero

1. Hacer visibles la aplicabilidad desconocida y la documentación heredada sin clasificar. Reconocer una limitación no convierte una revisión incompleta en completa.
2. Vincular reemplazos y retiradas propuestos a su contenido de partida. Un análisis contra una base obsoleta no puede presentarse como limpio.
3. Asignar a una porción temprana de #142 el generador determinista de rendimiento, sin exigir que #142 termine antes que sus consumidores.
4. Definir la matriz de navegadores y separar cierre de implementación, cualificación automática y estudio humano.
5. Hacer reproducible el criterio de selección de templates de #131.

## Qué he cambiado respecto a las recomendaciones de Claude

- La herencia de interfaces requiere una declaración de implementación/delegación; pertenecer a un bloque no concede automáticamente todas sus interfaces.
- `arc42-section` sigue siendo obligatorio en el contrato R2 de artefactos tipados. Se añade la comprobación de correspondencia con la carpeta; no se vuelve opcional por una corrección editorial.
- El camino de consultas debe evitar dependencias de publicación. Un compilador puede necesitar el parser Markdown que interpreta citas; no se prohíbe un paquete por su nombre sin examinar la operación.
- `stat`/ctime es una posible optimización con límites de plataforma, no una prueba universal de igualdad de contenido.
- `git status` limpio no demuestra ausencia de escrituras: omite archivos ignorados. Los ensayos de solo lectura compararán inventarios y bytes, incluidos esos archivos.
- Una firma íntegra que queda obsoleta por cambios de marcadores sigue obsoleta. Una etiqueta explicativa no la convierte en vigente.

## Cómo continuar

- [Decisiones y recomendaciones](decisions.md): resolución propuesta de C0–C19. Las elecciones de experiencia y publicación siguen siendo propuestas.
- [Enmiendas por issue](amendments.md): texto en inglés para los dieciséis cuerpos, con criterios observables y dueños.
- [Disposición de los 58 RV](findings.json): mantiene sus identificadores y separa el dictamen de Claude de este contraste.
- [Trazabilidad del Product Change](product-ownership.md): dueño propuesto para cada una de sus treinta operaciones.
- [DoR y porciones de entrada](readiness.md): puntos que deben reabrirse y orden propuesto sin ciclos.
- [Evidencia y límites](evidence.md): fuentes inspeccionadas y comprobaciones efectivamente realizadas.

Primero se resuelven las elecciones de producto, después se incorporan conjuntamente las enmiendas a la épica, las hijas y el borrador Product Change. La DoR debe reabrir los puntos afectados: R4 necesita productor y contrato explícitos para los datasets; R6 necesita criterios reproducibles; R9/R10 continúan pendientes. R4 no exige que el generador ya esté implementado: la disponibilidad del input para una tarea se comprueba en R10. Ningún check de aceptación de funcionalidad se marca realizado.
