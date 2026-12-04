import { RequestHandler } from 'express';
import { verifyToken } from '../auth/jwt';
import { isUserRole, UserRole } from '../auth/roles';
import { DomainError } from '../errors/domain.error';
import { prisma } from '../db/prisma';
import { AuthenticatedUser } from '../auth/authenticated-user';
export const authenticate: RequestHandler = async (req, _res, next) => {
  const match = /^Bearer ([^\s]+)$/i.exec(req.headers.authorization ?? '');
  if (!match) { next(new DomainError('UNAUTHORIZED', 'Debes iniciar sesión para continuar.')); return; }
  let claims: AuthenticatedUser;
  try { claims = verifyToken(match[1]); }
  catch { next(new DomainError('UNAUTHORIZED', 'Token inválido o expirado.')); return; }
  // La identidad y el rol deben seguir vigentes en PostgreSQL.
  const user = await prisma.user.findUnique({where: {id: claims.id}, select: {id: true, email: true, rol: true, activo: true}});
  if (!user || !user.activo || !isUserRole(user.rol) || user.rol !== claims.rol || user.email !== claims.email) {
    next(new DomainError('UNAUTHORIZED', 'La cuenta cambió o está inactiva. Inicia sesión nuevamente.')); return;
  }
  req.user = {id: user.id, email: user.email, rol: user.rol};
  next();
};
export const authorize = (...roles: UserRole[]): RequestHandler => (req, _res, next) => {
  if (!req.user) { next(new DomainError('UNAUTHORIZED', 'Debes iniciar sesión.')); return; }
  if (!roles.includes(req.user.rol)) { next(new DomainError('FORBIDDEN', 'No tienes permiso para esta acción.')); return; }
  next();
};
