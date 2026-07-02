import teacherService from '../services/teacher.service.js';
import { sendSuccess, sendError } from '../utils/response.js';
import asyncHandler from '../middlewares/asyncHandler.js';

const getTeacherSchedule = asyncHandler(async (req, res) => {
    const userId = req.user.id;
    const schedule = await teacherService.getSchedule(userId);
    return sendSuccess(res, schedule, "Get teaching schedule successfully");
});

const getClasses = asyncHandler(async (req, res) => {
    const userId = req.user.id;
    const classes = await teacherService.getClasses(userId);
    return sendSuccess(res, classes, "Get classes successfully");
});

const updateScore = asyncHandler(async (req, res) => {
    const userId = req.user.id;
    const scores = await teacherService.updateScores(userId, req.body);
    return sendSuccess(res, scores, "Update scores successfully");
});

const uploadStudents = asyncHandler(async (req, res) => {
    const { classId } = req.body;
    if (!req.file) {
        return sendError(res, "No file uploaded", 400);
    }
    const count = await teacherService.uploadStudents(classId, req.file.buffer, req.user.id);
    return sendSuccess(res, { count }, `Uploaded ${count} students successfully`);
});


const getClassStudents = asyncHandler(async (req, res) => {
    const { className } = req.params;
    const students = await teacherService.getClassStudentsAndScores(className);
    return sendSuccess(res, students, "Get class students successfully");
});

const getDashboardStats = asyncHandler(async (req, res) => {
    const userId = req.user.id;
    const stats = await teacherService.getDashboardStats(userId);
    return sendSuccess(res, stats, "Get dashboard stats successfully");
});

const getProfile = asyncHandler(async (req, res) => {
    const userId = req.user.id;
    const profile = await teacherService.getProfile(userId);
    return sendSuccess(res, profile, "Get teacher profile successfully");
});

export {
    getProfile,
    getDashboardStats,
    getClassStudents,
getTeacherSchedule,
    getClasses,
    updateScore,
    uploadStudents
};
export default {
    getProfile,
    getDashboardStats,
    getClassStudents,
    getTeacherSchedule,
    getClasses,
    updateScore,
    uploadStudents
};
