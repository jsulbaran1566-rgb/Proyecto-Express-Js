import { prisma } from './db/prisma';
import { PrismaUserRepository } from './repositories/prisma-user.repository';
import { AuthService } from './services/auth.service';
export const authService=new AuthService(new PrismaUserRepository(prisma));
