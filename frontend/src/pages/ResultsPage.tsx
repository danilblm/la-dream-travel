import { useEffect, useState } from "react";
import { Alert, Box, Button, Collapse, Container, Paper, Skeleton, Stack, Typography } from "@mui/material";
import EditIcon from "@mui/icons-material/Edit";
import { Navigate, useNavigate } from "react-router-dom";
import BookingStepper from "../components/BookingStepper";
import FlightCard from "../components/FlightCard";
import SearchForm from "../components/SearchForm";
import { BASE_URL } from "../constants/baseUrl";
import { getCityName } from "../constants/airports";
import { useBooking } from "../context/Booking/BookingContext";
import { FlightOffer, ProviderStatus, SearchParams } from "../types/Flight";
import { formatDate } from "../utils/format";

const ResultsPage = () => {
  const navigate = useNavigate();
  const { searchParams, setSearchParams, selectOffer } = useBooking();

  const [offers, setOffers] = useState<FlightOffer[]>([]);
  const [providers, setProviders] = useState<ProviderStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    if (!searchParams) return;

    const fetchFlights = async () => {
      setLoading(true);
      setError("");
      try {
        const query = new URLSearchParams({
          origin: searchParams.origin,
          destination: searchParams.destination,
          departureDate: searchParams.departureDate,
          returnDate: searchParams.returnDate || "",
          passengers: String(searchParams.passengers),
        });
        const response = await fetch(`${BASE_URL}/flights/search?${query}`);
        const data = await response.json();

        if (!response.ok) {
          setError(data.message || "La recherche a échoué.");
          setOffers([]);
          return;
        }
        setOffers(data.offers);
        setProviders(data.providers);
      } catch {
        setError("Impossible de contacter le serveur. Vérifiez votre connexion et réessayez.");
      } finally {
        setLoading(false);
      }
    };

    fetchFlights();
  }, [searchParams, retry]);

  if (!searchParams) {
    return <Navigate to="/" />;
  }

  const handleNewSearch = (params: SearchParams) => {
    setSearchParams(params);
    setShowForm(false);
  };

  const handleSelect = (offer: FlightOffer) => {
    selectOffer(offer);
    navigate("/booking/travelers");
  };

  const failedProviders = providers.filter((p) => p.status !== "ok");

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <BookingStepper activeStep={1} />

      <Paper variant="outlined" sx={{ p: 2, mb: 3, borderRadius: 3 }}>
        <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" alignItems={{ sm: "center" }} spacing={1}>
          <Box>
            <Typography variant="h6" fontWeight={700}>
              {getCityName(searchParams.origin)} ({searchParams.origin}) → {getCityName(searchParams.destination)} (
              {searchParams.destination})
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {searchParams.returnDate ? "Aller-retour" : "Aller simple"} · {formatDate(searchParams.departureDate)}
              {searchParams.returnDate && ` – ${formatDate(searchParams.returnDate)}`} · {searchParams.passengers} voyageur
              {searchParams.passengers > 1 ? "s" : ""}
            </Typography>
          </Box>
          <Button startIcon={<EditIcon />} onClick={() => setShowForm(!showForm)}>
            Modifier la recherche
          </Button>
        </Stack>
        <Collapse in={showForm}>
          <Box sx={{ mt: 2 }}>
            <SearchForm initialValues={searchParams} onSearch={handleNewSearch} />
          </Box>
        </Collapse>
      </Paper>

      {loading && (
        <Stack spacing={2}>
          <Typography color="text.secondary">Recherche des meilleurs tarifs auprès de nos fournisseurs…</Typography>
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} variant="rounded" height={140} />
          ))}
        </Stack>
      )}

      {!loading && error && (
        <Alert
          severity="error"
          action={
            <Button color="inherit" size="small" onClick={() => setRetry(retry + 1)}>
              Réessayer
            </Button>
          }
        >
          {error}
        </Alert>
      )}

      {!loading && !error && (
        <>
          {failedProviders.map((p) => (
            <Alert severity="warning" key={p.name} sx={{ mb: 2 }}>
              Le fournisseur <strong>{p.name}</strong> {p.message}. Les résultats affichés peuvent être incomplets.
            </Alert>
          ))}

          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            {offers.length} vol{offers.length > 1 ? "s" : ""} trouvé{offers.length > 1 ? "s" : ""} · triés par prix croissant
          </Typography>

          {offers.length === 0 ? (
            <Alert severity="info">Aucun vol trouvé pour ces critères. Essayez d'autres dates.</Alert>
          ) : (
            <Stack spacing={2}>
              {offers.map((offer, index) => (
                <FlightCard key={offer.id} offer={offer} isCheapest={index === 0} onSelect={handleSelect} />
              ))}
            </Stack>
          )}
        </>
      )}
    </Container>
  );
};

export default ResultsPage;
