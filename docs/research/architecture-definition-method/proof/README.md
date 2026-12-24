# Prueba conceptual acotada

Experimento de investigación con entradas sintéticas y Node.js, sin dependencias externas. No instala ni implementa comandos de ArcShape/ProductShape. No incorpora un parser Markdown/YAML ni resuelve citas reales del repositorio. Sus resultados prueban propiedades del experimento, no la utilidad del método en proyectos.

## Reproducir

Desde este directorio:

```bash
node --test kernel.test.mjs
node example.mjs
```

Se conservan [salida del ejemplo](results.json) y [salida de pruebas](test-output.txt). La versión de Node utilizada figura en [environment.txt](environment.txt). No se escriben fuera del directorio al generar esas salidas.

## Qué pone a prueba

- Digest de texto completo con normalización de finales de línea, conservando diferencias de BOM y de contenido.
- Identidad de modelo e ID local separada de la ruta.
- Cita vigente, obsoleta, identidad ausente, identidad retirada y fuente inaccesible como resultados diferentes.
- Unicidad, extremos de relaciones, composición acíclica y ciclos legítimos de interacción a través de contratos.
- Candidatos directos de revisión sobre la unión de aristas anteriores y propuestas, incluyendo aristas eliminadas.
- Regeneración de vistas separada de dependencia semántica y ausencia de propagación transitiva automática.
- Justificaciones fijadas a contenido y política; cobertura de consumidores que no se deduce de cero citas encontradas.
- Determinismo de la salida ante orden diferente de entrada.

Los datos se construyen como texto JSON sintético, con relaciones y definición dentro de ese texto. El digest se aplica a los bytes textuales completos de cada registro; la función de hash no canonicaliza JSON ni YAML. Mover `path`, que es el localizador fuera del contenido, no modifica el registro.

La fábrica de fixtures mantiene sincronizados el texto fuente y los campos estructurados del ejemplo. El kernel presupone esa coherencia: no implementa un parser que la garantice frente a entradas arbitrarias. Los casos no validan por tanto un formato real de autoría.

## Alcance del resultado

El ejemplo cambia un contrato sintético inspirado en la integración real ArcShape/ProductShape. Obtiene cuatro candidatos directos —proveedor, consumidor, regla y verificación— y una representación por refrescar. La cita anterior queda obsoleta. Dos documentos esperados sin clasificar producen cobertura incompleta.

El experimento puede detectar errores en estas reglas pequeñas. No permite estimar precisión o recuperación en arquitecturas reales, coste de mantenimiento, conformidad de implementación, legitimidad de una aprobación ni calidad global del diseño. Tampoco implementa clasificación por facetas, recuperación histórica, límites de recorrido, ledger de aprobación, carrier lateral o población completa de documentos del repositorio.

Las pruebas son contraejemplos de consecuencias metodológicas relevantes. No se han añadido tests a los paquetes productivos ni se han ejecutado sus suites como si este dossier los modificara.
