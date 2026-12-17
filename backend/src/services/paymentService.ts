import { reservationModel } from "../models/reservationModel";
import { stripeEventModel } from "../models/stripeEventModel";
import { logOperation } from "./operationService";

// Forme minimale d'un événement Stripe (on n'utilise que ces champs)
export interface PaymentEvent {
  id: string;
  type: string;
  data: { object: any };
}

const euros = (cents: number) => `${(cents / 100).toFixed(2).replace(".", ",")} €`;

// Point d'entrée : appelé pour CHAQUE notification Stripe (webhook)
export const handleStripeEvent = async (event: PaymentEvent) => {
  // 1. Doublon : Stripe peut envoyer la même notification plusieurs fois.
  //    L'index unique sur eventId fait échouer l'insertion si on l'a déjà reçue.
  try {
    await stripeEventModel.create({ eventId: event.id, type: event.type });
  } catch (err: any) {
    if (err.code === 11000) {
      await logOperation({
        reservationReference: event.data.object?.metadata?.reservationReference,
        type: "webhook_duplicate",
        level: "warning",
        message: `Notification ${event.id} déjà traitée : ignorée (doublon)`,
        stripeEventId: event.id,
      });
      return { result: "duplicate" };
    }
    throw err;
  }

  try {
    return await processEvent(event);
  } catch (err) {
    // Erreur technique (base indisponible...) : on "oublie" l'événement
    // pour que Stripe puisse le renvoyer et qu'il soit retraité.
    await stripeEventModel.deleteOne({ eventId: event.id });
    throw err;
  }
};

const processEvent = async (event: PaymentEvent) => {
  const object = event.data.object;
  const reference: string | undefined = object?.metadata?.reservationReference;

  switch (event.type) {
    case "checkout.session.completed":
      if (object.payment_status !== "paid") {
        await logOperation({
          reservationReference: reference,
          type: "payment_processing",
          level: "info",
          message: "Paiement en cours de traitement par Stripe",
          stripeEventId: event.id,
        });
        return { result: "processing" };
      }
      return handlePaymentSucceeded(event.id, reference, object.amount_total);

    case "payment_intent.payment_failed":
      return handlePaymentFailed(event.id, reference, object.last_payment_error?.message);

    case "checkout.session.expired":
      // Le client a fermé son navigateur / abandonné : la réservation reste "En attente"
      return handleSessionExpired(event.id, reference);

    default:
      return { result: "ignored" };
  }
};

const handlePaymentSucceeded = async (eventId: string, reference: string | undefined, amountPaid: number) => {
  const reservation = reference ? await reservationModel.findOne({ reference }) : null;

  // Notification pour une réservation qui n'existe pas
  if (!reservation) {
    await logOperation({
      reservationReference: reference,
      type: "unknown_reservation",
      level: "error",
      message: `Paiement de ${euros(amountPaid)} reçu pour une réservation inexistante (${reference || "sans référence"}) : à vérifier`,
      stripeEventId: eventId,
    });
    return { result: "unknown_reservation" };
  }

  if (reservation.status === "paid") {
    await logOperation({
      reservationReference: reference,
      type: "already_paid",
      level: "warning",
      message: "Nouveau paiement reçu alors que la réservation est déjà payée : à vérifier (remboursement ?)",
      stripeEventId: eventId,
    });
    return { result: "already_paid" };
  }

  reservation.amountPaid = amountPaid;

  // Montant payé différent du montant attendu -> statut spécial, un agent doit vérifier
  if (amountPaid !== reservation.amount) {
    reservation.status = "amount_mismatch";
    await reservation.save();
    await logOperation({
      reservationReference: reference,
      type: "amount_mismatch",
      level: "warning",
      message: `Montant incorrect : ${euros(amountPaid)} reçu au lieu de ${euros(reservation.amount)}`,
      stripeEventId: eventId,
    });
    return { result: "amount_mismatch" };
  }

  reservation.status = "paid";
  await reservation.save();
  await logOperation({
    reservationReference: reference,
    type: "payment_succeeded",
    level: "success",
    message: `Paiement confirmé : ${euros(amountPaid)}`,
    stripeEventId: eventId,
  });
  return { result: "paid" };
};

const handlePaymentFailed = async (eventId: string, reference: string | undefined, reason?: string) => {
  const reservation = reference ? await reservationModel.findOne({ reference }) : null;

  if (!reservation) {
    await logOperation({
      reservationReference: reference,
      type: "unknown_reservation",
      level: "error",
      message: `Échec de paiement reçu pour une réservation inexistante (${reference || "sans référence"})`,
      stripeEventId: eventId,
    });
    return { result: "unknown_reservation" };
  }

  // Un échec qui arrive après un paiement réussi ne doit pas écraser le statut "payée"
  if (reservation.status === "paid" || reservation.status === "amount_mismatch") {
    await logOperation({
      reservationReference: reference,
      type: "payment_failed_ignored",
      level: "info",
      message: "Échec de paiement reçu mais la réservation est déjà payée : statut inchangé",
      stripeEventId: eventId,
    });
    return { result: "ignored" };
  }

  reservation.status = "failed";
  await reservation.save();
  await logOperation({
    reservationReference: reference,
    type: "payment_failed",
    level: "error",
    message: `Paiement échoué${reason ? ` : ${reason}` : ""}`,
    stripeEventId: eventId,
  });
  return { result: "failed" };
};

const handleSessionExpired = async (eventId: string, reference: string | undefined) => {
  await logOperation({
    reservationReference: reference,
    type: "checkout_expired",
    level: "info",
    message: "Session de paiement expirée (client parti sans payer) : la réservation reste en attente",
    stripeEventId: eventId,
  });
  return { result: "expired" };
};

// ----- Simulateur (démo sans compte Stripe) -----
// Construit un faux événement au même format que Stripe, puis le traite avec la MÊME fonction.
export const SIMULATION_SCENARIOS = ["success", "failure", "wrong_amount", "unknown_reservation", "abandoned"] as const;
export type SimulationScenario = (typeof SIMULATION_SCENARIOS)[number];

export const buildSimulatedEvent = async (
  scenario: SimulationScenario,
  reference: string,
  eventId?: string
): Promise<PaymentEvent> => {
  const id = eventId || `evt_sim_${Date.now()}`;
  const reservation = await reservationModel.findOne({ reference });
  const amount = reservation?.amount ?? 10000;

  switch (scenario) {
    case "success":
      return {
        id,
        type: "checkout.session.completed",
        data: { object: { payment_status: "paid", amount_total: amount, metadata: { reservationReference: reference } } },
      };
    case "wrong_amount":
      return {
        id,
        type: "checkout.session.completed",
        data: { object: { payment_status: "paid", amount_total: amount - 5000, metadata: { reservationReference: reference } } },
      };
    case "unknown_reservation":
      return {
        id,
        type: "checkout.session.completed",
        data: { object: { payment_status: "paid", amount_total: 10000, metadata: { reservationReference: "RES-999" } } },
      };
    case "failure":
      return {
        id,
        type: "payment_intent.payment_failed",
        data: {
          object: {
            metadata: { reservationReference: reference },
            last_payment_error: { message: "Votre carte a été refusée." },
          },
        },
      };
    case "abandoned":
      return {
        id,
        type: "checkout.session.expired",
        data: { object: { metadata: { reservationReference: reference } } },
      };
  }
};
