# Guía de defensa técnico-estadística — MARKET PULSE

## 1. Problema y propuesta de valor

Los precios de criptomonedas y divisas cambian continuamente y consultar distintas fuentes dificulta comparar su comportamiento. MarketPulse centraliza cotizaciones, históricos, gráficos e indicadores, y presenta frecuencias históricas de subida, bajada y estabilidad para apoyar el análisis. No recomienda comprar ni vender y no garantiza rendimientos.

## 2. Origen y tratamiento de los datos

- Binance Spot: OHLCV y tickers de criptomonedas; REST para consultas y WebSocket para actualizaciones.
- Frankfurter v2: tipos de cambio de referencia diaria.
- El backend valida respuestas, transforma los datos a un contrato común y descarta velas de Binance que todavía están formándose.
- La caché de cotizaciones es temporal y en memoria. No hay histórico de precios persistente en `main`.

Diferencia clave: Binance entrega datos de mercado cripto; Frankfurter entrega tasas de referencia diarias. No deben presentarse como fuentes equivalentes en frecuencia o posibilidad de ejecución.

## 3. Explicación del modelo probabilístico

### Paso 1: rendimiento

`r = (precio_futuro / precio_inicial) - 1`

Ejemplo ilustrativo: si un activo pasa de 100 a 102, entonces `r = 102/100 - 1 = 0.02 = 2%`. Este ejemplo explica la fórmula; no es un resultado descargado de un activo real.

### Paso 2: umbral neutral

`epsilon = max(0.0005, 0.1 * s)`

La desviación estándar muestral (s) mide cuánto se dispersan los rendimientos respecto a su media. El piso 0.0005 evita clasificar variaciones muy pequeñas como movimientos relevantes.

### Paso 3: clasificación

- (r > epsilon): subida.
- (r < -epsilon): bajada.
- En medio: estabilidad.

### Paso 4: probabilidad empírica suavizada

`P(clase) = (n_clase + 1) / (n + 3)`

Si, solo como ejemplo didáctico, hay 50 observaciones: 25 subidas, 15 bajadas y 10 estables, las probabilidades suavizadas serían 26/53, 16/53 y 11/53. Suman uno. No son datos reales del mercado.

El suavizado evita probabilidades exactamente cero cuando una clase no aparece en una muestra finita.

## 4. Intervalos y su interpretación

Wilson con z=1.96 aproxima un intervalo para una proporción. No significa que exista un 95% de probabilidad de que el precio futuro esté dentro del intervalo. Es incertidumbre sobre la proporción estimada. El solapamiento de rendimientos induce dependencia y limita la interpretación clásica del nivel nominal.

## 5. Indicadores

Explicar qué describe cada uno, sin confundirlos con el motor de probabilidad:
- SMA/EMA: tendencia y suavización de precios.
- RSI: relación entre movimientos positivos y negativos recientes.
- MACD: diferencia entre dos medias exponenciales y su señal.
- Bollinger: posición del precio respecto a una media y dispersión.
- Volatilidad: dispersión de rendimientos, no dirección.

En la implementación, RSI usa promedios simples de ganancias/pérdidas y EMA se inicializa con el primer cierre. Ser transparente con estas decisiones.

## 6. Cómo se valida

El backtesting walk-forward simula el orden temporal: entrena con datos anteriores y evalúa un resultado posterior. Métricas:
- Accuracy: porcentaje de etiquetas correctas.
- Precision: de las veces que se predijo una clase, cuántas fueron correctas.
- Recall: de los casos reales de una clase, cuántos se detectaron.
- Matriz de confusión: dónde se confunden las clases.
- Brier: error cuadrático de probabilidades; menor es mejor.

La prueba automatizada actual usa series sintéticas y comprueba requisitos del código. No prueba la precisión del mercado. Para demostrar utilidad se debe comparar Brier y otras métricas con un benchmark sobre las mismas fechas.

## 7. Preguntas que puede hacer el docente

**¿Por qué usan probabilidad empírica?**  
Porque el sistema cuenta la frecuencia histórica de cada resultado definido y la transforma en proporciones. Es un método interpretable y coherente con el objetivo académico; no implica causalidad.

**¿Por qué suavizado de Laplace?**  
Para evitar probabilidades exactamente cero en muestras finitas y distribuir una pseudo-observación a cada clase.

**¿Por qué 30 observaciones?**  
Es el mínimo operativo establecido en el código para evitar mostrar resultados con una muestra extremadamente pequeña. No garantiza precisión ni independencia.

**¿Qué significa un intervalo Wilson del 95%?**  
Es un intervalo aproximado para una proporción bajo ciertos supuestos. Debido a los rendimientos solapados, no podemos asegurar cobertura real del 95%.

**¿El modelo predice con certeza que subirá?**  
No. Expresa frecuencias históricas estimadas bajo una clasificación concreta; el comportamiento futuro puede cambiar.

**¿Qué demuestra el backtesting?**  
Evalúa cronológicamente las predicciones con datos posteriores no usados para entrenar cada paso. No demuestra rentabilidad y debe compararse con un benchmark.

**¿Por qué FX no es tiempo real?**  
Frankfurter ofrece tasas de referencia diarias, no cotizaciones ejecutables intradía.

**¿Qué limitaciones tiene?**  
Dependencia temporal, cambios de régimen, cobertura de proveedores, falta de histórico persistente, ausencia de costes de trading y validación empírica aún incompleta.

## 8. Demostración sugerida

1. Abrir el dashboard y mostrar la fuente y fecha de los datos.
2. Elegir BTC y explicar el horizonte 24h.
3. Mostrar tamaño de muestra, tres probabilidades y umbral neutral.
4. Explicar un cálculo manual de rendimiento y su clasificación.
5. Mostrar indicadores y aclarar que son descriptivos.
6. Ejecutar backtesting y explicar métricas, si hay muestra suficiente.
7. Mostrar divisas y aclarar la frecuencia diaria de Frankfurter.
8. Finalizar con limitaciones y decisiones responsables.

## 9. Regla para la defensa

No afirmar que el modelo es preciso, rentable, predictivo o superior sin resultados reales y comparación reproducible. Distinguir siempre entre lo que implementa el código, lo que demuestran las pruebas y lo que aún falta validar.
