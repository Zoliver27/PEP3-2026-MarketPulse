# Validación estadística de MARKET PULSE

**Estado:** protocolo reproducible implementado; resultados empíricos pendientes de ejecutar desde un equipo con acceso a las APIs públicas. No se presentan métricas inventadas ni se afirma que el modelo haya demostrado capacidad predictiva.

## 1. Objetivo

Evaluar el comportamiento del estimador de probabilidades de Market Pulse con series históricas reales, respetando el orden temporal. La validación compara las probabilidades emitidas por el método con tres referencias: clasificador de clase mayoritaria, pronóstico uniforme y resultado observado.

La evaluación es retrospectiva y académica. No demuestra rentabilidad ni garantiza resultados futuros.

## 2. Fuentes y datos

| Caso | Fuente | Datos descargados | Horizonte evaluado |
|---|---|---|---|
| BTCUSDT | Binance Spot REST, endpoint de velas | Cierres de velas cerradas de 1 hora | 1 vela (1h) |
| ETHUSDT | Binance Spot REST, endpoint de velas | Cierres de velas cerradas de 1 hora | 24 velas (24h) |
| USD/BRL | Frankfurter API v2 | Tasas de referencia en días de publicación | 7 observaciones de publicación |

El script `scripts/validar_estadistica.py` descarga los datos directamente desde los proveedores, conserva los snapshots JSON y calcula un hash SHA-256 de cada archivo. Las tasas de Frankfurter son referencias diarias, no precios intradía ejecutables. En FX, el horizonte de siete pasos representa siete observaciones disponibles, no necesariamente siete días calendario.

## 3. Preparación y control de calidad

Antes de evaluar, el script:
1. Descarga velas históricas en lotes y excluye la vela horaria que todavía está abierta.
2. Elimina duplicados temporales, ordena las observaciones y conserva cierres válidos.
3. Comprueba que los precios sean finitos y positivos.
4. Comprueba que los timestamps estén ordenados y no duplicados.
5. Para criptomonedas, detiene la evaluación si detecta intervalos horarios inesperados; no comprime silenciosamente los huecos.
6. Guarda cada snapshot con fuente, símbolo, intervalo, fecha de descarga y SHA-256.

La descarga utiliza proveedores externos. Una caída de red o un límite de API debe tratarse como una ejecución fallida, no como un resultado estadístico.

## 4. Método evaluado

Se replica el cálculo de `src/Logica/analytics/probability.ts`:

- Rendimiento simple a horizonte (h): (r_{t,h}=P_{t+h}/P_t-1).
- Umbral neutral: (epsilon=\max(0.0005,0.1s)), donde (s) es la desviación estándar muestral de los rendimientos de entrenamiento.
- Clase subida si (r>\epsilon); bajada si (r<-\epsilon); estabilidad en otro caso.
- Suavizado de Laplace: (p_c=(n_c+1)/(n+3)), para las tres clases.
- Ventana histórica máxima de 500 cierres previos.
- Calentamiento: (\max(80,4h)) observaciones.
- Evaluación walk-forward: el modelo se vuelve a ajustar con datos anteriores y avanza un horizonte por predicción. No utiliza observaciones futuras para entrenar esa predicción.

En el test, la clase predicha es la de mayor probabilidad. Debido al suavizado uniforme, coincide con la clase más frecuente en el entrenamiento (salvo empates, resueltos por el orden fijo de clases del código).

## 5. Métricas y referencias

- **Accuracy:** proporción de clases correctamente identificadas.
- **Brier multicategoría:** promedio de la suma de los tres errores cuadrados entre las probabilidades estimadas y el vector one-hot de la clase observada. Menor es mejor.
- **Brier de mayoría:** Brier de una predicción one-hot de la clase más frecuente en el entrenamiento.
- **Brier uniforme:** Brier de asignar (1/3) a cada clase.
- **Precisión y recall por clase:** permiten ver errores específicos de subida, bajada y estabilidad.
- **Matriz de confusión:** filas = clase real; columnas = clase predicha.
- **Distribución observada e intervalo de Wilson nominal del 95%:** describen la frecuencia de las clases en el conjunto de evaluación. No son una garantía de cobertura bajo dependencia temporal.

El accuracy del modelo y el del clasificador de mayoría pueden coincidir por construcción: ambos eligen la clase modal del entrenamiento. Por eso no se debe interpretar esa igualdad como evidencia de mejora. El Brier permite comparar la calidad de las probabilidades frente a los pronósticos de referencia.

## 6. Cómo ejecutar la validación con datos reales

Requisitos: Python 3.10 o superior y conexión a Internet.

Desde la carpeta raíz del proyecto:

```bash
python scripts/validar_estadistica.py
```

El script crea o actualiza:

- `docs/validacion/datos/BTCUSDT_1h.json`
- `docs/validacion/datos/ETHUSDT_1h.json`
- `docs/validacion/datos/USD_BRL_frankfurter.json`
- `docs/validacion/resultados/informe_validacion.json`
- `docs/validacion/resultados/metricas_resumen.csv`

Conserva los snapshots junto al informe para que los resultados puedan auditarse. Cada ejecución descarga datos nuevos; por eso los resultados pueden cambiar con la fecha de evaluación y con correcciones del proveedor. El hash permite identificar el archivo exacto que produjo cada métrica.

Si la descarga falla, revisa conexión, disponibilidad del proveedor y límites de consulta, y vuelve a ejecutar. No reemplaces datos ausentes con estimaciones manuales.

## 7. Tabla de resultados

Esta tabla se mantiene pendiente hasta que el script se ejecute correctamente y se revisen los archivos JSON/CSV generados. No se completan celdas con valores aproximados.

| Caso | Observaciones | Predicciones de test | Accuracy | Brier MarketPulse | Brier mayoría | Brier uniforme |
|---|---:|---:|---:|---:|---:|---:|
| BTCUSDT · 1h | Pendiente de ejecución | Pendiente | Pendiente | Pendiente | Pendiente | Pendiente |
| ETHUSDT · 24h | Pendiente de ejecución | Pendiente | Pendiente | Pendiente | Pendiente | Pendiente |
| USD/BRL · 7 observaciones | Pendiente de ejecución | Pendiente | Pendiente | Pendiente | Pendiente | Pendiente |

**Importante:** el entorno de preparación de esta documentación no tuvo resolución de red hacia las APIs públicas. Por tanto, no fue posible descargar ni verificar snapshots reales aquí. La validación queda lista para ejecutarse en el equipo local con Internet; hasta entonces, las métricas de mercado deben seguir figurando como pendientes.

## 8. Pruebas automatizadas del software

`tests/analytics/probability.test.ts` incluye pruebas con datos sintéticos para:
1. informar indisponibilidad cuando no se alcanza la muestra mínima;
2. comprobar que las probabilidades son finitas y suman uno;
3. comprobar que el backtesting devuelve métricas cuando hay predicciones suficientes.

Estas pruebas verifican propiedades del código, no precisión predictiva en mercados reales. La ejecución histórica de CI registrada en `docs/manuales/pruebas.md` corresponde a un commit anterior; no demuestra por sí sola que cada versión posterior haya pasado todas las comprobaciones.

## 9. Limitaciones y amenazas a la validez

1. **Dependencia temporal:** los rendimientos de horizonte pueden solaparse y no son observaciones independientes. Los intervalos de Wilson son nominales y pueden resultar demasiado estrechos.
2. **Umbral variable:** el umbral neutral se estima con entrenamiento y puede cambiar entre periodos de volatilidad.
3. **Muestra mínima:** 30 rendimientos es un umbral de disponibilidad del producto, no una garantía de potencia estadística.
4. **Cambios de régimen:** las distribuciones pueden cambiar entre entrenamiento y evaluación.
5. **FX:** Frankfurter publica tasas de referencia y no cotizaciones ejecutables; los siete pasos son días de publicación.
6. **Huecos:** la evaluación cripto se detiene ante intervalos inesperados para no alterar silenciosamente la secuencia temporal.
7. **Benchmarks:** la clase mayoritaria es una referencia de clasificación; el pronóstico uniforme es una referencia probabilística sencilla. Ninguno representa una estrategia de inversión.
8. **Costos:** no se modelan comisiones, spread, slippage, liquidez, impuestos ni ejecución real.
9. **Alcance:** tres series y un periodo de test no permiten generalizar a todos los activos, monedas, horizontes o regímenes de mercado.
10. **Causalidad:** el método estima frecuencias históricas; no incorpora noticias ni variables explicativas y no identifica causas.

## 10. Criterios de interpretación

- Si el Brier MarketPulse es menor que ambos benchmarks, puede afirmarse que obtuvo menor error probabilístico en ese snapshot y periodo concretos.
- Si mejora frente a uno, pero no frente al otro, debe indicarse exactamente esa diferencia.
- Si es igual o mayor que ambos, no hay evidencia de mejora frente a las referencias elegidas.
- Reporta cada activo y horizonte por separado, incluso si el resultado es desfavorable.
- No declares que el sistema es rentable, que predice movimientos exponenciales o que garantiza una dirección futura.

## 11. Conclusión

El código implementa un estimador de frecuencias suavizadas y una evaluación temporal walk-forward. Las pruebas automatizadas existentes verifican propiedades básicas con datos sintéticos. El script de validación permite descargar, conservar y evaluar series reales con benchmarks y métricas reproducibles.

**La evidencia empírica de desempeño en mercados reales sigue pendiente de ejecutar y revisar.** Hasta contar con los snapshots y el informe generado, no se debe afirmar que Market Pulse supera a los benchmarks ni atribuirle precisión predictiva demostrada.
