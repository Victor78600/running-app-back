// Middlewares de sécurité : vérifier qui fait la requête et ce qu'il a le droit de faire.
import jwt from "jsonwebtoken";
import { Request, Response, NextFunction } from "express";

// Contenu du token créé à la connexion (voir auth.routes.ts)
interface JwtPayload {
  _id: string;
}

// Vérifie le token envoyé dans l'en-tête « Authorization: Bearer <token> ».
// S'il est valide, l'id de l'utilisateur connecté est mis dans req.userId.
const isAuthenticated = (req: Request, res: Response, next: NextFunction): void => {
  const header = req.headers.authorization;
  if (!header) {
    res.status(401).json({ message: "No token found in the headers" });
    return;
  }
  const token = header.replace("Bearer ", "");

  try {
    // Vérifie la signature (avec TOKEN_SECRET) et la date d'expiration
    const payload = jwt.verify(token, process.env.TOKEN_SECRET as string, {
      algorithms: ["HS256"],
    }) as JwtPayload;
    req.userId = payload._id;
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      // Covers TokenExpiredError and NotBeforeError, which extend JsonWebTokenError.
      res.status(401).json({ message: "Invalid or expired token" });
      return;
    }
    next(error);
    return;
  }

  next();
};

// Autorise uniquement l'utilisateur à agir sur son propre compte :
// l'id dans l'URL (/users/:id) doit être celui du token.
const isSelf = (req: Request, res: Response, next: NextFunction): void => {
  if (req.params.id !== req.userId) {
    res.status(403).json({ message: "Forbidden" });
    return;
  }
  next();
};

export { isAuthenticated, isSelf };
