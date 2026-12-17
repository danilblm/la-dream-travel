import Stripe from "stripe";

let stripe: Stripe | null = null;

// Renvoie le client Stripe, ou null si aucune clé n'est configurée
export const getStripe = (): Stripe | null => {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return null;

  // Sécurité : on refuse une clé "live" dans ce prototype
  if (!key.startsWith("sk_test_")) {
    throw new Error("Seules les clés Stripe de TEST (sk_test_...) sont autorisées.");
  }

  if (!stripe) {
    stripe = new Stripe(key);
  }
  return stripe;
};
