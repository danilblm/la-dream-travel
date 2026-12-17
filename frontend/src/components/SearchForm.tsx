import { FormEvent, useState } from "react";
import {
  Alert,
  Autocomplete,
  Box,
  Button,
  Grid,
  MenuItem,
  Paper,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import SwapHorizIcon from "@mui/icons-material/SwapHoriz";
import { AIRPORTS } from "../constants/airports";
import { SearchParams } from "../types/Flight";

interface Props {
  initialValues?: SearchParams | null;
  onSearch: (params: SearchParams) => void;
}

const today = () => new Date().toISOString().slice(0, 10);

// Transforme un texte libre en code IATA :
// "Marseille (MRS)" -> "MRS", "marseille" -> "MRS", "mrs" -> "MRS", "xyz" -> "XYZ"
const resolveAirportCode = (text: string) => {
  const clean = text.trim();
  const codeInParentheses = clean.match(/\(([A-Za-z]{3})\)\s*$/);
  if (codeInParentheses) return codeInParentheses[1].toUpperCase();

  const lower = clean.toLowerCase();
  const airport = AIRPORTS.find((a) => a.code.toLowerCase() === lower || a.city.toLowerCase() === lower);
  if (airport) return airport.code;

  return clean.toUpperCase(); // code hors liste (la validation vérifie qu'il fait 3 lettres)
};

// Champ aéroport : on peut choisir dans la liste ou taper un code IATA.
// autoHighlight + autoSelect : en quittant le champ, la 1re suggestion est choisie
// (taper "nice" ou "nce" puis Tab sélectionne Nice).
const AirportField = ({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) => (
  <Autocomplete
    freeSolo
    autoHighlight
    autoSelect
    options={AIRPORTS}
    value={AIRPORTS.find((a) => a.code === value) || value}
    getOptionLabel={(option) => (typeof option === "string" ? option : `${option.city} (${option.code})`)}
    renderOption={(props, option) => (
      <li {...props} key={option.code}>
        <strong style={{ width: 48 }}>{option.code}</strong> {option.city} – {option.name}
      </li>
    )}
    // En quittant le champ, MUI peut renvoyer le texte affiché ("Marseille (MRS)") au lieu de l'option :
    // on le reconvertit toujours en code IATA
    onChange={(_, option) => onChange(typeof option === "string" ? resolveAirportCode(option) : option?.code || "")}
    renderInput={(params) => <TextField {...params} label={label} required />}
  />
);

const SearchForm = ({ initialValues, onSearch }: Props) => {
  const [tripType, setTripType] = useState<"oneway" | "roundtrip">(initialValues?.returnDate ? "roundtrip" : "oneway");
  const [origin, setOrigin] = useState(initialValues?.origin || "CDG");
  const [destination, setDestination] = useState(initialValues?.destination || "");
  const [departureDate, setDepartureDate] = useState(initialValues?.departureDate || "");
  const [returnDate, setReturnDate] = useState(initialValues?.returnDate || "");
  const [passengers, setPassengers] = useState(initialValues?.passengers || 1);
  const [error, setError] = useState("");

  const swap = () => {
    setOrigin(destination);
    setDestination(origin);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError("");

    if (!/^[A-Z]{3}$/.test(origin) || !/^[A-Z]{3}$/.test(destination)) {
      return setError("Choisissez un aéroport dans la liste, ou tapez un code IATA de 3 lettres (ex : CDG).");
    }
    if (origin === destination) {
      return setError("Le départ et la destination doivent être différents.");
    }
    if (!departureDate) {
      return setError("Choisissez une date de départ.");
    }
    if (tripType === "roundtrip" && (!returnDate || returnDate < departureDate)) {
      return setError("La date de retour doit être après la date de départ.");
    }

    onSearch({
      origin,
      destination,
      departureDate,
      returnDate: tripType === "roundtrip" ? returnDate : undefined,
      passengers,
    });
  };

  return (
    <Paper component="form" onSubmit={handleSubmit} elevation={6} sx={{ p: { xs: 2, md: 3 }, borderRadius: 3 }}>
      <ToggleButtonGroup
        exclusive
        size="small"
        color="primary"
        value={tripType}
        onChange={(_, value) => value && setTripType(value)}
        sx={{ mb: 2 }}
      >
        <ToggleButton value="oneway">Aller simple</ToggleButton>
        <ToggleButton value="roundtrip">Aller-retour</ToggleButton>
      </ToggleButtonGroup>

      <Grid container spacing={2} alignItems="center">
        <Grid item xs={12} md={3}>
          <AirportField label="Départ" value={origin} onChange={setOrigin} />
        </Grid>
        <Grid item xs={12} md="auto" sx={{ textAlign: "center" }}>
          <Button onClick={swap} aria-label="Inverser départ et destination" sx={{ minWidth: 40 }}>
            <SwapHorizIcon />
          </Button>
        </Grid>
        <Grid item xs={12} md={3}>
          <AirportField label="Destination" value={destination} onChange={setDestination} />
        </Grid>
        <Grid item xs={6} md={tripType === "roundtrip" ? 2 : 3}>
          <TextField
            fullWidth
            required
            type="date"
            label="Aller"
            value={departureDate}
            onChange={(e) => setDepartureDate(e.target.value)}
            InputLabelProps={{ shrink: true }}
            inputProps={{ min: today() }}
          />
        </Grid>
        {tripType === "roundtrip" && (
          <Grid item xs={6} md={2}>
            <TextField
              fullWidth
              required
              type="date"
              label="Retour"
              value={returnDate}
              onChange={(e) => setReturnDate(e.target.value)}
              InputLabelProps={{ shrink: true }}
              inputProps={{ min: departureDate || today() }}
            />
          </Grid>
        )}
        <Grid item xs={6} md={tripType === "roundtrip" ? 1 : 2}>
          <TextField
            select
            fullWidth
            label="Voyageurs"
            value={passengers}
            onChange={(e) => setPassengers(Number(e.target.value))}
          >
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
              <MenuItem key={n} value={n}>
                {n}
              </MenuItem>
            ))}
          </TextField>
        </Grid>
      </Grid>

      {error && (
        <Alert severity="warning" sx={{ mt: 2 }}>
          {error}
        </Alert>
      )}

      <Box sx={{ mt: 2, display: "flex", justifyContent: "flex-end" }}>
        <Button type="submit" variant="contained" size="large" color="secondary" startIcon={<SearchIcon />}>
          Rechercher
        </Button>
      </Box>
    </Paper>
  );
};

export default SearchForm;
