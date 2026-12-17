import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Stack, Typography } from "@mui/material";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import { formatPrice } from "../utils/format";

interface Props {
  open: boolean;
  previousPrice: number;
  currentPrice: number;
  currency: string;
  onAccept: () => void;
  onChooseAnother: () => void;
}

// Fenêtre affichée quand le tarif a changé entre la sélection et le paiement
const PriceChangeDialog = ({ open, previousPrice, currentPrice, currency, onAccept, onChooseAnother }: Props) => {
  const difference = currentPrice - previousPrice;

  return (
    <Dialog open={open} maxWidth="xs" fullWidth>
      <DialogTitle sx={{ display: "flex", alignItems: "center", gap: 1 }}>
        <TrendingUpIcon color="warning" /> Le tarif de ce vol a changé
      </DialogTitle>
      <DialogContent>
        <Typography gutterBottom>
          La compagnie a modifié son tarif depuis votre sélection. Les prix des billets d'avion évoluent en temps réel
          selon les places disponibles.
        </Typography>

        <Stack direction="row" justifyContent="space-around" sx={{ my: 2 }}>
          <Box textAlign="center">
            <Typography variant="caption" color="text.secondary">
              Prix sélectionné
            </Typography>
            <Typography variant="h6" sx={{ textDecoration: "line-through" }} color="text.secondary">
              {formatPrice(previousPrice, currency)}
            </Typography>
          </Box>
          <Box textAlign="center">
            <Typography variant="caption" color="text.secondary">
              Nouveau prix
            </Typography>
            <Typography variant="h6" color={difference > 0 ? "error.main" : "success.main"} fontWeight={700}>
              {formatPrice(currentPrice, currency)}
            </Typography>
          </Box>
        </Stack>

        <Alert severity="info">
          Aucun montant n'a été débité. Vos informations sont conservées : vous pouvez accepter le nouveau prix ou
          choisir un autre vol.
        </Alert>
      </DialogContent>
      <DialogActions sx={{ flexDirection: { xs: "column", sm: "row" }, gap: 1, p: 2 }}>
        <Button onClick={onChooseAnother} fullWidth>
          Choisir un autre vol
        </Button>
        <Button variant="contained" onClick={onAccept} fullWidth>
          Accepter {formatPrice(currentPrice, currency)}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default PriceChangeDialog;
