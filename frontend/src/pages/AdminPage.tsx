import { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Container,
  Grid,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  MenuItem,
  Paper,
  Snackbar,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import AccountBalanceWalletIcon from "@mui/icons-material/AccountBalanceWallet";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import ErrorIcon from "@mui/icons-material/Error";
import InfoIcon from "@mui/icons-material/Info";
import PaymentsIcon from "@mui/icons-material/Payments";
import PendingActionsIcon from "@mui/icons-material/PendingActions";
import RefreshIcon from "@mui/icons-material/Refresh";
import ScienceIcon from "@mui/icons-material/Science";
import WarningIcon from "@mui/icons-material/Warning";
import { useSearchParams } from "react-router-dom";
import StatCard from "../components/StatCard";
import StatusChip from "../components/StatusChip";
import { BASE_URL } from "../constants/baseUrl";
import { DashboardStats, Operation, Reservation } from "../types/Reservation";
import { formatDateTime, formatPrice } from "../utils/format";

const REFRESH_INTERVAL_MS = 5000;

// Colonne masquée sur petit écran pour que le tableau tienne sur mobile
const HIDE_ON_MOBILE = { display: { xs: "none", md: "table-cell" } };

const LEVEL_ICONS = {
  info: <InfoIcon color="info" />,
  success: <CheckCircleIcon color="success" />,
  warning: <WarningIcon color="warning" />,
  error: <ErrorIcon color="error" />,
};

const SCENARIOS = [
  { value: "success", label: "Paiement confirmé" },
  { value: "failure", label: "Paiement échoué" },
  { value: "wrong_amount", label: "Montant incorrect (-50 €)" },
  { value: "unknown_reservation", label: "Réservation inexistante" },
  { value: "abandoned", label: "Client parti sans payer" },
];

const AdminPage = () => {
  const [urlParams] = useSearchParams();

  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [operations, setOperations] = useState<Operation[]>([]);
  const [config, setConfig] = useState({ stripeEnabled: false, simulatorEnabled: false });
  const [error, setError] = useState("");
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);
  const [message, setMessage] = useState("");

  // Simulateur
  const [simReference, setSimReference] = useState("RES-001");
  const [simScenario, setSimScenario] = useState("success");
  const [lastSimulation, setLastSimulation] = useState<{ scenario: string; reference: string; eventId: string } | null>(null);

  const loadData = async () => {
    try {
      const [resReservations, resStats, resOperations, resConfig] = await Promise.all([
        fetch(`${BASE_URL}/reservations`),
        fetch(`${BASE_URL}/reservations/stats`),
        fetch(`${BASE_URL}/reservations/operations`),
        fetch(`${BASE_URL}/reservations/config`),
      ]);
      if (!resReservations.ok || !resStats.ok || !resOperations.ok || !resConfig.ok) throw new Error();

      setConfig(await resConfig.json());
      setReservations(await resReservations.json());
      setStats(await resStats.json());
      setOperations(await resOperations.json());
      setLastUpdate(new Date());
      setError("");
    } catch {
      setError("Impossible de joindre le serveur. Les données affichées ne sont peut-être pas à jour.");
    }
  };

  // Chargement + actualisation automatique toutes les 5 secondes
  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, REFRESH_INTERVAL_MS);
    return () => clearInterval(interval);
  }, []);

  const handleStripePayment = async (reference: string) => {
    const response = await fetch(`${BASE_URL}/reservations/${reference}/checkout`, { method: "POST" });
    const data = await response.json();
    if (!response.ok) {
      setMessage(data.message);
      return;
    }
    // Ouvre la page de paiement Stripe (mode test) dans un nouvel onglet
    window.open(data.url, "_blank");
    loadData();
  };

  const simulate = async (eventId?: string) => {
    const scenario = eventId ? lastSimulation!.scenario : simScenario;
    const reference = eventId ? lastSimulation!.reference : simReference;

    const response = await fetch(`${BASE_URL}/webhooks/simulate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ scenario, reference, eventId }),
    });
    const data = await response.json();
    if (!response.ok) {
      setMessage(data.message || "La simulation a échoué.");
      return;
    }
    setLastSimulation({ scenario, reference, eventId: data.eventId });
    setMessage(`Notification ${data.eventId} traitée : ${data.result}`);
    loadData();
  };

  const paymentReturn = urlParams.get("payment");

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" alignItems={{ sm: "center" }} sx={{ mb: 3 }}>
        <Box>
          <Typography variant="h4" fontWeight={800}>
            Tableau de bord des réservations
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Actualisation automatique toutes les 5 s
            {lastUpdate && ` · dernière mise à jour ${lastUpdate.toLocaleTimeString("fr-FR")}`}
          </Typography>
        </Box>
        <Button startIcon={<RefreshIcon />} onClick={loadData} sx={{ alignSelf: { xs: "flex-start", sm: "center" } }}>
          Actualiser
        </Button>
      </Stack>

      {paymentReturn === "success" && (
        <Alert severity="info" sx={{ mb: 2 }}>
          Retour de Stripe pour {urlParams.get("ref")}. Le statut sera mis à jour dès que Stripe aura confirmé le paiement
          (webhook), même si le client a fermé son navigateur.
        </Alert>
      )}
      {paymentReturn === "cancel" && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          Paiement annulé par le client pour {urlParams.get("ref")}. La réservation reste en attente.
        </Alert>
      )}
      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {/* Indicateurs */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12} md={4}>
          <StatCard
            label="Montant total des réservations"
            value={stats ? formatPrice(stats.totalAmount) : "…"}
            icon={<AccountBalanceWalletIcon />}
            color="primary.main"
            caption={`${reservations.length} réservations`}
          />
        </Grid>
        <Grid item xs={12} md={4}>
          <StatCard
            label="Montant encaissé"
            value={stats ? formatPrice(stats.collectedAmount) : "…"}
            icon={<PaymentsIcon />}
            color="success.main"
            caption={stats ? `${stats.countByStatus.paid} payée(s)` : ""}
          />
        </Grid>
        <Grid item xs={12} md={4}>
          <StatCard
            label="Reste à encaisser"
            value={stats ? formatPrice(stats.remainingAmount) : "…"}
            icon={<PendingActionsIcon />}
            color="warning.main"
            caption={
              stats
                ? `${stats.countByStatus.pending} en attente · ${stats.countByStatus.failed} échec(s) · ${stats.countByStatus.amount_mismatch} à vérifier`
                : ""
            }
          />
        </Grid>
      </Grid>

      {lastUpdate && !config.stripeEnabled && (
        <Alert severity="info" sx={{ mb: 2 }}>
          Stripe n'est pas configuré : les liens de paiement sont désactivés. Utilisez le simulateur de webhooks, ou
          ajoutez vos clés de test Stripe dans le <code>.env</code> du backend (voir README).
        </Alert>
      )}

      {/* Tableau des réservations */}
      <Paper variant="outlined" sx={{ borderRadius: 3, mb: 3 }}>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Référence</TableCell>
                <TableCell>Client</TableCell>
                <TableCell align="right">Montant</TableCell>
                <TableCell align="right">Encaissé</TableCell>
                <TableCell>Statut</TableCell>
                <TableCell sx={HIDE_ON_MOBILE}>Mise à jour</TableCell>
                <TableCell align="right">Action</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {reservations.map((r) => (
                <TableRow key={r._id} hover>
                  <TableCell sx={{ fontWeight: 700 }}>{r.reference}</TableCell>
                  <TableCell sx={{ whiteSpace: "nowrap" }}>{r.clientName}</TableCell>
                  <TableCell align="right">{formatPrice(r.amount)}</TableCell>
                  <TableCell align="right" sx={{ color: r.amountPaid !== r.amount && r.amountPaid > 0 ? "warning.dark" : undefined }}>
                    {formatPrice(r.amountPaid)}
                  </TableCell>
                  <TableCell>
                    <StatusChip status={r.status} />
                  </TableCell>
                  <TableCell sx={{ ...HIDE_ON_MOBILE, whiteSpace: "nowrap" }}>{formatDateTime(r.updatedAt)}</TableCell>
                  <TableCell align="right">
                    {(r.status === "pending" || r.status === "failed") && (
                      <Button
                        size="small"
                        variant="outlined"
                        disabled={!config.stripeEnabled}
                        onClick={() => handleStripePayment(r.reference)}
                        sx={{ whiteSpace: "nowrap" }}
                      >
                        Payer via Stripe
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      <Grid container spacing={3}>
        {/* Simulateur de notifications */}
        {config.simulatorEnabled && (
          <Grid item xs={12} md={5}>
            <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 3 }}>
              <Typography fontWeight={700} sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                <ScienceIcon color="secondary" /> Simulateur de webhooks Stripe
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Envoie une fausse notification au même code que les vrais webhooks Stripe (démo sans compte Stripe).
              </Typography>
              <Stack spacing={2}>
                <TextField select size="small" label="Réservation" value={simReference} onChange={(e) => setSimReference(e.target.value)}>
                  {reservations.map((r) => (
                    <MenuItem key={r.reference} value={r.reference}>
                      {r.reference} – {r.clientName}
                    </MenuItem>
                  ))}
                </TextField>
                <TextField select size="small" label="Scénario" value={simScenario} onChange={(e) => setSimScenario(e.target.value)}>
                  {SCENARIOS.map((s) => (
                    <MenuItem key={s.value} value={s.value}>
                      {s.label}
                    </MenuItem>
                  ))}
                </TextField>
                <Button variant="contained" onClick={() => simulate()}>
                  Envoyer la notification
                </Button>
                <Button variant="outlined" disabled={!lastSimulation} onClick={() => simulate(lastSimulation!.eventId)}>
                  Renvoyer la même notification (doublon)
                </Button>
              </Stack>
            </Paper>
          </Grid>
        )}

        {/* Historique */}
        <Grid item xs={12} md={config.simulatorEnabled ? 7 : 12}>
          <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 3 }}>
            <Typography fontWeight={700}>Historique des opérations</Typography>
            <List dense sx={{ maxHeight: 420, overflow: "auto" }}>
              {operations.length === 0 && (
                <Typography variant="body2" color="text.secondary" sx={{ py: 2 }}>
                  Aucune opération pour le moment.
                </Typography>
              )}
              {operations.map((op) => (
                <ListItem key={op._id} alignItems="flex-start" divider>
                  <ListItemIcon sx={{ minWidth: 36, mt: 0.5 }}>{LEVEL_ICONS[op.level]}</ListItemIcon>
                  <ListItemText
                    primary={
                      <>
                        {op.reservationReference && <strong>{op.reservationReference} · </strong>}
                        {op.message}
                      </>
                    }
                    secondary={`${formatDateTime(op.createdAt)}${op.stripeEventId ? ` · ${op.stripeEventId}` : ""}`}
                  />
                </ListItem>
              ))}
            </List>
          </Paper>
        </Grid>
      </Grid>

      <Snackbar
        open={Boolean(message)}
        autoHideDuration={4000}
        onClose={() => setMessage("")}
        message={message}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      />
    </Container>
  );
};

export default AdminPage;
