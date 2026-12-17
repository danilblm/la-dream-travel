import mongoose from "mongoose";

// Les tests utilisent une base séparée (jamais la base de dev)
const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL || "mongodb://127.0.0.1:27017/la-dream-travel-test";

export const connectTestDatabase = async () => {
  await mongoose.connect(TEST_DATABASE_URL);
  await mongoose.connection.dropDatabase();
  // Crée les index (dont l'index unique anti-doublon sur les événements Stripe)
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
};

export const clearTestDatabase = async () => {
  const collections = await mongoose.connection.db!.collections();
  for (const collection of collections) {
    await collection.deleteMany({});
  }
};

export const disconnectTestDatabase = async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
};
