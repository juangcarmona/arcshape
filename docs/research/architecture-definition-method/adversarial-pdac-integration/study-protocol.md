# Protocolo de exploración adversarial: PDaC, ArcShape y CALM

Fecha: 2026-12-14. Investigación solicitada por el mantenedor, sin autorización inferida para modificar la metodología normativa, modelos de producto, implementación, publicación o despliegue. Los únicos archivos nuevos son este dossier de investigación y sus informes.

## Pregunta

¿Conviene incorporar conocimiento de definición y evaluación arquitectónica, aprendido en ArcShape y apoyado por CALM, a la metodología PDaC y después a ProductShape? ¿Qué parte merece combinarse, cuál debe seguir siendo un perfil/adaptador o consumidor externo, y qué información necesita una única autoridad?

La hipótesis del usuario se trata como una posibilidad que debe sobrevivir crítica. Las anteriores propuestas de este dossier son antecedentes revisables, no decisiones aceptadas. El orden de decisión se mantiene explícito: metodología y contratos primero; implementación y distribución de capacidades después.

## Cuatro rondas secuenciales

| Ronda | Modelo solicitado | Función | Entrada principal | Salida |
| --- | --- | --- | --- | --- |
| 1 | `gpt-6.1-terra`, high | Investigar orígenes, alcance actual y antecedentes | pdac.dev, especificación canónica, ArcShape/CALM y anteriores hallazgos | `round-1-research.md` |
| 2 | `gpt-6-astra`, high | Evaluar el encaje y cuestionar premisas | Fuentes + ronda 1 + este protocolo | `round-2-evaluation.md` |
| 3 | `gpt-6.1-sol`, high | Proponer alternativas acotadas | Fuentes + hallazgos y objeciones de rondas 1–2 | `round-3-proposal.md` |
| 4 | `gpt-6-sol`, high | Intentar refutar la propuesta y conservar desacuerdos | Fuentes + propuesta de ronda 3 y rondas previas | `round-4-challenge.md` |

Se registran los identificadores de modelo solicitados a la herramienta, no una auditoría de sus pesos o infraestructura. Las rondas conocen resultados anteriores; no son una evaluación ciega ni una muestra independiente. Diversidad de modelos no equivale a validación por expertos humanos ni a evidencia de adopción.

El agente coordinador contrasta fuentes, mantiene el registro de decisiones y sintetiza los resultados. No modifica silenciosamente informes firmados por una ronda para hacerlos concordar. Las correcciones del coordinador se distinguen en la síntesis.

## Fuentes y precedencia

1. La especificación normativa fijada prevalece sobre explicaciones, diagramas, hipótesis editoriales e implementación.
2. El manifiesto y el artículo de procedencia explican objetivos y posibilidades metodológicas; no conceden por sí solos conformidad a un perfil nuevo.
3. ProductShape implementa un contrato declarado; sus módulos internos no definen automáticamente la metodología ni son necesariamente API pública.
4. CALM debe inspeccionarse por versión de schema, herramienta y Standard, no por una mezcla de ejemplos de versiones diferentes.
5. Las conclusiones negativas de la investigación formal anterior se consideran evidencia sobre aquel experimento. No se universalizan como prohibición de nuevas hipótesis y no se descartan por resultar inconvenientes.

Referencias actuales observadas: spec main `b01aca1b511fdc70468bd1badf449cc81f32543b`; sitio fuente main `657954d35ec3dba6c394255a757a9266079861d9`; ProductShape main `73206cd3f530ead361e73221e17f50f5126f1cce`; ArcShape base del worktree `00937e2b7a1417c7c0140da48358bc6c1da50aa6`; CALM schema v1.4 `100187620ff1c874d865f75b5a0422b70ddf69a4`. Las páginas publicadas de pdac.dev se consultan directamente; el commit del sitio identifica su fuente remota observada, no prueba por sí mismo el commit desplegado.

## Alternativas de comparación

- **A0 — Control:** PDaC vigente, arquitectura como conocimiento externo/consumidor, citas actuales y manifiestos externos donde hagan falta. Sin extensión normativa.
- **A1 — Puente:** integración explícita entre PDaC y fuentes arquitectónicas, reutilización acotada de infraestructura, sin ampliar aún el vocabulario normativo. No puede atribuir a los nuevos objetivos de cita conformidad que el contrato vigente no ofrece.
- **A2 — Perfil arquitectónico opcional:** propuesta de evolución metodológica con un contrato de perfil, negociación de capacidades y relaciones entre producto y arquitectura. CALM se reutiliza donde encaja. ProductShape implementaría únicamente lo aceptado después; ArcShape podría aportar metodología/vistas/adaptación.
- **A3 — Definición integral:** ampliar el modelo canónico para abarcar intención y compromisos arquitectónicos, con distintos tipos/perspectivas y una política de cambio coherente. Debe justificar costes y preservar distinciones entre intención, decisión, observación y evidencia.

