// Routes des séances faites (/api/workouts) : toujours celles de l'utilisateur connecté (req.userId).
import { Router, Request, Response, NextFunction } from "express";
import mongoose from "mongoose";
import Workout from "./../models/Workout.model";

const router = Router();
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

// Dimanche de la semaine en cours (date locale du serveur), au format "AAAA-MM-JJ" :
// dernier jour où l'on peut marquer une séance (les semaines suivantes ne sont pas encore ouvertes)
const endOfCurrentWeek = () => {
  const d = new Date();
  d.setDate(d.getDate() + ((7 - d.getDay()) % 7));   // getDay() : 0 = dimanche … 6 = samedi
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

// GET /api/workouts?from=AAAA-MM-JJ&to=AAAA-MM-JJ : séances faites sur une période
router.get("/", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { from, to } = req.query;
    // Paramètres acceptés seulement s'ils sont des dates (évite qu'un objet passé en query modifie la requête MongoDB)
    if ((from !== undefined && (typeof from !== "string" || !ISO_DATE.test(from))) ||
        (to !== undefined && (typeof to !== "string" || !ISO_DATE.test(to)))) {
      res.status(400).json({ message: "Dates invalides (AAAA-MM-JJ)" });
      return;
    }
    const date: Record<string, string> = {};
    if (from) date.$gte = from;
    if (to) date.$lte = to;
    const workouts = await Workout.find({ user: req.userId, ...(from || to ? { date } : {}) })
      .select("date type feeling -_id")
      .sort({ date: 1 })
      .lean();
    res.json(workouts);
  } catch (error) {
    next(error);
  }
});

// PUT /api/workouts/:date : marque la séance du jour comme faite (crée ou met à jour), corps { type, feeling? }
router.put("/:date", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const date = String(req.params.date);
    const { type, feeling } = req.body as { type?: string; feeling?: number | null };
    if (!ISO_DATE.test(date)) {
      res.status(400).json({ message: "Date invalide (AAAA-MM-JJ)" });
      return;
    }
    // Séances passées ou de la semaine en cours uniquement
    if (date > endOfCurrentWeek()) {
      res.status(400).json({ message: "On ne peut marquer que les séances de la semaine en cours ou déjà passées." });
      return;
    }
    const update = feeling == null
      ? { $set: { type }, $unset: { feeling: 1 } }   // ressenti retiré
      : { $set: { type, feeling } };
    const workout = await Workout.findOneAndUpdate({ user: req.userId, date }, update, {
      upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true,
    }).select("date type feeling -_id").lean();
    res.json(workout);
  } catch (error) {
    // Valeur refusée par le schéma (type ou ressenti) : 400 avec le message
    if (error instanceof mongoose.Error.ValidationError) {
      res.status(400).json({ message: Object.values(error.errors).map((e) => e.message).join(" ") });
      return;
    }
    next(error);
  }
});

// DELETE /api/workouts/:date : annule (la séance redevient « non marquée »)
router.delete("/:date", async (req: Request, res: Response, next: NextFunction) => {
  try {
    await Workout.deleteOne({ user: req.userId, date: String(req.params.date) });
    res.status(204).end();
  } catch (error) {
    next(error);
  }
});

export default router;
