import mongoose, { Document, Schema, Types } from "mongoose";

export enum PostType {
  BUZZ = "buzz",
  EVENT = "event",
  BOOKING = "booking",
}

export interface IPost extends Document {
  _id: Types.ObjectId;
  created_by: Types.ObjectId; 
  post_type: PostType; 
  
  title?: string;
  caption?: string;
  media?: string[]; 

  event_date?: Date;
  event_time?: string;
  event_details?: string;
  
  project_id?: Types.ObjectId; 
  wing_name?: string;
  unit_id?: string;
  broker_id?: Types.ObjectId; 
  booking_summary?: string;
  
  likes_count?: number;
  comments_count?: number;
  shares_count?: number;
  
  is_active: boolean;
  
  createdAt?: Date;
  updatedAt?: Date;
}

const PostSchema: Schema = new Schema(
  {
    created_by: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User ID is required"],
      index: true,
    },
    post_type: {
      type: String,
      enum: Object.values(PostType),
      required: [true, "Post type is required"],
      index: true,
    },
    
    title: {
      type: String,
      trim: true,
      maxlength: [200, "Title cannot exceed 200 characters"],
    },
    caption: {
      type: String,
      trim: true,
      maxlength: [2000, "Caption cannot exceed 2000 characters"],
    },
    media: {
      type: [String],
      default: [],
      validate: {
        validator: function(v: string[]) {
          return v.length <= 5;
        },
        message: "Maximum 5 media files allowed per post",
      },
    },
    
    event_date: {
      type: Date,
      required: function(this: IPost) {
        return this.post_type === PostType.EVENT;
      },
    },
    event_time: {
      type: String,
      trim: true,
    },
    event_details: {
      type: String,
      trim: true,
      maxlength: [1000, "Event details cannot exceed 1000 characters"],
    },
    
    // Booking fields
    project_id: {
      type: Schema.Types.ObjectId,
      ref: "Project",
      required: function(this: IPost) {
        return this.post_type === PostType.BOOKING;
      },
    },
    wing_name: {
      type: String,
      trim: true,
    },
    unit_id: {
      type: String,
      trim: true,
    },
    broker_id: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
    booking_summary: {
      type: String,
      trim: true,
      maxlength: [500, "Booking summary cannot exceed 500 characters"],
    },
    
    likes_count: {
      type: Number,
      default: 0,
      min: 0,
    },
    comments_count: {
      type: Number,
      default: 0,
      min: 0,
    },
    shares_count: {
      type: Number,
      default: 0,
      min: 0,
    },
    
    is_active: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

PostSchema.index({ created_by: 1, createdAt: -1 });
PostSchema.index({ post_type: 1, createdAt: -1 });
PostSchema.index({ project_id: 1 });
PostSchema.index({ is_active: 1, createdAt: -1 });

export default mongoose.model<IPost>("Post", PostSchema);