import Subject from '../models/Subject.js';
import Class from '../models/Class.js';
import Student from '../models/Student.js';
import Teacher from '../models/Teacher.js';
import User from '../models/User.js';
import mongoose from 'mongoose';
import Schedule from '../models/Schedule.js';
import Score from '../models/Score.js';
import { parseExcel } from '../utils/excelParser.js';
import bcrypt from 'bcrypt';

/**
 * Get a list of all students with optional filters and pagination
 */
const getStudents = async (query = {}) => {
  const { page = 1, limit = 10, ...filters } = query;
  const skip = (page - 1) * limit;

  const students = await Student.find(filters)
    .skip(skip)
    .limit(Number(limit))
    .populate("classId", "className grade");
  
  const total = await Student.countDocuments(filters);

  return {
    students,
    total,
    page: Number(page),
    totalPages: Math.ceil(total / limit)
  };
};

/**
 * Get a list of all teachers with optional filters and pagination
 */
const getTeachers = async (query = {}) => {
  const { page = 1, limit = 10, ...filters } = query;
  const skip = (page - 1) * limit;

  const teachers = await Teacher.find(filters)
    .skip(skip)
    .limit(Number(limit));
  
  const total = await Teacher.countDocuments(filters);

  return {
    teachers,
    total,
    page: Number(page),
    totalPages: Math.ceil(total / limit)
  };
};

/**
 * Import teachers from an Excel file
 * Creates a User account (default pass: 123456) and a Teacher record.
 */
const importTeachersFromExcel = async (fileBuffer) => {
  const data = parseExcel(fileBuffer);
  const defaultPassword = await bcrypt.hash("123456", 10);
  
  const createdTeachers = [];
  const errors = [];

  for (const [index, row] of data.entries()) {
    try {
      const teacherId = row.teacherId || row.TeacherID || row.TEACHERID || row["Teacher ID"];
      const fullName = row.fullName || row.FullName || row.name || row.Name || row.NAME;
      const specialization = row.specialization || row.Specialization || row.subject || row.Subject;
      const email = row.email || row.Email || row.EMAIL;
      const phone = row.phone || row.Phone || row.PHONE;
      const gender = row.gender || row.Gender || row.GENDER;

      // Validate required fields based on schema expectations
      if (!teacherId || !fullName) {
        errors.push(`Row ${index + 2}: Missing required fields (teacherId or fullName).`);
        continue;
      }

      // Check if teacher already exists
      const existingTeacher = await Teacher.findOne({ teacherCode: teacherId });
      if (existingTeacher) {
        errors.push(`Row ${index + 2}: Teacher with ID ${teacherId} already exists.`);
        continue;
      }

      // 1. Create User account for Teacher
      const user = new User({
        username: teacherId, // Using teacherId as username by default
        password: defaultPassword,
        role: "teacher"
      });
      await user.save();

      // 2. Create Teacher record
      const teacher = new Teacher({
        teacherCode: teacherId,
        fullName: fullName,
        gender: gender,
        email: email,
        phone: phone,
        specialization: specialization,
        userId: user._id
      });
      await teacher.save();

      // 3. Update User referenceId
      user.referenceId = teacher._id;
      await user.save();

      createdTeachers.push(teacher);
    } catch (error) {
      errors.push(`Row ${index + 2}: Failed to process. ${error.message}`);
    }
  }

  return {
    totalProcessed: data.length,
    successCount: createdTeachers.length,
    errorCount: errors.length,
    errors
  };
};

/**
 * Create a new teaching schedule
 */
const createSchedule = async (scheduleData) => {
  const schedule = new Schedule(scheduleData);
  await schedule.save();
  return schedule;
};

/**
 * Get scores for a specific student
 */
const getStudentScores = async (studentId) => {
  // studentId here is the ObjectId of the Student
  const scores = await Score.find({ studentId })
    .populate("subjectId", "subjectCode subjectName credit")
    .populate("teacherId", "fullName");
  return scores;
};


const createTeacher = async (data) => {
  const defaultPassword = await bcrypt.hash('123456', 10);
  const teacherCode = data.teacherId || data.teacherCode || `GV${Date.now()}`;
  
  const existingTeacher = await Teacher.findOne({ teacherCode });
  if (existingTeacher) throw new Error('Teacher code already exists');

  const user = new User({
    username: teacherCode,
    password: defaultPassword,
    role: 'teacher',
    isActive: true
  });
  await user.save();

  const teacher = new Teacher({
    ...data,
    teacherCode,
    userId: user._id
  });
  await teacher.save();

  user.referenceId = teacher._id;
  await user.save();

  return teacher;
};

