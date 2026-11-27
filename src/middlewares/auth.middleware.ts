import { RequestHandler } from 'express';
import { verifyToken } from '../auth/jwt';
import { UserRole } from '../auth/roles';
import { DomainError } from '../errors/domain.error';
export const authenticate:RequestHandler=(req,_res,next)=>{
  const match=/^Bearer ([^\s]+)$/i.exec(req.headers.authorization??'');
  if(!match){next(new DomainError('UNAUTHORIZED','Debes iniciar sesión para continuar.'));return;}
  try {req.user=verifyToken(match[1]);} catch {next(new DomainError('UNAUTHORIZED','Token inválido o expirado.'));return;}
  next();
};
export const authorize=(...roles:UserRole[]):RequestHandler=>(req,_res,next)=>{
  if(!req.user){next(new DomainError('UNAUTHORIZED','Debes iniciar sesión.'));return;}
  if(!roles.includes(req.user.rol)){next(new DomainError('FORBIDDEN','No tienes permiso para esta acción.'));return;}
  next();
};
