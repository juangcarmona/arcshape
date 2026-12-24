# Ejemplo completo: la integración de citas de ArcShape

Este ejemplo usa una frontera real del código actual para explicar el método. Las fichas arquitectónicas, decisiones y cambios futuros que se presentan son **ilustraciones de investigación**; no se han incorporado a la arquitectura vigente ni aprobado como comportamiento nuevo.

## 1. Qué se observa realmente

En ArcShape main `00937e2b7a1417c7c0140da48358bc6c1da50aa6`:

- `FR-PRODUCT-DEFINITION-LINKS` exige conectar la arquitectura con la definición aprobada de producto mediante citas PDaC, conservando su autoridad. También contempla trabajar sin citas cuando no hay definición de producto.
- `packages/cli/src/bin/product-citations.mjs` localiza el modelo convencional, resuelve el CLI local e invoca `citations verify <target> --root <repository> --format json` mediante un subproceso Node.
- El adaptador interpreta el JSON y distingue ausencia de modelo, verificador no disponible y respuesta inválida. El estado agregado `verified` depende de salida 0; puede incluir advertencias de citas obsoletas.
- `packages/cli/src/bin/validate.mjs` combina el resultado con estructura y enlaces de arquitectura.
- `tests/product-citations.test.mjs` contiene casos para ausencia de modelo, cita vigente, obsoleta, no resuelta y CLI no instalado. Se han leído esos casos como evidencia de intención de prueba; no se presenta esa suite como ejecutada en este trabajo.