Estas alternativas no determinan por sí solas fusión de repositorios, marca, base de datos, interfaz o fuente CALM canónica. Esas decisiones se evalúan por separado. Un resultado válido es conservar A0 o A1 si A2/A3 no demuestran ventaja.

## Casos que deben intentar romper las propuestas

| Caso | Pregunta adversarial |
| --- | --- |
| C1. Trabajo sin conexión | ¿Puede una necesidad de producto poner en cuestión una decisión centralizada y producir alternativas con costes, sin convertir un hallazgo técnico en aprobación de producto? |
| C2. Cambio técnico con efecto en promesas | ¿Se detecta que cambiar consistencia o topología puede exigir reconsiderar una garantía aunque la firma API no cambie? |
| C3. Identidad compartida | ¿Actor, término o regla mantienen una sola definición al representarse en PDaC, CALM y arc42? |
| C4. Renombrado y reparentado | ¿La identidad y las citas sobreviven a movimientos sin depender de un nombre jerárquico mutable? |
| C5. Plataforma y varios productos | ¿Se declara qué puede hacerse hoy y qué queda fuera de una definición/repo/pointer actual? ¿Se conserva autoridad entre propietarios? |
| C6. ADR sustituido y contrato estable | ¿Se diferencia revisión de historia, contrato vigente y mención operativa sin invalidar todo indiscriminadamente? |
| C7. Evidencia ausente o inconclusa | ¿Puede una cita vigente coexistir con implementación divergente, cobertura parcial o resultado no evaluable? |
| C8. Versión y evolución | ¿Un consumidor antiguo detecta explícitamente un perfil desconocido? ¿Los mappings CALM preservan significado y declaran pérdidas? |
| C9. Trabajo de gobierno | ¿Cada refactor menor exige cambios semánticos adicionales sin valor? ¿Se mide el mantenimiento impuesto? |

## Criterios de evaluación previos a las propuestas

Comparar poder de explicación y de revisión, duplicación de afirmaciones editables, autoridad por dato, mantenimiento, compatibilidad de adoptores, trazabilidad entre niveles, recuperación de incertidumbre, complejidad de adopción y reversibilidad de la integración.

La evaluación distingue evidencia documental, compatibilidad deducida de contratos, experimento ejecutado y beneficio empírico no medido. No se inventan puntuaciones, aprobaciones, ensayos, muestras, recibos o conclusiones de clientes. Los casos conceptuales no se convierten en pilotos ejecutados.

Las afirmaciones de beneficio deben incluir comparación con A0/A1 y condición que las refutaría. Probar que una extensión se puede codificar no prueba que merezca ser estándar. La revisión de cuatro modelos puede acotar riesgos e hipótesis; no sustituye un ensayo de adopción.


## Dimensión añadida por el mantenedor: SDLC con IA

El valor buscado incluye reducir malos entendidos y trabajo repetido al colaborar con IA durante el SDLC. El ahorro de tokens es una variable de coste, subordinada a la calidad del resultado y a la detección de dependencias relevantes. No se presupone que una ontología mayor o más formal mejore la comprensión.

Cada ronda posterior debe evaluar: (1) qué distinciones semánticas evitan confundir intención, obligación, decisión, supuesto y observación; (2) qué contexto necesita una tarea concreta, con qué procedencia y límites de cobertura; (3) cómo las relaciones permiten recuperar impactos en ambos sentidos y cuándo deben ampliar el contexto o abstenerse; (4) qué esfuerzo cuesta mantener esa información; (5) qué evidencia demostraría una mejora frente a Markdown bien escrito, búsqueda convencional, citas PDaC actuales y CALM existente.

Se distinguen tokens de entrada, salida, razonamiento expuesto por el proveedor cuando exista, llamadas a herramientas, latencia, reintentos, revisión humana y coste de mantener el modelo. Un resumen corto puede omitir una condición decisiva. Cero fallos de formato, una cita fresca o un grafo conectado no prueban interpretación correcta ni cobertura completa. La comparación debe evaluar errores, omisiones, ambigüedades, abstenciones y mantenimiento, además del coste.

Casos adicionales: C10 contexto reducido omite un supuesto crítico; C11 afirmación ambigua se interpreta como obligación aceptada; C12 índice incompleto o información inaccesible produce falsa ausencia; C13 observación de ejecución contradice un diseño aceptado; C14 cambio de lenguaje de dominio o sinónimos crea falsa identidad; C15 un pequeño proyecto paga más mantenimiento del que recupera. Debe compararse una ontología mínima ampliable con una ontología global, sin imponer OWL/RDF, triples o inferencia formal antes de probar que hacen falta.
