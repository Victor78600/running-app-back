// Connexion à MongoDB, exécutée une seule fois au démarrage (importée par app.ts).
import mongoose from "mongoose";

// Adresse de la base : variable d'environnement MONGODB_URI, sinon base locale
const MONGO_URI =
  process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/running-app-back";

mongoose
  .connect(MONGO_URI)
  .then((x) => {
    const dbName = x.connections[0].name;
    console.log(`Connected to Mongo! Database name: "${dbName}"`);
  })
  .catch((err) => {
    console.error("Error connecting to mongo: ", err);
  });
