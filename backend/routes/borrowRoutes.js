import { Router } from 'express';
import {
  acceptBorrowRequest,
  cancelBorrowRequest,
  checkItemAvailability,
  confirmReturn,
  createBorrowRequest,
  getOverdueBorrowRequests,
  getItemBookingCalendar,
  getMyBorrowRequests,
  getReceivedBorrowRequests,
  markBorrowed,
  rejectBorrowRequest,
  requestReturn,
} from '../controllers/borrowController.js';
import authMiddleware from '../middleware/authMiddleware.js';

const borrowRoutes = Router();

borrowRoutes.use(authMiddleware);

borrowRoutes.post('/', createBorrowRequest);
borrowRoutes.get('/my-requests', getMyBorrowRequests);
borrowRoutes.get('/received', getReceivedBorrowRequests);
borrowRoutes.get('/overdue', getOverdueBorrowRequests);
borrowRoutes.get('/availability/:itemId', checkItemAvailability);
borrowRoutes.get('/calendar/:itemId', getItemBookingCalendar);
borrowRoutes.put('/:id/accept', acceptBorrowRequest);
borrowRoutes.put('/:id/reject', rejectBorrowRequest);
borrowRoutes.put('/:id/cancel', cancelBorrowRequest);
borrowRoutes.put('/:id/borrow', markBorrowed);
borrowRoutes.put('/:id/return', requestReturn);
borrowRoutes.put('/:id/confirm-return', confirmReturn);

export default borrowRoutes;
