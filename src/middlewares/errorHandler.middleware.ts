import { ErrorRequestHandler } from 'express';
import { Prisma } from '@prisma/client';
import { DomainError } from '../errors/domain.error';
const status = {VALIDATION_ERROR: 400, NOT_FOUND: 404, CONFLICT: 409, UNAUTHORIZED: 401, FORBIDDEN: 403};
export const globalErrorHandler: ErrorRequestHandler = (err, _req, res, next) => {
  if (res.headersSent) { next(err); return; }
  if (err instanceof DomainError) { res.status(status[err.code]).json({success: false, code: err.code, error: err.message}); return; }
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') { res.status(409).json({success: false, code: 'CONFLICT', error: 'Ya existe un registro con esos datos únicos.'}); return; }
    if (err.code === 'P2025') { res.status(404).json({success: false, code: 'NOT_FOUND', error: 'El registro no existe.'}); return; }
    if (['P2000', 'P2003', 'P2004'].includes(err.code)) { res.status(400).json({success: false, code: 'VALIDATION_ERROR', error: 'Datos o relaciones inválidos.'}); return; }
    if (err.code === 'P2034') { res.status(409).json({success: false, code: 'CONFLICT', error: 'Conflicto de operaciones simultáneas. Vuelve a intentar.'}); return; }
  }
  if (err?.type === 'entity.parse.failed') { res.status(400).json({success: false, error: 'JSON malformado.'}); return; }
  // No escribir datos de consultas, contraseñas o cadenas de conexión en logs.
  console.error('Error interno:', err instanceof Error ? err.name : 'Error desconocido');
  res.status(500).json({success: false, error: 'Error interno del servidor'});
};
