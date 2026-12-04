# ControlLabs — sesión 6: API integral y RBAC

Base: proyecto integrado de sesiones 5 y 6 y matriz de permisos aprobada para completar los módulos pendientes. La política de préstamos se conserva. Se añadieron 15 operaciones y se montaron los cuatro routers faltantes.

## Instalación y cuentas

Ver `LEEME-INICIO.md`. Para generar JWT_SECRET:

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
```

Para crear el primer administrador, si no existe, ejecutar en la base local:

```sql
INSERT INTO users(email,nombre,rol) VALUES ('admin@example.com','Administrador de prueba','ADMIN') ON CONFLICT DO NOTHING;
```

Para cada cuenta sin contraseña, generar un hash bcrypt local (PowerShell desde la raíz, después de npm ci):

```powershell
$pw = Read-Host 'Contraseña temporal' -AsSecureString
$env:INITIAL_PASSWORD = [System.Net.NetworkCredential]::new('', $pw).Password
try { node -e "require('bcryptjs').hash(process.env.INITIAL_PASSWORD,12).then(console.log)" } finally { Remove-Item Env:INITIAL_PASSWORD }
```

En pgAdmin ejecutar `UPDATE users SET password_hash = '<HASH_GENERADO>' WHERE email = 'admin@example.com' AND activo = true;` con el hash real. Repetir para las cuentas de prueba que lo requieran. Si una cuenta no existe, crearla con ADMIN mediante POST /users. No publicar hashes ni contraseñas. Las cuentas creadas desde la API se almacenan con bcrypt automáticamente.

## Matriz de acceso (prefijo /api/v1)

| Método y ruta | INSTRUCTOR | GUARDA | ADMIN |
|---|---|---|---|
| GET /health | Público | Público | Público |
| POST /auth/login | Credenciales | Credenciales | Credenciales |
| GET /auth/me | Propia identidad | Propia identidad | Propia identidad |
| POST /loans | No | Sí, propio | No |
| GET /loans/search | Asignados | Propios | Todos |
| GET /loans/:id | Asignados | Propios | Todos |
| PUT /loans/:id/accept | Asignados | No | No |
| GET /users | No | Instructores activos (id, nombre, rol) | Todos |
| POST /users | No | No | Sí |
| GET /users/:id | Propio | Propio e instructores activos | Todos |
| PATCH /users/:id/deactivate | No | No | Sí |
| PATCH /users/:id | No | No | Sí |
| GET /environments | Todos | Todos | Todos |
| POST /environments | No | No | Sí |
| PATCH /environments/:id | No | No | Sí |
| GET /equipment | Todos | Todos | Todos |
| POST /equipment | No | No | Sí |
| PATCH /equipment/:id | No | No | Sí |
| GET /incidents | Propias | Propias | Todas |
| POST /incidents | Sí | Sí | Sí |
| PATCH /incidents/:id | No | No | Sí |
| GET /dashboard/summary | No | No | Sí |

## Cuerpos JSON de las operaciones nuevas

Todas requieren `Authorization: Bearer <token>`; también las consultas. En POST/PATCH usar `Content-Type: application/json`. Los IDs de usuario, ambiente y equipo son UUID. Los de préstamo y novedad son enteros positivos de 64 bits, devueltos como texto JSON.

- POST /users: `{"nombre":"Nombre","email":"usuario@example.com","rol":"INSTRUCTOR","password":"<contraseña segura>"}`. PATCH /users/:id: uno o más de nombre, email, rol, activo (booleano), password. PATCH /users/:id/deactivate no necesita body. No se expone passwordHash; el último ADMIN activo no se puede desactivar ni degradar.
- POST /environments: `{"nombre":"Laboratorio 1","bloque":"A","capacidadPcs":20}`. `estado` opcional. PATCH acepta los mismos campos parcialmente. Capacidad: entero mayor o igual a cero.
- POST /equipment: `{"placaSena":"SENA-01","codigoActivo":"ACT-01","tipo":"PC","environmentId":"<UUID ambiente>"}`. `estado` opcional. PATCH acepta estos campos parcialmente. GET /equipment?environmentId=<UUID> filtra por ambiente; se guarda y devuelve roomId según el modelo Prisma.
- POST /incidents: `{"equipmentId":"<UUID equipo>","descripcion":"Falla de pantalla","prioridad":"ALTA"}`. El servidor asigna reportedBy desde el JWT y estado PENDIENTE. PATCH /incidents/:id: `{"estado":"RESUELTO"}`. La base exige un equipo, no solo un ambiente.
- GET /dashboard/summary: usuarios (todos, incluidos inactivos), ambientesActivos (OPERATIVO), equiposOperativos (OPERATIVO), novedadesCriticasSinResolver (CRITICA con estado distinto de RESUELTO).

### Decisiones de diseño

El SQL original no restringe los estados de inventario ni la prioridad de novedades; para validar entradas se adoptaron los siguientes catálogos de aplicación (no cambios de esquema):

- Ambientes: OPERATIVO, MANTENIMIENTO, INACTIVO.
- Equipos: OPERATIVO, MANTENIMIENTO, DAÑADO, INACTIVO.
- Prioridad: BAJA, MEDIA, ALTA, CRITICA.
- Novedades: PENDIENTE, EN_PROCESO, RESUELTO.

La descripción de una novedad admite hasta 4000 caracteres. Las contraseñas nuevas requieren al menos 8 caracteres y no superar 72 bytes. El JWT conserva su vigencia de 900 segundos; cada solicitud protegida comprueba que la cuenta siga activa y que el rol y correo coincidan con PostgreSQL. Cambiar únicamente la contraseña no revoca los tokens existentes. El health check no verifica PostgreSQL.

## Errores y pruebas

200 consulta/actualización, 201 creación, 400 entrada inválida, 401 sin token válido o cuenta inactiva, 403 permiso/propiedad denegados, 404 registro inexistente, 409 duplicado o conflicto. El último administrador se protege con transacciones serializables; ante un conflicto concurrente se responde 409. Se conserva la política de préstamos existente, sin agregar devolución o eliminación física.

Colección Postman: incluye los flujos originales y una carpeta con pruebas de gestión, acceso permitido y denegado. Ejecutar en una base de pruebas: crea usuarios, ambientes, equipos y novedades; desactiva el instructor de prueba, pero no borra físicamente los registros.

### Verificación de esta entrega

Ejecutar `npm run test:policy` después de instalar dependencias. Incluye 28 pruebas aisladas de montaje de routers, roles, validación y consultas simuladas. Se ejecutaron las 28 con éxito en Node 22 y un cargador TypeScript local, simulando Express, Prisma, JWT y bcrypt. Esto no sustituye la compilación completa (`npm run build`) ni las pruebas de integración contra PostgreSQL. El entorno de preparación no pudo resolver registry.npmjs.org, por lo que no se instalaron las dependencias originales ni se ejecutó el servidor real.
