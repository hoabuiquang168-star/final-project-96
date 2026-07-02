import Class from '../models/Class.js';
import Schedule from '../models/Schedule.js';
import Student from '../models/Student.js';

const createClass = async (data) => {
    const newClass = await Class.create(data);
    return newClass;
};

const getClasses = async (query = {}) => {
    const { page = 1, limit = 10, ...filters } = query;
    const skip = (page - 1) * limit;

    const classes = await Class.find(filters)
        .populate("homeroomTeacher", "fullName email")
        .skip(skip)
        .limit(Number(limit));

    const total = await Class.countDocuments(filters);

    return {
        classes,
        total,
        page: Number(page),
        totalPages: Math.ceil(total / limit)
    };
};

const getClassById = async (id) => {
    const classData = await Class.findById(id).populate("homeroomTeacher", "fullName email");
    if (!classData) {
        throw new Error("Class not found");
    }
    return classData;
};

const updateClass = async (id, data) => {
    const updatedClass = await Class.findByIdAndUpdate(id, data, { new: true, runValidators: true });
    if (!updatedClass) {
        throw new Error("Class not found");
    }
    return updatedClass;
};

const deleteClass = async (id) => {
    // Check constraints before deleting
    const studentCount = await Student.countDocuments({ classId: id });
    if (studentCount > 0) {
        throw new Error("Cannot delete class because it has assigned students");
    }

    const scheduleCount = await Schedule.countDocuments({ classId: id });
    if (scheduleCount > 0) {
        throw new Error("Cannot delete class because it has assigned schedules");
    }

    const deletedClass = await Class.findByIdAndDelete(id);
    if (!deletedClass) {
        throw new Error("Class not found");
    }
    return deletedClass;
};

export {
    createClass,
    getClasses,
    getClassById,
    updateClass,
    deleteClass
};
export default {
    createClass,
    getClasses,
    getClassById,
    updateClass,
    deleteClass
};
