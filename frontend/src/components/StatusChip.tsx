import { Chip } from "@mui/material";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import ErrorIcon from "@mui/icons-material/Error";
import HourglassEmptyIcon from "@mui/icons-material/HourglassEmpty";
import WarningIcon from "@mui/icons-material/Warning";
import { ReservationStatus } from "../types/Reservation";

// Badge coloré + icône pour comprendre le statut d'un coup d'œil
const STATUS_CONFIG = {
  pending: { label: "En attente", color: "default", icon: <HourglassEmptyIcon /> },
  paid: { label: "Payée", color: "success", icon: <CheckCircleIcon /> },
  failed: { label: "Paiement échoué", color: "error", icon: <ErrorIcon /> },
  amount_mismatch: { label: "Montant incorrect", color: "warning", icon: <WarningIcon /> },
} as const;

const StatusChip = ({ status }: { status: ReservationStatus }) => {
  const config = STATUS_CONFIG[status];
  return <Chip size="small" label={config.label} color={config.color} icon={config.icon} />;
};

export default StatusChip;
