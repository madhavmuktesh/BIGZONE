import mongoose from "mongoose";

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI, {
      maxPoolSize: Number(process.env.MONGO_MAX_POOL_SIZE) || 20,
      serverSelectionTimeoutMS: 10000,
      autoIndex: process.env.MONGO_AUTO_INDEX !== "false",
    });
    console.log(`MongoDB connected: ${conn.connection.host}`);
  } catch (error) {
    console.error("MongoDB connection failed:", error.message);
    process.exit(1);
  }

  mongoose.connection.on("error", (error) => console.error("MongoDB error:", error.message));
  mongoose.connection.on("disconnected", () => console.warn("MongoDB disconnected"));
};

export default connectDB;
