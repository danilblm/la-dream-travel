import express from "express";
import { getStripe } from "../services/stripeClient";
import {
  buildSimulatedEvent,
  handleStripeEvent,
  SIMULATION_SCENARIOS,
  SimulationScenario,
} from "../services/paymentService";

const router = express.Router();

// POST /webhooks/stripe : appelé par Stripe (ou par "stripe listen" en local)
// Le body doit rester BRUT (Buffer) pour vérifier la signature Stripe.
router.post("/stripe", express.raw({ type: "application/json" }), async (req, res) => {
  const stripe = getStripe();
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!stripe || !webhookSecret) {
    return res.status(503).send("Stripe n'est pas configuré.");
  }

  let event;
  try {
    // Vérifie que la requête vient vraiment de Stripe
    event = stripe.webhooks.constructEvent(req.body, req.headers["stripe-signature"] as string, webhookSecret);
  } catch (err: any) {
    console.log("Signature webhook invalide :", err.message);
    return res.status(400).send("Signature invalide");
  }

  try {
    const result = await handleStripeEvent(event);
    res.status(200).send(result);
  } catch (err) {
    console.log(err);
    // 500 -> Stripe renverra la notification plus tard
    res.status(500).send("Erreur pendant le traitement");
  }
});

// POST /webhooks/simulate { scenario, reference, eventId? } : démo sans compte Stripe
router.post("/simulate", express.json(), async (req, res) => {
  if (process.env.ENABLE_SIMULATOR !== "true") {
    return res.status(404).send({ message: "Simulateur désactivé." });
  }

  const { scenario, reference, eventId } = req.body;
  if (!SIMULATION_SCENARIOS.includes(scenario)) {
    return res.status(400).send({ message: "Scénario inconnu." });
  }

  try {
    const event = await buildSimulatedEvent(scenario as SimulationScenario, reference, eventId);
    const result = await handleStripeEvent(event);
    res.status(200).send({ eventId: event.id, ...result });
  } catch (err) {
    console.log(err);
    res.status(500).send({ message: "Erreur pendant la simulation." });
  }
});

export default router;
