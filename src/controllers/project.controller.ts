import { Request, Response } from "express";
import Project from "../models/Project";
import mongoose from "mongoose";
import { AuthRequest } from "../middleware/auth";
import { cloudinary } from "../utils/cloudinary";

// Helper function to extract Cloudinary URLs from uploaded files
const getUploadedFileUrls = (files: any, fieldName: string): string[] => {
  if (!files || !files[fieldName]) return [];
  return files[fieldName].map((file: any) => file.path);
};

// Helper function to delete images from Cloudinary
const deleteCloudinaryImages = async (imageUrls: string[]) => {
  try {
    for (const url of imageUrls) {
      const publicId = url.split("/").slice(-2).join("/").split(".")[0];
      await cloudinary.uploader.destroy(publicId);
    }
  } catch (error) {
    console.error("Error deleting images from Cloudinary:", error);
  }
};

const getUploadedFileDetails = (files: any, fieldName: string) => {
  if (!files || !files[fieldName]) return [];
  return files[fieldName].map((file: any) => ({
    file_name: file.originalname,
    file_type: file.mimetype,
    file_url: file.path,
    uploaded_at: new Date(),
  }));
};

// Validation middleware for project registration
export const validateProjectRegistration = (
  req: Request,
  res: Response,
  next: any
) => {
  const {
    project_name,
    location,
    Developer_company_name,
    authorized_person_name,
    contact_number,
  } = req.body;

  if (!project_name || !project_name.trim()) {
    return res.status(400).json({
      success: false,
      message: "Project name is required",
    });
  }

  if (!location || !location.trim()) {
    return res.status(400).json({
      success: false,
      message: "Location is required",
    });
  }

  if (!Developer_company_name || !Developer_company_name.trim()) {
    return res.status(400).json({
      success: false,
      message: "Developer company name is required",
    });
  }

  if (!authorized_person_name || !authorized_person_name.trim()) {
    return res.status(400).json({
      success: false,
      message: "Authorized person name is required",
    });
  }

  if (!contact_number || !contact_number.trim()) {
    return res.status(400).json({
      success: false,
      message: "Contact number is required",
    });
  }

  const phoneRegex = /^[0-9]{10}$/;
  if (!phoneRegex.test(contact_number)) {
    return res.status(400).json({
      success: false,
      message: "Please enter a valid 10-digit contact number",
    });
  }

  if (req.body.email) {
    const emailRegex = /^\S+@\S+\.\S+$/;
    if (!emailRegex.test(req.body.email)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address",
      });
    }
  }

  next();
};

// Validation middleware for project update
export const validateProjectUpdate = (
  req: Request,
  res: Response,
  next: any
) => {
  const updateData = req.body;

  if (updateData.contact_number) {
    const phoneRegex = /^[0-9]{10}$/;
    if (!phoneRegex.test(updateData.contact_number)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid 10-digit contact number",
      });
    }
  }

  if (updateData.email) {
    const emailRegex = /^\S+@\S+\.\S+$/;
    if (!emailRegex.test(updateData.email)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address",
      });
    }
  }

  if (updateData.property_type) {
    const validPropertyTypes = [
      "Residential",
      "Flat",
      "Bungalow",
      "Villa",
      "Commercial",
      "Shop",
      "Office Space",
      "Plot",
    ];
    if (!validPropertyTypes.includes(updateData.property_type)) {
      return res.status(400).json({
        success: false,
        message: "Invalid property type",
      });
    }
  }

  next();
};

