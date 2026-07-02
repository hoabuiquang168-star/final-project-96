import express from 'express';
import teacherController from '../controllers/teacher.controller.js';
import { verifyToken } from '../middlewares/auth.middleware.js';
import { verifyRole } from '../middlewares/role.middleware.js';

const router = express.Router();

router.use(verifyToken);
router.use(verifyRole("teacher"));

// GET /api/teacher/schedule
router.get("/schedule", teacherController.getTeacherSchedule);
router.get("/dashboard-stats", teacherController.getDashboardStats);
router.get("/profile", teacherController.getProfile);

// GET /api/teacher/classes
router.get("/classes", teacherController.getClasses);
router.get("/classes/:className/students", teacherController.getClassStudents);

// PUT /api/teacher/scores
router.put("/scores", teacherController.updateScore);

export default router;
