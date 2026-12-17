import { reservationModel } from "../models/reservationModel";
import { logOperation } from "./operationService";
import { getStripe } from "./stripeClient";

// Données initiales de l'énoncé (montants en centimes)
export const seedInitialReservations = async () => {
  const count = await reservationModel.countDocuments();
  if (count > 0) return;

  await reservationModel.insertMany([
    { reference: "RES-001", clientName: "Client A", amount: 45000 },
    { reference: "RES-002", clientName: "Client B", amount: 78000 },
    { reference: "RES-003", clientName: "Client C", amount: 32000 },
  ]);
  await logOperation({ type: "seed", level: "info", message: "3 réservations initiales créées (RES-001 à RES-003)" });
};

export const getAllReservations = async () => {
  return reservationModel.find().sort({ reference: 1 });
};

// Chiffres du tableau de bord
export const getDashboardStats = async () => {
  const reservations = await reservationModel.find();

  let totalAmount = 0;
  let collectedAmount = 0;
  let remainingAmount = 0;

  for (const r of reservations) {
    totalAmount += r.amount;
    collectedAmount += r.amountPaid;
    remainingAmount += Math.max(0, r.amount - r.amountPaid);
  }

  const countByStatus = {
    pending: reservations.filter((r) => r.status === "pending").length,
    paid: reservations.filter((r) => r.status === "paid").length,
    failed: reservations.filter((r) => r.status === "failed").length,
    amount_mismatch: reservations.filter((r) => r.status === "amount_mismatch").length,
  };

  return { totalAmount, collectedAmount, remainingAmount, countByStatus };
};

// Crée un lien de paiement Stripe Checkout (mode test) pour une réservation
export const createCheckoutSession = async (reference: string) => {
  const reservation = await reservationModel.findOne({ reference });
  if (!reservation) {
    return { statusCode: 404, data: { message: `Réservation ${reference} introuvable.` } };
  }
  if (reservation.status === "paid" || reservation.status === "amount_mismatch") {
    return { statusCode: 400, data: { message: "Cette réservation a déjà reçu un paiement." } };
  }

  const stripe = getStripe();
  if (!stripe) {
    return {
      statusCode: 503,
      data: { message: "Stripe n'est pas configuré (STRIPE_SECRET_KEY). Utilisez le simulateur de webhooks." },
    };
  }

  const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "eur",
          unit_amount: reservation.amount,
          product_data: { name: `L.A Dream Travel - Réservation ${reference}` },
        },
      },
    ],
    // La référence est envoyée à Stripe : elle reviendra dans le webhook
    client_reference_id: reference,
    metadata: { reservationReference: reference },
    payment_intent_data: { metadata: { reservationReference: reference } },
    success_url: `${frontendUrl}/admin?payment=success&ref=${reference}`,
    cancel_url: `${frontendUrl}/admin?payment=cancel&ref=${reference}`,
  });

  reservation.stripeSessionId = session.id;
  await reservation.save();

  await logOperation({
    reservationReference: reference,
    type: "checkout_created",
    level: "info",
    message: `Lien de paiement Stripe créé (${(reservation.amount / 100).toFixed(2).replace(".", ",")} €)`,
  });

  return { statusCode: 200, data: { url: session.url } };
};
