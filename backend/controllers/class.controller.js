import classService from '../services/class.service.js';
import responseUtils from '../utils/response.js';
const { sendSuccess, sendError } = responseUtils;
import asyncHandler from '../middlewares/asyncHandler.js';

const createClass = asyncHandler(async (req, res) => {
    const newClass = await classService.createClass(req.body);
    return sendSuccess(res, newClass, "Class created successfully", 201);
});

const getClasses = asyncHandler(async (req, res) => {
    const result = await classService.getClasses(req.query);
    return sendSuccess(res, result, "Classes retrieved successfully");
});

const getClassById = asyncHandler(async (req, res) => {
    const classData = await classService.getClassById(req.params.id);
    return sendSuccess(res, classData, "Class retrieved successfully");
});

const updateClass = asyncHandler(async (req, res) => {
    const updatedClass = await classService.updateClass(req.params.id, req.body);
    return sendSuccess(res, updatedClass, "Class updated successfully");
});

const deleteClass = asyncHandler(async (req, res) => {
    await classService.deleteClass(req.params.id);
    return sendSuccess(res, null, "Class deleted successfully");
});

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
