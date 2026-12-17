import { operationModel, OperationLevel } from "../models/operationModel";

interface LogOperation {
  reservationReference?: string;
  type: string;
  level: OperationLevel;
  message: string;
  stripeEventId?: string;
}

// Ajoute une ligne dans l'historique des opérations
export const logOperation = async (operation: LogOperation) => {
  return operationModel.create(operation);
};

export const getOperations = async (limit = 100) => {
  return operationModel.find().sort({ createdAt: -1, _id: -1 }).limit(limit);
};
