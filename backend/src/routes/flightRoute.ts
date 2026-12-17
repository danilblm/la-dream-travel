import express from "express";
import { bookFlight, checkOfferPrice, getFlightBooking, searchFlights } from "../services/flightService";

const router = express.Router();

// GET /flights/search?origin=CDG&destination=JFK&departureDate=2027-01-10&returnDate=&passengers=1
router.get("/search", async (req, res) => {
  try {
    const { origin, destination, departureDate, returnDate, passengers } = req.query;
    const response = await searchFlights({
      origin: String(origin || "").toUpperCase(),
      destination: String(destination || "").toUpperCase(),
      departureDate: String(departureDate || ""),
      returnDate: returnDate ? String(returnDate) : undefined,
      passengers: Number(passengers || 1),
    });
    res.status(response.statusCode).send(response.data);
  } catch (err) {
    console.log(err);
    res.status(500).send({ message: "Une erreur est survenue pendant la recherche." });
  }
});

// POST /flights/offers/:offerId/check  { acceptedPrice }
router.post("/offers/:offerId/check", async (req, res) => {
  try {
    const response = await checkOfferPrice({
      offerId: req.params.offerId,
      acceptedPrice: req.body.acceptedPrice,
    });
    res.status(response.statusCode).send(response.data);
  } catch (err) {
    console.log(err);
    res.status(500).send({ message: "Impossible de vérifier le tarif." });
  }
});

// POST /flights/bookings  { offerId, acceptedPrice, passengers, email, phone }
router.post("/bookings", async (req, res) => {
  try {
    const { offerId, acceptedPrice, passengers, email, phone } = req.body;
    const response = await bookFlight({ offerId, acceptedPrice, passengers, email, phone });
    res.status(response.statusCode).send(response.data);
  } catch (err) {
    console.log(err);
    res.status(500).send({ message: "La réservation a échoué. Aucun montant n'a été débité." });
  }
});

// GET /flights/bookings/:reference
router.get("/bookings/:reference", async (req, res) => {
  try {
    const response = await getFlightBooking(req.params.reference);
    res.status(response.statusCode).send(response.data);
  } catch {
    res.status(500).send({ message: "Une erreur est survenue." });
  }
});

export default router;
