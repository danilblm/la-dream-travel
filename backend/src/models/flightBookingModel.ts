import mongoose, { Schema, Document } from "mongoose";

export interface IPassenger {
  firstName: string;
  lastName: string;
  birthDate: string;
}

export interface IFlightBooking extends Document {
  reference: string;
  offerId: string;
  provider: string;
  airline: string;
  origin: string;
  destination: string;
  departureAt: string;
  returnAt?: string;
  passengers: IPassenger[];
  email: string;
  phone: string;
  price: number; // centimes, montant accepté par le client
  currency: string;
  status: "confirmed";
}

const PassengerSchema = new Schema<IPassenger>(
  {
    firstName: { type: String, required: true },
    lastName: { type: String, required: true },
    birthDate: { type: String, required: true },
  },
  { _id: false }
);

const FlightBookingSchema = new Schema<IFlightBooking>(
  {
    reference: { type: String, required: true, unique: true },
    offerId: { type: String, required: true },
    provider: { type: String, required: true },
    airline: { type: String, required: true },
    origin: { type: String, required: true },
    destination: { type: String, required: true },
    departureAt: { type: String, required: true },
    returnAt: { type: String },
    passengers: [PassengerSchema],
    email: { type: String, required: true },
    phone: { type: String, required: true },
    price: { type: Number, required: true },
    currency: { type: String, required: true },
    status: { type: String, default: "confirmed" },
  },
  { timestamps: true }
);

export const flightBookingModel = mongoose.model<IFlightBooking>(
  "FlightBooking",
  FlightBookingSchema
);
