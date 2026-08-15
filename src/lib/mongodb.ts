import mongoose from "mongoose";

interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

declare global {
  var mongooseCache: MongooseCache | undefined;
}

const cached: MongooseCache = global.mongooseCache || { conn: null, promise: null };
if (!global.mongooseCache) {
  global.mongooseCache = cached;
}

/**
 * Read the connection string at call time, not at import time.
 *
 * `next build` imports every route module to collect page data, so throwing at
 * module scope turned a missing runtime variable into a hard build failure on
 * any host where the env var is injected at runtime (this is what broke the
 * first Vercel deploy). Failing here instead means the build succeeds and only
 * requests that actually need the database report the misconfiguration.
 */
export async function connectDB() {
  if (cached.conn) return cached.conn;

  const MONGODB_URI = process.env.MONGODB_URI;
  if (!MONGODB_URI) {
    throw new Error(
      "MONGODB_URI is not set. Add it to .env.local locally, or to the project's environment variables on your host."
    );
  }

  if (!cached.promise) {
    cached.promise = mongoose.connect(MONGODB_URI, {
      bufferCommands: false,
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    }).then((m) => m);
  }

  cached.conn = await cached.promise;
  return cached.conn;
}
