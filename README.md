# RunApp — back

API REST de [RunApp](https://runapp-plan.vercel.app), application de plans d'entraînement de course à pied : comptes, préférences d'entraînement, séances faites et historique de VMA.

**🔗 API en ligne : https://running-app-back.onrender.com/api**
**🔗 Site : https://runapp-plan.vercel.app** — front : [running-app-front](https://github.com/Victor78600/running-app-front)

> Hébergé en offre gratuite sur Render : après quelques minutes sans requête, le serveur se met en veille et la première réponse peut prendre 30 à 50 s.

## Stack

Node.js · Express 5 · TypeScript · MongoDB (Mongoose) · JWT · bcrypt — déployé sur Render, base sur MongoDB Atlas.

## Routes

Toutes les routes sont préfixées par `/api`. Sauf inscription et connexion, elles demandent l'en-tête `Authorization: Bearer <token>`.

| Méthode | Route | Rôle |
|---|---|---|
| POST | `/auth/signup` | Crée un compte et renvoie un token |
| POST | `/auth/login` | Connexion, renvoie un token |
| GET | `/auth/verify` | Vérifie le token et renvoie l'utilisateur |
| GET | `/users/:id` | Profil et préférences (avec la date de début du plan et l'historique de VMA) |
| PUT | `/users/:id` | Modifie les préférences (valeurs contrôlées par le schéma) |
| DELETE | `/users/:id` | Supprime le compte et ses séances |
| GET | `/workouts?from=AAAA-MM-JJ&to=AAAA-MM-JJ` | Séances faites sur une période |
| PUT | `/workouts/:date` | Marque la séance du jour comme faite (`{ type, feeling? }`), semaine en cours au plus tard |
| DELETE | `/workouts/:date` | Annule une séance faite |

Un utilisateur ne peut lire ou modifier que ses propres données.

## Lancer le projet en local

Prérequis : Node.js 20+ et MongoDB lancé en local.

```bash
npm install
```

Crée un fichier `.env` à la racine :

```env
PORT=5005
MONGODB_URI=mongodb://127.0.0.1:27017/running-app-back
TOKEN_SECRET=une-longue-chaine-aleatoire
ORIGIN=http://localhost:5173
```

```bash
npm run dev      # serveur avec rechargement automatique (http://localhost:5005)
npm run build    # compile le TypeScript dans dist/
npm start        # lance la version compilée
```

## Structure

```
├── server.ts              # démarrage du serveur
├── app.ts                 # assemblage : config, routes, erreurs
├── config/                # CORS, logs, lecture du JSON
├── db/                    # connexion MongoDB
├── models/                # User, Workout
├── routes/                # auth, users, workouts
├── middlewares/           # vérification du token, accès à ses propres données
└── error-handling/        # 404 et erreurs serveur
```

## Déploiement

Hébergé sur **Render** (chaque `git push` sur `main` redéploie) avec une base **MongoDB Atlas**.

- Build : `npm install && npm run build` — Start : `npm start`
- Variables d'environnement : `MONGODB_URI`, `TOKEN_SECRET`, `ORIGIN` (adresse du front, sans `/` final). `PORT` est fourni par Render.
