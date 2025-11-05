import { generateToken } from "../lib/utils.js";
import { io } from "../lib/socket.js";
import User from "../models/user.model.js";
import bcrypt from "bcryptjs";
import cloudinary from "../lib/cloudinary.js";
import crypto from "crypto";
import nodemailer from "nodemailer";

export const signup = async (req, res) => {
  const { fullName, email, password } = req.body;
  try {
    if (!fullName || !email || !password) {
      return res.status(400).json({ message: "All fields are required" });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters" });
    }

    const user = await User.findOne({ email });

    if (user) return res.status(400).json({ message: "Email already exists" });

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newUser = new User({
      fullName,
      email,
      password: hashedPassword,
    });

    if (newUser) {
      // generate jwt token here
      generateToken(newUser._id, res);
      await newUser.save();

      res.status(201).json({
        _id: newUser._id,
        fullName: newUser.fullName,
        email: newUser.email,
        profilePic: newUser.profilePic,
        isAdmin: newUser.isAdmin,
        isBlocked: newUser.isBlocked,
      });
    } else {
      res.status(400).json({ message: "Invalid user data" });
    }
  } catch (error) {
    console.log("Error in signup controller", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

// Create a nodemailer transporter from env vars
const createTransporter = () =>
  nodemailer.createTransport({
    host: process.env.MAIL_HOST || "smtp.gmail.com",
    port: Number(process.env.MAIL_PORT || 465),
    secure: String(process.env.MAIL_SECURE || "true") === "true",
    auth: {
      user: process.env.MAIL_USER,
      pass: process.env.MAIL_PASS,
    },
  });

export const requestOtp = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ message: "Email is required" });

    const user = await User.findOne({ email });
    if (!user) {
      // Don't reveal whether email exists
      return res.status(200).json({ message: "If the email exists, an OTP has been sent" });
    }

    // Generate 6-digit OTP
    const otp = (Math.floor(100000 + Math.random() * 900000)).toString();

    const salt = await bcrypt.genSalt(10);
    const hash = await bcrypt.hash(otp, salt);

    user.otpCodeHash = hash;
    user.otpExpires = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes
    await user.save();

    const echoOtp = String(process.env.ECHO_OTP_DEV || "false") === "true";
    if (!process.env.MAIL_USER || !process.env.MAIL_PASS) {
      // Dev fallback if mail is not configured
      return res.status(200).json({ message: "OTP generated (email not configured)", devOtp: otp });
    }

    const transporter = createTransporter();
    const from = process.env.MAIL_FROM || `Chat App <${process.env.MAIL_USER}>`;
    await transporter.sendMail({
      from,
      to: email,
      subject: "Your password reset OTP",
      text: `Your OTP is ${otp}. It expires in 15 minutes.`,
      html: `<p>Your OTP is <b>${otp}</b>. It expires in 15 minutes.</p>`,
    });

    return res.status(200).json({ message: "OTP sent to email", ...(echoOtp ? { devOtp: otp } : {}) });
  } catch (error) {
    console.log("Error in requestOtp controller", error);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

export const resetWithOtp = async (req, res) => {
  try {
    const { email, otp, password } = req.body;
    if (!email || !otp || !password)
      return res.status(400).json({ message: "Email, OTP and password are required" });
    if (password.length < 6)
      return res.status(400).json({ message: "Password must be at least 6 characters" });

    const user = await User.findOne({ email });
    if (!user || !user.otpCodeHash || !user.otpExpires)
      return res.status(400).json({ message: "Invalid or expired OTP" });

    if (new Date() > new Date(user.otpExpires))
      return res.status(400).json({ message: "OTP expired" });

    const ok = await bcrypt.compare(otp, user.otpCodeHash);
    if (!ok) return res.status(400).json({ message: "Invalid OTP" });

    const salt = await bcrypt.genSalt(10);
    const hashed = await bcrypt.hash(password, salt);
    user.password = hashed;
    user.otpCodeHash = null;
    user.otpExpires = null;
    await user.save();

    return res.status(200).json({ message: "Password reset successfully" });
  } catch (error) {
    console.log("Error in resetWithOtp controller", error);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

export const login = async (req, res) => {
  const { email, password } = req.body;
  try {
    const user = await User.findOne({ email });

    if (!user) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    if (user.isBlocked) {
      return res.status(403).json({ message: "Your account is blocked" });
    }

    const isPasswordCorrect = await bcrypt.compare(password, user.password);
    if (!isPasswordCorrect) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    generateToken(user._id, res);

    res.status(200).json({
      _id: user._id,
      fullName: user.fullName,
      email: user.email,
      profilePic: user.profilePic,
      isAdmin: user.isAdmin,
      isBlocked: user.isBlocked,
    });
  } catch (error) {
    console.log("Error in login controller", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

export const logout = (req, res) => {
  try {
    res.cookie("jwt", "", { maxAge: 0 });
    res.status(200).json({ message: "Logged out successfully" });
  } catch (error) {
    console.log("Error in logout controller", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

export const updateProfile = async (req, res) => {
  try {
    const { profilePic } = req.body;
    const userId = req.user._id;

    if (!profilePic) {
      return res.status(400).json({ message: "Profile pic is required" });
    }

    let uploadedUrl = null;
    const hasCloudinaryConfig =
      !!process.env.CLOUDINARY_CLOUD_NAME &&
      !!process.env.CLOUDINARY_API_KEY &&
      !!process.env.CLOUDINARY_API_SECRET;

    if (hasCloudinaryConfig) {
      try {
        const uploadResponse = await cloudinary.uploader.upload(profilePic);
        uploadedUrl = uploadResponse.secure_url;
      } catch (e) {
        console.log("Cloudinary upload failed, falling back to raw image:", e.message);
      }
    }

    // Fallback to storing the raw base64 (dev mode) if upload not available
    if (!uploadedUrl) uploadedUrl = profilePic;

    const updatedUser = await User.findByIdAndUpdate(
      userId,
      { profilePic: uploadedUrl },
      { new: true }
    );

    // Notify all clients that this user's profile was updated
    io.emit("profileUpdated", {
      userId: updatedUser._id.toString(),
      profilePic: updatedUser.profilePic,
      fullName: updatedUser.fullName,
    });

    res.status(200).json(updatedUser);
  } catch (error) {
    console.log("error in update profile:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const checkAuth = (req, res) => {
  try {
    res.status(200).json(req.user);
  } catch (error) {
    console.log("Error in checkAuth controller", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

// Dev-friendly forgot password: generates a token, stores it with 1h expiry, returns token in response
export const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ message: "Email is required" });

    const user = await User.findOne({ email });
    if (!user) return res.status(200).json({ message: "If the email exists, a reset link was sent" });

    const token = crypto.randomBytes(20).toString("hex");
    user.resetPasswordToken = token;
    user.resetPasswordExpires = new Date(Date.now() + 60 * 60 * 1000); // 1h
    await user.save();

    // In production, send email with the token link. For dev, return the token so user can proceed.
    return res.status(200).json({
      message: "Password reset token generated",
      token,
    });
  } catch (error) {
    console.log("Error in forgotPassword controller", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

export const resetPassword = async (req, res) => {
  try {
    const { token, password } = req.body;
    if (!token || !password) return res.status(400).json({ message: "Token and password are required" });
    if (password.length < 6) return res.status(400).json({ message: "Password must be at least 6 characters" });

    const user = await User.findOne({
      resetPasswordToken: token,
      resetPasswordExpires: { $gt: new Date() },
    });

    if (!user) return res.status(400).json({ message: "Invalid or expired token" });

    const salt = await bcrypt.genSalt(10);
    const hashed = await bcrypt.hash(password, salt);

    user.password = hashed;
    user.resetPasswordToken = null;
    user.resetPasswordExpires = null;
    await user.save();

    return res.status(200).json({ message: "Password has been reset successfully" });
  } catch (error) {
    console.log("Error in resetPassword controller", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
};
