# Manual técnico de MARKET PULSE

**Proyecto:** MARKET PULSE — Real-Time Financial Intelligence Platform  
**Versión de referencia del código en `main`:** 1.0.2  
**Rama de documentación:** `docs/entrega-rubrica-data-driven`

## 1. Propósito y alcance

MarketPulse es una aplicación académica para consultar cotizaciones e historiales de criptomonedas y tipos de cambio, visualizar indicadores técnicos y estimar frecuencias históricas de tres resultados: subida, bajada y estabilidad. No ejecuta operaciones financieras ni garantiza resultados futuros.

## 2. Arquitectura

La solución separa responsabilidades en tres capas:

- **Presentación — `src/Presentacion/`:** React, TypeScript y Vite. Muestra dashboard, tablas, gráficos, análisis, divisas y comparador. Consume la API propia.
- **Lógica — `src/Logica/`:** Node.js, Express y TypeScript. Expone rutas HTTP, valida parámetros, coordina proveedores y ejecuta cálculos estadísticos.
- **Datos — `src/Datos/`:** adaptadores para Binance y Frankfurter, tipos compartidos, utilidades HTTP y caché temporal.

Flujo general: interfaz → API Express → proveedor externo → validación/transformación → análisis → respuesta JSON → interfaz.

## 3. Tecnologías y ejecución

- Node.js 20 o superior y npm 10 o superior.
- React, TypeScript, Vite, Express y Recharts.
- Pruebas con Node.js Test Runner y ejecución TypeScript mediante tsx.
- Comandos: `npm install`, `npm test`, `npm run typecheck`, `npm run build`, `npm run dev`.
- En Windows se incluyen `install.bat` y `start.bat`.

La configuración se copia desde `.env.example`. No se deben publicar archivos `.env`, credenciales ni tokens.

## 4. Fuentes y tratamiento de datos

### Binance Spot

Se consultan tickers de 10 criptoactivos y velas OHLCV mediante REST. Los precios recientes también pueden llegar por WebSocket. La fuente principal de REST es `data-api.binance.vision`, con respaldo configurado en el proveedor. Los datos OHLCV incluyen tiempo, apertura, máximo, mínimo, cierre y volumen. El código descarta velas que todavía no han terminado.

### Frankfurter API v2

Proporciona tipos de cambio de referencia y series históricas diarias. Los valores no son cotizaciones intradía ejecutables ni necesariamente el precio disponible en una casa de cambio. Los pares sin cobertura se presentan como no disponibles.

### Gestión

El backend valida que los valores numéricos sean finitos y positivos cuando corresponde, aplica timeout y utiliza caché temporal para cotizaciones. La caché reside en memoria y se pierde al reiniciar. No hay almacenamiento histórico propio de precios en `main`.

## 5. Modelo probabilístico implementado

### 5.1 Rendimientos

Para un precio inicial (P_t) y un precio posterior (P_{t+h}):

`r(t,h) = P(t+h) / P(t) - 1`

Horizontes en el código:
- Cripto 1h: una barra horaria.
- Cripto 24h: 24 barras horarias.
- Cripto 7d: siete barras diarias.
- FX: siete observaciones de la serie diaria de referencia; por calendario de publicación pueden abarcar más de siete días naturales.

### 5.2 Umbral de estabilidad

Se calcula la desviación estándar muestral (s) de los rendimientos del horizonte:

`s = sqrt(sum((r_i - media(r))^2) / (n - 1))`

El umbral es:

`epsilon = max(0.0005, 0.1 * s)`

El piso 0.0005 equivale a 0.05% de rendimiento. Se clasifica:
- Subida si (r > epsilon).
- Bajada si (r < -epsilon).
- Estabilidad si (-epsilon <= r <= epsilon).

### 5.3 Frecuencias suavizadas

Sean (n_u), (n_d) y (n_e) los conteos de subida, bajada y estabilidad, y (n) el total:

`P(clase) = (n_clase + 1) / (n + 3)`

Es el suavizado de Laplace con una pseudo-observación por clase. Las probabilidades suman uno. El sistema requiere al menos 30 rendimientos históricos; este mínimo es una regla operativa del proyecto, no una garantía de precisión estadística.

### 5.4 Intervalos de Wilson

Para cada clase se usa (p=x/n) y (z=1.96):

`den = 1 + z^2/n`

`centro = (p + z^2/(2n)) / den`

`margen = z * sqrt((p*(1-p) + z^2/(4n))/n) / den`