// Controller for initial project registration
export const registerProject = async (req: AuthRequest, res: Response) => {
  try {
    const {
      project_name,
      location,
      Developer_company_name,
      authorized_person_name,
      contact_number,
      email,
      RERA_NO,
      notes,
    } = req.body;

    if (!req.userId) {
      return res.status(401).json({
        success: false,
        message: "User not authenticated",
      });
    }

    if (RERA_NO) {
      const existingProject = await Project.findOne({ RERA_NO });
      if (existingProject) {
        return res.status(400).json({
          success: false,
          message: "Project with this RERA number already exists",
        });
      }
    }

    const files = req.files as { [fieldname: string]: Express.Multer.File[] };
    const project_images = getUploadedFileUrls(files, "project_images");

    const newProject = new Project({
      created_by: req.userId, 
      project_name,
      location,
      Developer_company_name,
      authorized_person_name,
      contact_number,
      email: email || undefined,
      RERA_NO: RERA_NO || undefined,
      notes: notes || undefined,
      project_images: project_images.length > 0 ? project_images : undefined,
    });

    await newProject.save();

    await newProject.populate("created_by", "fullname email phone userType");

    return res.status(201).json({
      success: true,
      message: "Project registered successfully",
      data: newProject,
    });
  } catch (error: any) {
    console.error("Error in registerProject:", error);

    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: "RERA number already exists",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to register project",
      error: error.message,
    });
  }
};

// Controller for editing/updating project with all fields
export const updateProject = async (req: AuthRequest, res: Response) => {
  try {
    const { projectId } = req.params;
    let updateData = { ...req.body };

    if (!req.userId) {
      return res.status(401).json({
        success: false,
        message: "User not authenticated",
      });
    }

    if (typeof updateData.google_location === "string") {
      updateData.google_location = JSON.parse(updateData.google_location);
    }
    if (typeof updateData.nearby_places === "string") {
      updateData.nearby_places = JSON.parse(updateData.nearby_places);
    }
    if (typeof updateData.amenities === "string") {
      updateData.amenities = JSON.parse(updateData.amenities);
    }
    if (typeof updateData.highlights === "string") {
      updateData.highlights = JSON.parse(updateData.highlights);
    }
    if (typeof updateData.wings === "string") {
      updateData.wings = JSON.parse(updateData.wings);
    }
    if (typeof updateData.offers === "string") {
      updateData.offers = JSON.parse(updateData.offers);
    }
    if (typeof updateData.team_members === "string") {
      updateData.team_members = JSON.parse(updateData.team_members);
    }

    if (!mongoose.Types.ObjectId.isValid(projectId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid project ID",
      });
    }

    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found",
      });
    }
    if (project.created_by.toString() !== req.userId) {
      return res.status(403).json({
        success: false,
        message: "You don't have permission to update this project",
      });
    }

    if (updateData.RERA_NO && updateData.RERA_NO !== project.RERA_NO) {
      const existingProject = await Project.findOne({
        RERA_NO: updateData.RERA_NO,
        _id: { $ne: projectId },
      });
      if (existingProject) {
        return res.status(400).json({
          success: false,
          message: "Project with this RERA number already exists",
        });
      }
    }

    const files = req.files as { [fieldname: string]: Express.Multer.File[] };
    
    const newProjectImages = getUploadedFileUrls(files, "project_images");
    if (newProjectImages.length > 0) {
      updateData.project_images = [
        ...(project.project_images || []),
        ...newProjectImages,
      ];
    }

    const newProjectFiles = getUploadedFileDetails(files, "project_files");
    if (newProjectFiles.length > 0) {
      updateData.project_files = [
        ...(project.project_files || []),
        ...newProjectFiles,
      ];
    }

    const floorPlanImages = getUploadedFileUrls(files, "floor_plan_image");
    if (floorPlanImages.length > 0 && updateData.wings) {
      updateData.wings = updateData.wings.map((wing: any, index: number) => ({
        ...wing,
        floor_plan_image: floorPlanImages[index] || wing.floor_plan_image,
      }));
    }

    const unitGalleryImages = getUploadedFileUrls(files, "unit_gallery");
    if (unitGalleryImages.length > 0 && updateData.wings) {
      let imageIndex = 0;
      updateData.wings = updateData.wings.map((wing: any) => ({
        ...wing,
        units: wing.units?.map((unit: any) => ({
          ...unit,
          unit_gallery: unitGalleryImages.slice(imageIndex, imageIndex + 3),
        })),
      }));
    }

    const offerImages = getUploadedFileUrls(files, "offer_image");
    if (offerImages.length > 0 && updateData.offers) {
      updateData.offers = updateData.offers.map((offer: any, index: number) => ({
        ...offer,
        offer_image: offerImages[index] || offer.offer_image,
      }));
    }

    const updatedProject = await Project.findByIdAndUpdate(
      projectId,
      { $set: updateData },
      { new: true, runValidators: true }
    ).populate("created_by", "fullname email phone userType");

    return res.status(200).json({
      success: true,
      message: "Project updated successfully",
      data: updatedProject,
    });
  } catch (error: any) {
    console.error("Error in updateProject:", error);

    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: "RERA number already exists",
      });
    }

    if (error.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        message: "Validation error",
        error: error.message,
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to update project",
      error: error.message,
    });
  }
};

