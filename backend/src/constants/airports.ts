// Aéroports connus des fournisseurs simulés : coordonnées GPS (pour calculer la distance)
// et décalage horaire en hiver (pour afficher l'heure locale d'arrivée).
export interface AirportInfo {
  lat: number;
  lon: number;
  utcOffset: number; // en heures
}

export const AIRPORTS: Record<string, AirportInfo> = {
  CDG: { lat: 49.01, lon: 2.55, utcOffset: 1 },
  ORY: { lat: 48.73, lon: 2.37, utcOffset: 1 },
  NCE: { lat: 43.66, lon: 7.21, utcOffset: 1 },
  LYS: { lat: 45.73, lon: 5.08, utcOffset: 1 },
  MRS: { lat: 43.44, lon: 5.22, utcOffset: 1 },
  TLS: { lat: 43.63, lon: 1.37, utcOffset: 1 },
  BCN: { lat: 41.3, lon: 2.08, utcOffset: 1 },
  MAD: { lat: 40.47, lon: -3.56, utcOffset: 1 },
  LIS: { lat: 38.77, lon: -9.13, utcOffset: 0 },
  FCO: { lat: 41.8, lon: 12.25, utcOffset: 1 },
  LHR: { lat: 51.47, lon: -0.45, utcOffset: 0 },
  AMS: { lat: 52.31, lon: 4.76, utcOffset: 1 },
  FRA: { lat: 50.03, lon: 8.56, utcOffset: 1 },
  IST: { lat: 41.26, lon: 28.74, utcOffset: 3 },
  ALG: { lat: 36.69, lon: 3.21, utcOffset: 1 },
  CMN: { lat: 33.37, lon: -7.59, utcOffset: 1 },
  RAK: { lat: 31.61, lon: -8.04, utcOffset: 1 },
  TUN: { lat: 36.85, lon: 10.23, utcOffset: 1 },
  DXB: { lat: 25.25, lon: 55.36, utcOffset: 4 },
  JFK: { lat: 40.64, lon: -73.78, utcOffset: -5 },
  LAX: { lat: 33.94, lon: -118.41, utcOffset: -8 },
  YUL: { lat: 45.47, lon: -73.74, utcOffset: -5 },
};

// Distance à vol d'oiseau entre deux points (formule de haversine), en km
export const distanceKm = (a: AirportInfo, b: AirportInfo) => {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
};
