import ScheduleModel from '../models/Schedule.js';
import User from '../models/User.js';
import Score from '../models/Score.js';
import Student from '../models/Student.js';
import Class from '../models/Class.js';
import Material from '../models/Material.js';
import Subject from '../models/Subject.js';
import xlsx from 'xlsx';
import mongoose from 'mongoose';
import Teacher from '../models/Teacher.js';
import bcrypt from 'bcryptjs';

const getSchedule = async (userId) => {
    const user = await User.findById(userId);
    if (!user) {
        throw new Error("User not found");
    }
    
    // 1. Mongoose Schema schedules
    let teacherRef = user.referenceId;
    if (!teacherRef) {
        const teacher = await mongoose.connection.db.collection('teachers').findOne({ 
            $or: [{ teacherCode: user.username }, { teacherId: user.username }] 
        });
        if (teacher) teacherRef = teacher._id;
    }

    let newSchedules = [];
    if (teacherRef) {
        newSchedules = await ScheduleModel.find({ teacherId: teacherRef })
            .populate("classId")
            .populate("subjectId")
            .lean();
    }

    const mappedNewSchedules = newSchedules.map(s => ({
        _id: s._id,
        day: s.day,
        time: s.endPeriod > s.startPeriod ? `Period ${s.startPeriod}, Period ${s.endPeriod}` : `Period ${s.startPeriod}`,
        subjectId: { subjectName: s.subjectId?.subjectName },
        classId: { className: s.classId?.className },
        room: s.room
    }));

    // 2. Legacy Raw schedules
    const rawSchedules = await mongoose.connection.db.collection('schedules').find({
        teacherCode: user.username,
    }).toArray();

    const mappedRawSchedules = rawSchedules.filter(s => s.dayOfWeek).map(s => ({
        _id: s._id,
        day: s.dayOfWeek,
        time: s.periodEnd > s.periodStart ? `Period ${s.periodStart}, Period ${s.periodEnd}` : `Period ${s.periodStart}`,
        subjectId: { subjectName: s.subjectCode },
        classId: { className: s.className },
        room: s.room
    }));

    return [...mappedNewSchedules, ...mappedRawSchedules];
};

const getClasses = async (userId) => {
    const schedules = await getSchedule(userId);
    const classes = [...new Set(schedules.map(s => s.classId?.className).filter(Boolean))];
    const classDocs = await Class.find({ className: { $in: classes } }).lean();
    return classes.map(c => {
        const doc = classDocs.find(d => d.className === c);
        return { 
            className: c, 
            studentCount: doc?.totalStudents || 0 
        };
    });
};

const updateScores = async (userId, payload) => {
    const user = await User.findById(userId);

    if (!user) {
        throw new Error("User not found");
    }

    const { subjectId, semester, schoolYear, scores } = payload;
    const teacherId = user.referenceId;

    const updatedScores = [];

    for (const scoreData of scores) {
        const { studentId, assignment, midterm, final } = scoreData;

        const assignmentScore = parseFloat(assignment) || 0;
        const midtermScore = parseFloat(midterm) || 0;
        const finalScore = parseFloat(final) || 0;

        const average = (assignmentScore + midtermScore * 2 + finalScore * 3) / 6;

        
        let actualStudentId = studentId;
        if (!mongoose.Types.ObjectId.isValid(studentId)) {
            const studentObj = await Student.findOne({ $or: [{ studentCode: studentId }, { studentId: studentId }] });
            if (studentObj) actualStudentId = studentObj._id;
            else continue;
        }
        
        let actualSubjectId = subjectId;
        if (!mongoose.Types.ObjectId.isValid(subjectId)) {
            const subjectObj = await Subject.findOne({ subjectName: subjectId });
            if (subjectObj) actualSubjectId = subjectObj._id;
            else continue;
        }

        const query = {
            studentId: actualStudentId,
            subjectId: actualSubjectId,
            semester,
            schoolYear,
        };

        const update = {
            teacherId,
            assignment: assignmentScore,
            midterm: midtermScore,
            final: finalScore,
            average: parseFloat(average.toFixed(2)),
        };

        const updatedScore = await Score.findOneAndUpdate(query, update, {
            new: true,
            upsert: true,
        });

        updatedScores.push(updatedScore);
    }

    return updatedScores;
};

