import mongoose, { Schema, Document } from "mongoose";

// pending = En attente, paid = Payée, failed = Paiement échoué,
// amount_mismatch = Montant payé différent du montant attendu (à vérifier par un agent)
export type ReservationStatus = "pending" | "paid" | "failed" | "amount_mismatch";

export interface IReservation extends Document {
  reference: string;
  clientName: string;
  amount: number; // montant attendu en centimes (450 € = 45000)
  amountPaid: number; // montant réellement encaissé en centimes
  status: ReservationStatus;
  stripeSessionId?: string;
  createdAt: Date;
  updatedAt: Date;
}

const ReservationSchema = new Schema<IReservation>(
  {
    reference: { type: String, required: true, unique: true },
    clientName: { type: String, required: true },
    amount: { type: Number, required: true },
    amountPaid: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ["pending", "paid", "failed", "amount_mismatch"],
      default: "pending",
    },
    stripeSessionId: { type: String },
  },
  { timestamps: true }
);

export const reservationModel = mongoose.model<IReservation>(
  "Reservation",
  ReservationSchema
);
