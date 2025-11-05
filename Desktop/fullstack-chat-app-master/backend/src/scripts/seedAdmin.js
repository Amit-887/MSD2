import dotenv from "dotenv";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import User from "../models/user.model.js";

dotenv.config();

const run = async () => {
  const email = "amitkumarhazipue291005@gmail.com";
  const password = "Amit291005@";
  const fullName = "Admin";

  if (!process.env.MONGODB_URI) {
    console.error("MONGODB_URI not set in environment");
    process.exit(1);
  }

  try {
    await mongoose.connect(process.env.MONGODB_URI);
    const existing = await User.findOne({ email });
    const salt = await bcrypt.genSalt(10);
    const hash = await bcrypt.hash(password, salt);

    if (existing) {
      existing.fullName = fullName;
      existing.password = hash;
      existing.isAdmin = true;
      existing.isBlocked = false;
      await existing.save();
      console.log("Updated existing admin:", existing._id.toString());
    } else {
      const user = await User.create({
        email,
        fullName,
        password: hash,
        isAdmin: true,
        isBlocked: false,
      });
      console.log("Created admin:", user._id.toString());
    }
  } catch (e) {
    console.error("Failed to seed admin:", e);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
  }
};

run();
