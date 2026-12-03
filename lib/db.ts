import mongoose from 'mongoose';
import { after } from 'next/server';
import { cache } from 'react';
import { bindModels, type Database } from './models';

export async function closeDatabase({ connection }: Database) {
  // Mongoose can still be building indexes for models used by this request.
  await Promise.allSettled(Object.values(connection.models).map((model) => model.init()));
  try {
    await connection.destroy();
  } catch {
    console.error('MongoDB connection cleanup failed.');
  }
}

export async function openDatabase(): Promise<Database | null> {
  const uri = process.env.MONGODB_URI;
  if (!uri) return null;

  const connection = mongoose.createConnection();
  try {
    await connection.openUri(uri, { maxPoolSize: 2, serverSelectionTimeoutMS: 4000 });
    return bindModels(connection);
  } catch {
    await connection.destroy();
    console.error('MongoDB connection failed.');
    return null;
  }
}

// React shares this promise within one server render. Route handlers obtain it
// once and pass the database to their helpers. Next closes it after the response.
export const getRequestDatabase = cache(async () => {
  const db = await openDatabase();
  if (db) after(() => closeDatabase(db));
  return db;
});
