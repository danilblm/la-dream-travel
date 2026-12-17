import dotenv from "dotenv";
import mongoose from "mongoose";
import { reservationModel } from "../models/reservationModel";
import { operationModel } from "../models/operationModel";
import { stripeEventModel } from "../models/stripeEventModel";
import { seedInitialReservations } from "../services/reservationService";

// Remet les données de l'exercice 2 à zéro (RES-001 à RES-003 "En attente")
// Utilisation : npm run reset
dotenv.config();

const reset = async () => {
  await mongoose.connect(process.env.DATABASE_URL || "");
  await reservationModel.deleteMany({});
  await operationModel.deleteMany({});
  await stripeEventModel.deleteMany({});
  await seedInitialReservations();
  console.log("Données de démonstration réinitialisées.");
  await mongoose.disconnect();
};

reset();
