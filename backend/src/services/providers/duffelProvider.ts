import { FlightOffer, FlightProvider, FlightSlice, SearchParams } from "../../types/flight";

// Fournisseur EXTERNE : Duffel API en mode test (clé "duffel_test_...")
// Doc : https://duffel.com/docs/api/overview/test-mode
const DUFFEL_URL = "https://api.duffel.com";

const headers = (apiKey: string) => ({
  Authorization: `Bearer ${apiKey}`,
  "Duffel-Version": "v2",
  "Content-Type": "application/json",
  Accept: "application/json",
});

// Duffel donne les durées au format ISO 8601 ("PT2H30M" ou "P1DT2H") -> minutes
const isoDurationToMinutes = (duration: string | null) => {
  if (!duration) return 0;
  const match = duration.match(/P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?/);
  if (!match) return 0;
  const [, days, hours, minutes] = match;
  return Number(days || 0) * 1440 + Number(hours || 0) * 60 + Number(minutes || 0);
};

// Duffel renvoie les montants en texte ("123.45") -> centimes
const toCents = (amount: string) => Math.round(parseFloat(amount) * 100);

const mapSlice = (slice: any): FlightSlice => {
  const segments = slice.segments.map((s: any) => ({
    airline: s.marketing_carrier?.name || s.operating_carrier?.name || "",
    flightNumber: `${s.marketing_carrier?.iata_code || ""}${s.marketing_carrier_flight_number || ""}`,
    origin: s.origin.iata_code,
    destination: s.destination.iata_code,
    departureAt: s.departing_at,
    arrivalAt: s.arriving_at,
  }));
  return {
    origin: slice.origin.iata_code,
    destination: slice.destination.iata_code,
    departureAt: segments[0].departureAt,
    arrivalAt: segments[segments.length - 1].arrivalAt,
    durationMinutes: isoDurationToMinutes(slice.duration),
    stops: segments.length - 1,
    segments,
  };
};

export const createDuffelProvider = (apiKey: string): FlightProvider => {
  const searchFlights = async (params: SearchParams): Promise<FlightOffer[]> => {
    const slices = [
      { origin: params.origin, destination: params.destination, departure_date: params.departureDate },
    ];
    if (params.returnDate) {
      slices.push({ origin: params.destination, destination: params.origin, departure_date: params.returnDate });
    }

    const response = await fetch(`${DUFFEL_URL}/air/offer_requests?return_offers=true&supplier_timeout=8000`, {
      method: "POST",
      headers: headers(apiKey),
      body: JSON.stringify({
        data: {
          slices,
          passengers: Array.from({ length: params.passengers }, () => ({ type: "adult" })),
          cabin_class: "economy",
        },
      }),
    });

    if (!response.ok) {
      throw new Error(`Duffel a répondu ${response.status}`);
    }

    const json: any = await response.json();
    const offers: any[] = (json.data?.offers || []).slice(0, 10);

    return offers.map((offer) => ({
      id: offer.id,
      provider: "Duffel",
      airline: offer.owner?.name || "",
      slices: offer.slices.map(mapSlice),
      basePrice: toCents(offer.total_amount),
      price: 0,
      currency: offer.total_currency,
      passengers: params.passengers,
    }));
  };

  const getCurrentPrice = async (offer: FlightOffer): Promise<number | null> => {
    const response = await fetch(`${DUFFEL_URL}/air/offers/${offer.id}`, { headers: headers(apiKey) });
    // 404 / 422 : l'offre n'existe plus ou a expiré
    if (response.status === 404 || response.status === 422) return null;
    if (!response.ok) throw new Error(`Duffel a répondu ${response.status}`);
    const json: any = await response.json();
    return toCents(json.data.total_amount);
  };

  return { name: "Duffel", searchFlights, getCurrentPrice };
};
