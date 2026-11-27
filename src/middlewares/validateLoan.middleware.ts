import { RequestHandler } from 'express';
import { DomainError } from '../errors/domain.error';
const uuid=(v:unknown):v is string=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
export const validateLoanPayload:RequestHandler=(req,_res,next)=>{
 const b=req.body; if(!b||typeof b!=='object'||Array.isArray(b)||!Object.keys(b).every(k=>['roomId','instructorId','numeroPc'].includes(k))||!uuid(b.roomId)||!uuid(b.instructorId)||!Number.isInteger(b.numeroPc)||b.numeroPc<1||b.numeroPc>2147483647){next(new DomainError('VALIDATION_ERROR','Datos del préstamo inválidos.'));return;} next();
};
export const validateLoanIdParameter:RequestHandler<{id:string}>=(req,_res,next)=>{const id=req.params.id;if(!/^[1-9]\d*$/.test(id)||id.length>19||BigInt(id)>9223372036854775807n){next(new DomainError('VALIDATION_ERROR','Identificador inválido.'));return;}next();};
export const validateLoanSearchQuery:RequestHandler=(req,_res,next)=>{if(req.query.roomId!==undefined&&!uuid(req.query.roomId)){next(new DomainError('VALIDATION_ERROR','roomId debe ser un UUID válido.'));return;}next();};