const uploadStudents = async (classIdOrName, fileBuffer, userId) => {
    const workbook = xlsx.read(fileBuffer, { type: "buffer" });
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    const studentsData = xlsx.utils.sheet_to_json(sheet, { raw: false, defval: "" });

    // Fetch teacher reference
    let teacherRef = null;
    let teacherProfile = null;
    if (userId) {
        const user = await User.findById(userId);
        if (user) {
            teacherRef = user.referenceId;
            if (!teacherRef) {
                const teacher = await mongoose.connection.db.collection('teachers').findOne({ 
                    $or: [{ teacherCode: user.username }, { teacherId: user.username }] 
                });
                if (teacher) {
                    teacherRef = teacher._id;
                    teacherProfile = teacher;
                }
            } else {
                teacherProfile = await mongoose.connection.db.collection('teachers').findOne({ _id: teacherRef });
            }
        }
    }

    // Resolve global classId from dropdown (if provided)
    let globalClassId = null;
    let globalClassName = null;
    if (classIdOrName) {
        if (!mongoose.Types.ObjectId.isValid(classIdOrName)) {
            let cls = await Class.findOne({ className: classIdOrName });
            if (!cls) {
                cls = new Class({ className: classIdOrName, grade: 10 });
                await cls.save();
            }
            globalClassId = cls._id;
            globalClassName = classIdOrName;
        } else {
            const cls = await Class.findById(classIdOrName);
            if (cls) { globalClassId = cls._id; globalClassName = cls.className; }
        }
    }

    let successCount = 0;
    const errors = [];
    const classCache = {}; // cache className -> classId lookups

    for (const [index, data] of studentsData.entries()) {
        try {
            const studentIdStr = String(
                data.studentId || data.StudentID || data["Student ID"] || data["MA HS"] || data["studentCode"] || ""
            ).trim();
            if (!studentIdStr) {
                errors.push(`Row ${index + 2}: Missing studentId.`);
                continue;
            }

            const fullName = String(
                data.fullName || data.FullName || data["Full Name"] || data["Họ và tên"] || data.name || data.Name || "Unknown"
            ).trim();
            const gender   = String(data.gender    || data.Gender    || "Other").trim();
            const email    = String(data.email     || data.Email     || "").trim();
            const phone    = String(data.phone     || data.Phone     || "").trim();
            const dob      = String(data.dob       || data.DOB       || "").trim() || null;
            // Custom username and password from Excel; fall back to studentId and 123456
            const username = String(data.username  || data.Username  || studentIdStr).trim();
            const rawPass  = String(data.password  || data.Password  || "123456").trim();
            
            // Class from dropdown takes precedence. If not selected, fall back to Excel row.
            const excelClass = String(data.class || data.className || data.Class || data["Lớp"] || "").trim();
            const rowClassName = globalClassName ? globalClassName : excelClass;

            // Resolve classId for this row
            let rowClassId = globalClassId;
            let rowClassNameFinal = globalClassName;
            if (rowClassName && rowClassName !== globalClassName) {
                if (!classCache[rowClassName]) {
                    let cls = await Class.findOne({ className: rowClassName });
                    if (!cls) {
                        cls = new Class({ className: rowClassName, grade: 10 });
                        await cls.save();
                    }
                    classCache[rowClassName] = { _id: cls._id, className: cls.className };
                }
                rowClassId = classCache[rowClassName]._id;
                rowClassNameFinal = classCache[rowClassName].className;
            }

            // Auto-assign class to teacher's schedule if it doesn't exist
            if (rowClassId && teacherRef) {
                const existingSchedule = await ScheduleModel.findOne({ teacherId: teacherRef, classId: rowClassId });
                if (!existingSchedule) {
                    let defaultSubj = null;
                    if (teacherProfile && teacherProfile.specialization) {
                        const subjObj = await Subject.findOne({ 
                            $or: [{ subjectName: teacherProfile.specialization }, { subjectCode: teacherProfile.specialization }] 
                        });
                        if (subjObj) defaultSubj = subjObj._id;
                    }
                    await ScheduleModel.create({
                        teacherId: teacherRef,
                        classId: rowClassId,
                        subjectId: defaultSubj,
                        day: "Monday",
                        startPeriod: 1,
                        endPeriod: 1,
                        room: "TBA"
                    });
                }
            }

            // Create or Update User account with username/password from Excel
            const existingUser = await User.findOne({ username });
            let userId = null;
            if (!existingUser) {
                const hashedPass = await bcrypt.hash(rawPass, 10);
                const userDoc = new User({
                    username,
                    password: hashedPass,
                    role: 'student',
                    isActive: true
                });
                await userDoc.save();
                userId = userDoc._id;
            } else {
                userId = existingUser._id;
            }

            // Update or Create Student record
            const existingStudent = await Student.findOne({ studentCode: studentIdStr });
            let student;
            if (existingStudent) {
                // Remove from old class count if class changed
                if (existingStudent.classId && existingStudent.classId.toString() !== (rowClassId ? rowClassId.toString() : "")) {
                    await Class.findByIdAndUpdate(existingStudent.classId, { $inc: { totalStudents: -1 } });
                    if (rowClassId) {
                        await Class.findByIdAndUpdate(rowClassId, { $inc: { totalStudents: 1 } });
                    }
                }
                student = await Student.findByIdAndUpdate(existingStudent._id, {
                    fullName, gender, dob, email, phone, classId: rowClassId, className: rowClassNameFinal, userId
                }, { new: true });
            } else {
                student = await Student.create({
                    studentCode: studentIdStr, fullName, gender, dob, email, phone, classId: rowClassId, className: rowClassNameFinal, userId
                });
                if (rowClassId) {
                    await Class.findByIdAndUpdate(rowClassId, { $inc: { totalStudents: 1 } });
                }
            }
            if (userId) {
                await User.findByIdAndUpdate(userId, { referenceId: student._id });
            }

            successCount++;
        } catch (err) {
            errors.push(`Row ${index + 2}: ${err.message}`);
        }
    }

    return { successCount, errorCount: errors.length, errors };
};



