import { v2 as cloudinary } from "cloudinary";
import { CloudinaryStorage } from "multer-storage-cloudinary";
import multer from "multer";
import dotenv from "dotenv";

dotenv.config();

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const profileStorage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: async (req, file) => {
    return {
      folder: "visitfix/profiles",
      allowed_formats: ["jpg", "jpeg", "png", "gif", "webp"],
      transformation: [{ width: 500, height: 500, crop: "limit" }],
      public_id: `profile-${Date.now()}`,
    };
  },
});

const projectUnifiedStorage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: async (req: any, file: Express.Multer.File) => {
    const isDocument = 
      file.mimetype === "application/pdf" || 
      file.mimetype === "application/msword" || 
      file.mimetype === "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

    let folder = "visitfix/projects/";
    
    if (file.fieldname === "project_images") {
      folder += "images";
    } else if (file.fieldname === "floor_plan_image") {
      folder += "floorplans";
    } else if (file.fieldname === "unit_gallery") {
      folder += "units";
    } else if (file.fieldname === "offer_image") {
      folder += "offers";
    } else if (file.fieldname === "project_files") {
      folder += "files";
    } else {
      folder += "general";
    }

    const params: any = {
      folder: folder,
      public_id: `${file.fieldname}-${Date.now()}-${Math.round(Math.random() * 1e9)}`,
    };

    if (isDocument) {
      params.resource_type = "raw";
      params.format = file.originalname.split('.').pop();
    } else {
      params.allowed_formats = ["jpg", "jpeg", "png", "gif", "webp"];
      params.transformation = [{ width: 1920, height: 1080, crop: "limit" }];
    }

    return params;
  },
});

const imageFileFilter = (
  req: any,
  file: Express.Multer.File,
  cb: multer.FileFilterCallback
) => {
  const allowedTypes = /jpeg|jpg|png|gif|webp/;
  const mimetype = allowedTypes.test(file.mimetype);
  
  if (mimetype) {
    cb(null, true);
  } else {
    cb(new Error("Only image files are allowed (jpeg, jpg, png, gif, webp)"));
  }
};

const documentFileFilter = (
  req: any,
  file: Express.Multer.File,
  cb: multer.FileFilterCallback
) => {
  const allowedTypes = /pdf|doc|docx/;
  const extname = allowedTypes.test(file.originalname.toLowerCase());
  const mimetype = 
    file.mimetype === "application/pdf" ||
    file.mimetype === "application/msword" ||
    file.mimetype === "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

  if (mimetype && extname) {
    cb(null, true);
  } else {
    cb(new Error("Only PDF and DOC files are allowed"));
  }
};

const mixedFileFilter = (
  req: any,
  file: Express.Multer.File,
  cb: multer.FileFilterCallback
) => {
  const imageTypes = /jpeg|jpg|png|gif|webp/;
  const documentTypes = /pdf|doc|docx/;
  
  const isImage = imageTypes.test(file.mimetype);
  const isDocument = 
    documentTypes.test(file.originalname.toLowerCase()) &&
    (file.mimetype === "application/pdf" ||
     file.mimetype === "application/msword" ||
     file.mimetype === "application/vnd.openxmlformats-officedocument.wordprocessingml.document");

  if (isImage || isDocument) {
    cb(null, true);
  } else {
    cb(new Error("Only image files (jpg, png, gif, webp) and documents (pdf, doc, docx) are allowed"));
  }
};

export const upload = multer({
  storage: profileStorage,
  fileFilter: imageFileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, 
  },
});

export const projectImageUpload = multer({
  storage: projectUnifiedStorage,
  fileFilter: imageFileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, 
  },
}).fields([
  { name: "project_images", maxCount: 10 },
]);

export const projectFullUpload = multer({
  storage: projectUnifiedStorage,
  fileFilter: mixedFileFilter,
  limits: {
    fileSize: 20 * 1024 * 1024, 
  },
}).fields([
  { name: "project_images", maxCount: 10 },
  { name: "floor_plan_image", maxCount: 10 },
  { name: "unit_gallery", maxCount: 50 },
  { name: "offer_image", maxCount: 5 },
  { name: "project_files", maxCount: 20 },
]);

export const projectDocumentUpload = multer({
  storage: projectUnifiedStorage,
  fileFilter: documentFileFilter,
  limits: {
    fileSize: 20 * 1024 * 1024, 
  },
}).array("project_files", 20);


const postMediaStorage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: async (req: any, file: Express.Multer.File) => {
    const isVideo = file.mimetype.startsWith('video/');
    
    return {
      folder: "visitfix/posts/media",
      allowed_formats: isVideo ? ["mp4", "avi", "mov", "mkv"] : ["jpg", "jpeg", "png", "gif", "webp"],
      transformation: isVideo ? [] : [{ width: 1920, height: 1080, crop: "limit" }],
      public_id: `post-media-${Date.now()}-${Math.round(Math.random() * 1e9)}`,
      resource_type: isVideo ? "video" : "image",
    };
  },
});

// Post media upload (images + videos)
export const postMediaUpload = multer({
  storage: postMediaStorage,
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|webp|mp4|avi|mov|mkv/;
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype) {
      cb(null, true);
    } else {
      cb(new Error("Only images (jpg, png, gif, webp) and videos (mp4, avi, mov, mkv) are allowed"));
    }
  },
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB for videos
  },
}).array("media", 5); 

export { cloudinary };