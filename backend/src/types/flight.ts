// Types partagés pour l'exercice 1 (vols)
// Tous les prix sont en CENTIMES pour éviter les erreurs d'arrondi (430 € = 43000)

export interface SearchParams {
  origin: string; // code IATA, ex: CDG
  destination: string; // ex: JFK
  departureDate: string; // YYYY-MM-DD
  returnDate?: string; // vide = aller simple
  passengers: number;
}

export interface FlightSegment {
  airline: string;
  flightNumber: string;
  origin: string;
  destination: string;
  departureAt: string; // "YYYY-MM-DDTHH:mm:ss" (heure locale de l'aéroport)
  arrivalAt: string;
}

// Un "slice" = un trajet (l'aller, ou le retour)
export interface FlightSlice {
  origin: string;
  destination: string;
  departureAt: string;
  arrivalAt: string;
  durationMinutes: number;
  stops: number;
  segments: FlightSegment[];
}

export interface FlightOffer {
  id: string;
  provider: string; // nom du fournisseur qui a donné l'offre
  airline: string;
  slices: FlightSlice[];
  basePrice: number; // prix fournisseur (centimes)
  price: number; // prix client = basePrice + marge (centimes)
  currency: string;
  passengers: number;
}

// Chaque fournisseur (Duffel, simulé...) doit respecter ce contrat
export interface FlightProvider {
  name: string;
  searchFlights(params: SearchParams): Promise<FlightOffer[]>;
  // Renvoie le prix fournisseur actuel, ou null si l'offre n'est plus disponible
  getCurrentPrice(offer: FlightOffer): Promise<number | null>;
}
