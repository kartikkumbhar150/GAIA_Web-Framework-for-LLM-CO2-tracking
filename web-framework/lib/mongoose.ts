import mongoose from 'mongoose';

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  throw new Error('Please define the MONGODB_URI environment variable inside .env.local');
}

declare global {
  var mongoose: any; // This must be a `var` and not a `let / const`
}

let cached = global.mongoose;

if (!cached) {
  cached = global.mongoose = { conn: null, promise: null };
}

async function connectDB() {
  if (cached.conn) {
    console.log("[MongoDB] Using existing cached connection");
    return cached.conn;
  }

  if (!cached.promise) {
    console.log("[MongoDB] Creating new connection promise to", MONGODB_URI!.split("@")[1] || "MongoDB Atlas");
    const opts = {
      bufferCommands: false,
      dbName: "gaia_db"
    };

    cached.promise = mongoose.connect(MONGODB_URI as string, opts).then((mongoose) => {
      console.log("[MongoDB] ✅ Connected successfully!");
      return mongoose;
    }).catch(err => {
      console.error("[MongoDB] ❌ Connection failed:", err.message);
      cached.promise = null;
      throw err;
    });
  }
  
  try {
    cached.conn = await cached.promise;
  } catch (e) {
    cached.promise = null;
    throw e;
  }

  return cached.conn;
}

export default connectDB;
