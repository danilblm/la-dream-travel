import { operationModel } from "../src/models/operationModel";
import { reservationModel } from "../src/models/reservationModel";
import { buildSimulatedEvent, handleStripeEvent } from "../src/services/paymentService";
import { getDashboardStats, seedInitialReservations } from "../src/services/reservationService";
import { clearTestDatabase, connectTestDatabase, disconnectTestDatabase } from "./setup";

beforeAll(connectTestDatabase);
beforeEach(async () => {
  await clearTestDatabase();
  await seedInitialReservations();
});
afterAll(disconnectTestDatabase);

const getReservation = (reference: string) => reservationModel.findOne({ reference });

describe("Webhooks de paiement", () => {
  it("paiement confirmé -> la réservation passe à 'paid'", async () => {
    const event = await buildSimulatedEvent("success", "RES-001");
    const response = await handleStripeEvent(event);

    expect(response.result).toBe("paid");
    const reservation = await getReservation("RES-001");
    expect(reservation?.status).toBe("paid");
    expect(reservation?.amountPaid).toBe(45000);
  });

  it("paiement échoué -> la réservation passe à 'failed'", async () => {
    await handleStripeEvent(await buildSimulatedEvent("failure", "RES-002"));
    expect((await getReservation("RES-002"))?.status).toBe("failed");
  });

  it("notification reçue 2 fois -> traitée une seule fois", async () => {
    const event = await buildSimulatedEvent("success", "RES-001", "evt_test_123");

    const first = await handleStripeEvent(event);
    const second = await handleStripeEvent(event);

    expect(first.result).toBe("paid");
    expect(second.result).toBe("duplicate");
    expect((await getReservation("RES-001"))?.amountPaid).toBe(45000);
    expect(await operationModel.countDocuments({ type: "payment_succeeded" })).toBe(1);
  });

  it("montant payé différent -> statut 'amount_mismatch'", async () => {
    await handleStripeEvent(await buildSimulatedEvent("wrong_amount", "RES-003"));

    const reservation = await getReservation("RES-003");
    expect(reservation?.status).toBe("amount_mismatch");
    expect(reservation?.amountPaid).toBe(27000);
  });

  it("réservation inexistante -> rien n'est modifié, une erreur est journalisée", async () => {
    const response = await handleStripeEvent(await buildSimulatedEvent("unknown_reservation", "RES-001"));

    expect(response.result).toBe("unknown_reservation");
    expect(await reservationModel.countDocuments({ status: "pending" })).toBe(3);
    expect(await operationModel.countDocuments({ type: "unknown_reservation", level: "error" })).toBe(1);
  });

  it("client parti sans payer (session expirée) -> reste 'pending'", async () => {
    await handleStripeEvent(await buildSimulatedEvent("abandoned", "RES-002"));
    expect((await getReservation("RES-002"))?.status).toBe("pending");
  });

  it("un échec reçu APRÈS un paiement réussi ne change pas le statut", async () => {
    await handleStripeEvent(await buildSimulatedEvent("success", "RES-001"));
    await handleStripeEvent(await buildSimulatedEvent("failure", "RES-001", "evt_late_failure"));
    expect((await getReservation("RES-001"))?.status).toBe("paid");
  });
});

describe("Tableau de bord", () => {
  it("calcule le total, l'encaissé et le reste à encaisser", async () => {
    await handleStripeEvent(await buildSimulatedEvent("success", "RES-001"));

    const stats = await getDashboardStats();
    expect(stats.totalAmount).toBe(155000); // 450 + 780 + 320
    expect(stats.collectedAmount).toBe(45000);
    expect(stats.remainingAmount).toBe(110000);
  });
});
