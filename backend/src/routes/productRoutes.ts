import { Router } from 'express';
import {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct
} from '../controllers/productController';
import { authenticateJWT, authorizeRoles } from '../middleware/auth';

const router = Router();

router.use(authenticateJWT);

router.get('/', getProducts);
router.get('/:id', getProductById);
router.post('/', authorizeRoles('Admin', 'Warehouse'), createProduct);
router.put('/:id', authorizeRoles('Admin', 'Warehouse'), updateProduct);
router.delete('/:id', authorizeRoles('Admin'), deleteProduct);

export default router;
