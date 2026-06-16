import { Application, Request, Response, NextFunction } from "express";

export default function handleErrors(app: Application): void {
  app.use((_req: Request, res: Response) => {
    res.status(404).json({ message: "This route does not exist" });
  });

  app.use((err: Error, req: Request, res: Response, _next: NextFunction) => {
    console.error("ERROR", req.method, req.path, err);
    if (!res.headersSent) {
      res.status(500).json({ message: "Internal server error. Check the server console" });
    }
  });
}
