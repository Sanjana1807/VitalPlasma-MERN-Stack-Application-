const dotenv = require("dotenv");
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const { faker } = require("@faker-js/faker");
const connectDB = require("./config/db");
const User = require("./models/User");
const Donor = require("./models/Donor");
const Hospital = require("./models/Hospital");
const Request = require("./models/Request");
const Notification = require("./models/Notification");
const DonationHistory = require("./models/DonationHistory");
const ActivityLog = require("./models/ActivityLog");

dotenv.config();
faker.seed(20260426);

const COUNTS = {
  admins: 3,
  donors: 80,
  hospitals: 24,
  requests: 180,
  notifications: 260,
  donationHistory: 170
};

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
const URGENCY_LEVELS = ["normal", "high", "critical"];
const REQUEST_STATUS = ["pending", "accepted", "rejected", "fulfilled"];
const AVAILABILITY_STATUS = ["available", "busy", "not-available"];

const CITIES = [
  { name: "Hyderabad", lat: 17.385, lng: 78.4867 },
  { name: "Chennai", lat: 13.0827, lng: 80.2707 },
  { name: "Bangalore", lat: 12.9716, lng: 77.5946 },
  { name: "Mumbai", lat: 19.076, lng: 72.8777 },
  { name: "Delhi", lat: 28.6139, lng: 77.209 },
  { name: "Pune", lat: 18.5204, lng: 73.8567 },
  { name: "Kolkata", lat: 22.5726, lng: 88.3639 }
];

const FIRST_NAMES = [
  "Ravi", "Priya", "Arjun", "Sneha", "Ananya", "Vikram", "Nikhil", "Sanya", "Rohan", "Aditi",
  "Karthik", "Divya", "Rahul", "Meera", "Harsha", "Neha", "Aditya", "Pooja", "Manish", "Ishita",
  "Aarav", "Krishna", "Siddharth", "Tanvi", "Varun", "Nandini", "Abhishek", "Shreya", "Akhil", "Swathi"
];

const LAST_NAMES = [
  "Kumar", "Sharma", "Reddy", "Gupta", "Iyer", "Verma", "Mehta", "Nair", "Jain", "Singh",
  "Patel", "Chatterjee", "Menon", "Rao", "Bose", "Mishra", "Agarwal", "Yadav", "Saxena", "Kapoor",
  "Bhat", "Desai", "Kulkarni", "Pillai", "Joshi", "Malhotra", "Tiwari", "Bhattacharya", "Tripathi", "Sinha"
];

const HOSPITAL_PREFIXES = [
  "Apollo", "Yashoda", "AIIMS", "Fortis", "KIMS", "Narayana", "Manipal", "Medanta",
  "Aster", "Max", "Sunshine", "Care", "Lotus", "Global", "Sparsh", "Rainbow"
];

const HOSPITAL_SUFFIXES = ["Hospital", "Medical Centre", "Institute", "Speciality Hospital"];
const DEFAULT_PASSWORD = "password123";

const emailSet = new Set();

const cityWithVariance = (city) => ({
  lat: faker.number.float({ min: city.lat - 0.08, max: city.lat + 0.08, fractionDigits: 6 }),
  lng: faker.number.float({ min: city.lng - 0.08, max: city.lng + 0.08, fractionDigits: 6 })
});

const randomDateBetween = (fromDaysAgo, toDaysAgo = 0) => {
  const from = new Date();
  from.setDate(from.getDate() - fromDaysAgo);
  const to = new Date();
  to.setDate(to.getDate() - toDaysAgo);
  return faker.date.between({ from, to });
};

const pickWeighted = (options, weights) => {
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  const target = Math.random() * total;
  let current = 0;
  for (let i = 0; i < options.length; i += 1) {
    current += weights[i];
    if (target <= current) return options[i];
  }
  return options[0];
};

const PERSONAL_EMAIL_DOMAINS = ["gmail.com", "yahoo.com", "outlook.com"];
const HOSPITAL_EMAIL_DOMAINS = ["gmail.com", "outlook.com", "yahoo.com"];

const slugify = (value) =>
  value
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, ".")
    .replace(/^\.+|\.+$/g, "");

const uniqueEmail = (name, role) => {
  const base = slugify(name) || role;
  const domains = role === "hospital" ? HOSPITAL_EMAIL_DOMAINS : PERSONAL_EMAIL_DOMAINS;
  let email = "";
  let attempts = 0;
  do {
    const domain = domains[attempts % domains.length];
    const suffix = attempts === 0 ? faker.number.int({ min: 1, max: 99 }) : faker.number.int({ min: 100, max: 9999 });
    email = `${base}${suffix}@${domain}`;
    attempts += 1;
  } while (emailSet.has(email));
  emailSet.add(email);
  return email;
};

const buildIndianName = () =>
  `${faker.helpers.arrayElement(FIRST_NAMES)} ${faker.helpers.arrayElement(LAST_NAMES)}`;

