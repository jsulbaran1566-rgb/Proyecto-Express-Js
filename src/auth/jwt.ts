import jwt from 'jsonwebtoken';
import { AuthenticatedUser } from './authenticated-user';
import { isUserRole } from './roles';
const issuer = 'controllabs-api', audience = 'controllabs-client';
export const TOKEN_SECONDS = 900;
function secret(): string {
  const value = process.env.JWT_SECRET;
  if (!value || Buffer.byteLength(value, 'utf8') < 32) throw new Error('JWT_SECRET requiere al menos 32 bytes.');
  return value;
}
export function signToken(user: AuthenticatedUser): string {
  return jwt.sign({email:user.email,rol:user.rol},secret(),{subject:user.id,algorithm:'HS256',issuer,audience,expiresIn:TOKEN_SECONDS});
}
export function verifyToken(token: string): AuthenticatedUser {
  const value=jwt.verify(token,secret(),{algorithms:['HS256'],issuer,audience});
  if(typeof value==='string'||typeof value.sub!=='string'||typeof value.email!=='string'||!isUserRole(value.rol)||typeof value.exp!=='number') throw new Error('Token inválido');
  return {id:value.sub,email:value.email,rol:value.rol};
}
