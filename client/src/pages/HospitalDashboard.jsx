import { useEffect, useState } from "react";
import { Bar } from "react-chartjs-2";
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Tooltip, Legend } from "chart.js";
import api from "../services/api";
import { useUI } from "../context/UIContext";
import { useSocket } from "../context/SocketContext";
import DashboardLayout from "../components/DashboardLayout";
import LoadingState from "../components/LoadingState";
import EmptyState from "../components/EmptyState";
import HospitalStatsRow from "../components/hospital/HospitalStatsRow";
import DonorSearchPanel from "../components/hospital/DonorSearchPanel";
import RequestsPanel from "../components/hospital/RequestsPanel";
import { INDIAN_CITIES } from "../utils/cities";

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

const HospitalDashboard = () => {
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [donors, setDonors] = useState([]);
  const [requests, setRequests] = useState([]);
  const [bloodGroup, setBloodGroup] = useState("O+");
  const [locationText, setLocationText] = useState("");
  const [availabilityStatus, setAvailabilityStatus] = useState("available");
  const [urgency, setUrgency] = useState("high");
  const [notes, setNotes] = useState("");
  const [profile, setProfile] = useState({ hospitalName: "", address: "", licenseNumber: "" });
  const [searchNote, setSearchNote] = useState("");
  const { requestEvents, notifications } = useSocket();
  const { showToast } = useUI();

  const fetchStats = async () => {
    try {
      const [dashboardRes, requestRes] = await Promise.all([
        api.get("/hospitals/dashboard"),
        api.get("/requests/my")
      ]);
      setStats(dashboardRes.data);
      setRequests(requestRes.data);
      if (dashboardRes.data?.hospital) {
        setProfile({
          hospitalName: dashboardRes.data.hospital.hospitalName || "",
          address: dashboardRes.data.hospital.address || "",
          licenseNumber: dashboardRes.data.hospital.licenseNumber || ""
        });
        if (!locationText && dashboardRes.data.hospital.address) {
          const cityGuess = dashboardRes.data.hospital.address.split(",").slice(-1)[0]?.trim();
          if (cityGuess) setLocationText(cityGuess);
        }
      }
    } catch (error) {
      showToast("Failed to load hospital dashboard", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    document.title = "Hospital Dashboard — VitalPlasma+";
    fetchStats();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (requestEvents.length > 0) fetchStats();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestEvents]);

  const search = async () => {
    try {
      setSearchNote("");
      const params = new URLSearchParams({
        bloodGroup,
        locationText,
        availabilityStatus,
        maxDistanceKm: "30"
      });
      const { data } = await api.get(`/hospitals/search-donors?${params.toString()}`);
      setDonors(data || []);
      if ((data || []).length === 0) {
        setSearchNote("No matching donors found. Try a different city or blood group.");
        showToast("No donors found", "info");
      }
    } catch (error) {
      showToast("Search failed", "error");
    }
  };

  const createRequest = async () => {
    try {
      await api.post("/requests", {
        bloodGroup,
        urgency,
        notes: notes || `Need ${bloodGroup} plasma`,
        locationText: locationText || profile.address,
        maxDistanceKm: 30
      });
      showToast("Request sent to matched donors", "success");
      setNotes("");
      fetchStats();
    } catch (error) {
      showToast(error.response?.data?.message || "Could not create request", "error");
    }
  };

  const toggleEmergency = async () => {
    try {
      await api.post("/requests", {
        bloodGroup,
        urgency: "critical",
        notes: notes || "Emergency plasma requirement",
        locationText: locationText || profile.address,
        maxDistanceKm: 9999,
        isEmergency: true
      });
      showToast("Emergency alert sent to all available donors", "success");
    } catch (error) {
      showToast("Emergency alert failed", "error");
    }
  };

  const markCompleted = async (requestId) => {
    try {
      await api.patch(`/requests/${requestId}/fulfill`);
      showToast("Request marked completed", "success");
      fetchStats();
    } catch (error) {
      showToast("Could not mark completed", "error");
    }
  };

  const saveProfile = async () => {
    try {
      await api.patch("/hospitals/profile", {
        hospitalName: profile.hospitalName,
        address: profile.address,
        licenseNumber: profile.licenseNumber
      });
      showToast("Profile updated", "success");
      fetchStats();
    } catch (error) {
      showToast("Could not update profile", "error");
    }
  };

  return (
    <DashboardLayout
      title="Hospital Dashboard"
      subtitle={profile.hospitalName ? `${profile.hospitalName}` : "Manage your plasma operations"}
    >
      {loading ? (
        <LoadingState label="Loading hospital data..." />
      ) : (
        <>
          <HospitalStatsRow stats={stats} />

          <section className="card">
            <h2 className="mb-4 text-lg font-semibold">Hospital Profile</h2>
            <div className="grid gap-3 md:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-500">Hospital Name</label>
                <input
                  placeholder="e.g. Apollo Hospital"
                  value={profile.hospitalName}
                  onChange={(e) => setProfile((prev) => ({ ...prev, hospitalName: e.target.value }))}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-500">Address</label>
                <input
                  list="hospital-profile-cities"
                  placeholder="Street, City"
                  value={profile.address}
                  onChange={(e) => setProfile((prev) => ({ ...prev, address: e.target.value }))}
                />
                <datalist id="hospital-profile-cities">
                  {INDIAN_CITIES.map((city) => (
                    <option key={city} value={city} />
                  ))}
                </datalist>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-500">License Number</label>
                <input
                  placeholder="LIC-XYZ-12345"
                  value={profile.licenseNumber}
                  onChange={(e) => setProfile((prev) => ({ ...prev, licenseNumber: e.target.value }))}
                />
              </div>
            </div>
            <div className="mt-4 flex justify-end">
              <button onClick={saveProfile} className="btn-primary">
                Save Profile
              </button>
            </div>
          </section>

          <section className="card">
            <h2 className="mb-4 text-lg font-semibold">Network Overview</h2>
            <div className="h-64">
              <Bar
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: { legend: { display: false } },
                  scales: { y: { beginAtZero: true } }
                }}
                data={{
                  labels: ["Total Donors", "Available", "Approved Hospitals"],
                  datasets: [
                    {
                      label: "Network",
                      data: [stats.totalDonors || 0, stats.activeDonors || 0, stats.approvedHospitals || 0],
                      backgroundColor: ["#6366f1", "#10b981", "#f59e0b"],
                      borderRadius: 12
                    }
                  ]
                }}
              />
            </div>
          </section>

          <DonorSearchPanel
            bloodGroup={bloodGroup}
            setBloodGroup={setBloodGroup}
            locationText={locationText}
            setLocationText={setLocationText}
            availabilityStatus={availabilityStatus}
            setAvailabilityStatus={setAvailabilityStatus}
            search={search}
            createRequest={createRequest}
            toggleEmergency={toggleEmergency}
            donors={donors}
          />
          {searchNote && <p className="text-sm text-amber-600">{searchNote}</p>}

          <section className="card">
            <h2 className="mb-4 text-lg font-semibold">Request Details (for new request)</h2>
            <div className="grid gap-3 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-500">Urgency</label>
                <select value={urgency} onChange={(e) => setUrgency(e.target.value)}>
                  <option value="normal">Normal</option>
                  <option value="high">High</option>
                  <option value="critical">Critical</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-500">Notes</label>
                <input
                  placeholder="Any additional details for donors"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>
            </div>
          </section>

          <RequestsPanel requests={requests} markCompleted={markCompleted} />

          <section className="card">
            <h2 className="mb-4 text-lg font-semibold">Live Activity Feed</h2>
            {notifications.length === 0 ? (
              <EmptyState icon="🔔" message="No live updates yet — alerts appear here in real time." />
            ) : (
              <div className="space-y-2">
                {notifications.slice(0, 8).map((item, idx) => (
                  <div
                    key={`${item.title}-${idx}`}
                    className="rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm dark:border-ink-800 dark:bg-ink-900/50"
                  >
                    <p className="font-semibold">{item.title}</p>
                    <p className="text-slate-500">{item.message}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </DashboardLayout>
  );
};

export default HospitalDashboard;
