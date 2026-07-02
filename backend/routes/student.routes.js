import express from 'express';
import studentController from '../controllers/student.controller.js';
import { verifyToken } from '../middlewares/auth.middleware.js';
import { verifyRole } from '../middlewares/role.middleware.js';

const router = express.Router();

// Apply auth middleware to all student routes
router.use(verifyToken);
router.use(verifyRole("student"));

// GET /api/student/profile
router.get("/profile", studentController.getProfile);

// GET /api/student/scores
router.get("/scores", studentController.getScores);

// GET /api/student/schedule
router.get("/schedule", studentController.getSchedule);

// GET /api/student/materials
router.get("/materials", studentController.getMaterials);

export default router;
