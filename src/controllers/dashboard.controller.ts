import { RequestHandler } from 'express';
import { dashboardService } from '../services/management.service';

export class DashboardController {
  static getSummary: RequestHandler = async (req, res) => {
    res.status(200).json({success: true, data: await dashboardService.summary()});
  };
}
