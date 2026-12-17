import { AIRPORTS, AirportInfo, distanceKm } from "../../constants/airports";
import { FlightOffer, FlightProvider, FlightSegment, FlightSlice, SearchParams } from "../../types/flight";

// Fournisseur SIMULÉ : génère des vols "réalistes" à partir des paramètres de recherche.
// - durée calculée avec la distance entre les aéroports
// - heures affichées en heure LOCALE de chaque aéroport (décalage horaire)
// - prix qui dépend de la distance
// Les résultats sont toujours les mêmes pour une même recherche (pas de Math.random),
// comme ça on peut revérifier le prix plus tard.

interface Airline {
  name: string;
  code: string;
  hub: string; // aéroport de correspondance pour les vols avec escale
}

interface MockProviderOptions {
  name: string;
  airlines: Airline[];
  delayMs: number; // temps de réponse simulé
  priceFactor: number; // pour que les 2 fournisseurs n'aient pas les mêmes prix
  includePriceChangeDemo?: boolean; // ajoute le vol de démo 430 € -> 495 €
}

// Nombre "aléatoire" entre 0 et 1, mais toujours le même pour le même texte (hash FNV-1a)
const random = (text: string) => {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967296;
};

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Aéroport inconnu (code tapé à la main) : position inventée mais stable
const getAirport = (code: string): AirportInfo =>
  AIRPORTS[code] || { lat: 20 + random(code + "lat") * 40, lon: -10 + random(code + "lon") * 60, utcOffset: 1 };

// Ajoute des minutes à une date "YYYY-MM-DDTHH:mm:ss" et renvoie le même format
const addMinutes = (date: string, minutes: number) => {
  const d = new Date(date + "Z");
  d.setUTCMinutes(d.getUTCMinutes() + Math.round(minutes));
  return d.toISOString().slice(0, 19);
};

// Durée de vol : ~800 km/h + 30 min (décollage, atterrissage, roulage), arrondie à 5 min
const flightMinutes = (from: string, to: string) => {
  const km = distanceKm(getAirport(from), getAirport(to));
  return Math.round((km / 800) * 60 / 5) * 5 + 30;
};

// Crée un tronçon de vol : l'heure d'arrivée est convertie en heure locale de l'aéroport d'arrivée
const buildSegment = (airline: Airline, flightNumber: string, from: string, to: string, departureAt: string): FlightSegment => {
  const duration = flightMinutes(from, to);
  const timeDifference = (getAirport(to).utcOffset - getAirport(from).utcOffset) * 60;
  return {
    airline: airline.name,
    flightNumber,
    origin: from,
    destination: to,
    departureAt,
    arrivalAt: addMinutes(departureAt, duration + timeDifference),
  };
};

const buildSlice = (origin: string, destination: string, date: string, seed: string, airline: Airline): FlightSlice => {
  // Départ entre 6h00 et 21h45, par tranches de 15 minutes
  const quarter = Math.floor(random(seed + "time") * 64);
  const departureAt = `${date}T${String(6 + Math.floor(quarter / 4)).padStart(2, "0")}:${String((quarter % 4) * 15).padStart(2, "0")}:00`;

  const number1 = 100 + Math.floor(random(seed + "n1") * 800);
  const flightNumber = `${airline.code}${number1}`;

  // Escale possible seulement si le hub de la compagnie n'est ni le départ ni l'arrivée
  const hub = airline.hub;
  const canStop = hub && hub !== origin && hub !== destination;
  const stops = canStop && random(seed + "stops") < 0.4 ? 1 : 0;

  let segments: FlightSegment[];
  if (stops === 0) {
    segments = [buildSegment(airline, flightNumber, origin, destination, departureAt)];
  } else {
    const first = buildSegment(airline, flightNumber, origin, hub, departureAt);
    const layover = 60 + Math.floor(random(seed + "layover") * 6) * 15; // 1h à 2h15
    const second = buildSegment(airline, `${airline.code}${number1 + 1000}`, hub, destination, addMinutes(first.arrivalAt, layover));
    segments = [first, second];
  }

  const last = segments[segments.length - 1];
  // Durée totale réelle = différence entre les 2 heures, corrigée du décalage horaire
  const timeDifference = (getAirport(destination).utcOffset - getAirport(origin).utcOffset) * 60;
  const durationMinutes =
    (new Date(last.arrivalAt + "Z").getTime() - new Date(departureAt + "Z").getTime()) / 60000 - timeDifference;

  return { origin, destination, departureAt, arrivalAt: last.arrivalAt, durationMinutes, stops, segments };
};

