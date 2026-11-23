// Point d'entrée du backend : démarre le serveur HTTP Express.
import app from "./app";

// Port d'écoute : variable d'environnement PORT, sinon 5005 en local
const PORT = process.env.PORT || 5005;

app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
