import { RequestHandler } from 'express';
import { DomainError } from '../errors/domain.error';
export const validateLogin:RequestHandler=(req,_res,next)=>{
  const b=req.body;
  if(!b||typeof b!=='object'||Array.isArray(b)||!Object.keys(b).every(k=>['email','password'].includes(k))||typeof b.email!=='string'||b.email.length>255||!/^\S+@\S+\.\S+$/.test(b.email.trim())||typeof b.password!=='string'||!b.password.length||Buffer.byteLength(b.password,'utf8')>72){next(new DomainError('VALIDATION_ERROR','Correo o contraseña inválidos.'));return;}
  next();
};
