// Middlewares appliqués à toutes les requêtes (avant les routes).
import express, { Application } from "express";
import logger from "morgan";
import cookieParser from "cookie-parser";
import cors from "cors";

// Adresse du front autorisée à appeler l'API (CORS)
const FRONTEND_URL = process.env.ORIGIN || "http://localhost:3000";

export default function configureApp(app: Application): void {
  app.set("trust proxy", 1); // nécessaire derrière un hébergeur (proxy) pour connaître la vraie IP
  app.use(cors({ origin: [FRONTEND_URL] })); // seul le front peut appeler l'API depuis un navigateur
  app.use(logger("dev")); // affiche chaque requête dans la console
  app.use(express.json()); // lit le corps JSON des requêtes dans req.body
  app.use(express.urlencoded({ extended: false })); // lit les formulaires HTML classiques
  app.use(cookieParser()); // lit les cookies dans req.cookies
}
