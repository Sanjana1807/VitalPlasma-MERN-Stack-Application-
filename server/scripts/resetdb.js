require("dotenv").config();
const mongoose = require("mongoose");

const User = require("../models/User");
const Donor = require("../models/Donor");
const Hospital = require("../models/Hospital");
const Request = require("../models/Request");
const Notification = require("../models/Notification");
const ActivityLog = require("../models/ActivityLog");
const DonationHistory = require("../models/DonationHistory");

const run = async () => {
  await mongoose.connect(process.env.MONGO_URI);
  const models = [
    { name: "User", model: User },
    { name: "Donor", model: Donor },
    { name: "Hospital", model: Hospital },
    { name: "Request", model: Request },
    { name: "Notification", model: Notification },
    { name: "ActivityLog", model: ActivityLog },
    { name: "DonationHistory", model: DonationHistory }
  ];

  for (const item of models) {
    await item.model.deleteMany({});
    console.log(`Cleared ${item.name}`);
  }
  await mongoose.disconnect();
};

run().catch(console.error);