Fuentes inmutables: [requisito](https://github.com/juangcarmona/arcshape/blob/00937e2b7a1417c7c0140da48358bc6c1da50aa6/docs/product/model/requirements/functional/fr-product-definition-links.md), [adaptador](https://github.com/juangcarmona/arcshape/blob/00937e2b7a1417c7c0140da48358bc6c1da50aa6/packages/cli/src/bin/product-citations.mjs), [pruebas existentes](https://github.com/juangcarmona/arcshape/blob/00937e2b7a1417c7c0140da48358bc6c1da50aa6/tests/product-citations.test.mjs).

## 2. Qué merece definirse de manera independiente

| Identidad ilustrativa | Qué definiría | Situación epistemológica |
| --- | --- | --- |
| `ARC-ELEM-CITATION-ADAPTER` | Responsabilidad del adaptador, entradas, salida y fallos | Puede describirse como observación del código, con base y límites |
| `ARC-ELEM-PRODSHAPE-CLI` | Sistema/proveedor externo desde la perspectiva de ArcShape | Descripción local de una dependencia externa; no sustituye su fuente autorizada |
| `ARC-CONTRACT-PRODSHAPE-CLI` | Protocolo que el adaptador espera consumir: argumentos, JSON, salida y diagnósticos | Contrato de integración local observado/propuesto; no impone obligaciones nuevas al proveedor |
| `ARC-RULE-VERIFICATION-VISIBILITY` | Un verificador requerido pero no disponible no se presenta como verificación satisfactoria | Formulación propuesta de una regla apoyada por comportamiento observado |
| `ARC-VERIFY-CLI-FAILURES` | Comprobación de los fallos relevantes de esa integración | Definición propuesta que puede mapearse a pruebas existentes; resultados por ejecutar |
| `ARC-QS-VERIFIER-UNAVAILABLE` | Respuesta esperada cuando existe modelo y no hay CLI | Escenario candidato; autoridad y criterio explícitos antes de aceptarlo |
| `ADR-<nuevo>` | Razón de delegar la verificación en el CLI instalado frente a duplicar el motor | Pregunta de decisión, no un ADR aceptado recuperado por inferencia |
| `ARC-VIEW-INTEGRATION` | Vista del proceso, documentos y frontera con el verificador | Proyección y mapping, sin nueva entidad de ejecución |

La existencia de código no demuestra que sus autores aceptaran un ADR concreto. Se puede recuperar la decisión con el mantenedor; mientras tanto se registra como pregunta o propuesta. Tampoco una ficha de integración local autoriza a declarar un contrato público en nombre de ProductShape.

Para el primer corte basta elemento, contrato, regla y verificación; se puede añadir un ADR real si el mantenedor confirma la decisión. El escenario y la vista son extensiones del mismo ejemplo para explicar las demás familias, no requisitos del piloto mínimo.

## 3. Definición ilustrativa del escenario

**Pregunta:** ¿cómo responde ArcShape si hay un modelo de producto y la verificación solicitada no puede ejecutarse?

| Parte | Definición propuesta |
| --- | --- |
| Fuente | Mantenedor o automatización que solicita validar citas |
| Estímulo | `arcshape validate --citations` en un repositorio con modelo de producto |
| Entorno | No se puede resolver el CLI local ProductShape |
| Objeto | Adaptador de citas y resultado agregado de validación |
| Respuesta | Informar verificación no disponible con diagnóstico y resultado de validación fallido |
| Medida | El resultado no indica verificación satisfactoria; conserva diagnóstico y código de salida distinto de cero |

No se inventa una cota temporal para esta operación. Si se quisiera una, su origen y su aceptación serían decisiones adicionales. El caso sin modelo tiene otra respuesta y debe conservarse como escenario distinto.

Esta ficha no modifica el requisito de producto. Hace explícita una propiedad de la integración y cita la autoridad de producto cuando corresponda. Para generar una cita PDaC real se utilizaría el CLI instalado y el contenido del artefacto; no se ha rellenado un digest ficticio en el ejemplo.

## 4. Grafo explicativo

```mermaid
flowchart TD
    accTitle: Ejemplo propuesto de trazabilidad de la integración de citas
    FR[FR-PRODUCT-DEFINITION-LINKS]
    QS[Escenario de verificador no disponible]
    ADR[Decisión de delegar: pendiente de confirmar]
    RULE[Regla de visibilidad de verificación]
    CONTRACT[Contrato de integración CLI]
    ADAPTER[Adaptador ArcShape]
    PROVIDER[CLI ProductShape externo]
    VERIFY[Comprobación de fallos]
    RESULT[Resultado de ejecución concreta]
    VIEW[Vista de integración]
    QS -->|motivated-by| FR
    ADR -->|addresses| QS
    RULE -->|governs| CONTRACT
    ADAPTER -->|consumes| CONTRACT
    PROVIDER -->|provides| CONTRACT
    VERIFY -->|verifies| CONTRACT
    RESULT -->|resultado de| VERIFY
    VIEW -->|selects| ADAPTER
```

Este grafo no pretende estar extraído automáticamente del repositorio. La referencia de producto mantiene su identidad PDaC; los nodos arquitectónicos son hipotéticos. La dirección de una relación de consumo indica quién la declara; la revisión de cambios del contrato viaja hacia el consumidor.

## 5. Qué cita cada consumidor

Una propuesta de implementación cita el contrato y el adaptador que pretende modificar. Una guía de integración cita el contrato que explica. Una prueba puede llevar un ledger con referencia a la regla o contrato comprobado. El ADR cita la motivación y las partes a las que se aplica.

El ledger de arquitectura propuesto se llamaría, por ejemplo, `product-citations.test.mjs.arcshape-refs.yaml`. Su esquema es propio; no es un `.citations.yaml` PDaC. Las referencias de producto siguen sus carriers actuales. Esto permite coexistencia sin que ProductShape interprete el ledger nuevo como un contrato suyo.

Una vista puede seleccionar el adaptador y el contrato para mostrar la frontera. Ese enlace permite localizar dónde se representa un cambio. No convierte a la vista en consumidor técnico del protocolo ni obliga a modificar la estructura del sistema.

## 6. Cambio A: cambia el sobre JSON del verificador

Supongamos que una versión futura cambia de forma incompatible el informe JSON. Es un cambio hipotético, no una incidencia encontrada ni una propuesta aceptada para ProductShape.

La ficha local del contrato se modifica al preparar la integración con esa versión. La unión del modelo anterior y el propuesto produce candidatos:

| Candidato | Motivo de revisión | Dictamen todavía necesario |
| --- | --- | --- |
| Adaptador | Consume el contrato modificado | Qué parser, errores y compatibilidad deben cambiar |
| Proveedor externo | Provee el contrato descrito | Confirmar versión/fuente y si nuestra descripción refleja su garantía real; no ordenar cambios en su repositorio |
| Verificación | Comprueba ese contrato | Actualizar fixtures y escenarios pertinentes |
| Regla | Gobierna el contrato | Confirmar que la propiedad de fallo visible sigue realizándose |
| Guía/propuesta que lo cita | Digest de contenido distinto | Revisar el texto consumidor antes de actualizar la cita |
| Vista que lo selecciona | Proyección de definición modificada | Regenerar o revisar representación según su contenido |

El algoritmo no sabe que todos deban cambiar. Por ejemplo, la regla puede conservar el mismo enunciado y justificarse como no afectada tras revisar la nueva forma del resultado. Su justificación se fija a las dos revisiones de la causa y al contenido de la regla.

El [experimento](proof/README.md) reproduce esta forma de cambio con entradas sintéticas: cuatro candidatos directos, una representación por refrescar y una cita obsoleta. Conserva los resultados en [results.json](proof/results.json). No comprueba una migración real entre versiones del CLI.

## 7. Cambio B: se mueve el archivo del adaptador

El localizador cambia y la identidad se conserva. Si el registro completo mantiene contenido, sus citas permanecen vigentes. Los enlaces de evidencia a código pueden requerir actualización según su revisión/locator. Esto muestra por qué ruta, identidad y evidencia son dimensiones distintas.

El resultado no significa que todo refactoring sea editorial. Si la responsabilidad, las garantías o la composición cambian, se actualizan esos registros y se revisan las relaciones correspondientes.

## 8. Cambio C: se elimina una relación en la propuesta

Si una propuesta retira el consumo de un contrato, el motor debe seguir viendo que el adaptador lo consumía en la base anterior. Recorrer únicamente el grafo propuesto podría ocultar la comprobación que más interesa: si el consumidor dejó realmente de depender de él.

Por eso se usa la unión antes/después, indicando arista eliminada. La prueba conceptual incluye tanto eliminación de arista como retirada de objetivo y conserva a sus consumidores anteriores como candidatos. La conformidad con código requiere una verificación o revisión aparte; borrar metadatos no elimina una dependencia real.

## 9. Cambio D: se modifica una justificación del ADR

Si cambia el contenido completo del ADR, sus citas quedan obsoletas, aunque se juzgue editorial. No se deduce que haya cambiado el contrato CLI. La política inicial conserva preguntas directas de gobierno; el dictamen humano puede justificar ausencia de cambio semántico. Una política posterior podría usar facetas verificadas para reducir trabajo, después de medir el ruido.

Si la decisión se sustituye, una guía operativa y una retrospectiva tienen necesidades diferentes. El primer corte no implementa recuperación histórica: esa extensión necesita un snapshot o revisión inmutable recuperable, además del digest. No se habilita un uso `historical` fingiendo que el hash resuelve por sí solo esa revisión.

## 10. Cambio E: el código deja de hacer fallar la ausencia de CLI

Una cita al contrato puede continuar vigente porque nadie cambió el documento. La implementación puede haber divergido. Solo una comprobación pertinente o una revisión del código detectaría esa contradicción.

El informe debe poder mostrar simultáneamente: diseño aceptado, cita vigente, implementación observada divergente y resultado de verificación fallido. Cambiar automáticamente el documento para reflejar el código borraría la diferencia entre intención y realización y podría legitimar una regresión.

## 11. Preguntas que el método debería contestar en el piloto

1. ¿Dónde se define el acuerdo que consume el adaptador y de qué versión proviene?
2. ¿Qué documentos actuales se apoyan en esa definición y cuáles no han sido clasificados?
3. ¿Qué regla y escenario justifican que la ausencia del verificador no pase como éxito?
4. ¿Qué partes requieren revisar un cambio y por qué camino se han encontrado?
5. ¿Qué pruebas cubren esa propiedad, sobre qué revisión y con qué limitaciones?
6. ¿Qué sabemos del proveedor y qué estamos suponiendo desde nuestro repositorio?
7. ¿Qué conclusión sigue siendo desconocida aunque todas las citas encontradas estén vigentes?

Estas preguntas, medidas frente al trabajo actual, definen el valor del piloto. Dibujar más aristas no es por sí mismo un resultado de mejora.
