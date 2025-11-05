import mongoose, { Document, Schema, Types } from "mongoose";

export interface IUnit {
  unit_type: string;
  unit_series: string;
  wing: string;
  area: number;
  area_unit?: string; 
  price: number;
  door_exit_facing: string;
  status: string; 
  unit_gallery?: string[];
}

export interface IWing {
  name: string;
  launch_date?: Date;
  possession_date?: Date;
  structure: string; 
  floor_plan_image?: string;
  units: IUnit[];
}

export interface IOffer {
  title: string;
  valid_until?: Date;
  discount_percentage?: number;
  description?: string;
  offer_image?: string;
}

export interface ITeamMember {
  user_name: string;
  user_role: string;
  contact_number: string;
  email: string;
  permissions: {
    add_project: boolean;
    create_lead: boolean;
    booking: boolean;
  };
  is_active: boolean;
}

export interface IProject extends Document {
  _id: Types.ObjectId;
  created_by: Types.ObjectId; // NEW - User who created the project
  project_name: string;
  location: string;
  address?: string;
  google_location?: {
    latitude: number;
    longitude: number;
    address: string;
  };
  nearby_places?: Array<{
    name: string;
    distance?: string;
  }>;
  Developer_company_name: string;
  authorized_person_name: string;
  contact_number: string;
  email: string;
  RERA_NO: string;
  notes?: string;
  project_images?: string[];
  
  property_type: string; 
  city: string;
  area?: string;
  project_status: string;
  size_of_project?: string; 
  total_wings?: number;
  total_units?: number;
  
  amenities?: string[];
  
  highlights?: string[]; 
  
  wings?: IWing[];
  
  offers?: IOffer[];
  
  team_members?: ITeamMember[];
  
  project_files?: Array<{
    file_name: string;
    file_type: string;
    file_url: string;
    uploaded_at?: Date;
  }>;
  
  createdAt?: Date;
  updatedAt?: Date;
}

const ProjectSchema: Schema = new Schema(
  {
    created_by: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User ID is required"],
      index: true, // Index for faster queries
    },
    project_name: {
      type: String,
      required: [true, "Project name is required"],
      trim: true,
    },
    location: {
      type: String,
      required: [true, "Location is required"],
      trim: true,
    },
    address: {
      type: String,
      trim: true,
    },
    google_location: {
      latitude: Number,
      longitude: Number,
      address: String,
    },
    nearby_places: [
      {
        name: String,
        distance: String,
      },
    ],
    Developer_company_name: {
      type: String,
      required: [true, "Developer company name is required"],
      trim: true,
    },
    authorized_person_name: {
      type: String,
      required: [true, "Authorized person name is required"],
      trim: true,
    },
    contact_number: {
      type: String,
      required: [true, "Contact number is required"],
      trim: true,
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      trim: true,
      lowercase: true,
    },
    RERA_NO: {
      type: String,
      required: [true, "RERA number is required"],
      trim: true,
      unique: true,
    },
    notes: {
      type: String,
      trim: true,
    },
    project_images: {
      type: [String],
      default: [],
    },
    
    property_type: {
      type: String,
      enum: [
        "Residential",
        "Flat",
        "Bungalow",
        "Villa",
        "Commercial",
        "Shop",
        "Office Space",
        "Plot",
      ],
    },
    city: {
      type: String,
      trim: true,
    },
    area: {
      type: String,
      trim: true,
    },
    project_status: {
      type: String,
      trim: true,
    },
    size_of_project: {
      type: String,
      trim: true,
    },
    total_wings: {
      type: Number,
      default: 0,
    },
    total_units: {
      type: Number,
      default: 0,
    },
    
    amenities: {
      type: [String],
      default: [],
    },
    
    highlights: {
      type: [String],
      default: [],
    },
    
    wings: [
      {
        name: {
          type: String,
          required: true,
        },
        launch_date: Date,
        possession_date: Date,
        structure: String,
        floor_plan_image: String,
        units: [
          {
            unit_type: String,
            unit_series: String,
            wing: String,
            area: Number,
            area_unit: {
              type: String,
              default: "sq ft",
            },
            price: Number,
            door_exit_facing: String,
            status: {
              type: String,
              enum: ["Available", "Pre-Available", "Sold Out"],
              default: "Available",
            },
            unit_gallery: [String],
          },
        ],
      },
    ],
    
    offers: [
      {
        title: String,
        valid_until: Date,
        discount_percentage: Number,
        description: String,
        offer_image: String,
      },
    ],
    
    team_members: [
      {
        user_name: {
          type: String,
          required: true,
        },
        user_role: {
          type: String,
          required: true,
        },
        contact_number: String,
        email: String,
        permissions: {
          add_project: {
            type: Boolean,
            default: false,
          },
          create_lead: {
            type: Boolean,
            default: false,
          },
          booking: {
            type: Boolean,
            default: false,
          },
        },
        is_active: {
          type: Boolean,
          default: true,
        },
      },
    ],
    
    project_files: [
      {
        file_name: String,
        file_type: String,
        file_url: String,
        uploaded_at: {
          type: Date,
          default: Date.now,
        },
      },
    ],
  },
  {
    timestamps: true,
  }
);

ProjectSchema.index({ project_name: 1 });
ProjectSchema.index({ location: 1 });
ProjectSchema.index({ property_type: 1 });
ProjectSchema.index({ RERA_NO: 1 });
ProjectSchema.index({ created_by: 1 }); 

export default mongoose.model<IProject>("Project", ProjectSchema);