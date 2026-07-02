import Subject from '../models/Subject.js';
import Schedule from '../models/Schedule.js';
import Score from '../models/Score.js';

const createSubject = async (data) => {
    const subject = await Subject.create(data);
    return subject;
};

const getSubjects = async (query = {}) => {
    const { page = 1, limit = 10, ...filters } = query;
    const skip = (page - 1) * limit;

    const subjects = await Subject.find(filters)
        .skip(skip)
        .limit(Number(limit));

    const total = await Subject.countDocuments(filters);

    return {
        subjects,
        total,
        page: Number(page),
        totalPages: Math.ceil(total / limit)
    };
};

const getSubjectById = async (id) => {
    const subject = await Subject.findById(id);
    if (!subject) {
        throw new Error("Subject not found");
    }
    return subject;
};

const updateSubject = async (id, data) => {
    const updatedSubject = await Subject.findByIdAndUpdate(id, data, { new: true, runValidators: true });
    if (!updatedSubject) {
        throw new Error("Subject not found");
    }
    return updatedSubject;
};

const deleteSubject = async (id) => {
    // Check constraints before deleting
    const scheduleCount = await Schedule.countDocuments({ subjectId: id });
    if (scheduleCount > 0) {
        throw new Error("Cannot delete subject because it is used in schedules");
    }

    const scoreCount = await Score.countDocuments({ subjectId: id });
    if (scoreCount > 0) {
        throw new Error("Cannot delete subject because it is used in student scores");
    }

    const deletedSubject = await Subject.findByIdAndDelete(id);
    if (!deletedSubject) {
        throw new Error("Subject not found");
    }
    return deletedSubject;
};

export {
    createSubject,
    getSubjects,
    getSubjectById,
    updateSubject,
    deleteSubject
};
export default {
    createSubject,
    getSubjects,
    getSubjectById,
    updateSubject,
    deleteSubject
};
