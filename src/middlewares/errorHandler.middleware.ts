import { ErrorRequestHandler } from 'express';
import { DomainError } from '../errors/domain.error';
const status={VALIDATION_ERROR:400,NOT_FOUND:404,CONFLICT:409,UNAUTHORIZED:401,FORBIDDEN:403};
export const globalErrorHandler:ErrorRequestHandler=(err,_req,res,next)=>{if(res.headersSent){next(err);return;}if(err instanceof DomainError){res.status(status[err.code]).json({success:false,code:err.code,error:err.message});return;}if(err?.type==='entity.parse.failed'){res.status(400).json({success:false,error:'JSON malformado.'});return;}console.error(err);res.status(500).json({success:false,error:'Error interno del servidor'});};
