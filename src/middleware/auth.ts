import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import User from "../models/User";

export interface AuthRequest extends Request {
  userId?: string;
  file?: Express.Multer.File;
}

export const authenticate = (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const token = req.header("Authorization")?.replace("Bearer ", "");
    if (!token) {
      return res.status(401).json({ message: "Access denied. No token provided." });
    }
    const decoded = jwt.verify(token, process.env.JWT_SECRET || "your-secret-key") as { userId: string };
    req.userId = decoded.userId;
    next();
  } catch (error) {
    res.status(401).json({ message: "Invalid token." });
  }
};

export const validatePhone = (req: Request, res: Response, next: NextFunction) => {
  const { phone } = req.body;
  if (!phone) {
    return res.status(400).json({ message: "Phone number is required" });
  }
  const phoneRegex = /^[0-9]{10}$/;
  if (!phoneRegex.test(phone)) {
    return res.status(400).json({ message: "Please enter a valid 10-digit phone number" });
  }
  next();
};

export const validatePin = (req: Request, res: Response, next: NextFunction) => {
  const { pin, confirmPin } = req.body;
  if (!pin || !confirmPin) {
    return res.status(400).json({ message: "PIN and confirm PIN are required" });
  }
  const pinRegex = /^[0-9]{4}$/;
  if (!pinRegex.test(pin)) {
    return res.status(400).json({ message: "PIN must be exactly 4 digits" });
  }
  if (pin !== confirmPin) {
    return res.status(400).json({ message: "PIN and confirm PIN do not match" });
  }
  next();
};

export const validateProfile = async (req: AuthRequest, res: Response, next: NextFunction) => {
  const { fullname, email, userType, designation, workProfile } = req.body;

  // ✅ Check if user is trying to update profile fields or just workProfile
  const hasProfileFields = fullname || email || userType || designation || req.file;
  const hasOnlyWorkProfile = workProfile && !hasProfileFields;

  // ✅ If only workProfile is being sent, skip validation
  if (hasOnlyWorkProfile) {
    return next();
  }

  // ✅ If profile fields are being sent, validate them
  if (hasProfileFields) {
    // Check if this is first-time completion or an update
    const token = req.header("Authorization")?.replace("Bearer ", "");
    if (token) {
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET || "your-secret-key") as { userId: string };
        const user = await User.findById(decoded.userId); // ✅ Now using imported User
        
        // ✅ If profile is already complete, allow partial updates
        if (user && user.isProfileComplete) {
          // Validate email format if provided
          if (email) {
            const emailRegex = /^\S+@\S+\.\S+$/;
            if (!emailRegex.test(email)) {
              return res.status(400).json({ message: "Please enter a valid email address" });
            }
          }

          // Validate userType if provided
          if (userType) {
            const validUserTypes = ["broker", "builder"];
            if (!validUserTypes.includes(userType)) {
              return res.status(400).json({ 
                message: "Invalid user type. Must be broker or builder" 
              });
            }
          }

          // Validate designation if provided for builders
          if (designation && (userType === "builder" || user.userType === "builder")) {
            const validDesignations = ["owner", "sourcing_manager", "sales_team"];
            if (!validDesignations.includes(designation)) {
              return res.status(400).json({ 
                message: "Invalid designation. Must be owner, sourcing_manager, or sales_team" 
              });
            }
          }

          return next();
        }
      } catch (error) {
        // If token verification fails, continue with regular validation
      }
    }

    // ✅ For first-time profile completion, all fields are required
    if (!fullname || !email || !userType) {
      return res.status(400).json({ 
        message: "Full name, email, and user type are required" 
      });
    }

    const emailRegex = /^\S+@\S+\.\S+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ message: "Please enter a valid email address" });
    }

    const validUserTypes = ["broker", "builder"];
    if (!validUserTypes.includes(userType)) {
      return res.status(400).json({ 
        message: "Invalid user type. Must be broker or builder" 
      });
    }

    // Designation is required only for builders
    if (userType === "builder") {
      if (!designation) {
        return res.status(400).json({ 
          message: "Designation is required for builders" 
        });
      }
      const validDesignations = ["owner", "sourcing_manager", "sales_team"];
      if (!validDesignations.includes(designation)) {
        return res.status(400).json({ 
          message: "Invalid designation. Must be owner, sourcing_manager, or sales_team" 
        });
      }
    }
  }

  next();
};