import { Response } from "express";
import Post, { PostType } from "../models/post";
import mongoose from "mongoose";
import { AuthRequest } from "../middleware/auth";
import { cloudinary } from "../utils/cloudinary";

// Helper function to extract media URLs
const getUploadedMediaUrls = (files: any): string[] => {
  if (!files || !Array.isArray(files)) return [];
  return files.map((file: any) => file.path);
};

// Helper function to delete media from Cloudinary
const deleteCloudinaryMedia = async (mediaUrls: string[]) => {
  try {
    for (const url of mediaUrls) {
      const publicId = url.split("/").slice(-2).join("/").split(".")[0];
      await cloudinary.uploader.destroy(publicId);
    }
  } catch (error) {
    console.error("Error deleting media from Cloudinary:", error);
  }
};

// Validation middleware for post creation
export const validatePostCreation = (
  req: AuthRequest,
  res: Response,
  next: any
) => {
  const { post_type } = req.body;

  if (!post_type) {
    return res.status(400).json({
      success: false,
      message: "Post type is required",
    });
  }

  const validPostTypes = Object.values(PostType);
  if (!validPostTypes.includes(post_type)) {
    return res.status(400).json({
      success: false,
      message: "Invalid post type. Must be buzz, event, or booking",
    });
  }

  if (post_type === PostType.EVENT) {
    if (!req.body.event_date) {
      return res.status(400).json({
        success: false,
        message: "Event date is required for event posts",
      });
    }
  }

  if (post_type === PostType.BOOKING) {
    if (!req.body.project_id || !req.body.wing_name) {
      return res.status(400).json({
        success: false,
        message: "Project and wing are required for booking posts",
      });
    }
  }

  next();
};

// Create a new post
export const createPost = async (req: AuthRequest, res: Response) => {
  try {
    const {
      post_type,
      title,
      caption,
      event_date,
      event_time,
      event_details,
      project_id,
      wing_name,
      unit_id,
      broker_id,
      booking_summary,
    } = req.body;

    if (!req.userId) {
      return res.status(401).json({
        success: false,
        message: "User not authenticated",
      });
    }

    const files = req.files as Express.Multer.File[];
    const media = getUploadedMediaUrls(files);

    if ((post_type === PostType.BUZZ || post_type === PostType.EVENT) && media.length === 0) {
      return res.status(400).json({
        success: false,
        message: "At least one photo or video is required",
      });
    }

    const postData: any = {
      created_by: req.userId,
      post_type,
      title: title || undefined,
      caption: caption || undefined,
      media: media.length > 0 ? media : undefined,
    };

    if (post_type === PostType.EVENT) {
      postData.event_date = event_date;
      postData.event_time = event_time || undefined;
      postData.event_details = event_details || undefined;
    }

    
    if (post_type === PostType.BOOKING) {
      postData.project_id = project_id;
      postData.wing_name = wing_name;
      postData.unit_id = unit_id || undefined;
      postData.broker_id = broker_id || undefined;
      postData.booking_summary = booking_summary || undefined;
    }

    const newPost = new Post(postData);
    await newPost.save();

    await newPost.populate("created_by", "fullname email phone userType profile_img company_name");
    
    if (post_type === PostType.BOOKING) {
      await newPost.populate("project_id", "project_name location Developer_company_name");
      if (broker_id) {
        await newPost.populate("broker_id", "fullname email phone company_name");
      }
    }

    return res.status(201).json({
      success: true,
      message: "Post created successfully",
      data: newPost,
    });
  } catch (error: any) {
    console.error("Error in createPost:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to create post",
      error: error.message,
    });
  }
};

// Get all posts 
export const getAllPosts = async (req: AuthRequest, res: Response) => {
  try {
    const { post_type, page = 1, limit = 10 } = req.query;

    const query: any = { is_active: true };
    
    if (post_type) {
      query.post_type = post_type;
    }

    const skip = (Number(page) - 1) * Number(limit);

    const posts = await Post.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit))
      .populate("created_by", "fullname email phone userType profile_img company_name")
      .populate("project_id", "project_name location Developer_company_name project_images")
      .populate("broker_id", "fullname email phone company_name");

    const total = await Post.countDocuments(query);

    return res.status(200).json({
      success: true,
      count: posts.length,
      total,
      page: Number(page),
      totalPages: Math.ceil(total / Number(limit)),
      data: posts,
    });
  } catch (error: any) {
    console.error("Error in getAllPosts:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch posts",
      error: error.message,
    });
  }
};

