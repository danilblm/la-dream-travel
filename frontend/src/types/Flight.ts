export interface SearchParams {
  origin: string;
  destination: string;
  departureDate: string;
  returnDate?: string;
  passengers: number;
}

export interface FlightSegment {
  airline: string;
  flightNumber: string;
  origin: string;
  destination: string;
  departureAt: string;
  arrivalAt: string;
}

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
  provider: string;
  airline: string;
  slices: FlightSlice[];
  price: number; // centimes, marge incluse
  currency: string;
  passengers: number;
}

export interface ProviderStatus {
  name: string;
  status: "ok" | "timeout" | "error";
  count: number;
  message?: string;
}

export interface Passenger {
  firstName: string;
  lastName: string;
  birthDate: string;
}

export interface FlightBooking {
  reference: string;
  airline: string;
  origin: string;
  destination: string;
  departureAt: string;
  returnAt?: string;
  passengers: Passenger[];
  email: string;
  price: number;
  currency: string;
}
