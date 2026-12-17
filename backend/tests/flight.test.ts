import { flightBookingModel } from "../src/models/flightBookingModel";
import {
  applyMargin,
  bookFlight,
  isValidBirthDate,
  searchFlights,
  validateSearchParams,
} from "../src/services/flightService";
import { clearTestDatabase, connectTestDatabase, disconnectTestDatabase } from "./setup";

const nextMonth = () => {
  const d = new Date();
  d.setMonth(d.getMonth() + 1);
  return d.toISOString().slice(0, 10);
};

const passenger = { firstName: "Danil", lastName: "Test", birthDate: "1999-05-12" };

beforeAll(async () => {
  process.env.MARGIN_PERCENT = "10";
  process.env.MOCK_SLOW_PROVIDER = "false";
  delete process.env.DUFFEL_API_KEY;
  await connectTestDatabase();
});
afterEach(clearTestDatabase);
afterAll(disconnectTestDatabase);

describe("Marge commerciale", () => {
  it("ajoute la marge en pourcentage et arrondit au centime", () => {
    expect(applyMargin(10000, 10)).toBe(11000);
    expect(applyMargin(39091, 10)).toBe(43000);
    expect(applyMargin(10000, 0)).toBe(10000);
  });
});

describe("Validation de la date de naissance", () => {
  it("refuse une date dans le futur ou trop ancienne", () => {
    expect(isValidBirthDate("1995-04-12")).toBe(true);
    expect(isValidBirthDate("2099-01-01")).toBe(false);
    expect(isValidBirthDate("1850-01-01")).toBe(false);
    expect(isValidBirthDate("12/04/1995")).toBe(false);
  });
});

describe("Validation de la recherche", () => {
  it("refuse un départ identique à la destination", () => {
    const error = validateSearchParams({ origin: "CDG", destination: "CDG", departureDate: nextMonth(), passengers: 1 });
    expect(error).not.toBeNull();
  });

  it("refuse une date de retour avant l'aller", () => {
    const error = validateSearchParams({
      origin: "CDG",
      destination: "JFK",
      departureDate: nextMonth(),
      returnDate: "2020-01-01",
      passengers: 1,
    });
    expect(error).not.toBeNull();
  });
});

describe("Recherche de vols", () => {
  it("interroge les 2 fournisseurs et trie les offres par prix croissant", async () => {
    const response = await searchFlights({ origin: "CDG", destination: "JFK", departureDate: nextMonth(), passengers: 1 });
    expect(response.statusCode).toBe(200);

    const { offers, providers } = response.data as any;
    expect(providers).toHaveLength(2);
    expect(providers.every((p: any) => p.status === "ok")).toBe(true);

    const prices = offers.map((o: any) => o.price);
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
    // Le prix fournisseur (sans marge) n'est jamais envoyé au client
    expect(offers[0].basePrice).toBeUndefined();
  });

  it("calcule des durées réalistes et l'heure locale d'arrivée", async () => {
    const response = await searchFlights({ origin: "CDG", destination: "JFK", departureDate: nextMonth(), passengers: 1 });
    const direct = (response.data as any).offers.find((o: any) => o.slices[0].stops === 0).slices[0];

    // Paris - New York : environ 8 heures de vol
    expect(direct.durationMinutes).toBeGreaterThan(7 * 60);
    expect(direct.durationMinutes).toBeLessThan(9 * 60);

    // Heure locale d'arrivée = départ + durée - 6 h de décalage horaire
    const departure = new Date(direct.departureAt + "Z").getTime();
    const arrival = new Date(direct.arrivalAt + "Z").getTime();
    expect((arrival - departure) / 60000).toBe(direct.durationMinutes - 6 * 60);
  });

  it("garde les résultats des autres fournisseurs si l'un d'eux est trop lent", async () => {
    process.env.MOCK_SLOW_PROVIDER = "true";
    try {
      const response = await searchFlights({ origin: "CDG", destination: "JFK", departureDate: nextMonth(), passengers: 1 });
      expect(response.statusCode).toBe(200);

      const { offers, providers } = response.data as any;
      expect(providers.find((p: any) => p.name.startsWith("SkyCompare")).status).toBe("timeout");
      expect(offers.length).toBeGreaterThan(0);
    } finally {
      process.env.MOCK_SLOW_PROVIDER = "false";
    }
  }, 20000);
});

describe("Cas particulier : le prix passe de 430 € à 495 € avant le paiement", () => {
  const getDemoOffer = async () => {
    const response = await searchFlights({ origin: "CDG", destination: "NCE", departureDate: nextMonth(), passengers: 1 });
    const offer = (response.data as any).offers.find((o: any) => o.id.startsWith("DEMO-PRICEUP"));
    expect(offer.price).toBe(43000);
    return offer;
  };

  it("refuse de facturer 430 € et renvoie le nouveau prix (495 €)", async () => {
    const offer = await getDemoOffer();

    const response = await bookFlight({
      offerId: offer.id,
      acceptedPrice: 43000,
      passengers: [passenger],
      email: "client@example.com",
      phone: "0612345678",
    });

    expect(response.statusCode).toBe(409);
    expect(response.data).toMatchObject({ code: "PRICE_CHANGED", previousPrice: 43000, currentPrice: 49500 });
    // Aucune réservation (donc aucun paiement) n'a été enregistrée
    expect(await flightBookingModel.countDocuments()).toBe(0);
  });

  it("confirme la réservation une fois le nouveau prix accepté", async () => {
    const offer = await getDemoOffer();
    const booking = {
      offerId: offer.id,
      passengers: [passenger],
      email: "client@example.com",
      phone: "0612345678",
    };

    await bookFlight({ ...booking, acceptedPrice: 43000 });
    const response = await bookFlight({ ...booking, acceptedPrice: 49500 });

    expect(response.statusCode).toBe(201);
    expect((response.data as any).price).toBe(49500);
  });

  it("renvoie une erreur si l'offre n'existe pas / a expiré", async () => {
    const response = await bookFlight({
      offerId: "offre-inconnue",
      acceptedPrice: 43000,
      passengers: [passenger],
      email: "client@example.com",
      phone: "0612345678",
    });
    expect(response.statusCode).toBe(404);
  });
});
