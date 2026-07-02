import adminService from '../services/admin.service.js';
import { sendSuccess, sendError } from '../utils/response.js';
import asyncHandler from '../middlewares/asyncHandler.js';

/**
 * Controller to get list of students
 */
const getStudents = asyncHandler(async (req, res) => {
  const result = await adminService.getStudents(req.query);
  return sendSuccess(res, result, "Students retrieved successfully");
});

/**
 * Controller to get list of teachers
 */
const getTeachers = asyncHandler(async (req, res) => {
  const result = await adminService.getTeachers(req.query);
  return sendSuccess(res, result, "Teachers retrieved successfully");
});

/**
 * Controller to upload and import teachers via Excel
 */
const uploadTeachers = asyncHandler(async (req, res) => {
  if (!req.file) {
    return sendError(res, "No file uploaded. Please upload an Excel file.", null, 400);
  }

  const result = await adminService.importTeachersFromExcel(req.file.buffer);
  
  if (result.errorCount > 0 && result.successCount === 0) {
    return sendError(res, "Failed to import teachers", result.errors, 400);
  }

  return sendSuccess(res, result, "Teachers imported process completed");
});

/**
 * Controller to create a schedule
 */
const createSchedule = asyncHandler(async (req, res) => {
  // Add simple validation
  const { classId, teacherId, subjectId, day, startPeriod, endPeriod, room, semester, schoolYear } = req.body;
  if (!classId || !teacherId || !subjectId || !day || !startPeriod || !endPeriod || !room || !semester || !schoolYear) {
    return sendError(res, "Please provide all required schedule fields", null, 400);
  }

  const schedule = await adminService.createSchedule(req.body);
  return sendSuccess(res, schedule, "Schedule created successfully", 201);
});

/**
 * Controller to view student scores
 */
const getStudentScores = asyncHandler(async (req, res) => {
  const { studentId } = req.params;
  const scores = await adminService.getStudentScores(studentId);
  return sendSuccess(res, scores, "Student scores retrieved successfully");
});


const createTeacher = asyncHandler(async (req, res) => {
  const teacher = await adminService.createTeacher(req.body);
  return sendSuccess(res, teacher, 'Teacher created successfully', 201);
});

const updateTeacher = asyncHandler(async (req, res) => {
  const teacher = await adminService.updateTeacher(req.params.id, req.body);
  return sendSuccess(res, teacher, 'Teacher updated successfully');
});

const deleteTeacher = asyncHandler(async (req, res) => {
  await adminService.deleteTeacher(req.params.id);
  return sendSuccess(res, null, 'Teacher deleted successfully');
});

const createStudent = asyncHandler(async (req, res) => {
  const student = await adminService.createStudent(req.body);
  return sendSuccess(res, student, 'Student created successfully', 201);
});

const updateStudent = asyncHandler(async (req, res) => {
  const student = await adminService.updateStudent(req.params.id, req.body);
  return sendSuccess(res, student, 'Student updated successfully');
});

const deleteStudent = asyncHandler(async (req, res) => {
  await adminService.deleteStudent(req.params.id);
  return sendSuccess(res, null, 'Student deleted successfully');
});


const getClasses = asyncHandler(async (req, res) => {
  const classes = await adminService.getClasses();
  return sendSuccess(res, classes, 'Classes retrieved');
});

const getSubjects = asyncHandler(async (req, res) => {
  const subjects = await adminService.getSubjects();
  return sendSuccess(res, subjects, 'Subjects retrieved');
});

const getSchedules = asyncHandler(async (req, res) => {
  const schedules = await adminService.getSchedules();
  return sendSuccess(res, schedules, 'Schedules retrieved');
});

const updateSchedule = asyncHandler(async (req, res) => {
  const schedule = await adminService.updateSchedule(req.params.id, req.body);
  return sendSuccess(res, schedule, 'Schedule updated');
});

const deleteSchedule = asyncHandler(async (req, res) => {
  await adminService.deleteSchedule(req.params.id);
  return sendSuccess(res, null, 'Schedule deleted');
});

export {
  getClasses,
  getSubjects,
  getSchedules,
  updateSchedule,
  deleteSchedule,
  createTeacher,
  updateTeacher,
  deleteTeacher,
  createStudent,
  updateStudent,
  deleteStudent,
  getStudents,
  getTeachers,
  uploadTeachers,
  createSchedule,
  getStudentScores
};
export default {
  getClasses,
  getSubjects,
  getSchedules,
  updateSchedule,
  deleteSchedule,
  createTeacher,
  updateTeacher,
  deleteTeacher,
  createStudent,
  updateStudent,
  deleteStudent,
  getStudents,
  getTeachers,
  uploadTeachers,
  createSchedule,
  getStudentScores
};
