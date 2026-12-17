import { flightBookingModel, IPassenger } from "../models/flightBookingModel";
import { FlightOffer, SearchParams } from "../types/flight";
import { getOffer, saveOffer } from "./offerCache";
import { getProviders } from "./providers";

// Délai max d'attente d'un fournisseur. Au-delà, on affiche les résultats des autres.
const PROVIDER_TIMEOUT_MS = 8000;

export const getMarginPercent = () => Number(process.env.MARGIN_PERCENT || 10);

// Prix client = prix fournisseur + marge, arrondi au centime
export const applyMargin = (basePrice: number, marginPercent: number) => {
  return Math.round(basePrice * (1 + marginPercent / 100));
};

// Si la promesse ne répond pas à temps -> erreur "timeout"
const withTimeout = <T>(promise: Promise<T>, ms: number): Promise<T> => {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("timeout")), ms);
    promise
      .then((value) => resolve(value))
      .catch((err) => reject(err))
      .finally(() => clearTimeout(timer));
  });
};

const IATA_REGEX = /^[A-Z]{3}$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export const validateSearchParams = (params: SearchParams): string | null => {
  if (!IATA_REGEX.test(params.origin) || !IATA_REGEX.test(params.destination)) {
    return "Les aéroports doivent être des codes IATA de 3 lettres (ex : CDG).";
  }
  if (params.origin === params.destination) {
    return "L'aéroport de départ et de destination doivent être différents.";
  }
  if (!DATE_REGEX.test(params.departureDate)) {
    return "La date de départ est invalide.";
  }
  const today = new Date().toISOString().slice(0, 10);
  if (params.departureDate < today) {
    return "La date de départ ne peut pas être dans le passé.";
  }
  if (params.returnDate) {
    if (!DATE_REGEX.test(params.returnDate)) return "La date de retour est invalide.";
    if (params.returnDate < params.departureDate) {
      return "La date de retour doit être après la date de départ.";
    }
  }
  if (!Number.isInteger(params.passengers) || params.passengers < 1 || params.passengers > 9) {
    return "Le nombre de voyageurs doit être entre 1 et 9.";
  }
  return null;
};

export const searchFlights = async (params: SearchParams) => {
  const error = validateSearchParams(params);
  if (error) {
    return { statusCode: 400, data: { message: error } };
  }

  const providers = getProviders();
  const marginPercent = getMarginPercent();

  // On interroge tous les fournisseurs EN MÊME TEMPS.
  // allSettled : si un fournisseur plante, on garde quand même les résultats des autres.
  const results = await Promise.allSettled(
    providers.map((provider) => withTimeout(provider.searchFlights(params), PROVIDER_TIMEOUT_MS))
  );

  const offers: FlightOffer[] = [];
  const providerStatus = results.map((result, index) => {
    const name = providers[index].name;
    if (result.status === "fulfilled") {
      offers.push(...result.value);
      return { name, status: "ok", count: result.value.length };
    }
    const isTimeout = result.reason?.message === "timeout";
    console.log(`Fournisseur ${name} en erreur :`, result.reason?.message);
    return {
      name,
      status: isTimeout ? "timeout" : "error",
      count: 0,
      message: isTimeout ? "n'a pas répondu à temps" : "est momentanément indisponible",
    };
  });

  if (providerStatus.every((p) => p.status !== "ok")) {
    return {
      statusCode: 502,
      data: { message: "Aucun fournisseur n'a pu répondre. Merci de réessayer dans quelques instants." },
    };
  }

  // Ajout de la marge + tri par prix croissant
  const offersWithMargin = offers
    .map((offer) => ({ ...offer, price: applyMargin(offer.basePrice, marginPercent) }))
    .sort((a, b) => a.price - b.price);

  offersWithMargin.forEach(saveOffer);

  // On n'envoie pas le prix fournisseur (basePrice) au navigateur : la marge reste confidentielle
  const publicOffers = offersWithMargin.map(({ basePrice, ...offer }) => offer);

  return { statusCode: 200, data: { offers: publicOffers, providers: providerStatus } };
};

interface CheckOfferPrice {
  offerId: string;
  acceptedPrice?: number;
}

