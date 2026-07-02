import express from 'express';
import materialController from '../controllers/material.controller.js';
import { verifyToken } from '../middlewares/auth.middleware.js';
import { verifyRole } from '../middlewares/role.middleware.js';

const router = express.Router();

router.use(verifyToken);
router.use(verifyRole("teacher"));

router.get("/", materialController.getMaterials);
router.post("/upload", materialController.createMaterial);
router.put("/:id", materialController.updateMaterial);
router.delete("/:id", materialController.deleteMaterial);

export default router;
