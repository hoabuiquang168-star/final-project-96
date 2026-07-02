import Material from '../models/Material.js';
import User from '../models/User.js';
import Teacher from '../models/Teacher.js';
import Class from '../models/Class.js';
import Subject from '../models/Subject.js';
import mongoose from 'mongoose';

const getMaterials = async (userId) => {
    const user = await User.findById(userId);
    if (!user) throw new Error("User not found");
    
    let teacherRef = user.referenceId;
    if (!teacherRef) {
        const teacher = await mongoose.connection.db.collection('teachers').findOne({ 
            $or: [{ teacherCode: user.username }, { teacherId: user.username }] 
        });
        if (teacher) teacherRef = teacher._id;
    }

    if (!teacherRef) return [];
    
    return await Material.find({ teacherId: teacherRef })
        .populate("classId", "className")
        .populate("subjectId", "subjectName")
        .sort({ createdAt: -1 });
};

const createMaterial = async (userId, data) => {
    const user = await User.findById(userId);
    if (!user) throw new Error("User not found");
    
    let teacherRef = user.referenceId;
    let subjectId = null;
    
    // Resolve teacher and subject
    const teacherDoc = await Teacher.findById(teacherRef) 
        || await mongoose.connection.db.collection('teachers').findOne({ $or: [{ teacherCode: user.username }, { teacherId: user.username }] });
        
    if (!teacherDoc) throw new Error("Teacher profile not found");
    teacherRef = teacherDoc._id;
    
    const subjectCode = teacherDoc.subjectCode || teacherDoc.specialization;
    if (subjectCode) {
        let subj = await Subject.findOne({ subjectName: subjectCode }) || await Subject.findOne({ subjectCode });
        if (!subj) {
            subj = new Subject({ subjectName: subjectCode, subjectCode });
            await subj.save();
        }
        subjectId = subj._id;
    }
    
    // Resolve classId
    let classId = data.classId;
    if (data.className) {
        let cls = await Class.findOne({ className: data.className });
        if (!cls) {
            cls = new Class({ className: data.className, grade: 10 });
            await cls.save();
        }
        classId = cls._id;
    }
    
    if (!classId || !subjectId) {
        throw new Error("Class or Subject is missing");
    }

    const material = new Material({
        title: data.title,
        description: data.description,
        fileUrl: data.fileUrl,
        classId,
        subjectId,
        teacherId: teacherRef
    });
    
    await material.save();
    return await Material.findById(material._id)
        .populate("classId", "className")
        .populate("subjectId", "subjectName");
};

const updateMaterial = async (id, data) => {
    let updateData = { ...data };
    
    if (data.className) {
        let cls = await Class.findOne({ className: data.className });
        if (!cls) {
            cls = new Class({ className: data.className, grade: 10 });
            await cls.save();
        }
        updateData.classId = cls._id;
    }
    
    const material = await Material.findByIdAndUpdate(id, updateData, { new: true })
        .populate("classId", "className")
        .populate("subjectId", "subjectName");
        
    if (!material) throw new Error("Material not found");
    return material;
};

const deleteMaterial = async (id) => {
    const material = await Material.findByIdAndDelete(id);
    if (!material) throw new Error("Material not found");
    return true;
};

export {
    getMaterials,
    createMaterial,
    updateMaterial,
    deleteMaterial
};
export default {
    getMaterials,
    createMaterial,
    updateMaterial,
    deleteMaterial
};
