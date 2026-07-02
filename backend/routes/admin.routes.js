import express from 'express';
import adminController from '../controllers/admin.controller.js';
import upload from '../config/multer.js';

import { verifyToken } from '../middlewares/auth.middleware.js';
import { verifyRole } from '../middlewares/role.middleware.js';

const router = express.Router();

// Apply auth middleware to all admin routes
router.use(verifyToken);
router.use(verifyRole("admin"));

// Routes for Students
router.get("/students", adminController.getStudents);
router.post("/students", adminController.createStudent);
router.put("/students/:id", adminController.updateStudent);
router.delete("/students/:id", adminController.deleteStudent);
router.get("/students/:studentId/scores", adminController.getStudentScores);

// Routes for Teachers
router.get("/teachers", adminController.getTeachers);
router.post("/teachers", adminController.createTeacher);
router.put("/teachers/:id", adminController.updateTeacher);
router.delete("/teachers/:id", adminController.deleteTeacher);

// Auxiliary
router.get("/classes", adminController.getClasses);
router.get("/subjects", adminController.getSubjects);

// Routes for Schedules
router.get("/schedules", adminController.getSchedules);
router.post("/schedules", adminController.createSchedule);
router.put("/schedules/:id", adminController.updateSchedule);
router.delete("/schedules/:id", adminController.deleteSchedule);

export default router;
