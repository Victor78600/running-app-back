import { Router, Request, Response, NextFunction } from "express";
import User from "./../models/User.model";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { isAuthenticated } from "./../middlewares/authMiddlewares";

const router = Router();
const saltRounds = 12;

interface AuthBody {
  firstname: string;
  lastname: string;
  username: string;
  password: string;
}

router.post("/signup", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { firstname, lastname, username, password } = req.body as AuthBody;

    const passwordRegex = /(?=.*\d)(?=.*[a-z])(?=.*[A-Z]).{6,}/;
    if (!passwordRegex.test(password)) {
      res.status(400).json({
        message:
          "Password must have at least 6 characters and contain at least one number, one lowercase and one uppercase letter.",
      });
      return;
    }

    const foundUser = await User.findOne({ username });
    if (foundUser) {
      res.status(400).json({ message: `The username ${username} is already used.` });
      return;
    }

    const salt = await bcrypt.genSalt(saltRounds);
    const hashedPassword = await bcrypt.hash(password, salt);

    const createdUser = await User.create({
      firstname,
      lastname,
      username,
      password: hashedPassword,
    });

    const payload = { _id: createdUser._id };
    const token = jwt.sign(payload, process.env.TOKEN_SECRET as string, { expiresIn: "2d" });
    res.status(201).json({ token, userId: createdUser._id });
  } catch (error) {
    next(error);
  }
});

router.post("/login", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { username, password } = req.body as Pick<AuthBody, "username" | "password">;

    const foundUser = await User.findOne({ username }).select("password username");
    if (!foundUser || !foundUser.password) {
      res.status(400).json({ message: "Wrong credentials" });
      return;
    }

    const isPasswordCorrect = await bcrypt.compare(password, foundUser.password);
    if (!isPasswordCorrect) {
      res.status(400).json({ message: "Wrong credentials" });
      return;
    }

    const payload = { _id: foundUser._id };
    const token = jwt.sign(payload, process.env.TOKEN_SECRET as string, { expiresIn: "2d" });
    res.status(200).json({ token });
  } catch (error) {
    next(error);
  }
});

router.get("/verify", isAuthenticated, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const connectedUser = await User.findById(req.userId);
    res.json(connectedUser);
  } catch (error) {
    next(error);
  }
});

export default router;
