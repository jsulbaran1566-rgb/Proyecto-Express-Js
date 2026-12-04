# ControlLabs — sesión 6, API integral

Proyecto completo de Express + TypeScript + Prisma + PostgreSQL. Se conservaron las rutas originales de autenticación y préstamos y se implementaron las 15 operaciones de gestión que devolvían 501 o no estaban montadas. Total: 22 operaciones declaradas y conectadas.

## Ejecutar en Windows (PowerShell)

1. Abrir esta carpeta en VS Code (la que contiene `package.json`). Copiar el `.env` anterior a la raíz. Si no existe: `Copy-Item .env.example .env` y completar `DATABASE_URL`, `PORT` y `JWT_SECRET` (mínimo 32 bytes).
2. Si la base está vacía, ejecutar `bd.sql` en pgAdmin. Si ya tiene las tablas, no repetir el script. Ejecutar solamente el parche `prisma/patches/add_user_password_hash.sql` si falta esa columna. No hay migraciones adicionales para esta entrega.
3. Ejecutar por separado: `npm ci`, `npm run db:generate`, `npm run build`, `npm run dev`.
4. Abrir http://localhost:5000/api/v1/health (ajustar el puerto si cambió PORT).
5. Preparar al menos una cuenta ADMIN activa con contraseña bcrypt; ver `README-SESION-6.md`. Las cuentas de guarda e instructor también deben existir para probar sus permisos.
6. Importar `postman/ControlLabs-Sesion-6.postman_collection.json`. Configurar correos y contraseñas de prueba localmente. Ejecutar la carpeta Gestión integral y permisos en orden, en una base de pruebas: crea registros reales de ejemplo. Para el flujo de préstamos, usar un ambiente e instructor existentes (UUID reales). No compartir contraseñas ni tokens exportados.

Los permisos y los cuerpos JSON de las 22 operaciones se explican en `README-SESION-6.md`. El archivo `.env` real no se incluye. Tampoco se incluye `node_modules` ni `dist`.

Para verificar las reglas sin base de datos, ejecutar `npm run test:policy` después de instalar dependencias. Son pruebas con módulos simulados; para comprobar el funcionamiento real usar Postman contra PostgreSQL.
