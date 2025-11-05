import express from "express";
import { checkAuth, login, logout, signup, updateProfile, forgotPassword, resetPassword, requestOtp, resetWithOtp } from "../controllers/auth.controller.js";
import { protectRoute } from "../middleware/auth.middleware.js";

const router = express.Router();

router.post("/signup", signup);
router.post("/login", login);
router.post("/logout", logout);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);
router.post("/request-otp", requestOtp);
router.post("/reset-with-otp", resetWithOtp);

router.put("/update-profile", protectRoute, updateProfile);

router.get("/check", protectRoute, checkAuth);

export default router;
