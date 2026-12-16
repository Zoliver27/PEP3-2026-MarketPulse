# Validación estadística de MARKET PULSE

**Estado:** informe de revisión del código y protocolo de validación; no constituye certificación de precisión predictiva.  
**Código revisado:** rama `main`, versión declarada 1.0.2.

## 1. Datos y procedencia

| Conjunto | Fuente | Variables | Frecuencia | Uso |
|---|---|---|---|---|
| Criptomonedas | Binance Spot REST/WebSocket | OHLCV, ticker, variación y volumen | Ticker/stream y velas 1h o 1d | Gráficos, rendimientos, indicadores y probabilidades |
| Divisas | Frankfurter API v2 | Fecha, moneda base, moneda cotizada, tasa | Referencia diaria | Histórico y análisis de horizonte de siete observaciones |

El repositorio no incluye un conjunto histórico propio reproducible ni conserva el histórico descargado después de reiniciar. Los proveedores pueden actualizar sus datos; por eso una ejecución posterior no necesariamente reproduce el mismo resultado.

## 2. Qué está implementado y probado

El archivo `tests/analytics/probability.test.ts` contiene tres pruebas automatizadas:

1. La estimación queda indisponible cuando no se alcanza el mínimo de observaciones.
2. Las probabilidades son finitas y suman uno con una serie sintética.
3. El backtesting devuelve métricas cuando hay suficientes predicciones sintéticas.

La documentación registra una ejecución de GitHub Actions que completó instalación, pruebas, chequeo de tipos y compilación: [Run #44948013705](https://github.com/Zoliver27/PEP3-2026-MarketPulse/actions/runs/44948013705). Esa ejecución corresponde al commit indicado en la documentación histórica, no debe interpretarse como prueba automática de cada cambio posterior.

**Importante:** las pruebas usan series sintéticas generadas dentro del test. Verifican propiedades del código, no la exactitud de las estimaciones con datos reales de mercado.

## 3. Resultados que pueden afirmarse hoy

- La implementación aplica rendimientos simples, clasificación en tres clases, umbral neutral y suavizado de Laplace.
- Las probabilidades se normalizan y la prueba automatizada comprueba que suman uno.
- El motor de intervalos utiliza la aproximación de Wilson con z=1.96.
- El backtest separa temporalmente entrenamiento y evaluación, y evita utilizar observaciones posteriores para construir cada entrenamiento.
- El código devuelve accuracy, precision, recall, matriz de confusión y Brier Score cuando dispone de suficientes predicciones.

No se publican aquí valores de accuracy, Brier, precision o recall de activos reales porque el repositorio revisado no contiene un informe reproducible de esas ejecuciones. No se deben inventar porcentajes ni afirmar que el modelo supera al azar.

## 4. Limitaciones estadísticas identificadas

1. **Dependencia serial:** los rendimientos de horizonte se solapan. Dos observaciones consecutivas pueden compartir la mayor parte de sus precios; por tanto, no son independientes.
2. **Wilson:** la interpretación nominal del 95% depende de supuestos que el solapamiento puede vulnerar.
3. **Muestra mínima:** 30 observaciones es un umbral operativo, no evidencia de suficiencia para todos los activos o regímenes.
4. **FX:** siete pasos diarios son siete observaciones disponibles, normalmente días de publicación, no necesariamente siete días calendario.
5. **Datos faltantes:** el motor filtra cierres no válidos antes de calcular rendimientos. Si hubiera huecos temporales, el filtrado puede comprimir el índice y cambiar el intervalo real entre precios; se debe controlar la continuidad temporal.
6. **Volatilidad FX:** el código anualiza con 365 períodos diarios; para series de días hábiles debe revisarse si corresponde usar 252 y documentar la convención.
7. **Indicadores:** RSI usa promedios simples y EMA se inicializa con el primer dato; no deben describirse como implementaciones exactas de todas las convenciones técnicas clásicas.
8. **Backtest:** no incorpora costes de transacción, spread, slippage, liquidez ni ejecución y no es un backtest de rentabilidad.
9. **Sin benchmark:** falta comparar el modelo con una referencia sencilla, por ejemplo frecuencia histórica global o clase mayoritaria, en exactamente las mismas fechas.
10. **Sin calibración demostrada:** el Brier aislado no demuestra calibración; debe compararse con el benchmark y analizarse por períodos y clases.

## 5. Protocolo recomendado para completar la validación empírica

Para cada activo y horizonte:

1. Descargar y conservar un snapshot de datos con fecha, fuente, símbolo/par, intervalo y zona horaria.
2. Verificar orden cronológico, duplicados, valores faltantes, precios no positivos y huecos de tiempo.
3. Publicar cantidad de velas, cantidad de rendimientos válidos y período cubierto.
4. Ejecutar el backtest walk-forward con los mismos parámetros que el producto.
5. Ejecutar un benchmark de referencia sobre las mismas fechas y etiquetas.
6. Reportar accuracy, Brier, precision, recall, matriz de confusión y distribución de clases para ambos.
7. Comparar Brier del modelo con el benchmark; reportar diferencia y no afirmar mejora si el resultado no la respalda.
8. Repetir en más de un activo y período, sin elegir solo los resultados favorables.
9. Registrar errores, respuestas no disponibles y limitaciones del proveedor.

### Tabla para completar con resultados reales

| Activo/par | Horizonte | Período | n entrenamiento/evaluación | Accuracy | Brier | Brier benchmark | Observaciones |
|---|---|---|---:|---:|---:|---:|---|
| BTC/USDT | 1h | Pendiente | Pendiente | Pendiente | Pendiente | Pendiente | Ejecutar y registrar |
| ETH/USDT | 24h | Pendiente | Pendiente | Pendiente | Pendiente | Pendiente | Ejecutar y registrar |
| USD/BOB | 7 observaciones | Pendiente | Pendiente | Pendiente | Pendiente | Pendiente | Considerar días de publicación |

No completar celdas con estimaciones inventadas. Adjuntar la salida real y el snapshot de datos que produjo cada resultado.

## 6. Supuestos y pertinencia

El método estima proporciones históricas de clases definidas por un umbral neutral dependiente de la dispersión observada. Es pertinente como herramienta educativa de descripción y comparación de frecuencias. No modela causalidad, no incorpora variables macroeconómicas y no garantiza que la distribución histórica permanezca estable.

## 7. Conclusión

MarketPulse implementa un estimador empírico y un procedimiento de evaluación temporal. La evidencia automatizada actual respalda propiedades básicas del software con datos sintéticos. Para sostener conclusiones sobre desempeño en mercados reales todavía se necesitan snapshots reproducibles, resultados reales de walk-forward y comparación con un benchmark. Hasta entonces, las probabilidades deben presentarse como frecuencias históricas estimadas, no como predicciones garantizadas.
