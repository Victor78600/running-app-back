// Assemble l'application Express : variables d'environnement, base de données,
// middlewares, routes et gestion des erreurs. Lancée par server.ts.
import "dotenv/config"; // charge le fichier .env dans process.env (doit être en premier)
import "./db"; // ouvre la connexion MongoDB
import express from "express";
import configureApp from "./config";
import indexRoutes from "./routes/index.routes";
import handleErrors from "./error-handling";

const app = express();

configureApp(app); // CORS, logs, lecture du JSON…
app.use("/api", indexRoutes); // toutes les routes de l'API sont sous /api
handleErrors(app); // en dernier : 404 et erreurs 500

export default app;
