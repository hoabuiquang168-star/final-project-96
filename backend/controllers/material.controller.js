import materialService from '../services/material.service.js';
import { sendSuccess, sendError } from '../utils/response.js';
import asyncHandler from '../middlewares/asyncHandler.js';

const getMaterials = asyncHandler(async (req, res) => {
    const materials = await materialService.getMaterials(req.user.id);
    return sendSuccess(res, materials, "Get materials successfully");
});

const createMaterial = asyncHandler(async (req, res) => {
    const material = await materialService.createMaterial(req.user.id, req.body);
    return sendSuccess(res, material, "Create material successfully");
});

const updateMaterial = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const material = await materialService.updateMaterial(id, req.body);
    return sendSuccess(res, material, "Update material successfully");
});

const deleteMaterial = asyncHandler(async (req, res) => {
    const { id } = req.params;
    await materialService.deleteMaterial(id);
    return sendSuccess(res, null, "Delete material successfully");
});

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
