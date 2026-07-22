import { Router } from 'express';
import {
  getInventoryOverview,
  addStockMovement,
  getStockMovements
} from '../controllers/inventoryController';
import { authenticateJWT, authorizeRoles } from '../middleware/auth';

const router = Router();

router.use(authenticateJWT);

router.get('/', getInventoryOverview);
router.get('/movements', getStockMovements);
router.post('/movement', authorizeRoles('Admin', 'Warehouse'), addStockMovement);

export default router;
