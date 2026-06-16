import mongoose, { Schema, Document } from "mongoose";

export interface IUser extends Document {
  firstname: string;
  lastname: string;
  username: string;
  password: string;
  birthday?: string;
  course?: string;
  level?: number;
  targetTime?: string;
  distance?: number;
  courseDate?: string;
  sessionsPerWeek?: number;
  availableDays?: string[];
  longRunDay?: string;
  vmaDirect?: number;
  demiCooperDistance?: number;
  createdAt: Date;
  updatedAt: Date;
}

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
    password: { type: String, required: [true, "Password is required."] },
    birthday: String,
    course: String,
    level: Number,
    targetTime: String,
    distance: Number,
    courseDate: String,
    sessionsPerWeek: Number,
    availableDays: [String],
    longRunDay: String,
    vmaDirect: Number,
    demiCooperDistance: Number,
  },
  { timestamps: true },
);

const User = mongoose.model<IUser>("User", userSchema);

export default User;