// Get posts by current user
export const getMyPosts = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.userId) {
      return res.status(401).json({
        success: false,
        message: "User not authenticated",
      });
    }

    const { post_type, page = 1, limit = 10 } = req.query;

    const query: any = { created_by: req.userId, is_active: true };
    
    if (post_type) {
      query.post_type = post_type;
    }

    const skip = (Number(page) - 1) * Number(limit);

    const posts = await Post.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit))
      .populate("created_by", "fullname email phone userType profile_img company_name")
      .populate("project_id", "project_name location Developer_company_name project_images")
      .populate("broker_id", "fullname email phone company_name");

    const total = await Post.countDocuments(query);

    return res.status(200).json({
      success: true,
      count: posts.length,
      total,
      page: Number(page),
      totalPages: Math.ceil(total / Number(limit)),
      data: posts,
    });
  } catch (error: any) {
    console.error("Error in getMyPosts:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch your posts",
      error: error.message,
    });
  }
};

// Get single post by ID
export const getPostById = async (req: AuthRequest, res: Response) => {
  try {
    const { postId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(postId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid post ID",
      });
    }

    const post = await Post.findById(postId)
      .populate("created_by", "fullname email phone userType profile_img company_name")
      .populate("project_id", "project_name location Developer_company_name project_images")
      .populate("broker_id", "fullname email phone company_name");

    if (!post) {
      return res.status(404).json({
        success: false,
        message: "Post not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: post,
    });
  } catch (error: any) {
    console.error("Error in getPostById:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch post",
      error: error.message,
    });
  }
};

// Update post
export const updatePost = async (req: AuthRequest, res: Response) => {
  try {
    const { postId } = req.params;
    const updateData = { ...req.body };

    if (!req.userId) {
      return res.status(401).json({
        success: false,
        message: "User not authenticated",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(postId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid post ID",
      });
    }

    const post = await Post.findById(postId);

    if (!post) {
      return res.status(404).json({
        success: false,
        message: "Post not found",
      });
    }

    if (post.created_by.toString() !== req.userId) {
      return res.status(403).json({
        success: false,
        message: "You don't have permission to update this post",
      });
    }

    const files = req.files as Express.Multer.File[];
    const newMedia = getUploadedMediaUrls(files);
    
    if (newMedia.length > 0) {
      updateData.media = [...(post.media || []), ...newMedia].slice(0, 5); // Max 5 media
    }

    const updatedPost = await Post.findByIdAndUpdate(
      postId,
      { $set: updateData },
      { new: true, runValidators: true }
    )
      .populate("created_by", "fullname email phone userType profile_img company_name")
      .populate("project_id", "project_name location Developer_company_name project_images")
      .populate("broker_id", "fullname email phone company_name");

    return res.status(200).json({
      success: true,
      message: "Post updated successfully",
      data: updatedPost,
    });
  } catch (error: any) {
    console.error("Error in updatePost:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update post",
      error: error.message,
    });
  }
};

// Delete post
export const deletePost = async (req: AuthRequest, res: Response) => {
  try {
    const { postId } = req.params;

    if (!req.userId) {
      return res.status(401).json({
        success: false,
        message: "User not authenticated",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(postId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid post ID",
      });
    }

    const post = await Post.findById(postId);

    if (!post) {
      return res.status(404).json({
        success: false,
        message: "Post not found",
      });
    }

    if (post.created_by.toString() !== req.userId) {
      return res.status(403).json({
        success: false,
        message: "You don't have permission to delete this post",
      });
    }

    if (post.media && post.media.length > 0) {
      await deleteCloudinaryMedia(post.media);
    }

    await Post.findByIdAndDelete(postId);

    return res.status(200).json({
      success: true,
      message: "Post deleted successfully",
    });
  } catch (error: any) {
    console.error("Error in deletePost:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to delete post",
      error: error.message,
    });
  }
};

// Delete specific media from post
export const deletePostMedia = async (req: AuthRequest, res: Response) => {
  try {
    const { postId } = req.params;
    const { mediaUrls } = req.body;

    if (!req.userId) {
      return res.status(401).json({
        success: false,
        message: "User not authenticated",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(postId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid post ID",
      });
    }

    if (!mediaUrls || !Array.isArray(mediaUrls) || mediaUrls.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Please provide media URLs to delete",
      });
    }

    const post = await Post.findById(postId);

    if (!post) {
      return res.status(404).json({
        success: false,
        message: "Post not found",
      });
    }

    if (post.created_by.toString() !== req.userId) {
      return res.status(403).json({
        success: false,
        message: "You don't have permission to modify this post",
      });
    }

    await deleteCloudinaryMedia(mediaUrls);

    post.media = post.media?.filter((url) => !mediaUrls.includes(url));

    await post.save();

    return res.status(200).json({
      success: true,
      message: "Media deleted successfully",
      data: post,
    });
  } catch (error: any) {
    console.error("Error in deletePostMedia:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to delete media",
      error: error.message,
    });
  }
};