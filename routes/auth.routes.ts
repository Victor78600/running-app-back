// Routes d'authentification (/api/auth) : inscription, connexion, vérification du token.
import { Router, Request, Response, NextFunction } from "express";
import User from "./../models/User.model";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { isAuthenticated } from "./../middlewares/authMiddlewares";

const router = Router();
const saltRounds = 12; // coût du chiffrement bcrypt (plus haut = plus sûr mais plus lent)

interface AuthBody {
  firstname: string;
  lastname: string;
  username: string;
  password: string;
}

// POST /api/auth/signup : crée le compte et renvoie directement un token (connecté d'office)
router.post("/signup", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { firstname, lastname, username, password } = req.body as AuthBody;

    // Mot de passe : 6 caractères minimum, au moins un chiffre, une minuscule et une majuscule
    const passwordRegex = /(?=.*\d)(?=.*[a-z])(?=.*[A-Z]).{6,}/;
    if (!passwordRegex.test(password)) {
      res.status(400).json({
        message:
          "Password must have at least 6 characters and contain at least one number, one lowercase and one uppercase letter.",
      });
      return;
    }

    // Nom d'utilisateur déjà pris ?
    const foundUser = await User.findOne({ username }).select("+password username");
    if (foundUser) {
      res.status(400).json({ message: `The username ${username} is already used.` });
      return;
    }

    // On n'enregistre jamais le mot de passe en clair
    const salt = await bcrypt.genSalt(saltRounds);
    const hashedPassword = await bcrypt.hash(password, salt);

    const createdUser = await User.create({
      firstname,
      lastname,
      username,
      password: hashedPassword,
    });

    // Token valable 2 jours, contenant l'id de l'utilisateur
    const payload = { _id: createdUser._id };
    const token = jwt.sign(payload, process.env.TOKEN_SECRET as string, { expiresIn: "2d" });
    res.status(201).json({ token, userId: createdUser._id });
  } catch (error) {
    next(error);
  }
});

// POST /api/auth/login : vérifie le mot de passe et renvoie un token
router.post("/login", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { username, password } = req.body as Pick<AuthBody, "username" | "password">;

    // Le mot de passe est masqué par défaut (select: false) : on le demande explicitement
    const foundUser = await User.findOne({ username }).select("password username");
    if (!foundUser || !foundUser.password) {
      // Même message que pour un mauvais mot de passe : on ne révèle pas si le compte existe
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

// GET /api/auth/verify : renvoie l'utilisateur correspondant au token (utilisé au chargement du front)
router.get("/verify", isAuthenticated, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const connectedUser = await User.findById(req.userId);
    res.json(connectedUser);
  } catch (error) {
    next(error);
  }
});

export default router;
