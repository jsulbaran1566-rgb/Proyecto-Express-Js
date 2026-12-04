import { DomainError } from '../errors/domain.error';
import { isUserRole } from '../auth/roles';

export function invalid(message: string): never { throw new DomainError('VALIDATION_ERROR', message); }
export function fields(value: unknown, allowed: string[], required: string[] = []): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) invalid('Se requiere un objeto JSON.');
  const body = value as Record<string, unknown>;
  const keys = Object.keys(body);
  if (!keys.length || keys.some(k => !allowed.includes(k)) || required.some(k => !Object.hasOwn(body, k))) invalid('Campos requeridos faltantes o campos no permitidos.');
  return body;
}
export function text(value: unknown, name: string, max: number): string {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > max) invalid(`${name} debe contener entre 1 y ${max} caracteres.`);
  return value.trim();
}
export function uuid(value: unknown, name = 'id'): string {
  if (typeof value !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)) invalid(`${name} debe ser un UUID válido.`);
  return value.toLowerCase();
}
export function numericId(value: unknown): bigint {
  if (typeof value !== 'string' || !/^[1-9]\d{0,18}$/.test(value) || BigInt(value) > 9223372036854775807n) invalid('Identificador inválido.');
  return BigInt(value);
}
export function email(value: unknown): string {
  const result = text(value, 'email', 255).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(result)) invalid('Correo inválido.');
  return result;
}
export function password(value: unknown): string {
  if (typeof value !== 'string' || value.trim().length < 8 || Buffer.byteLength(value, 'utf8') > 72) invalid('La contraseña debe tener al menos 8 caracteres y máximo 72 bytes.');
  return value;
}
export function role(value: unknown) {
  if (!isUserRole(value)) invalid('Rol inválido: ADMIN, GUARDA o INSTRUCTOR.');
  return value;
}
export function bool(value: unknown, name: string): boolean {
  if (typeof value !== 'boolean') invalid(`${name} debe ser booleano.`);
  return value;
}
export function capacity(value: unknown): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0 || value > 2147483647) invalid('capacidadPcs debe ser un entero no negativo.');
  return value;
}
export function choice<T extends string>(value: unknown, name: string, choices: readonly T[]): T {
  const match = choices.find(item => item === value);
  if (!match) invalid(`${name} debe ser uno de: ${choices.join(', ')}.`);
  return match;
}
// El SQL no fija estos catálogos; son decisiones explícitas de la aplicación.
export const ROOM_STATES = ['OPERATIVO', 'MANTENIMIENTO', 'INACTIVO'] as const;
export const EQUIPMENT_STATES = ['OPERATIVO', 'MANTENIMIENTO', 'DAÑADO', 'INACTIVO'] as const;
export const PRIORITIES = ['BAJA', 'MEDIA', 'ALTA', 'CRITICA'] as const;
export const INCIDENT_STATES = ['PENDIENTE', 'EN_PROCESO', 'RESUELTO'] as const;
