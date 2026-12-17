// Les montants arrivent en centimes depuis l'API
export const formatPrice = (cents: number, currency = "EUR") =>
  new Intl.NumberFormat("fr-FR", { style: "currency", currency }).format(cents / 100);

// "2027-01-10T09:15:00" -> "09:15" (heure locale de l'aéroport, on ne convertit pas)
export const formatTime = (date: string) => date.slice(11, 16);

export const formatDate = (date: string) =>
  new Date(date.slice(0, 10) + "T12:00:00").toLocaleDateString("fr-FR", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });

export const formatDuration = (minutes: number) => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${h}h${m.toString().padStart(2, "0")}`;
};

export const formatDateTime = (date: string) =>
  new Date(date).toLocaleString("fr-FR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" });

// Nombre de jours de décalage à l'arrivée (+1 si on arrive le lendemain)
export const dayOffset = (departure: string, arrival: string) => {
  const d1 = new Date(departure.slice(0, 10));
  const d2 = new Date(arrival.slice(0, 10));
  return Math.round((d2.getTime() - d1.getTime()) / 86400000);
};
