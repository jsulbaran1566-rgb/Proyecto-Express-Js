import bcrypt from 'bcryptjs';
import { LoginDTO } from '../dtos/auth.dto';
import { UserRepository } from '../repositories/user.repository';
import { DomainError } from '../errors/domain.error';
import { isUserRole } from '../auth/roles';
import { signToken,TOKEN_SECONDS } from '../auth/jwt';
export class AuthService {
  constructor(private readonly repository:UserRepository) {}
  async login(input:LoginDTO) {
    const record=await this.repository.findByEmail(input.email.trim().toLowerCase());
    if(!record || !record.activo || !record.passwordHash || !isUserRole(record.rol) || !(await bcrypt.compare(input.password,record.passwordHash))) throw new DomainError('UNAUTHORIZED','Credenciales incorrectas.');
    const user={id:record.id,email:record.email,rol:record.rol};
    return {accessToken:signToken(user),tokenType:'Bearer',expiresIn:TOKEN_SECONDS,user:{...user,nombre:record.nombre}};
  }
}
