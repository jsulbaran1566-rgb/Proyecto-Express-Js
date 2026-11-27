import { Request,RequestHandler } from 'express';
import { loanService } from '../container';
import { DomainError } from '../errors/domain.error';
import { AuthenticatedUser } from '../auth/authenticated-user';
function identity(req:{user?:AuthenticatedUser}){if(!req.user)throw new DomainError('UNAUTHORIZED','Debes iniciar sesión.');return req.user;}
function ownership(user:AuthenticatedUser){return user.rol==='INSTRUCTOR'?{instructorId:user.id}:user.rol==='GUARDA'?{guardaId:user.id}:{};}
export class LoanController {
 static createLoan:RequestHandler=async(req,res)=>{const user=identity(req);res.status(201).json({success:true,data:await loanService.createLoan({...req.body,guardaId:user.id})});};
 static getLoansByFilter:RequestHandler=async(req,res)=>{const user=identity(req);const roomId=req.query.roomId;res.json({success:true,data:await loanService.getLoans({...ownership(user),...(typeof roomId==='string'?{roomId}:{})})});};
 static getLoanById:RequestHandler<{id:string}>=async(req,res)=>{res.json({success:true,data:await loanService.getLoanDetail(req.params.id,ownership(identity(req)))});};
 static acceptLoanInventory:RequestHandler<{id:string}>=async(req,res)=>{res.json({success:true,data:await loanService.acceptLoan(req.params.id,identity(req).id)});};
}
