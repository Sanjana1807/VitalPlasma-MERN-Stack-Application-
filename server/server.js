const path = require("path");
const fs = require("fs");
const express = require("express");
const http = require("http");
const cors = require("cors");
const helmet = require("helmet");
const cookieParser = require("cookie-parser");
const dotenv = require("dotenv");
const mongoose = require("mongoose");
const { Server } = require("socket.io");
const rateLimit = require("express-rate-limit");
const connectDB = require("./config/db");
const errorMiddleware = require("./middleware/errorMiddleware");
const Donor = require("./models/Donor");
const Hospital = require("./models/Hospital");
const DonationHistory = require("./models/DonationHistory");

dotenv.config();
const User = require("./models/User");

mongoose.connection.on("error", (error) => {
  console.error("MongoDB connection error:", error.message);
});

const bootstrapDatabase = async () => {
  await connectDB();
  try {
    const userCount = await User.countDocuments();
    if (userCount === 0) {
      console.log("Empty database detected - seeding initial data...");
      const { createSeedData, DEFAULT_PASSWORD } = require("./seed");
      const counts = await createSeedData();
      console.log("Seed complete:", counts);
      console.log(`Primary admin login: admin@vitalplasma.com / ${DEFAULT_PASSWORD}`);
    } else {
      console.log(`Database already populated (${userCount} users) - skipping seed.`);
    }
  } catch (error) {
    console.error("Auto-seed failed:", error.message);
  }
};

bootstrapDatabase();

const app = express();
app.set("trust proxy", 1);
const server = http.createServer(app);
const corsOrigin = process.env.CLIENT_URL && process.env.CLIENT_URL !== "*" ? process.env.CLIENT_URL : true;
const io = new Server(server, {
  cors: {
    origin: corsOrigin,
    credentials: true
  }
});

app.use((req, res, next) => {
  req.io = io;
  next();
});

app.use(cors({ origin: corsOrigin, credentials: true }));
app.use(helmet());
app.use(cookieParser());
app.use(express.json());
app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 150,
    standardHeaders: true,
    skip: (req) => req.path.startsWith("/api/auth/")
  })
);

app.get("/api/health", (req, res) => res.json({ status: "ok" }));
app.get("/api/public/stats", async (req, res) => {
  const [totalDonors, totalHospitals, livesSaved] = await Promise.all([
    Donor.countDocuments(),
    Hospital.countDocuments(),
    DonationHistory.countDocuments()
  ]);
  res.json({ totalDonors, totalHospitals, livesSaved });
});
const authRoutes = require("./routes/authRoutes");
const donorRoutes = require("./routes/donorRoutes");
const hospitalRoutes = require("./routes/hospitalRoutes");
const requestRoutes = require("./routes/requestRoutes");
const adminRoutes = require("./routes/adminRoutes");
const notificationRoutes = require("./routes/notificationRoutes");

app.use("/api/auth", authRoutes);
app.use("/api/donors", donorRoutes);
app.use("/api/hospitals", hospitalRoutes);
app.use("/api/requests", requestRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/notifications", notificationRoutes);

const clientDistPath = path.resolve(__dirname, "..", "client", "dist");
if (fs.existsSync(clientDistPath)) {
  app.use(express.static(clientDistPath));
  app.get(/^\/(?!api|socket\.io).*/, (req, res) => {
    res.sendFile(path.join(clientDistPath, "index.html"));
  });
}

app.use(errorMiddleware);

io.on("connection", (socket) => {
  socket.on("join", (userId) => socket.join(`user:${userId}`));
  socket.on("disconnect", () => {});
});

const PORT = process.env.PORT || 5000;
const runningServer = server.listen(PORT, () => console.log(`Server running on ${PORT}`));

process.on("unhandledRejection", (error) => {
  console.error("Unhandled rejection:", error.message);
  runningServer.close(() => process.exit(1));
});

process.on("SIGTERM", () => {
  runningServer.close(async () => {
    await mongoose.connection.close();
    process.exit(0);
  });
});
