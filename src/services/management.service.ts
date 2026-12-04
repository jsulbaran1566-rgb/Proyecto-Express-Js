import bcrypt from 'bcryptjs';
import { Prisma } from '@prisma/client';
import { prisma } from '../db/prisma';
import { AuthenticatedUser } from '../auth/authenticated-user';
import { DomainError } from '../errors/domain.error';
import { fields, text, uuid, numericId, email, password, role, bool, capacity, choice, ROOM_STATES, EQUIPMENT_STATES, PRIORITIES, INCIDENT_STATES } from '../dtos/management.dto';

const publicUser = { id: true, email: true, nombre: true, rol: true, activo: true, createdAt: true } as const;
const instructorDirectory = { id: true, nombre: true, rol: true } as const;
function missing(label: string): never { throw new DomainError('NOT_FOUND', `${label} no existe.`); }
function forbidden(): never { throw new DomainError('FORBIDDEN', 'No tienes permiso para consultar este usuario.'); }
function incidentJson<T extends {id: bigint}>(incident: T) { return {...incident, id: incident.id.toString()}; }

// Las transacciones serializables evitan que dos bajas simultáneas dejen el sistema sin administrador.
async function changeUser(id: string, data: Prisma.UserUpdateInput) {
  return prisma.$transaction(async tx => {
    const current = await tx.user.findUnique({where: {id}, select: {rol: true, activo: true}});
    if (!current) missing('El usuario');
    if (current.rol === 'ADMIN' && current.activo && (data.activo === false || (typeof data.rol === 'string' && data.rol !== 'ADMIN'))) {
      if (await tx.user.count({where: {rol: 'ADMIN', activo: true}}) <= 1) throw new DomainError('CONFLICT', 'Debe quedar al menos un administrador activo.');
    }
    return tx.user.update({where: {id}, data, select: publicUser});
  }, {isolationLevel: Prisma.TransactionIsolationLevel.Serializable});
}
export const userService = {
  list(actor: AuthenticatedUser) {
    if (actor.rol === 'ADMIN') return prisma.user.findMany({select: publicUser, orderBy: {nombre: 'asc'}});
    if (actor.rol === 'GUARDA') return prisma.user.findMany({where: {rol: 'INSTRUCTOR', activo: true}, select: instructorDirectory, orderBy: {nombre: 'asc'}});
    return forbidden();
  },
  async detail(actor: AuthenticatedUser, rawId: unknown) {
    const id = uuid(rawId);
    if (actor.rol === 'ADMIN' || id === actor.id) {
      const result = await prisma.user.findUnique({where: {id}, select: publicUser});
      return result ?? missing('El usuario');
    }
    if (actor.rol !== 'GUARDA') return forbidden();
    const result = await prisma.user.findFirst({where: {id, rol: 'INSTRUCTOR', activo: true}, select: instructorDirectory});
    return result ?? forbidden();
  },
  async create(input: unknown) {
    const b = fields(input, ['nombre', 'email', 'rol', 'password'], ['nombre', 'email', 'rol', 'password']);
    const data = {nombre: text(b.nombre, 'nombre', 150), email: email(b.email), rol: role(b.rol), passwordHash: await bcrypt.hash(password(b.password), 12)};
    return prisma.user.create({data, select: publicUser});
  },
  async update(rawId: unknown, input: unknown) {
    const id = uuid(rawId);
    const b = fields(input, ['nombre', 'email', 'rol', 'activo', 'password']);
    const data: Prisma.UserUpdateInput = {};
    if ('nombre' in b) data.nombre = text(b.nombre, 'nombre', 150);
    if ('email' in b) data.email = email(b.email);
    if ('rol' in b) data.rol = role(b.rol);
    if ('activo' in b) data.activo = bool(b.activo, 'activo');
    if ('password' in b) data.passwordHash = await bcrypt.hash(password(b.password), 12);
    return changeUser(id, data);
  },
  deactivate(rawId: unknown) { return changeUser(uuid(rawId), {activo: false}); }
};
export const environmentService = {
  list() { return prisma.room.findMany({orderBy: {nombre: 'asc'}}); },
  create(input: unknown) {
    const b = fields(input, ['nombre', 'bloque', 'capacidadPcs', 'estado'], ['nombre', 'bloque', 'capacidadPcs']);
    return prisma.room.create({data: {nombre: text(b.nombre, 'nombre', 100), bloque: text(b.bloque, 'bloque', 50), capacidadPcs: capacity(b.capacidadPcs), estado: 'estado' in b ? choice(b.estado, 'estado', ROOM_STATES) : 'OPERATIVO'}});
  },
  update(rawId: unknown, input: unknown) {
    const id = uuid(rawId);
    const b = fields(input, ['nombre', 'bloque', 'capacidadPcs', 'estado']);
    const data: Prisma.RoomUpdateInput = {};
    if ('nombre' in b) data.nombre = text(b.nombre, 'nombre', 100);
    if ('bloque' in b) data.bloque = text(b.bloque, 'bloque', 50);
    if ('capacidadPcs' in b) data.capacidadPcs = capacity(b.capacidadPcs);
    if ('estado' in b) data.estado = choice(b.estado, 'estado', ROOM_STATES);
    return prisma.room.update({where: {id}, data});
  }
};
export const equipmentService = {
  list(environmentId: unknown) {
    const where = environmentId === undefined ? {} : {roomId: uuid(environmentId, 'environmentId')};
    return prisma.equipment.findMany({where, orderBy: {placaSena: 'asc'}});
  },
  async create(input: unknown) {
    const b = fields(input, ['placaSena', 'codigoActivo', 'tipo', 'environmentId', 'estado'], ['placaSena', 'codigoActivo', 'tipo', 'environmentId']);
    const roomId = uuid(b.environmentId, 'environmentId');
    const data = {placaSena: text(b.placaSena, 'placaSena', 50), codigoActivo: text(b.codigoActivo, 'codigoActivo', 100), tipo: text(b.tipo, 'tipo', 50), roomId, estado: 'estado' in b ? choice(b.estado, 'estado', EQUIPMENT_STATES) : 'OPERATIVO'};
    if (!await prisma.room.findUnique({where: {id: roomId}, select: {id: true}})) missing('El ambiente');
    return prisma.equipment.create({data});
  },
  async update(rawId: unknown, input: unknown) {
    const id = uuid(rawId);
    const b = fields(input, ['placaSena', 'codigoActivo', 'tipo', 'environmentId', 'estado']);
    const data: Prisma.EquipmentUncheckedUpdateInput = {};
    if ('placaSena' in b) data.placaSena = text(b.placaSena, 'placaSena', 50);
    if ('codigoActivo' in b) data.codigoActivo = text(b.codigoActivo, 'codigoActivo', 100);
    if ('tipo' in b) data.tipo = text(b.tipo, 'tipo', 50);
    if ('estado' in b) data.estado = choice(b.estado, 'estado', EQUIPMENT_STATES);
    if ('environmentId' in b) {
      const roomId = uuid(b.environmentId, 'environmentId');
      if (!await prisma.room.findUnique({where: {id: roomId}, select: {id: true}})) missing('El ambiente');
      data.roomId = roomId;
    }
    return prisma.equipment.update({where: {id}, data});
  }
};
export const incidentService = {
  async list(actor: AuthenticatedUser) {
    const rows = await prisma.incident.findMany({where: actor.rol === 'ADMIN' ? {} : {reportedBy: actor.id}, orderBy: {createdAt: 'desc'}});
    return rows.map(incidentJson);
  },
  async create(actor: AuthenticatedUser, input: unknown) {
    const b = fields(input, ['equipmentId', 'descripcion', 'prioridad'], ['equipmentId', 'descripcion', 'prioridad']);
    const equipmentId = uuid(b.equipmentId, 'equipmentId');
    const data = {equipmentId, descripcion: text(b.descripcion, 'descripcion', 4000), prioridad: choice(b.prioridad, 'prioridad', PRIORITIES), reportedBy: actor.id, estado: 'PENDIENTE'};
    if (!await prisma.equipment.findUnique({where: {id: equipmentId}, select: {id: true}})) missing('El equipo');
    return incidentJson(await prisma.incident.create({data}));
  },
  async update(rawId: unknown, input: unknown) {
    const id = numericId(rawId);
    const b = fields(input, ['estado'], ['estado']);
    return incidentJson(await prisma.incident.update({where: {id}, data: {estado: choice(b.estado, 'estado', INCIDENT_STATES)}}));
  }
};
export const dashboardService = {
  async summary() {
    const [usuarios, ambientesActivos, equiposOperativos, novedadesCriticasSinResolver] = await prisma.$transaction([
      prisma.user.count(), prisma.room.count({where: {estado: 'OPERATIVO'}}), prisma.equipment.count({where: {estado: 'OPERATIVO'}}), prisma.incident.count({where: {prioridad: 'CRITICA', estado: {not: 'RESUELTO'}}})
    ]);
    return {usuarios, ambientesActivos, equiposOperativos, novedadesCriticasSinResolver};
  }
};
