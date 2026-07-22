import { Router } from 'express';
import {
  getCustomers,
  getCustomerById,
  createCustomer,
  updateCustomer,
  deleteCustomer
} from '../controllers/customerController';
import { authenticateJWT, authorizeRoles } from '../middleware/auth';

const router = Router();

router.use(authenticateJWT);

router.get('/', getCustomers);
router.get('/:id', getCustomerById);
router.post('/', authorizeRoles('Admin', 'Sales'), createCustomer);
router.put('/:id', authorizeRoles('Admin', 'Sales'), updateCustomer);
router.delete('/:id', authorizeRoles('Admin'), deleteCustomer);

export default router;
