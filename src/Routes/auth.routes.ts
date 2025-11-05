import express from "express";
import {
  checkPhone,
  setPin,
  completeProfile,
  login,
  changePin,
  editProfile,
  checkUser
} from "../controllers/auth.controller";
import {
  validatePhone,      
  validatePin,        
  validateProfile,    
  authenticate,
} from "../middleware/auth";
import { upload } from "../utils/cloudinary";

const router = express.Router();

router.post("/check-phone", validatePhone, checkPhone);
router.post("/set-pin", validatePin, setPin);
router.post(
  "/complete-profile",
  authenticate,
  upload.single("profile_img"),
  completeProfile
);
router.post("/check-user", checkUser);
router.post("/login", validatePhone, login);
router.put("/edit-profile", upload.single("profile_img"), authenticate, editProfile);
router.put("/change-pin", authenticate, changePin);

export default router;