const buildHospitalName = (city) =>
  `${faker.helpers.arrayElement(HOSPITAL_PREFIXES)} ${city.name} ${faker.helpers.arrayElement(HOSPITAL_SUFFIXES)}`;

const createSeedData = async () => {
  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(DEFAULT_PASSWORD, salt);

  const adminDocs = Array.from({ length: COUNTS.admins }).map((_, index) => {
    const name = index === 0 ? "System Admin" : `${buildIndianName()} Admin`;
    return {
      name,
      email: index === 0 ? "admin@vitalplasma.com" : uniqueEmail(name, "admin"),
      phone: `9${faker.string.numeric(9)}`,
      password: hashedPassword,
      role: "admin",
      isApproved: true,
      isActive: true,
      createdAt: randomDateBetween(420, 90)
    };
  });

  const donorUserDocs = Array.from({ length: COUNTS.donors }).map(() => {
    const name = buildIndianName();
    return {
      name,
      email: uniqueEmail(name, "donor"),
      phone: `9${faker.string.numeric(9)}`,
      password: hashedPassword,
      role: "donor",
      isApproved: true,
      isActive: true,
      createdAt: randomDateBetween(300, 5)
    };
  });

  const hospitalUserDocs = Array.from({ length: COUNTS.hospitals }).map(() => {
    const city = faker.helpers.arrayElement(CITIES);
    const hospitalName = buildHospitalName(city);
    return {
      name: hospitalName,
      email: uniqueEmail(hospitalName, "hospital"),
      phone: `8${faker.string.numeric(9)}`,
      password: hashedPassword,
      role: "hospital",
      isApproved: true,
      isActive: true,
      createdAt: randomDateBetween(360, 10)
    };
  });

  const [adminUsers, donorUsers, hospitalUsers] = await Promise.all([
    User.insertMany(adminDocs),
    User.insertMany(donorUserDocs),
    User.insertMany(hospitalUserDocs)
  ]);

  const donorDocs = donorUsers.map((user) => {
    const city = faker.helpers.arrayElement(CITIES);
    const coordinates = cityWithVariance(city);
    return {
      user: user._id,
      bloodGroup: pickWeighted(BLOOD_GROUPS, [22, 8, 24, 7, 8, 3, 24, 4]),
      locationText: city.name,
      coordinates,
      availabilityStatus: pickWeighted(AVAILABILITY_STATUS, [60, 25, 15]),
      isVerified: faker.datatype.boolean(0.82),
      totalDonations: 0,
      createdAt: randomDateBetween(260, 3)
    };
  });

  const hospitalDocs = hospitalUsers.map((user) => {
    const city = faker.helpers.arrayElement(CITIES);
    const coordinates = cityWithVariance(city);
    return {
      user: user._id,
      hospitalName: user.name,
      licenseNumber: `LIC-${faker.string.alphanumeric({ length: 3, casing: "upper" })}-${faker.number.int({ min: 10000, max: 99999 })}`,
      address: `${faker.location.streetAddress()}, ${city.name}`,
      coordinates,
      emergencyMode: faker.datatype.boolean(0.35),
      createdAt: randomDateBetween(420, 8)
    };
  });

  const [donors, hospitals] = await Promise.all([Donor.insertMany(donorDocs), Hospital.insertMany(hospitalDocs)]);
  const donorById = new Map(donors.map((donor) => [String(donor._id), donor]));

  const requestDocs = Array.from({ length: COUNTS.requests }).map(() => {
    const hospital = faker.helpers.arrayElement(hospitals);
    const status = pickWeighted(REQUEST_STATUS, [32, 26, 14, 28]);
    const urgency = pickWeighted(URGENCY_LEVELS, [45, 35, 20]);
    const compatibleDonors = donors.filter(
      (donor) => donor.locationText === hospital.address.split(", ").slice(-1)[0] && donor.availabilityStatus === "available"
    );
    const cityCandidates = compatibleDonors.length > 0 ? compatibleDonors : donors.filter((donor) => donor.availabilityStatus === "available");
    const matchedDonors = faker.helpers.arrayElements(cityCandidates, { min: 1, max: Math.min(5, cityCandidates.length) });
    const acceptedDonor = ["accepted", "fulfilled"].includes(status) ? faker.helpers.arrayElement(matchedDonors) : null;
    const donorResponses = acceptedDonor
      ? [{ donor: acceptedDonor._id, status: "accepted", respondedAt: randomDateBetween(80, 0) }]
      : status === "rejected"
        ? matchedDonors.map((donor) => ({ donor: donor._id, status: "rejected", respondedAt: randomDateBetween(80, 0) }))
        : [];
    return {
      hospital: hospital._id,
      bloodGroup: acceptedDonor?.bloodGroup || faker.helpers.arrayElement(BLOOD_GROUPS),
      locationText: hospital.address.split(", ").slice(-1)[0],
      coordinates: hospital.coordinates,
      urgency,
      notes: faker.helpers.arrayElement([
        "Urgent requirement in ICU ward",
        "Patient admitted for emergency plasma therapy",
        "Need replacement donor confirmation",
        "Priority follow-up from transfusion desk",
        "Cross-match completed, awaiting donor arrival"
      ]),
      status,
      matchedDonors: matchedDonors.map((donor) => donor._id),
      acceptedDonor: acceptedDonor?._id || null,
      donorResponses,
      acceptedAt: acceptedDonor ? randomDateBetween(60, 0) : null,
      fulfilledAt: status === "fulfilled" ? randomDateBetween(45, 0) : null,
      createdAt: randomDateBetween(180, 0)
    };
  });

  const requests = await Request.insertMany(requestDocs);

  const fulfilledRequests = requests.filter((request) => request.status === "fulfilled");
  const acceptedRequests = requests.filter((request) => request.status === "accepted");
  const usableRequests = fulfilledRequests.length > 0 ? fulfilledRequests : acceptedRequests;

  const donationDocs = Array.from({ length: COUNTS.donationHistory }).map(() => {
    const request = faker.helpers.arrayElement(usableRequests);
    const donor = donorById.get(String(request.acceptedDonor));
    return {
      donor: donor._id,
      hospital: request.hospital,
      request: request._id,
      donatedAt: faker.date.between({ from: request.createdAt, to: new Date() }),
      units: faker.number.int({ min: 1, max: 3 }),
      createdAt: randomDateBetween(150, 0)
    };
  });

  await DonationHistory.insertMany(donationDocs);

  const donationCountByDonor = donationDocs.reduce((acc, entry) => {
    const key = String(entry.donor);
    acc.set(key, (acc.get(key) || 0) + 1);
    return acc;
  }, new Map());

  await Promise.all(
    donors.map((donor) =>
      Donor.updateOne({ _id: donor._id }, { totalDonations: donationCountByDonor.get(String(donor._id)) || 0 })
    )
  );

  const allUsers = [...adminUsers, ...donorUsers, ...hospitalUsers];
  const notificationDocs = Array.from({ length: COUNTS.notifications }).map(() => {
    const user = faker.helpers.arrayElement(allUsers);
    const city = faker.helpers.arrayElement(CITIES).name;
    const bloodGroup = faker.helpers.arrayElement(BLOOD_GROUPS);
    const title = faker.helpers.arrayElement([
      "Urgent Plasma Alert",
      "Donation Status Update",
      "New Matching Request",
      "Hospital Broadcast",
      "Account Activity"
    ]);
    return {
      user: user._id,
      type: faker.helpers.arrayElement(["request", "emergency", "system"]),
      title,
      message: faker.helpers.arrayElement([
        `Urgent plasma request for ${bloodGroup} in ${city}`,
        "Your donation request has been accepted",
        "A nearby hospital needs a repeat donor within 6 hours",
        `Critical case reported at ${city}. Please check your availability`,
        "Thank you for supporting plasma donation in your community"
      ]),
      isRead: faker.datatype.boolean(0.38),
      createdAt: randomDateBetween(90, 0)
    };
  });

  await Notification.insertMany(notificationDocs);

  await ActivityLog.insertMany(
    requests.slice(0, 90).map((request) => {
      const hospital = hospitals.find((item) => String(item._id) === String(request.hospital));
      return {
        actor: hospital.user,
        actorRole: "hospital",
        action: "REQUEST_CREATED",
        entityType: "Request",
        entityId: String(request._id),
        metadata: { status: request.status, bloodGroup: request.bloodGroup },
        createdAt: request.createdAt
      };
    })
  );

  return {
    users: allUsers.length,
    donors: donors.length,
    hospitals: hospitals.length,
    requests: requests.length,
    donationHistory: donationDocs.length,
    notifications: notificationDocs.length
  };
};

const clearAllCollections = async () => {
  await Promise.all([
    DonationHistory.deleteMany({}),
    Request.deleteMany({}),
    Notification.deleteMany({}),
    ActivityLog.deleteMany({}),
    Donor.deleteMany({}),
    Hospital.deleteMany({}),
    User.deleteMany({})
  ]);
};

const runSeed = async () => {
  try {
    await connectDB();
    await clearAllCollections();
    const counts = await createSeedData();
    console.log("Seed complete with realistic production-like data:");
    console.table(counts);
    console.log(`Primary admin login: admin@vitalplasma.com / ${DEFAULT_PASSWORD}`);
  } catch (error) {
    console.error("Seed failed:", error.message);
  } finally {
    await mongoose.connection.close();
    process.exit(0);
  }
};

module.exports = { createSeedData, clearAllCollections, DEFAULT_PASSWORD };

if (require.main === module) {
  runSeed();
}
