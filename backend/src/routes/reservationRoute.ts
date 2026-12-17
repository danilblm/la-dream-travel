import express from "express";
import {
  createCheckoutSession,
  getAllReservations,
  getDashboardStats,
} from "../services/reservationService";
import { getOperations } from "../services/operationService";

const router = express.Router();

router.get("/", async (req, res) => {
  try {
    res.status(200).send(await getAllReservations());
  } catch {
    res.status(500).send({ message: "Impossible de charger les réservations." });
  }
});

router.get("/stats", async (req, res) => {
  try {
    res.status(200).send(await getDashboardStats());
  } catch {
    res.status(500).send({ message: "Impossible de charger les statistiques." });
  }
});

router.get("/operations", async (req, res) => {
  try {
    res.status(200).send(await getOperations());
  } catch {
    res.status(500).send({ message: "Impossible de charger l'historique." });
  }
});

// Indique au front ce qui est disponible (Stripe configuré ? simulateur actif ?)
router.get("/config", (req, res) => {
  res.status(200).send({
    stripeEnabled: Boolean(process.env.STRIPE_SECRET_KEY),
    simulatorEnabled: process.env.ENABLE_SIMULATOR === "true",
  });
});

router.post("/:reference/checkout", async (req, res) => {
  try {
    const response = await createCheckoutSession(req.params.reference);
    res.status(response.statusCode).send(response.data);
  } catch (err) {
    console.log(err);
    res.status(500).send({ message: "Impossible de créer le lien de paiement Stripe." });
  }
});

export default router;
