import { Request, Response } from "express";
import jwt from "jsonwebtoken";
import User from "../models/User";
import { AuthRequest } from "../middleware/auth";

// Generate JWT Token
const generateToken = (userId: string): string => {
  return jwt.sign({ userId }, process.env.JWT_SECRET || "your-secret-key", {
    expiresIn: "30d",
  });
};

const generateUserId = async (
  userType: "broker" | "builder"
): Promise<string> => {
  const lastUser = await User.findOne({ userType })
    .sort({ userId: -1 })
    .select("userId");

  if (!lastUser) {
    return `${userType}1`;
  }

  const lastNumber = parseInt(lastUser.userId.replace(userType, "")) || 0;
  return `${userType}${lastNumber + 1}`;
};

// Check if phone exists and send temporary token
export const checkPhone = async (req: Request, res: Response) => {
  try {
    const { phone } = req.body;

    const existingUser = await User.findOne({ phone });

    if (existingUser) {
      return res.status(409).json({
        message: "Phone number already registered",
        exists: true,
      });
    }

    const tempToken = jwt.sign(
      { phone, step: "pin" },
      process.env.JWT_SECRET || "your-secret-key",
      { expiresIn: "15m" }
    );

    res.status(200).json({
      message: "Phone number available. Please set your PIN.",
      tempToken,
      nextStep: "setPin",
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error });
  }
};

//Set PIN and create user
export const setPin = async (req: Request, res: Response) => {
  try {
    const { pin, tempToken } = req.body;

    const decoded = jwt.verify(
      tempToken,
      process.env.JWT_SECRET || "your-secret-key"
    ) as { phone: string; step: string };

    if (decoded.step !== "pin") {
      return res.status(400).json({ message: "Invalid token for this step" });
    }

    const tempUserId = `temp_${Date.now()}`;

    const user = await User.create({
      userId: tempUserId,
      phone: decoded.phone,
      pin,
      isProfileComplete: false,
    });

    const token = generateToken(user._id.toString());

    res.status(201).json({
      message: "PIN set successfully. Please complete your profile.",
      token,
      userId: user._id,
      nextStep: "completeProfile",
    });
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      return res.status(401).json({ message: "Invalid or expired token" });
    }
    res.status(500).json({ message: "Server error", error });
  }
};

//  Complete profile
export const completeProfile = async (req: AuthRequest, res: Response) => {
  console.log("🔥 ENTERED completeProfile FUNCTION");
  console.log("🔥 REQUEST BODY:", JSON.stringify(req.body, null, 2));

  try {
    const {
      fullname,
      email,
      company_name,
      designation,
      userType,
      workProfile,
    } = req.body;

    const user = await User.findById(req.userId);
    if (!user) return res.status(404).json({ message: "User not found" });

    console.log("IS COMPLETE >>>", user.isProfileComplete);

    if (user.isProfileComplete) {
      if (fullname) user.fullname = fullname;
      if (email) user.email = email;
      if (company_name) user.company_name = company_name;
      if (designation && user.userType === "builder") {
        user.designation = designation;
      }
      if (req.file) {
        user.profile_img = (req.file as any).path;
      }

      if (workProfile) {
        user.workProfile = {
          city: workProfile.city || user.workProfile?.city || [],
          area: workProfile.area || user.workProfile?.area,
          pincode: workProfile.pincode || user.workProfile?.pincode,
          project: workProfile.project || user.workProfile?.project,
        };
      }

      await user.save();
      return res.status(200).json({
        message: "Profile updated successfully",
        user,
      });
    }

    const completingFirstTime =
      fullname || email || userType || company_name || designation || req.file;

    if (completingFirstTime) {
      if (!fullname || !email || !userType) {
        return res.status(400).json({
          message: "Full name, email, and user type are required",
        });
      }

      const newUserId = await generateUserId(userType);
      const uploadedImg = req.file ? (req.file as any).path : undefined;

      user.userId = newUserId;
      user.userType = userType;
      user.fullname = fullname;
      user.email = email;
      user.company_name = company_name;
      if (uploadedImg) user.profile_img = uploadedImg;
      if (userType === "builder") user.designation = designation;

      user.isProfileComplete = true;
    }

    if (workProfile) {
      user.workProfile = {
        city: workProfile.city || user.workProfile?.city || [],
        area: workProfile.area || user.workProfile?.area,
        pincode: workProfile.pincode || user.workProfile?.pincode,
        project: workProfile.project || user.workProfile?.project,
      };
    }

    await user.save();

    res.status(200).json({
      message: "Profile updated successfully",
      user,
    });
  } catch (error) {
    console.error("Complete Profile Error:", error);
    return res.status(500).json({ message: "Server error", error });
  }
};

