const CITY_COORDINATES = {
  hyderabad: { lat: 17.385, lng: 78.4867 },
  chennai: { lat: 13.0827, lng: 80.2707 },
  bangalore: { lat: 12.9716, lng: 77.5946 },
  bengaluru: { lat: 12.9716, lng: 77.5946 },
  mumbai: { lat: 19.076, lng: 72.8777 },
  delhi: { lat: 28.6139, lng: 77.209 },
  kochi: { lat: 9.9312, lng: 76.2673 },
  pune: { lat: 18.5204, lng: 73.8567 },
  kolkata: { lat: 22.5726, lng: 88.3639 },
  ahmedabad: { lat: 23.0225, lng: 72.5714 },
  jaipur: { lat: 26.9124, lng: 75.7873 },
  lucknow: { lat: 26.8467, lng: 80.9462 },
  surat: { lat: 21.1702, lng: 72.8311 },
  visakhapatnam: { lat: 17.6868, lng: 83.2185 },
  nagpur: { lat: 21.1458, lng: 79.0882 },
  kurnool: { lat: 15.8281, lng: 78.0373 },
  tirupati: { lat: 13.6288, lng: 79.4192 }
};

const findCoordinatesByCity = (city = "") => {
  const key = city.trim().toLowerCase();
  return CITY_COORDINATES[key] || null;
};

const getCoordinatesFromCity = (city = "") => findCoordinatesByCity(city) || { lat: 20.5937, lng: 78.9629 };

module.exports = { getCoordinatesFromCity, findCoordinatesByCity };
