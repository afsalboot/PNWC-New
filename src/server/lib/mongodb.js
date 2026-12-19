import mongoose from "mongoose";
import { config } from "dotenv";
import path from "path";

config({ path: path.join(process.cwd(), ".local.env"), quiet: true });

const MONGO_URI = process.env.MONGO_URI;

if (!MONGO_URI) {
  throw new Error("MONGO_URI is not set (.env.local locally, project environment variables on Vercel)");
}

let cached = global.mongoose;

if (!cached) {
  cached = global.mongoose = { conn: null, promise: null };
}

export default async function connectMongoDB() {
  if (cached.conn) {
    return cached.conn;
  }

  if (!cached.promise) {
    cached.promise = mongoose.connect(MONGO_URI, {
      bufferCommands: false,
      // Fail fast (instead of the 30 s default) when the database is unreachable.
      serverSelectionTimeoutMS: 10_000,
    });
  }

  try {
    cached.conn = await cached.promise;
  } catch (error) {
    // Let the next request try again instead of reusing the failed attempt.
    cached.promise = null;
    throw error;
  }
  return cached.conn;
}
