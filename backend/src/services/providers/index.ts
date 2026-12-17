import { FlightProvider } from "../../types/flight";
import { createDuffelProvider } from "./duffelProvider";
import { createMockProvider } from "./mockProvider";

// Liste des fournisseurs interrogés à chaque recherche.
// Pour ajouter un fournisseur (Amadeus...), il suffit de créer un fichier qui respecte
// l'interface FlightProvider et de l'ajouter ici.
export const getProviders = (): FlightProvider[] => {
  const providers: FlightProvider[] = [
    createMockProvider({
      name: "AirPartner (simulé)",
      airlines: [
        { name: "Air France", code: "AF", hub: "CDG" },
        { name: "KLM", code: "KL", hub: "AMS" },
        { name: "Transavia", code: "TO", hub: "" }, // low-cost : vols directs uniquement
      ],
      delayMs: 400,
      priceFactor: 1,
      includePriceChangeDemo: true,
    }),
    createMockProvider({
      name: "SkyCompare (simulé)",
      airlines: [
        { name: "Lufthansa", code: "LH", hub: "FRA" },
        { name: "Iberia", code: "IB", hub: "MAD" },
        { name: "easyJet", code: "U2", hub: "" }, // low-cost : vols directs uniquement
      ],
      // MOCK_SLOW_PROVIDER=true -> ce fournisseur dépasse le délai max (pour la démo du timeout)
      delayMs: process.env.MOCK_SLOW_PROVIDER === "true" ? 15000 : 900,
      priceFactor: 0.93,
    }),
  ];

  if (process.env.DUFFEL_API_KEY) {
    providers.push(createDuffelProvider(process.env.DUFFEL_API_KEY));
  }

  return providers;
};
