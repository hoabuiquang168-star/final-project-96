import express from 'express';
import dashboardController from '../controllers/dashboard.controller.js';
import { verifyToken } from '../middlewares/auth.middleware.js';
import { verifyRole } from '../middlewares/role.middleware.js';

const router = express.Router();

// Apply auth middleware
router.use(verifyToken);
router.use(verifyRole("admin"));

// GET /api/admin/dashboard/stats
router.get("/stats", dashboardController.getDashboardStats);

export default router;
