import subjectService from '../services/subject.service.js';
import responseUtils from '../utils/response.js';
const { sendSuccess, sendError } = responseUtils;
import asyncHandler from '../middlewares/asyncHandler.js';

const createSubject = asyncHandler(async (req, res) => {
    const subject = await subjectService.createSubject(req.body);
    return sendSuccess(res, subject, "Subject created successfully", 201);
});

const getSubjects = asyncHandler(async (req, res) => {
    const result = await subjectService.getSubjects(req.query);
    return sendSuccess(res, result, "Subjects retrieved successfully");
});

const getSubjectById = asyncHandler(async (req, res) => {
    const subject = await subjectService.getSubjectById(req.params.id);
    return sendSuccess(res, subject, "Subject retrieved successfully");
});

const updateSubject = asyncHandler(async (req, res) => {
    const subject = await subjectService.updateSubject(req.params.id, req.body);
    return sendSuccess(res, subject, "Subject updated successfully");
});

const deleteSubject = asyncHandler(async (req, res) => {
    await subjectService.deleteSubject(req.params.id);
    return sendSuccess(res, null, "Subject deleted successfully");
});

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
