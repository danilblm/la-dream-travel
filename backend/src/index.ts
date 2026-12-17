import dotenv from "dotenv";

import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import flightRoute from "./routes/flightRoute";
import reservationRoute from "./routes/reservationRoute";
import webhookRoute from "./routes/webhookRoute";
import { seedInitialReservations } from "./services/reservationService";

dotenv.config();

const app = express();
const port = process.env.PORT || 3001;

app.use(cors({ origin: process.env.FRONTEND_URL || "http://localhost:5173" }));

// Les webhooks AVANT express.json() : Stripe a besoin du body brut pour la signature
app.use("/webhooks", webhookRoute);

app.use(express.json());

// Petite route pour vérifier que l'API tourne
app.get("/", (req, res) => {
  res.send({ name: "L.A Dream Travel API", status: "ok" });
});

app.use("/flights", flightRoute);
app.use("/reservations", reservationRoute);

mongoose
  .connect(process.env.DATABASE_URL || "")
  .then(async () => {
    console.log("Mongo connected!");
    // Données de démonstration (exercice 2)
    await seedInitialReservations();

    app.listen(port, () => {
      console.log(`Server is running at: http://localhost:${port}`);
    });
  })
  .catch((err) => console.log("Failed to connect!", err));
