import { RequestHandler } from 'express';
import { environmentService } from '../services/management.service';

export class EnvironmentController {
  static getEnvironments: RequestHandler = async (req, res) => {
    res.status(200).json({success: true, data: await environmentService.list()});
  };
  static createEnvironment: RequestHandler = async (req, res) => {
    res.status(201).json({success: true, data: await environmentService.create(req.body)});
  };
  static updateEnvironment: RequestHandler<{id: string}> = async (req, res) => {
    res.status(200).json({success: true, data: await environmentService.update(req.params.id, req.body)});
  };
}
