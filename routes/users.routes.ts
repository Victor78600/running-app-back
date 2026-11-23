// Routes utilisateurs (/api/users) : lire, modifier, supprimer un profil.
// Toutes ces routes demandent d'être connecté (voir index.routes.ts).
import { Router, Request, Response, NextFunction } from "express";
import mongoose from "mongoose";
import User from "./../models/User.model";
import { isSelf } from "./../middlewares/authMiddlewares";

const router = Router();

// Semaines de préparation minimum avant la course (mêmes valeurs que le front : trainingDates.ts)
const MIN_TRAINING_WEEKS: Record<number, number> = { 5: 6, 10: 8, 21: 10, 42: 12 };

// Choisit les jours de course de la semaine parmi les jours disponibles :
// la sortie longue d'abord, puis les autres séances réparties le plus possible
// (en évitant le lendemain de la sortie longue quand on a le choix).
const computeCourseDays = (
  availableDays?: string[],
  sessionsPerWeek?: number,
  longRunDay?: string,
) => {
  const normalizedAvailableDays = (availableDays ?? []).map((day) => day.toLowerCase());
  const normalizedLongRunDay = longRunDay?.toLowerCase() ?? "";
  const sessions = Math.max(0, Number(sessionsPerWeek ?? 0));
  const days = ["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];

  if (sessions <= 0 || normalizedAvailableDays.length === 0) {
    return [] as string[];
  }

  // 1. La sortie longue, si son jour fait partie des jours disponibles
  const courseDays: string[] = [];
  if (normalizedLongRunDay && normalizedAvailableDays.includes(normalizedLongRunDay)) {
    courseDays.push(normalizedLongRunDay);
  }

  // 2. Les autres séances, choisies parmi les jours restants
  const remainingCount = Math.max(0, sessions - courseDays.length);
  let candidates = normalizedAvailableDays.filter((day) => day !== normalizedLongRunDay);

  // Le lendemain de la sortie longue est retiré s'il reste assez d'autres jours (récupération)
  const weekDaysLower = days.map((day) => day.toLowerCase());
  const longRunIndex = weekDaysLower.indexOf(normalizedLongRunDay);
  const nextDayAfterLongRun = longRunIndex >= 0 ? weekDaysLower[(longRunIndex + 1) % 7] : "";

  if (
    nextDayAfterLongRun &&
    candidates.includes(nextDayAfterLongRun) &&
    candidates.length > remainingCount
  ) {
    candidates = candidates.filter((day) => day !== nextDayAfterLongRun);
  }
  
  // Prend « count » jours régulièrement espacés dans la liste (le premier, le dernier, et entre les deux)
  const pickSpacedDays = (days: string[], count: number) => {
    if (count <= 0) return [] as string[];
    if (count >= days.length) return [...days];
    if (count === 1) return [days[0]];

    const picked: string[] = [];
    for (let i = 0; i < count; i += 1) {
      const index = Math.round((i * (days.length - 1)) / (count - 1));
      picked.push(days[index]);
    }
    return [...new Set(picked)];
  };

  courseDays.push(...pickSpacedDays(candidates, remainingCount));
  return courseDays;
};

// GET /api/users/:id : profil complet de l'utilisateur connecté, complété de
// beginningDate (date de départ du plan) et courseDays (jours de course calculés)
router.get("/:id", isSelf,  async (req: Request, res: Response, next: NextFunction) => {
  const { id } = req.params;
  try {
    const oneUser = await User.findOne({ _id: id }).lean();
    if (!oneUser) {
      res.status(404).json({ message: "User not found" });
      return;
    }

    // Lundi 00:00 de la semaine d'une date (dimanche = fin de semaine, comme en France)
    const toMonday = (date: Date) => {
      const result = new Date(date);
      const weekday = result.getDay();
      const diff = weekday === 0 ? -6 : 1 - weekday;
      result.setDate(result.getDate() + diff);
      result.setHours(0, 0, 0, 0);
      return result;
    };

    // Ajoute (ou retire si négatif) un nombre de semaines à une date
    const addWeeks = (date: Date, weeks: number) => {
      const result = new Date(date);
      result.setDate(result.getDate() + weeks * 7);
      result.setHours(0, 0, 0, 0);
      return result;
    };

    const PLAN_WEEKS = 13; // durée d'une prépa course, semaine de la course comprise
    // Date locale AAAA-MM-JJ (toISOString passe en UTC et renverrait le dimanche en heure française)
    const toLocalISO = (d: Date) =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

    // Date de départ du plan, calculée à la lecture (un GET n'écrit pas en base).
    // Le front en déduit la semaine en cours : course, semaine tranquille, puis blocs d'amélioration.
    let effectiveBeginningDate: string;
    if (oneUser.courseDate) {
      // Le plan finit la semaine de la course : début = lundi de cette semaine − 12 semaines
      effectiveBeginningDate = toLocalISO(addWeeks(toMonday(new Date(oneUser.courseDate)), -(PLAN_WEEKS - 1)));
    } else {
      // Sans course (« améliorer son niveau ») : lundi de la semaine d'inscription
      effectiveBeginningDate = toLocalISO(toMonday(oneUser.beginningDate ? new Date(oneUser.beginningDate) : new Date()));
    }

    // Jours de course de la semaine, calculés à partir des préférences
    const courseDays = computeCourseDays(
      oneUser.availableDays,
      oneUser.sessionsPerWeek,
      oneUser.longRunDay,
    );

    res.json({ ...oneUser, beginningDate: effectiveBeginningDate, courseDays });
  } catch (error) {
    next(error);
  }
});

// PUT /api/users/:id : enregistre les préférences (fin de l'inscription, page « Edit preferences »).
// Un champ envoyé à undefined n'est pas modifié en base.
router.put("/:id", isSelf, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const {
      course,
      distance,
      level,
      targetTime,
      courseDate,
      beginningDate,
      sessionsPerWeek,
      availableDays,
      longRunDay,
      vmaDirect,
      demiCooperDistance,
    } = req.body as {
      course?: string;
      distance?: number;
      level?: number;
      targetTime?: string;
      courseDate?: string;
      beginningDate?: string;
      sessionsPerWeek?: number;
      availableDays?: string[];
      longRunDay?: string;
      vmaDirect?: number;
      demiCooperDistance?: number;
    };

    // Date de course trop proche : vérifiée seulement si la date ou la distance change
    // (à l'approche de la course, la date enregistrée devient forcément proche)
    if (courseDate) {
      const current = await User.findById(req.params.id).select("courseDate distance").lean();
      const finalDistance = distance ?? current?.distance;
      const changed = courseDate !== current?.courseDate || finalDistance !== current?.distance;
      const weeks = MIN_TRAINING_WEEKS[finalDistance ?? 0];
      if (changed && weeks) {
        const min = new Date();
        min.setDate(min.getDate() + weeks * 7 - 1); // 1 jour de marge : le serveur peut être dans un autre fuseau
        const minISO = `${min.getFullYear()}-${String(min.getMonth() + 1).padStart(2, "0")}-${String(min.getDate()).padStart(2, "0")}`;
        if (courseDate < minISO) {
          res.status(400).json({ message: `Il faut au moins ${weeks} semaines de préparation pour cette distance.` });
          return;
        }
      }
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.params.id,
      {
        course,
        level,
        targetTime,
        distance,
        courseDate,
        beginningDate,
        sessionsPerWeek,
        availableDays,
        longRunDay: longRunDay || undefined, // "" = pas de jour choisi : on ne touche pas à la valeur
        vmaDirect,
        demiCooperDistance,
      },
      { new: true, runValidators: true } // renvoie la version modifiée et applique les règles du schéma
    );
    res.json(updatedUser);
  } catch (error) {
    // Valeur refusée par le schéma : erreur 400 avec le message, et non une erreur serveur 500
    if (error instanceof mongoose.Error.ValidationError) {
      res.status(400).json({ message: Object.values(error.errors).map((e) => e.message).join(" ") });
      return;
    }
    next(error);
  }
});


// DELETE /api/users/:id : supprime le compte de l'utilisateur connecté
router.delete("/:id", isSelf, async (req: Request, res: Response, next: NextFunction) => {
  try {
    await User.findByIdAndDelete(req.params.id);
    res.status(200).json({ message: "User deleted" });
  } catch (error) {
    next(error);
  }
});

export default router;
