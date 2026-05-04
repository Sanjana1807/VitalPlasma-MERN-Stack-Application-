import StatCard from "../StatCard";

const HospitalStatsRow = ({ stats }) => (
  <div className="grid gap-4 md:grid-cols-3">
    <StatCard label="Total Donors" value={stats.totalDonors || 0} icon="🩸" />
    <StatCard label="Available Now" value={stats.activeDonors || 0} icon="✅" accent="emerald" />
    <StatCard
      label="Emergency Mode"
      value={stats.emergencyMode ? "ON" : "OFF"}
      icon="🚨"
      accent={stats.emergencyMode ? "rose" : "brand"}
    />
  </div>
);

export default HospitalStatsRow;