// Re-demande le prix au fournisseur juste avant le paiement
export const checkOfferPrice = async ({ offerId, acceptedPrice }: CheckOfferPrice) => {
  const offer = getOffer(offerId);
  if (!offer) {
    return { statusCode: 404, data: { code: "OFFER_EXPIRED", message: "Cette offre a expiré, merci de relancer la recherche." } };
  }

  const provider = getProviders().find((p) => p.name === offer.provider);
  if (!provider) {
    return { statusCode: 404, data: { code: "OFFER_EXPIRED", message: "Ce fournisseur n'est plus disponible." } };
  }

  let currentBasePrice: number | null;
  try {
    currentBasePrice = await withTimeout(provider.getCurrentPrice(offer), PROVIDER_TIMEOUT_MS);
  } catch {
    return {
      statusCode: 503,
      data: { code: "PROVIDER_ERROR", message: "Impossible de vérifier le tarif pour le moment. Réessayez dans un instant." },
    };
  }

  if (currentBasePrice === null) {
    return { statusCode: 410, data: { code: "OFFER_UNAVAILABLE", message: "Ce vol n'est plus disponible." } };
  }

  const currentPrice = applyMargin(currentBasePrice, getMarginPercent());

  // On met à jour l'offre en cache avec le nouveau prix
  const updatedOffer = { ...offer, basePrice: currentBasePrice, price: currentPrice };
  saveOffer(updatedOffer);

  const { basePrice, ...publicOffer } = updatedOffer;
  return {
    statusCode: 200,
    data: {
      offer: publicOffer,
      currentPrice,
      priceChanged: acceptedPrice !== undefined && acceptedPrice !== currentPrice,
      previousPrice: acceptedPrice,
    },
  };
};

interface BookFlight {
  offerId: string;
  acceptedPrice: number;
  passengers: IPassenger[];
  email: string;
  phone: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Date de naissance : format YYYY-MM-DD, dans le passé, et moins de 120 ans
export const isValidBirthDate = (birthDate?: string) => {
  if (!birthDate || !DATE_REGEX.test(birthDate)) return false;
  const today = new Date().toISOString().slice(0, 10);
  const minDate = `${new Date().getFullYear() - 120}-01-01`;
  return birthDate < today && birthDate >= minDate;
};

const generateReference = () => {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let ref = "LADT-";
  for (let i = 0; i < 6; i++) ref += chars[Math.floor(Math.random() * chars.length)];
  return ref;
};

export const bookFlight = async ({ offerId, acceptedPrice, passengers, email, phone }: BookFlight) => {
  // 1. Validation des infos voyageurs
  if (!Number.isInteger(acceptedPrice) || acceptedPrice <= 0) {
    return { statusCode: 400, data: { message: "Montant accepté invalide." } };
  }
  if (!EMAIL_REGEX.test(email || "")) {
    return { statusCode: 400, data: { message: "Adresse e-mail invalide." } };
  }
  if (!phone || phone.replace(/\D/g, "").length < 8) {
    return { statusCode: 400, data: { message: "Numéro de téléphone invalide." } };
  }
  const invalidPassenger = (passengers || []).some(
    (p) => !p.firstName?.trim() || !p.lastName?.trim() || !isValidBirthDate(p.birthDate)
  );
  if (!passengers?.length || invalidPassenger) {
    return { statusCode: 400, data: { message: "Merci de compléter les informations de chaque voyageur." } };
  }

  // 2. Vérification du tarif et de la disponibilité AU MOMENT du paiement
  const check = await checkOfferPrice({ offerId, acceptedPrice });
  if (check.statusCode !== 200 || !("offer" in check.data) || !check.data.offer) {
    return check;
  }

  const offer = check.data.offer;
  const currentPrice = check.data.currentPrice;

  if (passengers.length !== offer.passengers) {
    return { statusCode: 400, data: { message: "Le nombre de voyageurs ne correspond pas à l'offre." } };
  }

  // 3. Le prix a changé : on NE facture PAS, on demande au client d'accepter le nouveau prix
  if (currentPrice !== acceptedPrice) {
    return {
      statusCode: 409,
      data: {
        code: "PRICE_CHANGED",
        message: "Le tarif de ce vol a changé. Aucun montant n'a été débité.",
        previousPrice: acceptedPrice,
        currentPrice,
      },
    };
  }

  // 4. Paiement SIMULÉ (aucun débit réel) puis enregistrement de la réservation
  const booking = await flightBookingModel.create({
    reference: generateReference(),
    offerId: offer.id,
    provider: offer.provider,
    airline: offer.airline,
    origin: offer.slices[0].origin,
    destination: offer.slices[0].destination,
    departureAt: offer.slices[0].departureAt,
    returnAt: offer.slices[1]?.departureAt,
    passengers,
    email,
    phone,
    price: acceptedPrice,
    currency: offer.currency,
  });

  return { statusCode: 201, data: booking };
};

export const getFlightBooking = async (reference: string) => {
  const booking = await flightBookingModel.findOne({ reference });
  if (!booking) {
    return { statusCode: 404, data: { message: "Réservation introuvable." } };
  }
  return { statusCode: 200, data: booking };
};
