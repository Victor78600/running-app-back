// Gestion des erreurs, branchée après toutes les routes (voir app.ts).
import { Application, Request, Response, NextFunction } from "express";

export default function handleErrors(app: Application): void {
  // Aucune route n'a répondu : la route demandée n'existe pas
  app.use((_req: Request, res: Response) => {
    res.status(404).json({ message: "This route does not exist" });
  });

  // Erreur transmise par next(error) dans une route : réponse 500
  // (Express reconnaît ce middleware d'erreur à ses 4 paramètres)
  app.use((err: Error, req: Request, res: Response, _next: NextFunction) => {
    console.error("ERROR", req.method, req.path, err);
    if (!res.headersSent) {
      res.status(500).json({ message: "Internal server error. Check the server console" });
    }
  });
}
