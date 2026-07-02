import StudentModel from '../models/Student.js';
import ScoreModel from '../models/Score.js';
import ScheduleModel from '../models/Schedule.js';
import MaterialModel from '../models/Material.js';
import User from '../models/User.js';
import ClassModel from '../models/Class.js';
import Subject from '../models/Subject.js';
import Teacher from '../models/Teacher.js';
import mongoose from 'mongoose';

const getProfile = async (userId) => {
  const user = await User.findById(userId);
  if (!user) throw new Error("User not found");

  let student = await StudentModel.findOne({ userId }).populate({
      path: "classId",
      populate: { path: "homeroomTeacher", select: "fullName" }
  }).lean();
  
  if (!student) {
      const legacyStudent = await mongoose.connection.db.collection('students').findOne({ studentCode: user.username });
      if (legacyStudent) {
          student = {
              _id: legacyStudent._id,
              studentCode: legacyStudent.studentCode,
              fullName: legacyStudent.fullName,
              gender: legacyStudent.gender,
              email: legacyStudent.email,
              phone: legacyStudent.phone,
              className: legacyStudent.className
          };
      }
  } else {
      student.studentCode = student.studentCode || student.studentId;
      student.className = student.classId ? student.classId.className : student.className;
      if (student.classId && student.classId.homeroomTeacher) {
          student.homeroomTeacher = student.classId.homeroomTeacher;
      }
  }

  if (!student) {
    throw new Error("Student profile not found");
  }
  return student;
};

const getScores = async (studentIdStr) => {
  const student = await StudentModel.findOne({ studentId: studentIdStr });
  let newScores = [];
  if (student) {
      newScores = await ScoreModel.find({ studentId: student._id })
          .populate("subjectId", "subjectCode subjectName credit")
          .populate("teacherId", "fullName")
          .lean();
  }
  
  const mappedNewScores = newScores.map(s => ({
      _id: s._id,
      subjectId: { subjectName: s.subjectId?.subjectName || "Unknown" },
      teacherId: { fullName: s.teacherId?.fullName || "Unknown" },
      semester: s.semester,
      assignment: s.assignment,
      midterm: s.midterm,
      final: s.final,
      average: s.average
  }));

  const rawScores = await mongoose.connection.db.collection('scores').find({
    studentCode: studentIdStr,
  }).toArray();

  const mappedRawScores = rawScores.filter(s => s.subjectCode).map(s => ({
    _id: s._id,
    subjectId: { subjectName: s.subjectCode },
    teacherId: { fullName: s.teacherCode },
    semester: s.semester,
    assignment: s.assignment,
    midterm: s.midterm,
    final: s.final,
    average: s.average
  }));

  return [...mappedNewScores, ...mappedRawScores];
};

const getSchedule = async (classIdStr) => {
  const classDoc = await ClassModel.findOne({ className: classIdStr });
  let newSchedules = [];
  if (classDoc) {
      newSchedules = await ScheduleModel.find({ classId: classDoc._id })
          .populate("subjectId")
          .populate("teacherId")
          .lean();
  }

  const mappedNewSchedules = newSchedules.map(s => ({
      _id: s._id,
      day: s.day,
      time: s.endPeriod > s.startPeriod ? `Period ${s.startPeriod}, Period ${s.endPeriod}` : `Period ${s.startPeriod}`,
      subjectId: { subjectName: s.subjectId?.subjectName },
      teacherId: { fullName: s.teacherId?.fullName },
      room: s.room,
      periodStart: s.startPeriod
  }));

  const rawSchedules = await mongoose.connection.db.collection('schedules').find({
    className: classIdStr,
  }).toArray();
  
  const allTeachers = await mongoose.connection.db.collection('teachers').find({}).toArray();
  const allSubjects = await mongoose.connection.db.collection('subjects').find({}).toArray();

  const mappedRawSchedules = [];
  for (const s of rawSchedules) {
    if (!s.dayOfWeek) continue;
    
    // Avoid duplicate schedules if admin created a new one in the same slot
    const isCollision = mappedNewSchedules.some(ns => ns.day === s.dayOfWeek && ns.periodStart === s.periodStart);
    if (isCollision) continue;

    const teacher = allTeachers.find(t => t.teacherCode === s.teacherCode || t.teacherId === s.teacherCode);
    const subject = allSubjects.find(sub => sub.subjectCode === s.subjectCode || sub.subjectName === s.subjectCode);

    mappedRawSchedules.push({
      _id: s._id,
      day: s.dayOfWeek,
      time: s.periodEnd > s.periodStart ? `Period ${s.periodStart}, Period ${s.periodEnd}` : `Period ${s.periodStart}`,
      subjectId: { subjectName: subject ? subject.subjectName : s.subjectCode },
      teacherId: { fullName: teacher ? teacher.fullName : s.teacherCode }, 
      room: s.room,
      periodStart: s.periodStart
    });
  }

  return [...mappedNewSchedules, ...mappedRawSchedules];
};

const getMaterials = async (classIdStr) => {
  const classDoc = await ClassModel.findOne({ className: classIdStr });
  let newMaterials = [];
  if (classDoc) {
      newMaterials = await MaterialModel.find({ classId: classDoc._id })
          .populate("subjectId", "subjectName")
          .populate("teacherId", "fullName")
          .lean();
  }

  const mappedNewMaterials = newMaterials.map(m => ({
      _id: m._id,
      title: m.title,
      description: m.description,
      subjectId: { subjectName: m.subjectId?.subjectName },
      teacherId: { fullName: m.teacherId?.fullName },
      fileUrl: m.fileUrl,
      uploadDate: m.uploadDate || new Date()
  }));

  const rawMaterials = await mongoose.connection.db.collection('materials').find({}).toArray();

  const mappedRawMaterials = rawMaterials.filter(m => m.subjectCode).map(m => ({
    _id: m._id,
    title: m.title,
    description: m.description,
    subjectId: { subjectName: m.subjectCode },
    teacherId: { fullName: m.teacherCode },
    fileUrl: m.fileUrl,
    uploadDate: m.uploadDate || new Date()
  }));

  return [...mappedNewMaterials, ...mappedRawMaterials];
};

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
