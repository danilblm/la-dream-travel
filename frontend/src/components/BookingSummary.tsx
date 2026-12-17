import { Box, Divider, Paper, Stack, Typography } from "@mui/material";
import LockIcon from "@mui/icons-material/Lock";
import { FlightOffer } from "../types/Flight";
import { dayOffset, formatDate, formatPrice, formatTime } from "../utils/format";

// Récapitulatif du vol choisi, affiché à côté des formulaires
const BookingSummary = ({ offer, price }: { offer: FlightOffer; price: number }) => (
  <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 3, position: { md: "sticky" }, top: { md: 88 } }}>
    <Typography fontWeight={700} gutterBottom>
      Votre vol
    </Typography>
    <Typography variant="body2" color="text.secondary" gutterBottom>
      {offer.airline}
    </Typography>

    <Stack spacing={1.5} sx={{ my: 2 }}>
      {offer.slices.map((slice, i) => (
        <Box key={i}>
          <Typography variant="caption" color="text.secondary">
            {i === 0 ? "Aller" : "Retour"} · {formatDate(slice.departureAt)}
          </Typography>
          <Typography variant="body2" fontWeight={600}>
            {slice.origin} {formatTime(slice.departureAt)} → {slice.destination} {formatTime(slice.arrivalAt)}
            {dayOffset(slice.departureAt, slice.arrivalAt) > 0 && (
              <Typography component="span" variant="caption" color="error.main">
                {" "}(+{dayOffset(slice.departureAt, slice.arrivalAt)} j)
              </Typography>
            )}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {slice.stops === 0 ? "Direct" : `${slice.stops} escale(s)`}
          </Typography>
        </Box>
      ))}
    </Stack>

    <Divider />
    <Stack direction="row" justifyContent="space-between" alignItems="baseline" sx={{ mt: 2 }}>
      <Typography>
        Total ({offer.passengers} voyageur{offer.passengers > 1 ? "s" : ""})
      </Typography>
      <Typography variant="h6" fontWeight={700} color="primary.main">
        {formatPrice(price, offer.currency)}
      </Typography>
    </Stack>
    <Typography variant="caption" color="text.secondary" sx={{ display: "flex", alignItems: "center", gap: 0.5, mt: 1 }}>
      <LockIcon sx={{ fontSize: 14 }} /> Tarif revérifié avant le paiement
    </Typography>
  </Paper>
);

export default BookingSummary;
