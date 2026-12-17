export interface Airport {
  code: string;
  city: string;
  name: string;
}

// Quelques aéroports pour l'autocomplétion (on peut aussi taper n'importe quel code IATA)
export const AIRPORTS: Airport[] = [
  { code: "CDG", city: "Paris", name: "Charles de Gaulle" },
  { code: "ORY", city: "Paris", name: "Orly" },
  { code: "NCE", city: "Nice", name: "Côte d'Azur" },
  { code: "LYS", city: "Lyon", name: "Saint-Exupéry" },
  { code: "MRS", city: "Marseille", name: "Provence" },
  { code: "TLS", city: "Toulouse", name: "Blagnac" },
  { code: "BCN", city: "Barcelone", name: "El Prat" },
  { code: "MAD", city: "Madrid", name: "Barajas" },
  { code: "LIS", city: "Lisbonne", name: "Humberto Delgado" },
  { code: "FCO", city: "Rome", name: "Fiumicino" },
  { code: "LHR", city: "Londres", name: "Heathrow" },
  { code: "AMS", city: "Amsterdam", name: "Schiphol" },
  { code: "IST", city: "Istanbul", name: "Istanbul" },
  { code: "ALG", city: "Alger", name: "Houari Boumediene" },
  { code: "CMN", city: "Casablanca", name: "Mohammed V" },
  { code: "RAK", city: "Marrakech", name: "Ménara" },
  { code: "TUN", city: "Tunis", name: "Carthage" },
  { code: "DXB", city: "Dubaï", name: "Dubai International" },
  { code: "JFK", city: "New York", name: "John F. Kennedy" },
  { code: "LAX", city: "Los Angeles", name: "Los Angeles International" },
  { code: "YUL", city: "Montréal", name: "Trudeau" },
];

export const getCityName = (code: string) => AIRPORTS.find((a) => a.code === code)?.city || code;
