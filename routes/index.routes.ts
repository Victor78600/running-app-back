// Routeur principal monté sur /api : regroupe toutes les routes.
import { Router } from "express";
import { isAuthenticated } from "./../middlewares/authMiddlewares";
import authRoutes from "./auth.routes";
import userRoutes from "./users.routes";
import workoutRoutes from "./workouts.routes";

const router = Router();

router.use("/auth", authRoutes); // inscription / connexion : accessibles sans être connecté
router.use(isAuthenticated); // à partir d'ici, un token valide est obligatoire
router.use("/users", userRoutes);
router.use("/workouts", workoutRoutes);

export default router;