const updateTeacher = async (id, data) => {
  try {
    if (mongoose.isValidObjectId(id)) {
      const teacher = await Teacher.findByIdAndUpdate(id, data, { new: true });
      if (teacher) return teacher;
    }
  } catch (err) {
    console.warn("Mongoose update failed, falling back to raw update:", err.message);
  }

  // Fallback for mock data (where _id might be a string or not fully Mongoose compliant)
  let queryId = mongoose.isValidObjectId(id) ? new mongoose.Types.ObjectId(id) : id;
  const raw = await mongoose.connection.db.collection('teachers').findOneAndUpdate(
    { _id: queryId },
    { $set: data },
    { returnDocument: 'after' }
  );
  return raw.value || raw;
};

const deleteTeacher = async (id) => {
  const teacher = await Teacher.findById(id);
  if (!teacher) throw new Error('Teacher not found');
  
  await User.findByIdAndDelete(teacher.userId);
  await Teacher.findByIdAndDelete(id);
  
  return true;
};

const createStudent = async (data) => {
  const defaultPassword = await bcrypt.hash('123456', 10);
  const studentCode = data.studentCode || `ST${Date.now()}`;
  
  const existingStudent = await Student.findOne({ studentCode });
  if (existingStudent) throw new Error('Student code already exists');

  if (data.email) {
    const existingEmail = await Student.findOne({ email: data.email });
    if (existingEmail) throw new Error('Student with this email already exists');
  }

  const user = new User({
    username: studentCode,
    password: defaultPassword,
    role: 'student',
    isActive: true
  });
  await user.save();

  let classId = null;
  let className = data.class || data.className;
  if (className) {
    let cls = await Class.findOne({ className });
    if (!cls) {
      cls = new Class({ className, grade: 10 });
      await cls.save();
    }
    classId = cls._id;
  }

  const student = new Student({
    ...data,
    studentCode,
    fullName: data.name || data.fullName,
    className,
    classId,
    userId: user._id
  });
  await student.save();

  user.referenceId = student._id;
  await user.save();

  return student;
};

const updateStudent = async (id, data) => {
  let updateData = { ...data };
  if (data.name) updateData.fullName = data.name;
  
  if (data.email) {
    const existingEmail = await Student.findOne({ email: data.email, _id: { $ne: id } });
    if (existingEmail) throw new Error('Student with this email already exists');
  }
  
  let className = data.class || data.className;
  if (className) {
    let cls = await Class.findOne({ className });
    if (!cls) {
      cls = new Class({ className, grade: 10 });
      await cls.save();
    }
    updateData.classId = cls._id;
    updateData.className = className;
  }

  const student = await Student.findByIdAndUpdate(id, updateData, { new: true });
  return student;
};

const deleteStudent = async (id) => {
  const student = await Student.findById(id);
  if (!student) throw new Error('Student not found');
  
  await User.findByIdAndDelete(student.userId);
  await Student.findByIdAndDelete(id);
  
  return true;
};


const getClasses = async () => {
  return await Class.find({});
};

const getSubjects = async () => {
  const { default: Subject } = await import("../models/Subject.js"); // Use require or rely on import if we added it
  return await Subject.find({});
};

const getSchedules = async () => {
  const newSchedules = await Schedule.find({ classId: { $exists: true } })
    .populate('classId', 'className')
    .populate('teacherId', 'fullName')
    .populate('subjectId', 'subjectName')
    .lean();
    
  const mappedNew = newSchedules.map(s => ({
    _id: s._id,
    classId: s.classId,
    teacherId: s.teacherId,
    subjectId: s.subjectId,
    day: s.day,
    startPeriod: s.startPeriod,
    endPeriod: s.endPeriod,
    room: s.room
  }));
  
  
  const rawSchedules = await mongoose.connection.db.collection('schedules').find({ dayOfWeek: { $exists: true } }).toArray();
  const mappedRaw = rawSchedules.map(s => ({
    _id: s._id,
    classId: { className: s.className },
    teacherId: { fullName: s.teacherCode },
    subjectId: { subjectName: s.subjectCode },
    day: s.dayOfWeek,
    startPeriod: s.periodStart,
    endPeriod: s.periodEnd,
    room: s.room
  }));
  
  return [...mappedNew, ...mappedRaw];
};

const updateSchedule = async (id, data) => {
  return await Schedule.findByIdAndUpdate(id, data, { new: true });
};

const deleteSchedule = async (id) => {
  return await Schedule.findByIdAndDelete(id);
};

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
  importTeachersFromExcel,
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
  importTeachersFromExcel,
  createSchedule,
  getStudentScores
};
