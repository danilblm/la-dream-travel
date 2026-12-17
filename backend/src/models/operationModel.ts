import mongoose, { Schema, Document } from "mongoose";

// Historique des opérations (tout ce qui arrive sur une réservation)
export type OperationLevel = "info" | "success" | "warning" | "error";

export interface IOperation extends Document {
  reservationReference?: string;
  type: string; // ex: "payment_succeeded", "webhook_duplicate"...
  level: OperationLevel;
  message: string;
  stripeEventId?: string;
  createdAt: Date;
}

const OperationSchema = new Schema<IOperation>(
  {
    reservationReference: { type: String },
    type: { type: String, required: true },
    level: { type: String, default: "info" },
    message: { type: String, required: true },
    stripeEventId: { type: String },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export const operationModel = mongoose.model<IOperation>("Operation", OperationSchema);
