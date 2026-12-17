import { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  CircularProgress,
  Container,
  FormControlLabel,
  Grid,
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import CreditCardIcon from "@mui/icons-material/CreditCard";
import VerifiedIcon from "@mui/icons-material/Verified";
import { Navigate, useNavigate } from "react-router-dom";
import BookingStepper from "../components/BookingStepper";
import BookingSummary from "../components/BookingSummary";
import PriceChangeDialog from "../components/PriceChangeDialog";
import { BASE_URL } from "../constants/baseUrl";
import { useBooking } from "../context/Booking/BookingContext";
import { formatPrice } from "../utils/format";

type CheckStatus = "checking" | "ok" | "error";

const PaymentPage = () => {
  const navigate = useNavigate();
  const { selectedOffer, acceptedPrice, passengers, contact, acceptNewPrice } = useBooking();

  const [checkStatus, setCheckStatus] = useState<CheckStatus>("checking");
  const [error, setError] = useState("");
  const [offerGone, setOfferGone] = useState(false); // offre expirée ou plus dispo
  const [priceChange, setPriceChange] = useState<{ previousPrice: number; currentPrice: number } | null>(null);
  const [accepted, setAccepted] = useState(false);
  const [paying, setPaying] = useState(false);

  // Étape "vérification du tarif et de la disponibilité" dès l'arrivée sur la page
  useEffect(() => {
    if (!selectedOffer || !acceptedPrice) return;

    const checkPrice = async () => {
      setCheckStatus("checking");
      try {
        const response = await fetch(`${BASE_URL}/flights/offers/${selectedOffer.id}/check`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ acceptedPrice }),
        });
        const data = await response.json();

        if (!response.ok) {
          setOfferGone(response.status === 404 || response.status === 410);
          setError(data.message);
          setCheckStatus("error");
          return;
        }
        if (data.priceChanged) {
          setPriceChange({ previousPrice: acceptedPrice, currentPrice: data.currentPrice });
        }
        setCheckStatus("ok");
      } catch {
        setError("Impossible de vérifier le tarif. Vérifiez votre connexion.");
        setCheckStatus("error");
      }
    };

    checkPrice();
    // On ne revérifie que si l'offre change (pas après avoir accepté le nouveau prix)
  }, [selectedOffer?.id]);

  if (!selectedOffer || !acceptedPrice || passengers.length === 0) {
    return <Navigate to="/" />;
  }

  const handleAcceptNewPrice = () => {
    if (priceChange) acceptNewPrice(priceChange.currentPrice);
    setPriceChange(null);
    setAccepted(false); // le client doit recocher la case avec le nouveau montant
  };

  const handlePay = async () => {
    setPaying(true);
    setError("");
    try {
      const response = await fetch(`${BASE_URL}/flights/bookings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          offerId: selectedOffer.id,
          acceptedPrice, // le serveur refuse si ce n'est plus le bon prix
          passengers,
          email: contact.email,
          phone: contact.phone,
        }),
      });
      const data = await response.json();

      if (response.status === 409 && data.code === "PRICE_CHANGED") {
        // Le prix a changé ENTRE la vérification et le clic sur "Payer"
        setPriceChange({ previousPrice: data.previousPrice, currentPrice: data.currentPrice });
        return;
      }
      if (response.status === 404 || response.status === 410) {
        // L'offre a expiré ou n'est plus disponible : on bloque le paiement et on propose d'autres vols
        setOfferGone(true);
        setError(`${data.message} Aucun montant n'a été débité, vos informations sont conservées.`);
        setCheckStatus("error");
        return;
      }
      if (!response.ok) {
        setError(data.message || "Le paiement n'a pas pu aboutir. Aucun montant n'a été débité.");
        return;
      }

      navigate(`/booking/confirmation/${data.reference}`);
    } catch {
      setError("Connexion perdue pendant le paiement. Aucun montant n'a été débité, vous pouvez réessayer.");
    } finally {
      setPaying(false);
    }
  };

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <BookingStepper activeStep={3} />

      <Grid container spacing={3}>
        <Grid item xs={12} md={8}>
          <Paper variant="outlined" sx={{ p: 2.5, mb: 2, borderRadius: 3 }}>
            <Typography fontWeight={700} gutterBottom>
              Vérification du tarif et de la disponibilité
            </Typography>
            {checkStatus === "checking" && (
              <Stack direction="row" spacing={1.5} alignItems="center">
                <CircularProgress size={20} />
                <Typography color="text.secondary">Nous vérifions le prix auprès de la compagnie…</Typography>
              </Stack>
            )}
            {checkStatus === "ok" && !priceChange && (
              <Alert icon={<VerifiedIcon />} severity="success">
                Vol disponible au prix de <strong>{formatPrice(acceptedPrice, selectedOffer.currency)}</strong>.
              </Alert>
            )}
            {checkStatus === "error" && (
              <Alert
                severity="error"
                action={
                  <Button color="inherit" size="small" onClick={() => (offerGone ? navigate("/results") : window.location.reload())}>
                    {offerGone ? "Relancer la recherche" : "Réessayer"}
                  </Button>
                }
              >
                {error}
              </Alert>
            )}
          </Paper>

          <Paper variant="outlined" sx={{ p: 2.5, mb: 2, borderRadius: 3 }}>
            <Typography fontWeight={700} gutterBottom>
              Voyageurs
            </Typography>
            {passengers.map((p, i) => (
              <Typography key={i} variant="body2">
                {p.firstName} {p.lastName.toUpperCase()} · né(e) le {new Date(p.birthDate).toLocaleDateString("fr-FR")}
              </Typography>
            ))}
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
              Contact : {contact.email} · {contact.phone}
            </Typography>
          </Paper>

          <Paper variant="outlined" sx={{ p: 2.5, mb: 2, borderRadius: 3 }}>
            <Typography fontWeight={700} gutterBottom sx={{ display: "flex", alignItems: "center", gap: 1 }}>
              <CreditCardIcon color="primary" /> Paiement
            </Typography>
            <Alert severity="info" sx={{ mb: 2 }}>
              Paiement <strong>simulé</strong> pour ce prototype : aucune carte n'est demandée et aucun débit réel n'est
              effectué.
            </Alert>
            <FormControlLabel
              control={<Checkbox checked={accepted} onChange={(e) => setAccepted(e.target.checked)} />}
              label={`J'accepte de payer ${formatPrice(acceptedPrice, selectedOffer.currency)} et les conditions de vente.`}
            />

            {checkStatus === "ok" && error && (
              <Alert severity="error" sx={{ mt: 2 }}>
                {error}
              </Alert>
            )}

            <Box sx={{ display: "flex", justifyContent: "space-between", mt: 2, gap: 2 }}>
              <Button startIcon={<ArrowBackIcon />} onClick={() => navigate("/booking/travelers")}>
                Retour
              </Button>
              <Button
                variant="contained"
                size="large"
                color="secondary"
                disabled={checkStatus !== "ok" || !accepted || paying || Boolean(priceChange)}
                onClick={handlePay}
                startIcon={paying ? <CircularProgress size={18} color="inherit" /> : undefined}
              >
                {paying ? "Paiement en cours…" : `Payer ${formatPrice(acceptedPrice, selectedOffer.currency)}`}
              </Button>
            </Box>
          </Paper>
        </Grid>

        <Grid item xs={12} md={4}>
          <BookingSummary offer={selectedOffer} price={acceptedPrice} />
        </Grid>
      </Grid>

      {priceChange && (
        <PriceChangeDialog
          open
          previousPrice={priceChange.previousPrice}
          currentPrice={priceChange.currentPrice}
          currency={selectedOffer.currency}
          onAccept={handleAcceptNewPrice}
          onChooseAnother={() => navigate("/results")}
        />
      )}
    </Container>
  );
};

export default PaymentPage;
