# Registro e inicio de sesión con SQL Server

La aplicación usa SQL Server para guardar las cuentas. Las contraseñas se almacenan como hashes scrypt con una sal aleatoria; no se guardan en texto. La sesión viaja en una cookie HttpOnly y dura siete días. Las rutas de mercado, análisis y divisas requieren una sesión válida.

## 1. Crear la base y la tabla

1. Instala e inicia SQL Server y abre SQL Server Management Studio (SSMS).
2. Conéctate con una cuenta autorizada para crear bases de datos.
3. Abre `database/sqlserver.sql` y ejecútalo. Crea la base `MarketPulse` y la tabla `dbo.Users` si todavía no existen. Mantén `SQL_DATABASE=MarketPulse` en `.env` para usar este script sin cambios.

## 2. Configurar el servidor

1. En la carpeta principal, crea `.env` copiando `.env.example`.
2. Para usar autenticación de Windows, deja `SQL_AUTH_MODE=windows` y configura `SQL_SERVER`, `SQL_PORT` y `SQL_DATABASE`. El backend se conecta con la cuenta de Windows que ejecuta `npm run dev`; esa cuenta debe tener acceso a `MarketPulse` y a `dbo.Users` en SQL Server.
3. Para una instancia local predeterminada, `localhost` y el puerto `1433` suelen funcionar. Si no conecta, confirma el puerto configurado y habilita TCP/IP en SQL Server Configuration Manager.
4. Para desarrollo local, `SQL_TRUST_SERVER_CERTIFICATE=true` puede ser necesario si SQL Server usa un certificado local autofirmado. En un servidor público usa un certificado válido y déjalo en `false`.
5. Sustituye `AUTH_SECRET` por una cadena aleatoria de al menos 32 caracteres y mantenla privada. En PowerShell puedes generar una con:

   ```powershell
   $bytes = New-Object byte[] 48
   [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
   [Convert]::ToBase64String($bytes)
   ```
6. No compartas ni subas `.env` a GitHub.

## 3. Instalar y ejecutar

Desde la carpeta principal del proyecto:

```powershell
npm install
npm run dev
```

Abre `http://localhost:5173`. Regístrate con un correo y una contraseña de al menos 8 caracteres. Luego puedes cerrar sesión y volver a entrar con esas credenciales.

## 4. Comprobar la cuenta en SQL Server

En SSMS, selecciona la base `MarketPulse` y ejecuta:

```sql
SELECT Id, Email, CreatedAt FROM dbo.Users;
```

La tabla no devuelve la contraseña original. `PasswordHash` contiene el hash y su sal.

## Problemas frecuentes

- **No se puede conectar:** comprueba que el servicio SQL Server está iniciado, que el servidor/instancia y puerto son correctos, y que TCP/IP está habilitado si corresponde.
- **Login failed:** comprueba que la cuenta de Windows que ejecuta el backend tenga acceso a SQL Server y a la base `MarketPulse`.
- **No se puede abrir `MarketPulse`:** ejecuta primero el script SQL con una cuenta que tenga permiso para crear la base.
- **La cuenta ya existe:** usa la pestaña de inicio de sesión para entrar con ese correo.
- **AUTH_SECRET inválido:** configura un secreto aleatorio de al menos 32 caracteres. Cambiarlo cierra las sesiones existentes.

Para producción, configura HTTPS, `NODE_ENV=production`, `SQL_ENCRYPT=true`, un certificado válido y ejecuta el backend con una cuenta de Windows que tenga solo los permisos necesarios sobre `MarketPulse`.
