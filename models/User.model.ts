// Modèle Mongoose de l'utilisateur : son compte et ses préférences d'entraînement.
import mongoose, { Schema, Document } from "mongoose";

// Type TypeScript d'un utilisateur (doit correspondre au schéma plus bas)
export interface IUser extends Document {
  // Compte
  firstname: string;
  lastname: string;
  username: string;
  password: string; // mot de passe chiffré (bcrypt), jamais en clair
  birthday?: string;
  // Objectif
  course?: string; // objectif choisi à l'inscription : "course" (course prévue) ou "improve" (s'améliorer)
  level?: number; // 1 débutant, 2 intermédiaire, 3 avancé
  targetTime?: string; // temps visé "HH:MM"
  distance?: number; // 5, 10, 21 ou 42 km
  courseDate?: string; // date de la course "AAAA-MM-JJ" (vide si objectif « améliorer son niveau »)
  beginningDate?: string; // date d'inscription, sert de départ au plan sans course
  // Organisation de la semaine
  sessionsPerWeek?: number;
  availableDays?: string[]; // jours où l'utilisateur peut courir ("lundi", "mardi"…)
  longRunDay?: string; // jour de la sortie longue
  // Forme physique
  vmaDirect?: number; // VMA en km/h, base de calcul de toutes les allures
  demiCooperDistance?: number; // distance courue en 6 min (test demi-Cooper)
  vmaHistory?: { date: string; vma: number }[]; // VMA successives (une par jour au plus), pour la courbe de progression
  createdAt: Date;
  updatedAt: Date;
}

// Jours acceptés (minuscules, comme envoyés par le front)
const DAYS = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"];

const userSchema = new Schema<IUser>(
  {
    firstname: { type: String, required: true },
    lastname: { type: String, required: true },
    username: {
      type: String,
      required: [true, "Username is required."],
      unique: true,
      trim: true,
    },
    // select: false → le mot de passe n'est jamais renvoyé, sauf si on le demande explicitement
    password: { type: String, required: [true, "Password is required."], select: false },
    birthday: String,
    course: { type: String, enum: { values: ["course", "improve"], message: "Objectif invalide" } },
    level: { type: Number, enum: { values: [1, 2, 3], message: "Niveau invalide (1, 2 ou 3)" } },
    targetTime: { type: String, match: [/^(\d{2}:\d{2})?$/, "Temps invalide (HH:MM)"] },
    distance: { type: Number, enum: { values: [5, 10, 21, 42], message: "Distance invalide (5, 10, 21 ou 42)" } },
    courseDate: { type: String, match: [/^(\d{4}-\d{2}-\d{2})?$/, "Date de course invalide (AAAA-MM-JJ)"] },
    beginningDate: String,
    sessionsPerWeek: { type: Number, min: [2, "2 séances minimum"], max: [6, "6 séances maximum"] },
    availableDays: [{ type: String, enum: { values: DAYS, message: "Jour invalide" } }],
    longRunDay: { type: String, enum: { values: DAYS, message: "Jour de sortie longue invalide" } },
    vmaDirect: { type: Number, min: [6, "VMA trop basse"], max: [30, "VMA trop haute"] },
    demiCooperDistance: { type: Number, min: [0, "Distance invalide"], max: [4, "Distance demi-Cooper en km (4 max)"] },
    // Rempli par le serveur à chaque changement de VMA (PUT /api/users/:id), jamais envoyé par le front
    vmaHistory: [{ _id: false, date: String, vma: Number }],
  },
  { timestamps: true }, // ajoute createdAt et updatedAt automatiquement
);

const User = mongoose.model<IUser>("User", userSchema);

export default User;
