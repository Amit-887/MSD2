import express from "express";
import { protectRoute, requireAdmin } from "../middleware/auth.middleware.js";
import { listUsers, toggleBlockUser } from "../controllers/admin.controller.js";

const router = express.Router();

router.use(protectRoute, requireAdmin);

router.get("/users", listUsers);
router.patch("/users/:id/block", toggleBlockUser);

export default router;
