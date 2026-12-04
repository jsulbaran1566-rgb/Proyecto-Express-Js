// Verificación aislada: no usa una base real, no valida criptografía ni el router HTTP real.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const Module = require('node:module');
const admin = {id: '11111111-1111-4111-8111-111111111111', email:'admin@example.com', rol:'ADMIN', activo:true};
const guard = {id: '22222222-2222-4222-8222-222222222222', email:'guard@example.com', rol:'GUARDA', activo:true};
const instructor = {id: '33333333-3333-4333-8333-333333333333', email:'instructor@example.com', rol:'INSTRUCTOR', activo:true};
const fixtureId = '44444444-4444-4444-8444-444444444444';
const fake = { user: {}, room: {}, equipment: {}, incident: {}, loan: {} };
let claims = admin;
function Router() {
  const router = {registered: [], use(...args){ this.registered.push({method:'use',args}); }};
  for (const method of ['get','post','patch','put']) router[method] = function(...args){ this.registered.push({method,args}); };
  return router;
}
const load = Module._load;
Module._load = function(name, parent, ...rest) {
  if(name === '@prisma/client') return {PrismaClient: class {constructor(){return fake;}}, Prisma: {TransactionIsolationLevel:{Serializable:'Serializable'}, PrismaClientKnownRequestError:class extends Error{}}};
  if(name === 'bcryptjs') return {hash: async (p, cost) => `simulated:${cost}:${p}`, compare: async () => true};
  if(name === 'jsonwebtoken') return {verify: () => ({sub:claims.id,email:claims.email,rol:claims.rol,exp:9999999999}), sign: () => 'simulated'};
  if(name === 'express') return {Router};
  return load.call(this,name,parent,...rest);
};
process.env.JWT_SECRET = 'test-only-not-a-real-production-secret';
const routes = require('../src/routes/index').default;
const {authenticate,authorize} = require('../src/middlewares/auth.middleware');
const {userService,environmentService,equipmentService,incidentService,dashboardService} = require('../src/services/management.service');
const {DomainError} = require('../src/errors/domain.error');
const dto = require('../src/dtos/management.dto');
Module._load = load;
const expected = {
 '/users': [['get','/',['GUARDA','ADMIN']],['post','/',['ADMIN']],['get','/:id',['INSTRUCTOR','GUARDA','ADMIN']],['patch','/:id/deactivate',['ADMIN']],['patch','/:id',['ADMIN']]],
 '/environments': [['get','/',['INSTRUCTOR','GUARDA','ADMIN']],['post','/',['ADMIN']],['patch','/:id',['ADMIN']]],
 '/equipment': [['get','/',['INSTRUCTOR','GUARDA','ADMIN']],['post','/',['ADMIN']],['patch','/:id',['ADMIN']]],
 '/incidents': [['get','/',['INSTRUCTOR','GUARDA','ADMIN']],['post','/',['INSTRUCTOR','GUARDA','ADMIN']],['patch','/:id',['ADMIN']]],
 '/dashboard': [['get','/summary',['ADMIN']]],
 '/loans': [['post','/',['GUARDA']],['get','/search',['ADMIN','GUARDA','INSTRUCTOR']],['get','/:id',['ADMIN','GUARDA','INSTRUCTOR']],['put','/:id/accept',['INSTRUCTOR']]]
};
function errorCode(code){return e => e instanceof DomainError && e.code === code;}
function callMiddleware(fn, req){return new Promise((resolve,reject)=>{try{Promise.resolve(fn(req,{},resolve)).catch(reject);}catch(e){reject(e);}});}
for (const [prefix, rows] of Object.entries(expected)) {
  const mounted = routes.registered.find(r=>r.args[0]===prefix);
  for (const [method,path,roles] of rows) test(`${method.toUpperCase()} ${prefix}${path}: permisos`, async ()=>{
    assert.ok(mounted, 'router no montado');
    const registered = mounted.args[1].registered;
    assert.equal(registered[0].args[0],authenticate);
    const route = registered.find(r=>r.method===method&&r.args[0]===path);
    assert.ok(route, 'ruta no registrada');
    const rule = route.args[1];
    for(const actor of [admin,guard,instructor]){
      const err = await callMiddleware(rule,{user:actor});
      assert.equal(err?.code,roles.includes(actor.rol)?undefined:'FORBIDDEN');
    }
    assert.equal((await callMiddleware(rule,{})).code,'UNAUTHORIZED');
  });
}
test('autenticación verifica cuenta activa y rol actual', async()=>{
  assert.equal((await callMiddleware(authenticate,{headers:{}})).code,'UNAUTHORIZED');
  claims=admin;fake.user.findUnique=async()=>({...admin,activo:false});
  assert.equal((await callMiddleware(authenticate,{headers:{authorization:'Bearer mocked'}})).code,'UNAUTHORIZED');
  fake.user.findUnique=async()=>({...admin,rol:'GUARDA'});
  assert.equal((await callMiddleware(authenticate,{headers:{authorization:'Bearer mocked'}})).code,'UNAUTHORIZED');
  fake.user.findUnique=async()=>admin;const req={headers:{authorization:'Bearer mocked'}};
  assert.equal(await callMiddleware(authenticate,req),undefined);assert.equal(req.user.rol,'ADMIN');
});
test('usuarios: listado y consulta respetan alcance y no seleccionan hash',async()=>{
  fake.user.findMany=async(q)=>q;fake.user.findFirst=async(q)=>q;
  assert.deepEqual((await userService.list(guard)).where,{rol:'INSTRUCTOR',activo:true});
  assert.equal((await userService.list(guard)).select.passwordHash,undefined);
  assert.equal((await userService.list(guard)).select.email,undefined);
  assert.equal((await userService.list(admin)).where,undefined);
  assert.throws(()=>userService.list(instructor),errorCode('FORBIDDEN'));
  assert.deepEqual((await userService.detail(guard,fixtureId)).where,{id:fixtureId,rol:'INSTRUCTOR',activo:true});
  await assert.rejects(()=>userService.detail(instructor,fixtureId),errorCode('FORBIDDEN'));
});
test('usuarios: creación, normalización, hash y rechazo de campos extra',async()=>{
  fake.user.create=async(q)=>q;
  const data=await userService.create({nombre:' Prueba ',email:'TEST@example.com',rol:'INSTRUCTOR',password:'example-password'});
  assert.equal(data.data.email,'test@example.com');assert.equal(data.data.passwordHash,'simulated:12:example-password');
  assert.equal(data.select.passwordHash,undefined);
  await assert.rejects(()=>userService.create({nombre:'X',email:'x@x.co',rol:'ADMIN',password:'example-password',activo:true}),errorCode('VALIDATION_ERROR'));
});
test('usuarios: proteger último administrador, permitir baja con respaldo',async()=>{
  fake.$transaction=async(fn,opts)=>{assert.equal(opts.isolationLevel,'Serializable');return fn(fake);};
  fake.user.findUnique=async()=>admin;fake.user.count=async()=>1;
  await assert.rejects(()=>userService.deactivate(admin.id),errorCode('CONFLICT'));
  await assert.rejects(()=>userService.update(admin.id,{rol:'GUARDA'}),errorCode('CONFLICT'));
  fake.user.count=async()=>2;fake.user.update=async(q)=>q;
  assert.equal((await userService.deactivate(admin.id)).data.activo,false);
});
test('ambientes: crear, listar, actualizar y validar capacidad',async()=>{
  fake.room.create=async(q)=>q;fake.room.findMany=async(q)=>q;fake.room.update=async(q)=>q;
  assert.equal((await environmentService.create({nombre:'A',bloque:'B',capacidadPcs:0})).data.estado,'OPERATIVO');
  assert.equal((await environmentService.list()).orderBy.nombre,'asc');
  assert.equal((await environmentService.update(fixtureId,{estado:'MANTENIMIENTO'})).data.estado,'MANTENIMIENTO');
  assert.throws(()=>environmentService.create({nombre:'A',bloque:'B',capacidadPcs:-1}),errorCode('VALIDATION_ERROR'));
});
test('equipos: ambiente existente, filtro y actualización',async()=>{
  fake.room.findUnique=async()=>({id:fixtureId});fake.equipment.create=async(q)=>q;fake.equipment.findMany=async(q)=>q;fake.equipment.update=async(q)=>q;
  const body={placaSena:'S1',codigoActivo:'A1',tipo:'PC',environmentId:fixtureId};
  assert.equal((await equipmentService.create(body)).data.roomId,fixtureId);
  assert.deepEqual((await equipmentService.list(fixtureId)).where,{roomId:fixtureId});
  assert.equal((await equipmentService.update(fixtureId,{estado:'DAÑADO'})).data.estado,'DAÑADO');
  fake.room.findUnique=async()=>null;await assert.rejects(()=>equipmentService.create(body),errorCode('NOT_FOUND'));
});
test('novedades: autor del token, filtros, estados y serialización BigInt',async()=>{
  fake.equipment.findUnique=async()=>({id:fixtureId});
  fake.incident.create=async({data})=>({...data,id:123n});
  fake.incident.findMany=async({where})=>[{id:123n,...where}];
  fake.incident.update=async({where,data})=>({...where,...data});
  const body={equipmentId:fixtureId,descripcion:'Falla',prioridad:'CRITICA'};
  const row=await incidentService.create(guard,body);
  assert.equal(row.reportedBy,guard.id);assert.equal(row.id,'123');assert.equal(row.estado,'PENDIENTE');
  assert.doesNotThrow(()=>JSON.stringify(row));
  await assert.rejects(()=>incidentService.create(guard,{...body,reportedBy:admin.id}),errorCode('VALIDATION_ERROR'));
  assert.equal((await incidentService.list(instructor))[0].reportedBy,instructor.id);
  assert.equal((await incidentService.list(admin))[0].reportedBy,undefined);
  assert.deepEqual(await incidentService.update('123',{estado:'RESUELTO'}),{id:'123',estado:'RESUELTO'});
  await assert.rejects(()=>incidentService.update('123',{estado:'FAKE'}),errorCode('VALIDATION_ERROR'));
});
test('dashboard: contadores solicitados',async()=>{
  fake.user.count=async()=>10;fake.room.count=async(q)=>{assert.deepEqual(q.where,{estado:'OPERATIVO'});return 2;};
  fake.equipment.count=async()=>4;fake.incident.count=async(q)=>{assert.deepEqual(q.where,{prioridad:'CRITICA',estado:{not:'RESUELTO'}});return 1;};
  fake.$transaction=async(queries)=>Promise.all(queries);
  assert.deepEqual(await dashboardService.summary(),{usuarios:10,ambientesActivos:2,equiposOperativos:4,novedadesCriticasSinResolver:1});
});
test('validaciones: UUID, número de 64 bits, tipos y longitud de contraseña',()=>{
  assert.throws(()=>dto.uuid('bad'),errorCode('VALIDATION_ERROR'));
  assert.throws(()=>dto.numericId('9223372036854775808'),errorCode('VALIDATION_ERROR'));
  assert.equal(dto.numericId('9223372036854775807'),9223372036854775807n);
  assert.throws(()=>dto.password('a'.repeat(73)),errorCode('VALIDATION_ERROR'));
  assert.throws(()=>dto.bool('false','activo'),errorCode('VALIDATION_ERROR'));
});
