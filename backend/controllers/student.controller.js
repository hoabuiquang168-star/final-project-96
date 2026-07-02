import studentService from '../services/student.service.js';
import { sendSuccess, sendError } from '../utils/response.js';
import asyncHandler from '../middlewares/asyncHandler.js';

/**
 * Controller to get student profile
 */
const getProfile = asyncHandler(async (req, res) => {
  try {
    const student = await studentService.getProfile(req.user.id);
    return sendSuccess(res, student, "Student profile retrieved successfully");
  } catch (error) {
    return sendError(res, error.message, null, 404);
  }
});

/**
 * Controller to get student scores
 */
const getScores = asyncHandler(async (req, res) => {
  try {
    const student = await studentService.getProfile(req.user.id);
    const scores = await studentService.getScores(student.studentCode || student.studentId || student.username);
    return sendSuccess(res, scores, "Student scores retrieved successfully");
  } catch (error) {
    return sendError(res, error.message, null, 404);
  }
});

/**
 * Controller to get student schedule
 */
const getSchedule = asyncHandler(async (req, res) => {
  try {
    const student = await studentService.getProfile(req.user.id);
    const classToQuery = student.classId || student.className;
    if (!classToQuery) {
      return sendError(res, 'Student is not assigned to any class', null, 400);
    }
    const schedule = await studentService.getSchedule(classToQuery);
    return sendSuccess(res, schedule, "Student schedule retrieved successfully");
  } catch (error) {
    return sendError(res, error.message, null, 404);
  }
});

/**
 * Controller to get student materials
 */
const getMaterials = asyncHandler(async (req, res) => {
  try {
    const student = await studentService.getProfile(req.user.id);
    const classToQuery = student.classId || student.className;
    if (!classToQuery) {
      return sendError(res, 'Student is not assigned to any class', null, 400);
    }
    const materials = await studentService.getMaterials(classToQuery);
    return sendSuccess(res, materials, "Student materials retrieved successfully");
  } catch (error) {
    return sendError(res, error.message, null, 404);
  }
});

export {
  getProfile,
  getScores,
  getSchedule,
  getMaterials
};
export default {
  getProfile,
  getScores,
  getSchedule,
  getMaterials
};
