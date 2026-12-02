import { useEffect, useState } from "react";
import { Bar, Doughnut } from "react-chartjs-2";
import { Chart as ChartJS, ArcElement, BarElement, CategoryScale, LinearScale, Tooltip, Legend } from "chart.js";
import api from "../../api/axios";
import Loader from "../../components/Loader";

ChartJS.register(ArcElement, BarElement, CategoryScale, LinearScale, Tooltip, Legend);
const palette = ["#5367ed", "#f0a34a", "#48a98a", "#be79d1"];

export default function Analytics() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    api.get("/stats").then(({ data }) => setStats(data))
      .catch((err) => setError(err.response?.data?.message || "Could not load analytics."));
  }, []);
  if (error) return <div className="page-stack"><div className="alert alert-error">{error}</div></div>;
  if (!stats) return <Loader label="Loading analytics..." />;
  const chartOptions = { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: "#edf0f5" } }, x: { grid: { display: false } } } };
  const statusData = { labels: stats.statuses.map((item) => item.status), datasets: [{ data: stats.statuses.map((item) => item.count), backgroundColor: palette, borderWidth: 0, hoverOffset: 5 }] };
  const channelData = { labels: stats.channels.map((item) => item.name), datasets: [{ label: "Tickets", data: stats.channels.map((item) => item.count), backgroundColor: "#5367ed", borderRadius: 6, maxBarThickness: 38 }] };
  return <div className="page-stack"><div className="page-heading"><div><div className="eyebrow">INSIGHTS & REPORTING</div><h1>Analytics</h1><p>A high-level view of your support operations.</p></div></div><div className="stats-grid analytics-stats"><div className="stat-card"><div className="stat-icon icon-blue">▧</div><div><div className="stat-value">{stats.total}</div><div className="stat-label">Total tickets</div></div></div><div className="stat-card"><div className="stat-icon icon-green">◷</div><div><div className="stat-value">{stats.averageResolutionHours.toFixed(1)}<small>h</small></div><div className="stat-label">Avg. resolution time</div></div></div><div className="stat-card"><div className="stat-icon icon-violet">◇</div><div><div className="stat-value">{stats.channels.length}</div><div className="stat-label">Active channels</div></div></div></div>
    <div className="charts-grid"><section className="chart-card"><div className="chart-title"><h2>Tickets by channel</h2><p>Ticket volume per support team</p></div><div className="chart-area">{stats.channels.length ? <Bar data={channelData} options={chartOptions} /> : <p className="chart-empty">No channel data yet.</p>}</div></section><section className="chart-card"><div className="chart-title"><h2>Ticket status</h2><p>Current distribution by status</p></div><div className="doughnut-area">{stats.total ? <Doughnut data={statusData} options={{ responsive: true, maintainAspectRatio: false, cutout: "68%", plugins: { legend: { position: "bottom", labels: { usePointStyle: true, padding: 18 } } } }} /> : <p className="chart-empty">No tickets yet.</p>}</div></section></div>
  </div>;
}