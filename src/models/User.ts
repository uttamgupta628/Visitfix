import mongoose, { Document, Schema, Types } from "mongoose";
import bcrypt from "bcryptjs";

export interface IUser extends Document {
  _id: Types.ObjectId;
  userId: string;
  phone: string;
  pin: string;
  userType: "broker" | "builder";
  fullname?: string;
  email?: string;
  company_name?: string;
  profile_img?: string;
  designation?: "owner" | "sourcing_manager" | "sales_team";
  workProfile?: {
    city: string[];
    area?: string;
    pincode?: string;
    project?: string;
  };
  isProfileComplete: boolean;
  createdAt: Date;
  updatedAt: Date;
  comparePin(candidatePin: string): Promise<boolean>;
}

const userSchema = new Schema<IUser>(
  {
    userId: {
      type: String,
      unique: true,
      required: true,
    },
    phone: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      match: [/^[0-9]{10}$/, "Please enter a valid 10-digit phone number"],
    },
    pin: {
      type: String,
      required: true,
    },
    userType: {
      type: String,
      enum: ["broker", "builder"],
    },
    fullname: { type: String, trim: true },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, "Please enter a valid email"],
    },
    company_name: { type: String, trim: true },
    profile_img: { type: String },

    designation: {
      type: String,
      enum: ["owner", "sourcing_manager", "sales_team"],
      required: function (this: IUser) {
        return this.userType === "builder";
      },
    },

    workProfile: {
      city: { type: [String], default: [] },
      area: { type: String, trim: true },
      pincode: { type: String, trim: true },
      project: { type: String, trim: true },
    },

    isProfileComplete: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);


// Hash PIN before saving
userSchema.pre("save", async function (next) {
  if (!this.isModified("pin")) return next();

  const salt = await bcrypt.genSalt(10);
  this.pin = await bcrypt.hash(this.pin, salt);
  next();
});

// Method to compare PIN
userSchema.methods.comparePin = async function (
  candidatePin: string
): Promise<boolean> {
  return await bcrypt.compare(candidatePin, this.pin);
};

const User = mongoose.model<IUser>("User", userSchema);
export default User;
