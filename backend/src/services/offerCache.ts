import { FlightOffer } from "../types/flight";

// Les offres trouvées pendant une recherche sont gardées en mémoire 30 minutes.
// Comme ça le client ne peut pas envoyer lui-même un prix : on retrouve l'offre côté serveur.
// (En production on utiliserait Redis, ici une Map suffit pour un prototype.)
const OFFER_TTL_MS = 30 * 60 * 1000;

const cache = new Map<string, { offer: FlightOffer; expiresAt: number }>();

export const saveOffer = (offer: FlightOffer) => {
  cache.set(offer.id, { offer, expiresAt: Date.now() + OFFER_TTL_MS });
};

export const getOffer = (offerId: string): FlightOffer | null => {
  const entry = cache.get(offerId);
  if (!entry) return null;
  if (entry.expiresAt < Date.now()) {
    cache.delete(offerId);
    return null;
  }
  return entry.offer;
};
