import { Router } from 'express';
import { UserController } from '../controllers/user.controller';
import { authenticate, authorize } from '../middlewares/auth.middleware';

const router = Router();
router.use(authenticate);
router.get('/', authorize('GUARDA', 'ADMIN'), UserController.getUsers);
router.post('/', authorize('ADMIN'), UserController.createUser);
router.get('/:id', authorize('INSTRUCTOR', 'GUARDA', 'ADMIN'), UserController.getUserById);
router.patch('/:id/deactivate', authorize('ADMIN'), UserController.deactivateUser);
router.patch('/:id', authorize('ADMIN'), UserController.updateUser);
export default router;
