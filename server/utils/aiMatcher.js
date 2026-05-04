const DonationHistory = require("../models/DonationHistory");
const { distanceKm } = require("./geo");

const scoreDonor = async (donor, hospitalCoordinates) => {
  const historyCount = await DonationHistory.countDocuments({ donor: donor._id });
  const distance =
    hospitalCoordinates &&
    donor.coordinates &&
    typeof donor.coordinates.lat === "number" &&
    typeof donor.coordinates.lng === "number"
      ? distanceKm(donor.coordinates.lat, donor.coordinates.lng, hospitalCoordinates.lat, hospitalCoordinates.lng)
      : null;

  const availabilityScore = donor.availabilityStatus === "available" ? 50 : 5;
  const distanceScore = distance == null ? 15 : Math.max(0, 40 - distance);
  const historyScore = Math.min(10, historyCount);
  return availabilityScore + distanceScore + historyScore;
};

const getBestDonors = async (donors, hospitalCoordinates) => {
  const withScore = await Promise.all(
    donors.map(async (donor) => ({
      donor,
      score: await scoreDonor(donor, hospitalCoordinates)
    }))
  );
  return withScore.sort((a, b) => b.score - a.score);
};

module.exports = { getBestDonors };
