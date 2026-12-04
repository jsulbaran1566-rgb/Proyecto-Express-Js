import { AuthenticatedUser } from './authenticated-user';
import { DomainError } from '../errors/domain.error';
export function identity(req: { user?: AuthenticatedUser }): AuthenticatedUser {
  if (!req.user) throw new DomainError('UNAUTHORIZED', 'Debes iniciar sesión.');
  return req.user;
}
