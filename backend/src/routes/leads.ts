import express from 'express';
import {
  getLeads,
  getLead,
  createLead,
  updateLead,
  deleteLead,
  deleteLeads,
  exportLeads,
} from '../controllers/leads';
import { protect, authorize } from '../middleware/auth';

const router = express.Router();

router.use(protect); // All lead routes are protected

router.get('/export', exportLeads);

router
  .route('/')
  .get(getLeads)
  .post(createLead)
  .delete(deleteLeads);

router
  .route('/:id')
  .get(getLead)
  .put(updateLead)
  .delete(deleteLead);

export default router;
