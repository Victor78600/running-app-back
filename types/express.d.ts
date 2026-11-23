// Ajoute le champ userId au type Request d'Express (rempli par isAuthenticated),
// pour que TypeScript accepte req.userId dans les routes.
declare global {
  namespace Express {
    interface Request {
      userId?: string;
    }
  }
}

export {};
