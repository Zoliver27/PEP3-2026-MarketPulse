# Instalación en Windows 10/11

## Requisitos

- Node.js 20 o superior.
- npm 10 o superior.
- SQL Server instalado y en ejecución.
- ODBC Driver 18 for SQL Server (o el controlador configurado en `.env`).
- Conexión a Internet para consultar los proveedores financieros.
- Visual Studio Code recomendado.

## Preparación y ejecución

1. Clonar o descargar el repositorio `PEP3-2026-MarketPulse`.
2. Abrir la carpeta raíz del proyecto en Visual Studio Code.
3. Abrir `Terminal > Nueva terminal`.
4. En SQL Server Management Studio, abre y ejecuta `database/sqlserver.sql` con una cuenta que pueda crear la base `MarketPulse`. El script crea `dbo.Users` y `dbo.AlertPreferences` si no existen.
5. Copia `.env.example` como `.env` y configúralo: para autenticación de Windows, la cuenta que ejecuta el backend debe tener permisos sobre la base `MarketPulse`. Revisa `SQL_SERVER`, `SQL_PORT`, `SQL_DATABASE` y reemplaza `AUTH_SECRET` por un valor aleatorio privado de al menos 32 caracteres.
6. Ejecutar `install.bat`. El script crea `.env` a partir de `.env.example` cuando no existe e instala las dependencias.
7. Ejecutar `start.bat`.
8. Abrir `http://localhost:5173`.

La API local se ejecuta en `http://localhost:4000`; comprobarla en `http://localhost:4000/api/health`.

También se puede realizar la instalación manual:

```powershell
Copy-Item .env.example .env
npm install
npm run dev
```

## Variables de entorno

- `PORT`, `NODE_ENV`, `FRONTEND_ORIGIN`: configuración de la API y CORS.
- `BINANCE_REST_URL`, `BINANCE_STREAM_URL`, `FRANKFURTER_API_URL`: proveedores de datos públicos.
- `MARKET_CACHE_TTL_MS`: duración de la caché de cotizaciones, en milisegundos.
- `SQL_AUTH_MODE`: `windows` para autenticación integrada o `sql` para usuario y contraseña de SQL Server.
- `SQL_SERVER`, `SQL_PORT`, `SQL_DATABASE`, `SQL_ODBC_DRIVER`: conexión a SQL Server.
- `SQL_ENCRYPT`, `SQL_TRUST_SERVER_CERTIFICATE`: opciones TLS de SQL Server.
- `AUTH_SECRET`: secreto aleatorio privado de al menos 32 caracteres para firmar sesiones.
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_AUTH`, `SMTP_USER`, `SMTP_PASS` y `SMTP_FROM`: envío opcional de alertas por correo. También se admite `SMTP_PASSWORD` como nombre anterior de la contraseña.

Consulta [Configuración de correo SMTP](correo-smtp.md) para Gmail y Mailpit. No guardes el archivo `.env`, contraseñas de aplicación ni otros secretos en GitHub.

## Comandos adicionales

```powershell
npm test
npm run typecheck
npm run build
npm start
```

`npm start` inicia la API compilada. Para desarrollo, `npm run dev` inicia conjuntamente API y frontend.

## Producción

`npm run build` compila el backend y genera el frontend estático. El backend compilado se emite bajo `src/Logica/dist/Logica/` y `src/Logica/dist/Datos/`; el frontend se genera en `src/Presentacion/dist/`. El frontend y la API deben publicarse como servicios coordinados y configurar `VITE_API_URL`, CORS y las variables del backend para sus dominios públicos.

El despliegue público aún no forma parte de esta entrega. La publicación, disponibilidad permanente y dominio deben verificarse y documentarse cuando se configure el alojamiento.