// Prix par passager en centimes : 35 € + ~0,075 €/km, variation de -15 % à +50 %
const pricePerPassenger = (origin: string, destination: string, seed: string) => {
  const km = distanceKm(getAirport(origin), getAirport(destination));
  const variation = 0.85 + random(seed + "price") * 0.65;
  return Math.round((3500 + km * 7.5) * variation);
};

export const createMockProvider = (options: MockProviderOptions): FlightProvider => {
  const searchFlights = async (params: SearchParams): Promise<FlightOffer[]> => {
    await wait(options.delayMs);

    const offers: FlightOffer[] = [];
    const key = `${options.name}-${params.origin}-${params.destination}-${params.departureDate}-${params.returnDate || ""}`;

    for (let i = 0; i < 4; i++) {
      const seed = `${key}-${i}`;
      const airline = options.airlines[Math.floor(random(seed + "airline") * options.airlines.length)];

      const slices = [buildSlice(params.origin, params.destination, params.departureDate, seed, airline)];
      if (params.returnDate) {
        slices.push(buildSlice(params.destination, params.origin, params.returnDate, seed + "R", airline));
      }

      // Un vol direct est un peu plus cher
      const directBonus = slices.every((s) => s.stops === 0) ? 1.12 : 1;
      const tripFactor = params.returnDate ? 1.8 : 1;
      const price = pricePerPassenger(params.origin, params.destination, seed) * options.priceFactor * directBonus * tripFactor;

      offers.push({
        id: `${options.name.replace(/\W/g, "")}-${Math.floor(random(seed) * 1e9)}-${i}-${params.passengers}`,
        provider: options.name,
        airline: airline.name,
        slices,
        basePrice: Math.round(price) * params.passengers,
        price: 0, // calculé ensuite par flightService (avec la marge)
        currency: "EUR",
        passengers: params.passengers,
      });
    }

    // Vol de démonstration du "cas particulier" de l'énoncé :
    // 390,91 € + 10 % de marge = 430 € à la recherche, puis le fournisseur passe à 450 € (= 495 € marge comprise)
    if (options.includePriceChangeDemo) {
      const demoAirline = { name: "LA Dream Air", code: "LD", hub: "" };
      const seed = key + "demo";
      offers.push({
        id: `DEMO-PRICEUP-${Math.floor(random(seed) * 1e9)}-${params.passengers}`,
        provider: options.name,
        airline: demoAirline.name,
        slices: [
          buildSlice(params.origin, params.destination, params.departureDate, seed, demoAirline),
          ...(params.returnDate ? [buildSlice(params.destination, params.origin, params.returnDate, seed + "R", demoAirline)] : []),
        ],
        basePrice: 39091 * params.passengers,
        price: 0,
        currency: "EUR",
        passengers: params.passengers,
      });
    }

    return offers;
  };

  const getCurrentPrice = async (offer: FlightOffer): Promise<number | null> => {
    await wait(options.delayMs / 2);
    // Le vol de démo augmente au moment de la vérification
    if (offer.id.startsWith("DEMO-PRICEUP")) {
      return 45000 * offer.passengers;
    }
    return offer.basePrice;
  };

  return { name: options.name, searchFlights, getCurrentPrice };
};
