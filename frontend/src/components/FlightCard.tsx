import { Box, Button, Card, CardContent, Chip, Divider, Stack, Tooltip, Typography } from "@mui/material";
import FlightIcon from "@mui/icons-material/Flight";
import { FlightOffer, FlightSlice } from "../types/Flight";
import { dayOffset, formatDate, formatDuration, formatPrice, formatTime } from "../utils/format";

const SliceRow = ({ slice, label }: { slice: FlightSlice; label: string }) => {
  const offset = dayOffset(slice.departureAt, slice.arrivalAt);
  const stopCities = slice.segments.slice(0, -1).map((s) => s.destination).join(", ");

  return (
    <Box>
      <Typography variant="caption" color="text.secondary">
        {label} · {formatDate(slice.departureAt)} · {slice.segments.map((s) => s.flightNumber).join(" + ")}
      </Typography>
      <Stack direction="row" alignItems="center" spacing={2} sx={{ mt: 0.5 }}>
        <Box textAlign="center">
          <Typography variant="h6" lineHeight={1.1}>
            {formatTime(slice.departureAt)}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {slice.origin}
          </Typography>
        </Box>

        <Box flexGrow={1} textAlign="center" minWidth={90}>
          <Typography variant="caption" color="text.secondary">
            {formatDuration(slice.durationMinutes)}
          </Typography>
          <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
            <Divider sx={{ flexGrow: 1 }} />
            <FlightIcon sx={{ transform: "rotate(90deg)", fontSize: 18, color: "primary.main" }} />
            <Divider sx={{ flexGrow: 1 }} />
          </Box>
          {slice.stops === 0 ? (
            <Typography variant="caption" color="success.main">
              Direct
            </Typography>
          ) : (
            <Tooltip title={`Escale : ${stopCities}`}>
              <Typography variant="caption" color="warning.dark">
                {slice.stops} escale{slice.stops > 1 ? "s" : ""} ({stopCities})
              </Typography>
            </Tooltip>
          )}
        </Box>

        <Box textAlign="center">
          <Typography variant="h6" lineHeight={1.1}>
            {formatTime(slice.arrivalAt)}
            {offset > 0 && (
              <Typography component="sup" variant="caption" color="error.main">
                +{offset}
              </Typography>
            )}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {slice.destination}
          </Typography>
        </Box>
      </Stack>
    </Box>
  );
};

interface Props {
  offer: FlightOffer;
  isCheapest?: boolean;
  onSelect?: (offer: FlightOffer) => void;
}

const FlightCard = ({ offer, isCheapest, onSelect }: Props) => (
  <Card variant="outlined" sx={{ borderRadius: 3, "&:hover": onSelect ? { boxShadow: 4, borderColor: "primary.light" } : {} }}>
    <CardContent sx={{ display: "flex", flexDirection: { xs: "column", md: "row" }, gap: 3 }}>
      <Box flexGrow={1}>
        <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.5 }} flexWrap="wrap" useFlexGap>
          <Typography fontWeight={700}>{offer.airline}</Typography>
          {isCheapest && <Chip size="small" color="success" label="Meilleur prix" />}
          <Chip size="small" variant="outlined" label={`via ${offer.provider}`} />
        </Stack>
        <Stack spacing={2}>
          {offer.slices.map((slice, i) => (
            <SliceRow key={i} slice={slice} label={i === 0 ? "Aller" : "Retour"} />
          ))}
        </Stack>
      </Box>

      <Divider orientation="vertical" flexItem sx={{ display: { xs: "none", md: "block" } }} />

      <Box
        sx={{
          display: "flex",
          flexDirection: { xs: "row", md: "column" },
          alignItems: { xs: "center", md: "flex-end" },
          justifyContent: "space-between",
          minWidth: 160,
        }}
      >
        <Box textAlign={{ xs: "left", md: "right" }}>
          <Typography variant="h5" fontWeight={700} color="primary.main">
            {formatPrice(offer.price, offer.currency)}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            total pour {offer.passengers} voyageur{offer.passengers > 1 ? "s" : ""}, taxes incluses
          </Typography>
        </Box>
        {onSelect && (
          <Button variant="contained" onClick={() => onSelect(offer)} sx={{ mt: { md: 2 } }}>
            Choisir
          </Button>
        )}
      </Box>
    </CardContent>
  </Card>
);

export default FlightCard;
