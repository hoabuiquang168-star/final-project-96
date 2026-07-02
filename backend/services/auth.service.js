import User from '../models/User.js';
import bcrypt from 'bcryptjs';
import { generateToken } from '../utils/jwt.js';
import mongoose from 'mongoose';

const login = async (username, password) => {
  const user = await User.findOne({ username, isActive: true }).select("+password");
  
  if (!user) {
    throw new Error("Invalid username or password");
  }

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    throw new Error("Invalid username or password");
  }

  const token = generateToken({ id: user._id, role: user.role });

  let fullName = user.username;
  let displayId = user.username;
  let referenceData = null;
  
  if (user.role === 'admin') {
    fullName = 'Administrator';
    displayId = 'ADMIN';
  } else if (user.role === 'teacher') {
    const teacher = await mongoose.connection.db.collection('teachers').findOne({ 
      $or: [{ teacherCode: user.username }, { teacherId: user.username }] 
    });
    if (teacher) {
      fullName = teacher.fullName;
      displayId = teacher.teacherCode || teacher.teacherId || user.username;
      referenceData = {
        _id: teacher._id,
        teacherCode: teacher.teacherCode || teacher.teacherId,
        fullName: teacher.fullName,
        specialization: teacher.specialization || teacher.subjectCode || null,
        email: teacher.email,
        phone: teacher.phone,
        gender: teacher.gender,
      };
    }
  } else if (user.role === 'student') {
    const student = await mongoose.connection.db.collection('students').findOne({ 
      $or: [{ studentCode: user.username }, { studentId: user.username }] 
    });
    if (student) {
      fullName = student.fullName;
      displayId = student.studentCode || student.studentId || user.username;
      referenceData = {
        _id: student._id,
        studentCode: student.studentCode || student.studentId,
        fullName: student.fullName,
        className: student.className,
        classId: student.classId,
        email: student.email,
        phone: student.phone,
        gender: student.gender,
        dob: student.dob,
      };
    }
  }

  const userResponse = {
    _id: user._id,
    username: user.username,
    role: user.role,
    referenceId: referenceData,
    fullName,
    displayId
  };

  return {
    user: userResponse,
    token
  };
};

export {
  login
};
export default {
  login
};
