# ControlLabs — Sesión 6
Parche incremental sobre feat/sesion-5. Extraer en la raíz, sin borrar otros archivos.
## Instalación
1. npm install
2. Mantener DATABASE_URL del .env de sesión 5. Generar JWT_SECRET con `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"` y copiar el resultado a .env local. No publicar.
3. Si las tablas ya existen: `npx prisma db execute --schema prisma/schema.prisma --file prisma/patches/add_user_password_hash.sql`. Si no existen, ejecutar bd.sql y datos-prueba.sql en una base vacía. Nunca ejecutar bd.sql sobre una base existente.
4. npm run db:generate; npm run build; npm run dev (comandos separados).
## Cuentas
Las cuentas de sesión 5 son instructor@example.com y guarda@example.com. Para añadir administrador: INSERT INTO users(email,nombre,rol) VALUES ('admin@example.com','Administrador de prueba','ADMIN') ON CONFLICT DO NOTHING;
Para cada cuenta, generar un hash bcrypt local con Node (PowerShell):
```powershell
$pw = Read-Host 'Contraseña temporal' -AsSecureString
$env:INITIAL_PASSWORD = [System.Net.NetworkCredential]::new('', $pw).Password
try { node -e "require('bcryptjs').hash(process.env.INITIAL_PASSWORD,12).then(console.log)" } finally { Remove-Item Env:INITIAL_PASSWORD }
```
En pgAdmin: UPDATE users SET password_hash = '<HASH_GENERADO>' WHERE email = 'guarda@example.com' AND activo = true; repetir por cuenta con contraseña distinta. No publicar hashes ni contraseñas.
## Pruebas
Importar colección Postman. Configurar variables localmente, sin exportar secretos. Usar IDs reales. Login guarda, crear préstamo, login instructor, aceptar préstamo. Sin token 401; guarda intenta aceptar 403; repetir aceptación con instructor 409. Admin consulta todos. Tokens expiran en 900 segundos; no existe revocación inmediata. Las rutas secundarias heredadas no forman parte de la seguridad de préstamos de esta sesión.
Fuente: guía JWT y RBAC del instructor, sesión 6. Se conserva DATABASE_URL de sesión 5. No se incluye package-lock.json: npm install lo actualiza. No se incluye .env.
