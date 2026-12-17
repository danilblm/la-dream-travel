import { createContext, useContext } from "react";
import { FlightOffer, Passenger, SearchParams } from "../../types/Flight";

export interface Contact {
  email: string;
  phone: string;
}

// Toutes les infos du parcours de réservation (gardées même si le prix change)
interface BookingContextType {
  searchParams: SearchParams | null;
  selectedOffer: FlightOffer | null;
  acceptedPrice: number | null; // prix que le client a accepté (centimes)
  passengers: Passenger[];
  contact: Contact;
  setSearchParams: (params: SearchParams) => void;
  selectOffer: (offer: FlightOffer) => void;
  acceptNewPrice: (price: number) => void;
  setTravelers: (passengers: Passenger[], contact: Contact) => void;
  resetBooking: () => void;
}

export const BookingContext = createContext<BookingContextType>({
  searchParams: null,
  selectedOffer: null,
  acceptedPrice: null,
  passengers: [],
  contact: { email: "", phone: "" },
  setSearchParams: () => {},
  selectOffer: () => {},
  acceptNewPrice: () => {},
  setTravelers: () => {},
  resetBooking: () => {},
});

export const useBooking = () => useContext(BookingContext);
