const Donor = require("../models/Donor");
const { getBestDonors } = require("./aiMatcher");
const { findCoordinatesByCity } = require("./cityCoordinates");
const { distanceKm } = require("./geo");

const hasCoordinates = (coordinates) =>
  Boolean(
    coordinates &&
      typeof coordinates.lat === "number" &&
      Number.isFinite(coordinates.lat) &&
      typeof coordinates.lng === "number" &&
      Number.isFinite(coordinates.lng)
  );

const normalizeLocationText = (value = "") => value.trim();

const resolveCoordinates = ({ coordinates, locationText, fallbackCoordinates } = {}) => {
  if (hasCoordinates(coordinates)) {
    return coordinates;
  }

  const cityCoordinates = findCoordinatesByCity(locationText);
  if (cityCoordinates) {
    return cityCoordinates;
  }

  if (hasCoordinates(fallbackCoordinates)) {
    return fallbackCoordinates;
  }

  return null;
};

const findMatchingDonors = async ({
  bloodGroup,
  locationText,
  coordinates,
  fallbackCoordinates,
  maxDistanceKm = 30,
  availabilityStatus = "available"
}) => {
  const normalizedLocation = normalizeLocationText(locationText);
  const origin = resolveCoordinates({ coordinates, locationText: normalizedLocation, fallbackCoordinates });
  const baseQuery = {
    bloodGroup,
    availabilityStatus
  };

  const cityQuery = normalizedLocation ? { locationText: new RegExp(normalizedLocation, "i") } : {};

  // Strict: bloodGroup + city + availability
  let donors = await Donor.find({ ...baseQuery, ...cityQuery }).populate("user", "name email phone");

  // Fallback: bloodGroup + availability only
  if (donors.length === 0) {
    donors = await Donor.find(baseQuery).populate("user", "name email phone");
  }

  const candidates = donors
    .map((donor) => {
      const donorObject = donor.toObject();
      const donorHasCoordinates = hasCoordinates(donorObject.coordinates);
      const distance =
        origin && donorHasCoordinates
          ? distanceKm(donorObject.coordinates.lat, donorObject.coordinates.lng, origin.lat, origin.lng)
          : null;

      return {
        ...donorObject,
        distance,
        matchesLocationText: normalizedLocation ? true : true
      };
    })
    .filter((donor) => {
      if (origin && donor.distance != null) {
        return donor.distance <= Number(maxDistanceKm);
      }

      return true;
    });

  const ranked = await getBestDonors(candidates, origin);

  return ranked.map((item) => ({
    donor: item.donor,
    score: item.score,
    distance: item.donor.distance ?? null
  }));
};

module.exports = {
  findMatchingDonors,
  hasCoordinates,
  normalizeLocationText,
  resolveCoordinates
};
