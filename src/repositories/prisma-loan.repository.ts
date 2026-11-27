import { Loan as PrismaLoan, Prisma, PrismaClient } from '@prisma/client';
import { ICreateLoanDTO } from '../dtos/loan.dto';
import { DomainError } from '../errors/domain.error';
import { Loan, LoanFilters, LoanRepository, LoanStatus } from './loan.repository';
export class PrismaLoanRepository implements LoanRepository {
 constructor(private readonly database:PrismaClient) {}
 async isActiveInstructor(id:string):Promise<boolean> { return (await this.database.user.findFirst({where:{id,rol:"INSTRUCTOR",activo:true},select:{id:true}}))!==null; }
 async create(input:ICreateLoanDTO):Promise<Loan> {
  try { return this.toDomain(await this.database.loan.create({data:input})); }
  catch(error) { if(error instanceof Prisma.PrismaClientKnownRequestError && ['P2003','P2004'].includes(error.code)) throw new DomainError('VALIDATION_ERROR','Datos o relaciones del préstamo inválidos.'); throw error; }
 }
 async findAll(filters:LoanFilters={}):Promise<Loan[]> {
  return (await this.database.loan.findMany({where:{...filters},orderBy:{createdAt:'desc'}})).map(loan=>this.toDomain(loan));
 }
 async findById(id:string):Promise<Loan|null> { const loan=await this.database.loan.findUnique({where:{id:BigInt(id)}}); return loan?this.toDomain(loan):null; }
 async updateStatus(id:string,expectedStatus:LoanStatus,status:LoanStatus,instructorId:string):Promise<Loan|null> {
  const result=await this.database.loan.updateMany({where:{id:BigInt(id),estado:expectedStatus,instructorId},data:{estado:status,acceptedAt:status==='APROBADO_Y_FIRMADO'?new Date():null}});
  return result.count===0?null:this.findById(id);
 }
 private toDomain(loan:PrismaLoan):Loan {
  if(loan.estado!=='PENDIENTE_APROBACION' && loan.estado!=='APROBADO_Y_FIRMADO') throw new Error('Estado inválido en base de datos');
  return {...loan,id:loan.id.toString(),estado:loan.estado,createdAt:loan.createdAt.toISOString(),acceptedAt:loan.acceptedAt?.toISOString()??null};
 }
}
