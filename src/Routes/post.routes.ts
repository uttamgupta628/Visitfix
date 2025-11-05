import express from "express";
import {
  createPost,
  getAllPosts,
  getMyPosts,
  getPostById,
  updatePost,
  deletePost,
  deletePostMedia,
  validatePostCreation,
} from "../controllers/post.controller";
import { authenticate } from "../middleware/auth";
import { postMediaUpload } from "../utils/cloudinary";

const router = express.Router();

// Create post
router.post(
  "/create",
  authenticate,
  postMediaUpload,
  validatePostCreation,
  createPost
);

// Get all posts (feed)
router.get("/", authenticate, getAllPosts);

// Get my posts
router.get("/my-posts", authenticate, getMyPosts);

// Get single post
router.get("/:postId", authenticate, getPostById);

// Update post
router.put(
  "/:postId",
  authenticate,
  postMediaUpload,
  updatePost
);

// Delete post
router.delete("/:postId", authenticate, deletePost);

// Delete post media
router.delete("/:postId/media", authenticate, deletePostMedia);

export default router;