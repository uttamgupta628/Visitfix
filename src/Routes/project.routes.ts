import express from "express";
import {
  registerProject,
  updateProject,
  getProjectById,
  getAllProjects,
  deleteProject,
  deleteProjectImages,
  validateProjectRegistration,
  validateProjectUpdate,
} from "../controllers/project.controller";
import { authenticate } from "../middleware/auth";
import { projectImageUpload, projectFullUpload } from "../utils/cloudinary";

const router = express.Router();

// Register Project
router.post(
  "/register",
  authenticate,
  projectImageUpload,
  validateProjectRegistration,
  registerProject
);

// Get All Projects 
router.get("/getproject", authenticate, getAllProjects);

// Get Project by id
router.get("/:projectId", authenticate, getProjectById);

// Update Project
router.put(
  "/:projectId",
  authenticate,
  projectFullUpload,
  validateProjectUpdate,
  updateProject
);

// Delete Project Images
router.delete(
  "/:projectId/images",
  authenticate,
  deleteProjectImages
);

// Delete Project
router.delete("/:projectId", authenticate, deleteProject);

export default router;
