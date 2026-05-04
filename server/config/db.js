const mongoose = require("mongoose");

let memoryServer = null;

const connectDB = async () => {
  try {
    let uri = process.env.MONGO_URI;

    if (!uri || uri.startsWith("mongodb://127.0.0.1") || uri.startsWith("mongodb://localhost")) {
      const { MongoMemoryServer } = require("mongodb-memory-server");
      memoryServer = await MongoMemoryServer.create({
        instance: { dbName: "vitalplasma_plus" }
      });
      uri = memoryServer.getUri();
      console.log("Started in-memory MongoDB at", uri);
    }

    await mongoose.connect(uri);
    console.log("MongoDB connected");
  } catch (error) {
    console.error("MongoDB connection failed:", error.message);
    process.exit(1);
  }
};

module.exports = connectDB;
