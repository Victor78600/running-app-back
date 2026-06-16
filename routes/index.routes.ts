import { Router } from "express";
import { isAuthenticated } from "./../middlewares/authMiddlewares";
import authRoutes from "./auth.routes";
import userRoutes from "./users.routes";

const router = Router();

router.use("/auth", authRoutes);
router.use(isAuthenticated);
router.use("/users", userRoutes);

export default router;
