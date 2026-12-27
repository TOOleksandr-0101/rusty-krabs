import express from 'express';
import validateID from '../middleware/validateID.js';
import {
  createBurgerItem,
  deleteBurgerItem,
  getBurger,
  listBurgers,
  updateBurgerItem,
} from '../controllers/burgerController.js';

const router = express.Router();

router.get('/', listBurgers);
router.post('/', createBurgerItem);
router.get('/:id', validateID, getBurger);
router.put('/:id', validateID, updateBurgerItem);
router.delete('/:id', validateID, deleteBurgerItem);

export default router;
