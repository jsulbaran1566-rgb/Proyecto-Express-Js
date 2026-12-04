import { RequestHandler } from 'express';
import { equipmentService } from '../services/management.service';

export class EquipmentController {
  static getEquipment: RequestHandler = async (req, res) => {
    res.status(200).json({success: true, data: await equipmentService.list(req.query.environmentId)});
  };
  static createEquipment: RequestHandler = async (req, res) => {
    res.status(201).json({success: true, data: await equipmentService.create(req.body)});
  };
  static updateEquipment: RequestHandler<{id: string}> = async (req, res) => {
    res.status(200).json({success: true, data: await equipmentService.update(req.params.id, req.body)});
  };
}
