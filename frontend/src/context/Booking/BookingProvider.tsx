import { FC, PropsWithChildren, useEffect, useState } from "react";
import { BookingContext, Contact } from "./BookingContext";
import { FlightOffer, Passenger, SearchParams } from "../../types/Flight";

const STORAGE_KEY = "booking";

// On sauvegarde le parcours dans le sessionStorage :
// si le client recharge la page, il ne perd pas ce qu'il a saisi.
const loadSaved = () => {
  try {
    return JSON.parse(sessionStorage.getItem(STORAGE_KEY) || "{}");
  } catch {
    return {};
  }
};

const BookingProvider: FC<PropsWithChildren> = ({ children }) => {
  const saved = loadSaved();

  const [searchParams, setSearchParams] = useState<SearchParams | null>(saved.searchParams || null);
  const [selectedOffer, setSelectedOffer] = useState<FlightOffer | null>(saved.selectedOffer || null);
  const [acceptedPrice, setAcceptedPrice] = useState<number | null>(saved.acceptedPrice || null);
  const [passengers, setPassengers] = useState<Passenger[]>(saved.passengers || []);
  const [contact, setContact] = useState<Contact>(saved.contact || { email: "", phone: "" });

  useEffect(() => {
    sessionStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ searchParams, selectedOffer, acceptedPrice, passengers, contact })
    );
  }, [searchParams, selectedOffer, acceptedPrice, passengers, contact]);

  const selectOffer = (offer: FlightOffer) => {
    setSelectedOffer(offer);
    setAcceptedPrice(offer.price);
  };

  const acceptNewPrice = (price: number) => {
    setAcceptedPrice(price);
    if (selectedOffer) setSelectedOffer({ ...selectedOffer, price });
  };

  const setTravelers = (newPassengers: Passenger[], newContact: Contact) => {
    setPassengers(newPassengers);
    setContact(newContact);
  };

  const resetBooking = () => {
    setSelectedOffer(null);
    setAcceptedPrice(null);
    setPassengers([]);
    setContact({ email: "", phone: "" });
  };

  return (
    <BookingContext.Provider
      value={{
        searchParams,
        selectedOffer,
        acceptedPrice,
        passengers,
        contact,
        setSearchParams,
        selectOffer,
        acceptNewPrice,
        setTravelers,
        resetBooking,
      }}
    >
      {children}
    </BookingContext.Provider>
  );
};

export default BookingProvider;
