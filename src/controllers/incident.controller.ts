import { RequestHandler } from 'express';
import { incidentService } from '../services/management.service';
import { identity } from '../auth/identity';

export class IncidentController {
  static getIncidents: RequestHandler = async (req, res) => {
    res.status(200).json({success: true, data: await incidentService.list(identity(req))});
  };
  static createIncident: RequestHandler = async (req, res) => {
    res.status(201).json({success: true, data: await incidentService.create(identity(req), req.body)});
  };
  static updateIncident: RequestHandler<{id: string}> = async (req, res) => {
    res.status(200).json({success: true, data: await incidentService.update(req.params.id, req.body)});
  };
}
