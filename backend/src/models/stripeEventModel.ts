import mongoose, { Schema, Document } from "mongoose";

// On garde l'id de chaque notification Stripe déjà traitée.
// L'index "unique" empêche de traiter deux fois le même événement (doublons).
export interface IStripeEvent extends Document {
  eventId: string;
  type: string;
}

const StripeEventSchema = new Schema<IStripeEvent>(
  {
    eventId: { type: String, required: true, unique: true },
    type: { type: String, required: true },
  },
  { timestamps: true }
);

export const stripeEventModel = mongoose.model<IStripeEvent>("StripeEvent", StripeEventSchema);
