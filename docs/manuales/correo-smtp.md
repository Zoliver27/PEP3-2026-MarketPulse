# Configuración de correo SMTP

Market Pulse puede enviar correos de prueba y alertas al email asociado a la cuenta iniciada. El envío es opcional: si SMTP no está configurado, las demás funciones continúan disponibles.

## Gmail

1. Inicia sesión en la cuenta Gmail que será el remitente.
2. Activa la verificación en dos pasos.
3. Si Google permite crear **Contraseñas de aplicaciones**, genera una para Market Pulse y guárdala de forma privada. No uses tu contraseña normal de Gmail. La cuenta remitente de Market Pulse es `marketpulseofficialpep@gmail.com`.
4. Edita el archivo local `.env` de la raíz del proyecto. No pongas credenciales en `.env.example` ni compartas el archivo.

Configuración:

```dotenv
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_AUTH=true
SMTP_USER=marketpulseofficialpep@gmail.com
SMTP_PASS=PEGA_AQUI_TU_CONTRASENA_DE_APLICACION
SMTP_FROM=marketpulseofficialpep@gmail.com
```

- `SMTP_HOST`: servidor SMTP de Gmail.
- `SMTP_PORT=587`: puerto de envío con STARTTLS.
- `SMTP_SECURE=false`: TLS se negocia mediante STARTTLS; Nodemailer exige la actualización TLS en el puerto 587.
- `SMTP_AUTH=true`: habilita autenticación.
- `SMTP_USER`: `marketpulseofficialpep@gmail.com`.
- `SMTP_PASS`: contraseña de aplicación de Google. También se acepta `SMTP_PASSWORD` por compatibilidad.
- `SMTP_FROM`: `marketpulseofficialpep@gmail.com`, remitente visible autorizado.

Guarda `.env` y reinicia el backend para que vuelva a leer las variables.

### Probar el envío

1. Inicia SQL Server y Market Pulse.
2. Inicia sesión con una cuenta cuyo email registrado puedas consultar.
3. Usa el botón de prueba de correo en la sección de alertas.
4. Revisa la bandeja de entrada y spam del email registrado en SQL Server.

La ruta protegida `POST /api/alerts/test-email` envía el mensaje al email de la cuenta autenticada. Hay un intervalo de un minuto entre pruebas por usuario.

## Mailpit para pruebas locales

Mailpit captura los mensajes en tu computadora: **no los entrega a Gmail ni a otros destinatarios reales**.

1. Descarga Mailpit desde [GitHub Releases](https://github.com/axllent/mailpit/releases/latest).
2. Extrae el ZIP y coloca `mailpit.exe` en una carpeta local.
3. Abre CMD desde esa carpeta y ejecuta `mailpit.exe`.
4. Mantén abierta la ventana y visita [http://localhost:8025](http://localhost:8025).
5. En el `.env` usa:

```dotenv
SMTP_HOST=127.0.0.1
SMTP_PORT=1025
SMTP_SECURE=false
SMTP_AUTH=false
SMTP_USER=
SMTP_PASS=
SMTP_FROM=marketpulse@localhost
```

6. Reinicia el backend, pulsa el botón de prueba y revisa la bandeja de Mailpit.

## Solución de problemas

- **SMTP no configurado:** comprueba `SMTP_HOST` y `SMTP_FROM`. Si `SMTP_AUTH=true`, comprueba también `SMTP_USER` y `SMTP_PASS`.
- **Autenticación rechazada:** verifica que la contraseña de aplicación esté vigente y corresponda a `SMTP_USER`.
- **No llega el mensaje:** confirma que el email del usuario en Market Pulse esté correcto y revisa spam.
- **Los cambios no se aplican:** detén y vuelve a iniciar el backend después de editar `.env`.
- **Error de conexión:** comprueba la conexión de red y las restricciones del firewall sobre SMTP saliente.

## Seguridad

- `.env` está excluido de Git mediante `.gitignore`; conserva esa protección.
- Nunca publiques contraseñas de aplicación, contraseñas de SQL Server, tokens ni `AUTH_SECRET`.
- Si una credencial se compartió por error, revócala con el proveedor y genera otra.
- Para producción o uso institucional, sigue las políticas del proveedor de correo y utiliza un servicio autorizado.
