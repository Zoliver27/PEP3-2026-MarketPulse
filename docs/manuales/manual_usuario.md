# Manual de usuario — MARKET PULSE

## 1. Acceso a la plataforma

Al abrir Market Pulse aparece la pantalla de acceso.

### Crear una cuenta
1. Selecciona la pestaña **Registrarse**.
2. Escribe un correo electrónico válido.
3. Introduce una contraseña de al menos 8 caracteres.
4. Pulsa **Crear cuenta**.
5. Si el registro se completa, entrarás al dashboard.

La cuenta se guarda en SQL Server. El sistema protege la contraseña mediante hash scrypt con sal aleatoria; no se almacena como texto legible.

### Iniciar sesión
1. Selecciona **Iniciar sesión**.
2. Introduce el correo y la contraseña de tu cuenta.
3. Pulsa **Iniciar sesión**.

Si no puedes entrar, comprueba los datos y que los servicios del backend y SQL Server estén disponibles. La sesión se mantiene mediante una cookie protegida del navegador.

### Cerrar sesión
Utiliza **Cerrar sesión** en la barra superior para terminar la sesión y volver a la pantalla de acceso.

## 2. Dashboard y navegación

El dashboard **Overview** reúne un resumen de los activos disponibles, un gráfico de precio, las estimaciones del horizonte seleccionado y una lista de seguimiento (*watchlist*).

- **Horizonte:** cambia el periodo de estimación entre 1h, 24h y 7d.
- **Periodo del gráfico:** cambia el rango visual entre 1d, 7d, 30d y 90d.
- **Actualizar:** vuelve a solicitar los datos disponibles.
- **LIVE MARKET DATA:** indica que hay conexión al stream público de Binance.
- **REST FALLBACK:** indica que la aplicación está utilizando consultas REST como alternativa.

La disponibilidad de precios depende de Internet y de los proveedores externos. Si un servicio no responde, algunos paneles pueden quedar temporalmente sin datos.

## 3. Criptomonedas

1. Abre **Criptomonedas** desde la navegación.
2. Selecciona un activo de la tabla o de la watchlist.
3. Consulta el precio, la variación de 24 horas, máximos, mínimos, volumen, historial e indicadores.
4. Cambia el horizonte para revisar la estimación de subida, bajada y estabilidad.
5. Si está disponible, utiliza **Backtesting** para evaluar el método con una ventana temporal de entrenamiento y observaciones posteriores.

La estimación requiere al menos 30 rendimientos válidos. El backtesting puede aparecer como no disponible cuando el histórico no permite generar al menos 10 predicciones de evaluación.

## 4. Divisas FX

La sección **Divisas FX** presenta pares y series de tipos de cambio de referencia obtenidos mediante Frankfurter.

- Revisa siempre la fecha de la tasa.
- Frankfurter proporciona tasas de referencia diarias, no cotizaciones intradía ejecutables.
- La cobertura depende de las monedas disponibles en el proveedor.
- Los fines de semana y festivos pueden no tener una nueva observación; esto no implica necesariamente un error.

## 5. Comparador

1. Abre **Comparador**.
2. Selecciona dos criptomonedas.
3. Escoge el periodo disponible.
4. Compara las dos curvas.

Cada serie se normaliza a una base inicial de 100. De este modo se comparan variaciones relativas desde el inicio del periodo, no los precios nominales de monedas distintas. Si las series no comparten suficientes marcas temporales, el gráfico puede contener menos puntos.

## 6. Indicadores y probabilidades

La plataforma presenta indicadores como SMA, EMA, RSI, MACD, bandas de Bollinger y volatilidad histórica.

Las estimaciones de **subida**, **bajada** y **estabilidad** se obtienen de frecuencias históricas de rendimientos. El método utiliza una banda neutral dependiente de la volatilidad (con un mínimo técnico), suavizado de Laplace e intervalos de Wilson. La interfaz muestra el tamaño de muestra cuando el resultado está disponible.

Estas cifras describen frecuencias históricas según una definición matemática. No son probabilidades causales, no garantizan el comportamiento futuro y no constituyen recomendaciones de compra o venta. El backtesting es una evaluación histórica, no una simulación de ejecución financiera.

## 7. Configurar alertas por correo

La opción **Alertas** aparece en la barra superior después de iniciar sesión.

1. Abre **Alertas**.
2. Marca **Activar alertas por correo**.
3. Configura **Variación mínima (%)**. El control acepta valores entre 0,5% y 50%, en incrementos de 0,5%.
4. Configura **Pausa entre alertas (minutos)**. El rango permitido es de 5 a 1440 minutos.
5. Pulsa **Guardar** para almacenar las preferencias.
6. Pulsa **Probar correo** si deseas comprobar el servicio de correo. El mensaje se envía a la dirección registrada en tu cuenta.

El monitor revisa periódicamente las variaciones de 24 horas de las criptomonedas. Si un activo supera el umbral configurado al alza o a la baja, el sistema puede enviar un correo. La pausa configurada reduce la repetición de avisos del mismo activo.

**Alcance actual:** las alertas automáticas se basan en el porcentaje de variación de 24 horas de criptomonedas. No detectan aceleración exponencial ni monitorean las tasas de divisas de Frankfurter. Para recibirlas, el backend debe permanecer activo y tener conexión con los servicios de mercado y SMTP.

Si no recibes un correo:
- verifica que las alertas estén activadas y guardadas;
- revisa el umbral y el tiempo de pausa;
- comprueba la carpeta de spam o correo no deseado;
- solicita al responsable técnico que revise el estado del backend y SMTP.

## 8. Solución de problemas

| Problema | Qué comprobar |
|---|---|
| No puedo iniciar sesión | Correo, contraseña, disponibilidad del backend y conexión con SQL Server. |
| No puedo crear una cuenta | Que el correo no esté registrado, que la contraseña tenga al menos 8 caracteres y que SQL Server esté disponible. |
| No aparecen precios | Conexión a Internet, disponibilidad de Binance o Frankfurter y estado del backend. |
| La probabilidad no está disponible | Puede faltar el mínimo de 30 rendimientos válidos para el horizonte elegido. |
| El backtesting no está disponible | El histórico puede no generar las 10 predicciones mínimas requeridas. |
| No llega el correo de prueba | Revisar configuración SMTP del servidor, credenciales de aplicación, correo registrado y spam. |
| No llegan alertas de mercado | Revisar alertas activas, umbral, pausa, backend activo y conexión al proveedor. |

Si el problema continúa, comparte con el responsable técnico el mensaje de error y la hora aproximada. Nunca envíes contraseñas, códigos de aplicación, tokens ni el contenido de tu archivo `.env`.

## 9. Uso responsable

Market Pulse es un proyecto académico de consulta y análisis. Los datos pueden retrasarse, cambiar o no estar disponibles. Las estimaciones estadísticas no garantizan resultados futuros. La plataforma no realiza compras, ventas ni movimientos de fondos.