// Get project by ID
export const getProjectById = async (req: AuthRequest, res: Response) => {
  try {
    const { projectId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(projectId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid project ID",
      });
    }

    const project = await Project.findById(projectId).populate(
      "created_by",
      "fullname email phone userType company_name"
    );

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: project,
    });
  } catch (error: any) {
    console.error("Error in getProjectById:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch project",
      error: error.message,
    });
  }
};

export const getAllProjects = async (req: AuthRequest, res: Response) => {
  try {
    const projects = await Project.find()
      .sort({ createdAt: -1 })
      .populate("created_by", "fullname email phone userType company_name");

    return res.status(200).json({
      success: true,
      count: projects.length,
      data: projects,
    });
  } catch (error: any) {
    console.error("Error in getAllProjects:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch projects",
      error: error.message,
    });
  }
};

// Get projects created by current user
export const getMyProjects = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.userId) {
      return res.status(401).json({
        success: false,
        message: "User not authenticated",
      });
    }

    const projects = await Project.find({ created_by: req.userId })
      .sort({ createdAt: -1 })
      .populate("created_by", "fullname email phone userType company_name");

    return res.status(200).json({
      success: true,
      count: projects.length,
      data: projects,
    });
  } catch (error: any) {
    console.error("Error in getMyProjects:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch your projects",
      error: error.message,
    });
  }
};

// Delete project
export const deleteProject = async (req: AuthRequest, res: Response) => {
  try {
    const { projectId } = req.params;

    if (!req.userId) {
      return res.status(401).json({
        success: false,
        message: "User not authenticated",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(projectId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid project ID",
      });
    }

    const project = await Project.findById(projectId);

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found",
      });
    }

    if (project.created_by.toString() !== req.userId) {
      return res.status(403).json({
        success: false,
        message: "You don't have permission to delete this project",
      });
    }

    const allImages = [
      ...(project.project_images || []),
      ...(project.wings?.flatMap((wing) => [
        wing.floor_plan_image,
        ...(wing.units?.flatMap((unit) => unit.unit_gallery || []) || []),
      ]) || []),
      ...(project.offers?.map((offer) => offer.offer_image) || []),
    ].filter(Boolean) as string[];

    await deleteCloudinaryImages(allImages);

    await Project.findByIdAndDelete(projectId);

    return res.status(200).json({
      success: true,
      message: "Project deleted successfully",
    });
  } catch (error: any) {
    console.error("Error in deleteProject:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to delete project",
      error: error.message,
    });
  }
};

// Delete specific project images
export const deleteProjectImages = async (req: AuthRequest, res: Response) => {
  try {
    const { projectId } = req.params;
    const { imageUrls } = req.body;

    if (!req.userId) {
      return res.status(401).json({
        success: false,
        message: "User not authenticated",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(projectId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid project ID",
      });
    }

    if (!imageUrls || !Array.isArray(imageUrls) || imageUrls.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Please provide image URLs to delete",
      });
    }

    const project = await Project.findById(projectId);

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found",
      });
    }

    if (project.created_by.toString() !== req.userId) {
      return res.status(403).json({
        success: false,
        message: "You don't have permission to modify this project",
      });
    }

    await deleteCloudinaryImages(imageUrls);

    project.project_images = project.project_images?.filter(
      (img) => !imageUrls.includes(img)
    );

    await project.save();

    return res.status(200).json({
      success: true,
      message: "Images deleted successfully",
      data: project,
    });
  } catch (error: any) {
    console.error("Error in deleteProjectImages:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to delete images",
      error: error.message,
    });
  }
};

