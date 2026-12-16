# Plan de cumplimiento de la rúbrica — Data-Driven Solution Delivery

**Repositorio:** [Zoliver27/PEP3-2026-MarketPulse](https://github.com/Zoliver27/PEP3-2026-MarketPulse)  
**Rama de trabajo:** `docs/entrega-rubrica-data-driven`  
**Base inspeccionada:** `main`, versión 1.0.2.

| N.º | Entregable | Evidencia existente | Trabajo pendiente / criterio de cierre |
|---|---|---|---|
| 01 | Solución tecnológica | Frontend, backend, proveedores, análisis e indicadores | Ejecutar pruebas funcionales de la versión final; comprobar comparador y despliegue si se exige acceso público. |
| 02 | GitHub | README, estructura, datos de referencia, CI y capturas | Revisar secretos, sincronizar la versión final y crear una etiqueta coherente con la versión real. `main` declara 1.0.2; no etiquetar el mismo código como 1.0.0 sin una decisión explícita de versionado. |
| 03 | Manual de usuario | `docs/manuales/manual_usuario.md` | Verificar pasos contra la interfaz final y actualizar capturas/versiones si cambia. |
| 04 | Manual técnico | Nuevo `docs/manuales/manual_tecnico.md` | Revisar el contenido con el commit final y configuración real de despliegue. |
| 05 | Validación estadística | Tres pruebas automatizadas sintéticas y CI histórica | Ejecutar walk-forward con snapshots reales, guardar datos, resultados y comparar contra benchmark. |
| 06 | Video comercial | Nuevo guion en `docs/presentaciones/guion-video-comercial.md` | Grabar 3–5 minutos con aplicación real y funcionalidades verificadas. |
| 07 | Defensa | Nueva guía en `docs/presentaciones/guion-defensa-tecnico-estadistica.md` | Ensayar cálculos manuales y preguntas; adjuntar resultados empíricos reales cuando se obtengan. |
| 08 | Aportes individuales | Registro de commits, Issues #3, #4 y #5 y fichas individuales | Alison, Camila y Oliver deben completar revisiones y enlazar commits propios de tareas reales. |

## Hallazgos que deben permanecer transparentes

- En `main` no hay base de datos persistente ni autenticación.
- La caché de mercado es temporal y se pierde al reiniciar.
- El despliegue público no está configurado.
- La rama de autenticación SQL Server está separada y no equivale a una integración en `main`.
- La validación estadística existente comprueba propiedades con datos sintéticos; no demuestra precisión sobre datos reales.
- Las ramas `feature/alertas-comparador-sqlserver`, `feature/login-sqlserver-windows` y `feature/marketpulse-alertas-comparador` apuntan al mismo commit de autenticación SQL Server al momento de esta revisión; no hay que asumir que contienen cambios distintos de alertas o comparador.

## Versionado

El manifiesto raíz y el backend/frontend declaran versión 1.0.2. El repositorio no devuelve releases publicados. Antes de etiquetar, acordar si la entrega será la versión actual 1.0.2 o si se realizará una nueva versión. No reducir la versión a 1.0.0 sin justificar el cambio y actualizar todos los manifiestos y textos de versión.

## Evidencias individuales

- Oliver: [Issue #5](https://github.com/Zoliver27/PEP3-2026-MarketPulse/issues/5) y [ficha individual](revisiones/oliver-zunagua.md).
- Camila: [Issue #4](https://github.com/Zoliver27/PEP3-2026-MarketPulse/issues/4) y [ficha individual](revisiones/camila-andia.md).
- Alison: [Issue #3](https://github.com/Zoliver27/PEP3-2026-MarketPulse/issues/3) y [ficha individual](revisiones/alison-bejarano.md).

Un Issue asignado o una ficha prellenada no prueba por sí solo una contribución. Cada integrante debe realizar su revisión y publicar sus propios cambios desde su cuenta.
