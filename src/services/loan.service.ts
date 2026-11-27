import { ICreateLoanDTO } from '../dtos/loan.dto';
import { DomainError } from '../errors/domain.error';
import { LoanRepository, LoanFilters } from '../repositories/loan.repository';
export class LoanService {
 constructor(private readonly repository:LoanRepository) {}
 async createLoan(input:ICreateLoanDTO){if(!(await this.repository.isActiveInstructor(input.instructorId))) throw new DomainError('VALIDATION_ERROR','El instructor seleccionado no existe o no está activo.');return this.repository.create(input);}
 getLoans(filters:LoanFilters={}){return this.repository.findAll(filters);}
 async getLoanDetail(id:string,ownership:Pick<LoanFilters,'instructorId'|'guardaId'>={}){const loan=await this.repository.findById(id);if(!loan)throw new DomainError('NOT_FOUND',`No existe el préstamo ${id}.`);if((ownership.instructorId&&loan.instructorId!==ownership.instructorId)||(ownership.guardaId&&loan.guardaId!==ownership.guardaId))throw new DomainError('FORBIDDEN','No tienes permiso para consultar este préstamo.');return loan;}
 async acceptLoan(id:string,instructorId:string){await this.getLoanDetail(id,{instructorId});const loan=await this.repository.updateStatus(id,'PENDIENTE_APROBACION','APROBADO_Y_FIRMADO',instructorId);if(loan)return loan;await this.getLoanDetail(id,{instructorId});throw new DomainError('CONFLICT','El préstamo ya fue aceptado.');}
}
