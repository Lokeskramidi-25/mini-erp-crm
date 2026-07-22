import { Router } from 'express';
import {
  getChallans,
  getChallanById,
  createChallan,
  confirmChallan,
  updateChallanStatus,
  deleteChallan,
  getNextChallanNumber
} from '../controllers/challanController';
import { authenticateJWT, authorizeRoles } from '../middleware/auth';

const router = Router();

router.use(authenticateJWT);

router.get('/', getChallans);
router.get('/next-number', getNextChallanNumber);
router.get('/:id', getChallanById);
router.post('/', authorizeRoles('Admin', 'Sales'), createChallan);
router.post('/:id/confirm', authorizeRoles('Admin', 'Sales', 'Warehouse'), confirmChallan);
router.patch('/:id/status', authorizeRoles('Admin', 'Warehouse', 'Accounts'), updateChallanStatus);
router.delete('/:id', authorizeRoles('Admin', 'Sales'), deleteChallan);

export default router;
