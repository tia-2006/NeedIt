import { Router } from 'express';
import {
  getMyProfile,
  getPublicProfile,
  updateMyProfile,
} from '../controllers/userController.js';
import authMiddleware from '../middleware/authMiddleware.js';

const userRoutes = Router();

userRoutes.get('/me', authMiddleware, getMyProfile);
userRoutes.put('/me', authMiddleware, updateMyProfile);
userRoutes.get('/:id', getPublicProfile);

export default userRoutes;
