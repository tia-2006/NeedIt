import { Router } from 'express';
import {
  addItem,
  deleteItem,
  getAllItems,
  getMyItems,
  getSingleItem,
  searchItems,
  updateItem,
} from '../controllers/itemController.js';
import authMiddleware from '../middleware/authMiddleware.js';

const itemRoutes = Router();

itemRoutes.post('/', authMiddleware, addItem);
itemRoutes.get('/', getAllItems);
itemRoutes.get('/my-items', authMiddleware, getMyItems);
itemRoutes.get('/search', searchItems);
itemRoutes.get('/:id', getSingleItem);
itemRoutes.put('/:id', authMiddleware, updateItem);
itemRoutes.delete('/:id', authMiddleware, deleteItem);

export default itemRoutes;
