import { Router } from 'express';
import {
  deleteReview,
  getItemReviews,
  getUserReviews,
  submitReview,
} from '../controllers/reviewController.js';
import authMiddleware from '../middleware/authMiddleware.js';

const reviewRoutes = Router();

reviewRoutes.post('/', authMiddleware, submitReview);
reviewRoutes.get('/user/:userId', getUserReviews);
reviewRoutes.get('/item/:itemId', getItemReviews);
reviewRoutes.delete('/:id', authMiddleware, deleteReview);

export default reviewRoutes;
