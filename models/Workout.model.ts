// Séance marquée comme faite par l'utilisateur dans son calendrier (avec ressenti facultatif).
// Une séance non enregistrée n'est pas considérée comme manquée : on ne pénalise pas un oubli.
import mongoose, { Schema, Document, Types } from "mongoose";

// Types de séance qu'on peut marquer (le repos n'en fait pas partie)
export const WORKOUT_TYPES = ["EF", "Fractionné", "Côtes", "Sortie longue", "Compète", "Footing léger", "Test VMA"];

export interface IWorkout extends Document {
  user: Types.ObjectId;
  date: string;      // jour de la séance "AAAA-MM-JJ" (date locale)
  type: string;      // type de séance prévu ce jour-là
  feeling?: number;  // ressenti de 1 (facile) à 5 (très dur)
}

const workoutSchema = new Schema<IWorkout>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    date: { type: String, required: true, match: [/^\d{4}-\d{2}-\d{2}$/, "Date invalide (AAAA-MM-JJ)"] },
    type: { type: String, required: true, enum: { values: WORKOUT_TYPES, message: "Type de séance invalide" } },
    feeling: { type: Number, min: [1, "Ressenti de 1 à 5"], max: [5, "Ressenti de 1 à 5"] },
  },
  { timestamps: true },
);

// Une seule séance enregistrée par utilisateur et par jour
workoutSchema.index({ user: 1, date: 1 }, { unique: true });

const Workout = mongoose.model<IWorkout>("Workout", workoutSchema);

export default Workout;
