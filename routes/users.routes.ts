import { Router, Request, Response, NextFunction } from "express";
import User from "./../models/User.model";

const router = Router();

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

  const courseDays: string[] = [];
  if (normalizedLongRunDay && normalizedAvailableDays.includes(normalizedLongRunDay)) {
    courseDays.push(normalizedLongRunDay);
  }

  const remainingCount = Math.max(0, sessions - courseDays.length);
  let candidates = normalizedAvailableDays.filter((day) => day !== normalizedLongRunDay);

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

router.get("/", async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const users = await User.find().select("username firstname lastname");
    res.json(users);
  } catch (error) {
    next(error);
  }
});

router.get("/:id", async (req: Request, res: Response, next: NextFunction) => {
  const { id } = req.params;
  try {
    const oneUser = await User.findOne({ _id: id }).lean();
    if (!oneUser) {
      res.status(404).json({ message: "User not found" });
      return;
    }

    const courseDays = computeCourseDays(
      oneUser.availableDays,
      oneUser.sessionsPerWeek,
      oneUser.longRunDay,
    );

    res.json({ ...oneUser, courseDays });
  } catch (error) {
    next(error);
  }
});

router.get("/user/:username", async (req: Request, res: Response, next: NextFunction) => {
  const { username } = req.params;
  try {
    const oneUser = await User.findOne({ username });
    res.json(oneUser);
  } catch (error) {
    next(error);
  }
});

router.put("/:id", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const {
      course,
      distance,
      level,
      targetTime,
      courseDate,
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
      sessionsPerWeek?: number;
      availableDays?: string[];
      longRunDay?: string;
      vmaDirect?: number;
      demiCooperDistance?: number;
    };

    const updatedUser = await User.findByIdAndUpdate(
      req.params.id,
      {
        course,
        level,
        targetTime,
        distance,
        courseDate,
        sessionsPerWeek,
        availableDays,
        longRunDay,
        vmaDirect,
        demiCooperDistance,
      },
      { new: true, runValidators: true }
    );
    res.json(updatedUser);
  } catch (error) {
    next(error);
  }
});



router.post("/", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { username, lastname, firstname, password } = req.body as {
      username: string;
      lastname: string;
      firstname: string;
      password: string;
    };

    if (!username) { res.status(400).json({ message: "username is required" }); return; }
    if (!lastname) { res.status(400).json({ message: "lastname is required" }); return; }
    if (!firstname) { res.status(400).json({ message: "firstname is required" }); return; }
    if (!password) { res.status(400).json({ message: "password is required" }); return; }

    const exists = await User.findOne({ username });
    if (exists) {
      res.status(409).json({ message: "A user with this username already exists" });
      return;
    }

    const newUser = await User.create({ username, lastname, firstname, password });
    res.status(201).json(`message: ${newUser.firstname} ${newUser.lastname} has been created`);
  } catch (error) {
    next(error);
  }
});

router.delete("/:id", async (req: Request, res: Response, next: NextFunction) => {
  try {
    await User.findByIdAndDelete(req.params.id);
    res.status(200).json({ message: "User deleted" });
  } catch (error) {
    next(error);
  }
});

export default router;
