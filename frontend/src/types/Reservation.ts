export type ReservationStatus = "pending" | "paid" | "failed" | "amount_mismatch";

export interface Reservation {
  _id: string;
  reference: string;
  clientName: string;
  amount: number;
  amountPaid: number;
  status: ReservationStatus;
  updatedAt: string;
}

export interface DashboardStats {
  totalAmount: number;
  collectedAmount: number;
  remainingAmount: number;
  countByStatus: Record<ReservationStatus, number>;
}

export interface Operation {
  _id: string;
  reservationReference?: string;
  type: string;
  level: "info" | "success" | "warning" | "error";
  message: string;
  stripeEventId?: string;
  createdAt: string;
}