Límites: `centro ± margen`, restringidos al intervalo [0,1]. El código aplica Wilson a los conteos observados sin suavizado. Debido al solapamiento entre rendimientos, la independencia requerida por la interpretación clásica no se cumple necesariamente; el 95% es nominal y no debe presentarse como cobertura demostrada.

## 6. Indicadores técnicos

- **SMA:** media aritmética de los últimos períodos.
- **EMA:** ponderación exponencial con factor `alpha = 2/(periodo+1)`; la implementación inicializa la serie con el primer cierre.
- **RSI 14:** compara suma media de ganancias y pérdidas de las últimas 14 variaciones. Esta implementación usa medias simples; no es el RSI de Wilder.
- **MACD:** EMA12 menos EMA26; línea de señal EMA9 del MACD.
- **Bandas de Bollinger:** SMA20 más/menos dos desviaciones estándar muestrales de los últimos 20 precios de cierre.
- **Volatilidad:** desviación estándar muestral de rendimientos logarítmicos `ln(P_t/P_(t-1))`. Se escala por raíz cuadrada del número de períodos por día y por año utilizado en el código.

Los indicadores sirven para describir el contexto del mercado. No se combinan como pesos subjetivos dentro de la estimación principal de probabilidades.

## 7. Backtesting Walk-Forward

El algoritmo avanza cronológicamente. En cada punto:
1. toma hasta 500 cierres anteriores;
2. calcula rendimientos y umbral usando únicamente el tramo de entrenamiento;
3. exige 30 rendimientos de entrenamiento;
4. obtiene probabilidades suavizadas;
5. clasifica el rendimiento futuro con el umbral de entrenamiento;
6. guarda predicción y resultado observado.

La ventana de calentamiento es `max(80, 4*horizonte)`; el paso de evaluación es el número de barras del horizonte. Se requieren al menos 10 predicciones para devolver métricas.

Métricas:
- **Accuracy:** proporción de clases predichas correctamente.
- **Precision por clase:** (TP/(TP+FP)).
- **Recall por clase:** (TP/(TP+FN)).
- **Matriz de confusión:** conteos de clase real frente a clase predicha.
- **Brier multicategoría:** promedio de la suma de errores cuadrados entre probabilidad predicha e indicador de clase real. Su rango para tres clases es [0,2], siendo menor mejor.

El backtest no es una simulación de rentabilidad: no incluye comisiones, spread, slippage, liquidez ni ejecución. Tampoco demuestra superioridad frente a una referencia hasta que se realice una comparación explícita.

## 8. API principal

- `GET /api/health`: estado del backend.
- `GET /api/market/crypto`: cotizaciones de cripto.
- `GET /api/market/stream`: flujo de eventos del mercado.
- `GET /api/analytics/:symbol?horizon=1h|24h|7d`: análisis probabilístico.
- `GET /api/analytics/:symbol/backtest?horizon=...`: evaluación walk-forward.
- `GET /api/fx/pairs`: pares FX disponibles.
- `GET /api/fx/pair/:base/:quote`: histórico y análisis FX.

## 9. Seguridad, autenticación y alertas

La API aplica Helmet, CORS configurado, límite de solicitudes y validación de parámetros. El registro e inicio de sesión se conectan a SQL Server mediante `msnodesqlv8` y autenticación de Windows o credenciales SQL configuradas en `.env`. Las contraseñas se procesan en el backend con `scrypt`, una sal aleatoria por cuenta y comparación de hash en tiempo constante; nunca se almacenan contraseñas en texto plano. Las sesiones se firman con HMAC-SHA256 y se transportan en una cookie `HttpOnly`, `SameSite=Lax`.

La base `MarketPulse` contiene `dbo.Users` y `dbo.AlertPreferences`. La segunda tabla guarda únicamente la activación, umbral y periodo de espera de alertas por usuario. El monitor consulta la variación porcentual de 24 horas y, si alcanza el umbral, envía un correo al email registrado. Nodemailer utiliza SMTP; para Gmail se configura STARTTLS en el puerto 587 y una contraseña de aplicación en el `.env` local. Las credenciales SMTP y `AUTH_SECRET` nunca se suben a GitHub.

Para la configuración paso a paso consulta [autenticación SQL Server](autenticacion-sqlserver.md) y [correo SMTP](correo-smtp.md). La conexión a SQL Server debe validarse en el equipo donde se ejecuta el backend; el repositorio no puede comprobar la instancia local del desarrollador.

## 10. Reproducibilidad

Registrar para cada validación: fecha/hora, commit, versión de Node/npm, fuente, símbolo/par, intervalo, cantidad de observaciones, parámetros, salida completa de pruebas y errores. No reemplazar resultados reales por ejemplos ilustrativos.