// check user
export const checkUser = async (req: Request, res: Response) => {
  try {
    const { phone } = req.body;

    if (!phone) {
      return res.status(400).json({ message: "Phone number is required" });
    }

    const user = await User.findOne({ phone });

    if (user) {
      return res.status(200).json({
        exists: true,
        message: "User found",
        user: {
          id: user._id,
          phone: user.phone,
          isProfileComplete: user.isProfileComplete,
        },
      });
    } else {
      return res.status(200).json({
        exists: false,
        message: "User not found",
      });
    }
  } catch (error) {
    res.status(500).json({ message: "Server error", error });
  }
};

// Login
export const login = async (req: Request, res: Response) => {
  try {
    const { phone, pin } = req.body;

    const user = await User.findOne({ phone });

    if (!user) {
      return res.status(401).json({ message: "Invalid phone number or PIN" });
    }

    const isMatch = await user.comparePin(pin);

    if (!isMatch) {
      return res.status(401).json({ message: "Invalid phone number or PIN" });
    }

    const token = generateToken(user._id.toString());

    res.status(200).json({
      message: "Login successful",
      token,
      user: {
        id: user._id,
        userId: user.userId,
        phone: user.phone,
        userType: user.userType,
        fullname: user.fullname,
        email: user.email,
        company_name: user.company_name,
        profile_img: user.profile_img,
        designation: user.designation,
        isProfileComplete: user.isProfileComplete,
        workProfile: user.workProfile,
      },
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error });
  }
};

// Edit user profile
export const editProfile = async (req: AuthRequest, res: Response) => {
  try {
    const { fullname, phone, email, company_name, designation } = req.body;

    const user = await User.findById(req.userId);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (!user.isProfileComplete) {
      return res.status(400).json({
        message: "Please complete your profile first",
      });
    }

    if (phone !== undefined && phone !== user.phone) {
      const existingUser = await User.findOne({ phone });
      if (existingUser) {
        return res.status(409).json({
          message: "Phone number already registered by another user",
        });
      }

      if (!/^[0-9]{10}$/.test(phone)) {
        return res.status(400).json({
          message: "Please enter a valid 10-digit phone number",
        });
      }

      user.phone = phone;
    }

    if (email !== undefined && email !== "") {
      if (!/^\S+@\S+\.\S+$/.test(email)) {
        return res.status(400).json({
          message: "Please enter a valid email",
        });
      }
      user.email = email;
    }

    const profile_img = req.file ? (req.file as any).path : undefined;

    if (fullname !== undefined) user.fullname = fullname;
    if (company_name !== undefined) user.company_name = company_name;
    if (profile_img) user.profile_img = profile_img;

    if (user.userType === "builder" && designation !== undefined) {
      const validDesignations = ["owner", "sourcing_manager", "sales_team"];
      if (!validDesignations.includes(designation)) {
        return res.status(400).json({
          message:
            "Invalid designation. Must be owner, sourcing_manager, or sales_team",
        });
      }
      user.designation = designation;
    }

    await user.save();

    res.status(200).json({
      message: "Profile updated successfully",
      user: {
        id: user._id,
        userId: user.userId,
        phone: user.phone,
        userType: user.userType,
        fullname: user.fullname,
        email: user.email,
        company_name: user.company_name,
        profile_img: user.profile_img,
        designation: user.designation,
        isProfileComplete: user.isProfileComplete,
        workProfile: user.workProfile,
      },
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error });
  }
};

// Change PIN
export const changePin = async (req: AuthRequest, res: Response) => {
  try {
    const { currentPin, newPin } = req.body;

    if (!currentPin || !newPin) {
      return res.status(400).json({
        message: "Current PIN and new PIN are required",
      });
    }

    if (newPin.length !== 4 || !/^\d{4}$/.test(newPin)) {
      return res.status(400).json({
        message: "PIN must be 4 digits",
      });
    }

    const user = await User.findById(req.userId);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const isMatch = await user.comparePin(currentPin);

    if (!isMatch) {
      return res.status(401).json({ message: "Current PIN is incorrect" });
    }

    user.pin = newPin;
    await user.save();

    res.status(200).json({
      message: "PIN changed successfully",
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error });
  }
};
