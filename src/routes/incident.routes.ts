import { Router } from 'express';
import { IncidentController } from '../controllers/incident.controller';
import { authenticate, authorize } from '../middlewares/auth.middleware';

const router = Router();
router.use(authenticate);
router.get('/', authorize('INSTRUCTOR', 'GUARDA', 'ADMIN'), IncidentController.getIncidents);
router.post('/', authorize('INSTRUCTOR', 'GUARDA', 'ADMIN'), IncidentController.createIncident);
router.patch('/:id', authorize('ADMIN'), IncidentController.updateIncident);
export default router;
