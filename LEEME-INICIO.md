# ControlLabs — sesiones 5 y 6 integradas

Se combinaron los dos ZIP originales, conservando las versiones de sesión 6 en los archivos comunes. Se reconstruyeron `src/db/prisma.ts`, `src/container.ts` y `src/types/express.d.ts`, y se conectaron las rutas y el manejador de errores en el `src/app.ts` original.

## Ejecutar en Windows (PowerShell)

1. Abrir esta carpeta en VS Code (la que contiene `package.json`).
2. Copiar el `.env` local anterior, o ejecutar `Copy-Item .env.example .env` si no existe. Completar la conexión PostgreSQL y generar JWT_SECRET con `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"`.
3. Si la base está vacía, ejecutar `bd.sql` en pgAdmin. Si ya tiene las tablas, no repetir el script; ejecutar solamente el parche de contraseña si falta esa columna. Ambos ZIP carecen de `datos-prueba.sql`.
4. Ejecutar `npm ci`, `npm run db:generate`, `npm run build` y `npm run dev` en comandos separados.
5. Abrir http://localhost:5000/api/v1/health (ajustar el puerto si se cambió PORT).
6. Para login y préstamos, seguir las instrucciones de cuentas de `README-SESION-6.md` y usar la colección de Postman. Se requieren usuarios con hash bcrypt y un ambiente existente para crear préstamos.

Los controladores secundarios de sesión 5 siguen siendo ejemplos que devuelven HTTP 501; no se implementaron nuevas funcionalidades ajenas a la sesión 6. No se incluye `.env` real ni `node_modules`. Se conservó el archivo de bloqueo de sesión 6. Se verificaron los imports locales estáticamente, no la ejecución contra PostgreSQL.
