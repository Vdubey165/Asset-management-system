import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import Topbar from '../components/Topbar';
import { StatCard } from '../components/StatCard';
import { useAuth } from '../context/AuthContext';
import { assetApi } from '../api/client';
import '../styles/dashboard.css';

export default function AssetManagerDashboard() {
  const { user } = useAuth();
  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    assetApi.list().then((res) => setAssets(res.data)).finally(() => setLoading(false));
  }, []);

  const total = assets.length;
  const assigned = assets.filter((a) => a.Status === 'Assigned').length;
  const inRepair = assets.filter((a) => a.Status === 'In Repair').length;
  const retired = assets.filter((a) => ['Retired', 'Disposed', 'Lost'].includes(a.Status)).length;

  return (
    <div className="app-shell">
      <Sidebar role="Asset Manager" />
      <div className="main-col">
        <Topbar title="Overview" />
        <main className="content">
          <div className="page-eyebrow">Asset Manager</div>
          <h1 className="page-heading">Welcome, {user?.fullName?.split(' ')[0]}</h1>
          <p className="page-subheading">Track inventory, assignments, and asset status.</p>

          <div className="stat-grid">
            <StatCard label="Total assets" value={loading ? '—' : total} />
            <StatCard label="Assigned" value={loading ? '—' : assigned} accent="green" />
            <StatCard label="In maintenance" value={loading ? '—' : inRepair} accent="amber" />
            <StatCard label="Retired / lost" value={loading ? '—' : retired} accent="red" />
          </div>

          <div className="panel">
            <div className="panel-head">
              <span className="panel-title">Recently added</span>
              <Link to="/asset-manager/assets" className="panel-meta" style={{ color: 'var(--navy-600)', fontWeight: 500 }}>
                View all assets →
              </Link>
            </div>
            {loading ? (
              <div style={{ padding: 'var(--sp-6)', color: 'var(--gray-400)', fontSize: 'var(--fs-sm)' }}>Loading…</div>
            ) : assets.length === 0 ? (
              <div style={{ padding: 'var(--sp-6)', color: 'var(--gray-400)', fontSize: 'var(--fs-sm)' }}>
                No assets yet - <Link to="/asset-manager/assets" style={{ color: 'var(--navy-600)' }}>add your first one</Link>.
              </div>
            ) : (
              <table className="data-table">
                <thead>
                  <tr><th>Tag</th><th>Model</th><th>Status</th></tr>
                </thead>
                <tbody>
                  {assets.slice(0, 5).map((a) => (
                    <tr key={a.AssetID}>
                      <td className="mono">{a.AssetTag}</td>
                      <td>{a.ManufacturerName} {a.ModelName}</td>
                      <td>{a.Status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
