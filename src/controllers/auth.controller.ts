import { RequestHandler } from 'express';
import { authService } from '../auth-container';
export class AuthController {
  static login:RequestHandler=async(req,res)=>{res.json({success:true,data:await authService.login(req.body)});};
  static me:RequestHandler=(req,res)=>{res.json({success:true,data:req.user});};
}
