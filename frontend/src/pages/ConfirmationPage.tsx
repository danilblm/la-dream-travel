import { useEffect, useState } from "react";
import { Alert, Box, Button, CircularProgress, Container, Divider, Paper, Stack, Typography } from "@mui/material";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import { Link, useParams } from "react-router-dom";
import BookingStepper from "../components/BookingStepper";
import { BASE_URL } from "../constants/baseUrl";
import { getCityName } from "../constants/airports";
import { useBooking } from "../context/Booking/BookingContext";
import { FlightBooking } from "../types/Flight";
import { formatDate, formatPrice, formatTime } from "../utils/format";

const ConfirmationPage = () => {
  const { reference } = useParams();
  const { resetBooking } = useBooking();
  const [booking, setBooking] = useState<FlightBooking | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    // La réservation est terminée : on vide le parcours en cours
    resetBooking();

    fetch(`${BASE_URL}/flights/bookings/${reference}`)
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.message);
        setBooking(data);
      })
      .catch((err) => setError(err.message || "Impossible de charger la réservation."));
  }, [reference]);

  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <BookingStepper activeStep={4} />

      {!booking && !error && (
        <Box textAlign="center" py={6}>
          <CircularProgress />
        </Box>
      )}
      {error && <Alert severity="error">{error}</Alert>}

      {booking && (
        <Paper variant="outlined" sx={{ p: { xs: 3, md: 4 }, borderRadius: 3, textAlign: "center" }}>
          <CheckCircleIcon color="success" sx={{ fontSize: 64 }} />
          <Typography variant="h5" fontWeight={700} gutterBottom>
            Votre réservation est confirmée !
          </Typography>
          <Typography color="text.secondary">
            Conservez votre référence. Contact associé : <strong>{booking.email}</strong>.
          </Typography>

          <Box sx={{ my: 3, py: 2, bgcolor: "grey.100", borderRadius: 2 }}>
            <Typography variant="caption" color="text.secondary">
              Référence de réservation
            </Typography>
            <Typography variant="h4" fontWeight={800} letterSpacing={2} color="primary.main">
              {booking.reference}
            </Typography>
          </Box>

          <Stack spacing={1} textAlign="left">
            <Typography>
              <strong>{getCityName(booking.origin)} → {getCityName(booking.destination)}</strong> avec {booking.airline}
            </Typography>
            <Typography variant="body2">
              Départ le {formatDate(booking.departureAt)} à {formatTime(booking.departureAt)}
              {booking.returnAt && ` · Retour le ${formatDate(booking.returnAt)} à ${formatTime(booking.returnAt)}`}
            </Typography>
            <Typography variant="body2">
              Voyageurs : {booking.passengers.map((p) => `${p.firstName} ${p.lastName.toUpperCase()}`).join(", ")}
            </Typography>
            <Divider sx={{ my: 1 }} />
            <Stack direction="row" justifyContent="space-between">
              <Typography>Montant payé (simulé)</Typography>
              <Typography fontWeight={700}>{formatPrice(booking.price, booking.currency)}</Typography>
            </Stack>
          </Stack>

          <Button component={Link} to="/" variant="contained" sx={{ mt: 4 }}>
            Nouvelle recherche
          </Button>
        </Paper>
      )}
    </Container>
  );
};

export default ConfirmationPage;
