import { FormEvent, useState } from "react";
import { Alert, Box, Button, Container, Grid, Paper, TextField, Typography } from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import { Navigate, useNavigate } from "react-router-dom";
import BookingStepper from "../components/BookingStepper";
import BookingSummary from "../components/BookingSummary";
import { useBooking } from "../context/Booking/BookingContext";
import { Passenger } from "../types/Flight";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const today = () => new Date().toISOString().slice(0, 10);
const minBirthDate = () => `${new Date().getFullYear() - 120}-01-01`;

// Date dans le passé et moins de 120 ans (même règle que le serveur)
const isValidBirthDate = (date: string) => Boolean(date) && date < today() && date >= minBirthDate();
const isValidPhone = (phone: string) => phone.replace(/\D/g, "").length >= 8;

const TravelersPage = () => {
  const navigate = useNavigate();
  const { selectedOffer, acceptedPrice, passengers: savedPassengers, contact: savedContact, setTravelers } = useBooking();

  const count = selectedOffer?.passengers || 1;
  // Si le client revient en arrière, on reprend ce qu'il avait déjà saisi
  const [passengers, setPassengers] = useState<Passenger[]>(
    Array.from({ length: count }, (_, i) => savedPassengers[i] || { firstName: "", lastName: "", birthDate: "" })
  );
  const [email, setEmail] = useState(savedContact.email);
  const [phone, setPhone] = useState(savedContact.phone);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false); // pour colorer les champs en erreur après un essai

  if (!selectedOffer || !acceptedPrice) {
    return <Navigate to="/" />;
  }

  const updatePassenger = (index: number, field: keyof Passenger, value: string) => {
    const copy = [...passengers];
    copy[index] = { ...copy[index], [field]: value };
    setPassengers(copy);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitted(true);

    if (passengers.some((p) => !p.firstName.trim() || !p.lastName.trim())) {
      return setError("Merci de remplir le prénom et le nom de chaque voyageur.");
    }
    if (passengers.some((p) => !isValidBirthDate(p.birthDate))) {
      return setError("Une date de naissance n'est pas valide (elle doit être dans le passé).");
    }
    if (!EMAIL_REGEX.test(email)) {
      return setError("L'adresse e-mail n'est pas valide.");
    }
    if (!isValidPhone(phone)) {
      return setError("Le numéro de téléphone n'est pas valide.");
    }

    setTravelers(
      passengers.map((p) => ({ ...p, firstName: p.firstName.trim(), lastName: p.lastName.trim() })),
      { email: email.trim(), phone: phone.trim() }
    );
    navigate("/booking/payment");
  };

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <BookingStepper activeStep={2} />

      <Grid container spacing={3}>
        <Grid item xs={12} md={8}>
          <Box component="form" onSubmit={handleSubmit} noValidate>
            {passengers.map((p, index) => (
              <Paper key={index} variant="outlined" sx={{ p: 2.5, mb: 2, borderRadius: 3 }}>
                <Typography fontWeight={700} gutterBottom>
                  Voyageur {index + 1}
                </Typography>
                <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 2 }}>
                  Tel qu'indiqué sur le passeport ou la carte d'identité
                </Typography>
                <Grid container spacing={2}>
                  <Grid item xs={12} sm={4}>
                    <TextField
                      fullWidth
                      required
                      label="Prénom"
                      value={p.firstName}
                      onChange={(e) => updatePassenger(index, "firstName", e.target.value)}
                      error={submitted && !p.firstName.trim()}
                      autoComplete="given-name"
                    />
                  </Grid>
                  <Grid item xs={12} sm={4}>
                    <TextField
                      fullWidth
                      required
                      label="Nom"
                      value={p.lastName}
                      onChange={(e) => updatePassenger(index, "lastName", e.target.value)}
                      error={submitted && !p.lastName.trim()}
                      autoComplete="family-name"
                    />
                  </Grid>
                  <Grid item xs={12} sm={4}>
                    <TextField
                      fullWidth
                      required
                      type="date"
                      label="Date de naissance"
                      value={p.birthDate}
                      onChange={(e) => updatePassenger(index, "birthDate", e.target.value)}
                      error={submitted && !isValidBirthDate(p.birthDate)}
                      InputLabelProps={{ shrink: true }}
                      inputProps={{ min: minBirthDate(), max: today() }}
                    />
                  </Grid>
                </Grid>
              </Paper>
            ))}

            <Paper variant="outlined" sx={{ p: 2.5, mb: 2, borderRadius: 3 }}>
              <Typography fontWeight={700} gutterBottom>
                Coordonnées
              </Typography>
              <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 2 }}>
                Pour vous contacter au sujet de votre voyage. Aucun compte n'est nécessaire.
              </Typography>
              <Grid container spacing={2}>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    required
                    type="email"
                    label="E-mail"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    error={submitted && !EMAIL_REGEX.test(email)}
                    autoComplete="email"
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    required
                    type="tel"
                    label="Téléphone"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    error={submitted && !isValidPhone(phone)}
                    autoComplete="tel"
                  />
                </Grid>
              </Grid>
            </Paper>

            {error && (
              <Alert severity="warning" sx={{ mb: 2 }}>
                {error}
              </Alert>
            )}

            <Box sx={{ display: "flex", justifyContent: "space-between" }}>
              <Button startIcon={<ArrowBackIcon />} onClick={() => navigate("/results")}>
                Changer de vol
              </Button>
              <Button type="submit" variant="contained" size="large">
                Continuer
              </Button>
            </Box>
          </Box>
        </Grid>

        <Grid item xs={12} md={4}>
          <BookingSummary offer={selectedOffer} price={acceptedPrice} />
        </Grid>
      </Grid>
    </Container>
  );
};

export default TravelersPage;
