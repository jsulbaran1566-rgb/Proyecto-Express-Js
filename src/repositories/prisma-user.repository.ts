import { PrismaClient } from '@prisma/client';
import { UserRepository } from './user.repository';
export class PrismaUserRepository implements UserRepository {
  constructor(private readonly database:PrismaClient) {}
  findByEmail(email:string) { return this.database.user.findUnique({where:{email},select:{id:true,email:true,nombre:true,rol:true,activo:true,passwordHash:true}}); }
}
