import jwt from "jsonwebtoken";
import { Request, Response, NextFunction } from "express";

interface JwtPayload {
  _id: string;
}

const isAuthenticated = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    let token = req.headers.authorization;
    if (!token) {
      res.status(401).json({ message: "No token found in the headers" });
      return;
    }
    token = token.replace("Bearer ", "");

    const payload = jwt.verify(token, process.env.TOKEN_SECRET as string, {
      algorithms: ["HS256"],
    }) as JwtPayload;

    req.userId = payload._id;
    next();
  } catch (error) {
    next(error);
  }
};

export { isAuthenticated };