const getClassStudentsAndScores = async (className) => {
    let classDoc = await Class.findOne({ className });
    let classId = classDoc ? classDoc._id : null;
    let filter = classId ? { $or: [{ className }, { classId }] } : { className };
    const students = await Student.find(filter).lean();
    const rawStudents = await mongoose.connection.db.collection('students').find({ className }).toArray();
    
    const allStudentsMap = {};
    for (const s of rawStudents) {
        const id = s.studentCode || s.studentId;
        if(id) allStudentsMap[id] = { studentId: id, studentName: s.fullName || s.name, _id: s._id, gender: s.gender, dob: s.dob, email: s.email, phone: s.phone, className: s.className || className };
    }
    for (const s of students) {
        const id = s.studentCode || s.studentId;
        if(id) allStudentsMap[id] = { studentId: id, studentName: s.fullName || s.name, _id: s._id, gender: s.gender, dob: s.dob, email: s.email, phone: s.phone, className: s.className || className };
    }
    
    const studentIds = Object.keys(allStudentsMap);
    const mongoIds = Object.values(allStudentsMap).map(s => s._id);
    
    const scores = await Score.find({ studentId: { $in: mongoIds } }).lean();
    const rawScores = await mongoose.connection.db.collection('scores').find({ studentCode: { $in: studentIds } }).toArray();
    
    const merged = [];
    for (const sid of studentIds) {
        const studentInfo = allStudentsMap[sid];
        const sScore = scores.find(s => String(s.studentId) === String(studentInfo._id)) || rawScores.find(s => s.studentCode === sid) || {};
        merged.push({
            studentId: sid,
            studentName: studentInfo.studentName,
            gender: studentInfo.gender,
            dob: studentInfo.dob,
            email: studentInfo.email,
            phone: studentInfo.phone,
            className: studentInfo.className,
            midterm: sScore.midterm !== undefined ? sScore.midterm : "",
            final: sScore.final !== undefined ? sScore.final : "",
            assignment: sScore.assignment !== undefined ? sScore.assignment : "",
            average: sScore.average !== undefined ? sScore.average : "",
            _scoreId: sScore._id || null
        });
    }
    return merged;
};

const getDashboardStats = async (userId) => {
    const user = await User.findById(userId);
    if (!user) throw new Error("User not found");
    
    let teacherRef = user.referenceId;
    let teacherCode = user.username;
    if (!teacherRef) {
        const teacher = await mongoose.connection.db.collection('teachers').findOne({ 
            $or: [{ teacherCode: user.username }, { teacherId: user.username }] 
        });
        if (teacher) {
            teacherRef = teacher._id;
            teacherCode = teacher.teacherCode || teacher.teacherId || user.username;
        }
    }

    // Classes
    const schedules = await getSchedule(userId);
    const classNames = [...new Set(schedules.map(s => s.classId?.className).filter(Boolean))];
    
    let studentsCount = 0;
    for (const className of classNames) {
         let classDoc = await Class.findOne({ className });
         let classId = classDoc ? classDoc._id : null;
         let filter = classId ? { $or: [{ className }, { classId }] } : { className };
         
         const mStudents = await Student.countDocuments(filter);
         studentsCount += mStudents;
    }
    
    const classes = classNames.length;
    
    let scores = 0;
    let materials = 0;
    
    if (teacherRef) {
        scores += await Score.countDocuments({ teacherId: teacherRef });
        materials += await Material.countDocuments({ teacherId: teacherRef });
    }
    
    // Check raw materials as well
    const rawMats = await mongoose.connection.db.collection('materials').countDocuments({ teacherCode: { $in: [user.username, teacherCode] } });
    materials += rawMats;

    return {
        students: studentsCount,
        scores,
        materials,
        classes
    };
};

const getProfile = async (userId) => {
    const user = await User.findById(userId);
    if (!user) throw new Error("User not found");

    const teacher = await mongoose.connection.db.collection('teachers').findOne({ 
        $or: [{ teacherCode: user.username }, { teacherId: user.username }] 
    });

    if (!teacher) throw new Error("Teacher profile not found");

    return {
        _id: teacher._id,
        teacherCode: teacher.teacherCode || teacher.teacherId,
        fullName: teacher.fullName,
        specialization: teacher.specialization || teacher.subjectCode || null,
        email: teacher.email,
        phone: teacher.phone,
        gender: teacher.gender,
    };
};

export {
    getProfile,
    getDashboardStats,
    getClassStudentsAndScores,
    getSchedule,
    getClasses,
    updateScores,
    uploadStudents
};
export default {
    getProfile,
    getDashboardStats,
    getClassStudentsAndScores,
    getSchedule,
    getClasses,
    updateScores,
    uploadStudents
};
