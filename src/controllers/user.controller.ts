import { RequestHandler } from 'express';
import { userService } from '../services/management.service';
import { identity } from '../auth/identity';

export class UserController {
  static getUsers: RequestHandler = async (req, res) => {
    res.status(200).json({success: true, data: await userService.list(identity(req))});
  };
  static createUser: RequestHandler = async (req, res) => {
    res.status(201).json({success: true, data: await userService.create(req.body)});
  };
  static getUserById: RequestHandler<{id: string}> = async (req, res) => {
    res.status(200).json({success: true, data: await userService.detail(identity(req), req.params.id)});
  };
  static updateUser: RequestHandler<{id: string}> = async (req, res) => {
    res.status(200).json({success: true, data: await userService.update(req.params.id, req.body)});
  };
  static deactivateUser: RequestHandler<{id: string}> = async (req, res) => {
    res.status(200).json({success: true, data: await userService.deactivate(req.params.id)});
  };
}
