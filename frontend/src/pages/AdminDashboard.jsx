import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import Topbar from '../components/Topbar';
import { StatCard } from '../components/StatCard';
import { dashboardApi, assetApi } from '../api/client';
import '../styles/dashboard.css';

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [assets, setAssets] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([dashboardApi.admin(), assetApi.list()])
      .then(([dashData, assetRes]) => {
        setData(dashData);
        setAssets(assetRes.data);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const activeCount = data?.users?.filter((u) => u.Status === 'Active').length ?? 0;
  const failedRecent = data?.recentLogs?.filter((l) => l.LoginStatus === 'Failure').length ?? 0;
  const assignedCount = assets?.filter((a) => a.Status === 'Assigned').length ?? 0;

  return (
    <div className="app-shell">
      <Sidebar role="Admin" />
      <div className="main-col">
        <Topbar title="Overview" />
        <main className="content">
          <div className="page-eyebrow">Admin</div>
          <h1 className="page-heading">Welcome back</h1>
          <p className="page-subheading">Here's what's happening across the system today.</p>

          {error && <div className="form-banner" style={{ maxWidth: 480 }}>{error}</div>}

          <div className="stat-grid">
            <StatCard label="Total users" value={loading ? '—' : data.users.length} note="All roles" />
            <StatCard label="Active accounts" value={loading ? '—' : activeCount} accent="green" />
            <StatCard label="Failed logins" value={loading ? '—' : failedRecent} note="Last 20 attempts" accent="red" />
            <StatCard label="Assets tracked" value={loading ? '—' : assets.length} note={loading ? '' : `${assignedCount} assigned`} accent="amber" />
          </div>

          <div className="panel">
            <div className="panel-head">
              <span className="panel-title">Users</span>
              <Link to="/admin/users" className="panel-meta" style={{ color: 'var(--navy-600)', fontWeight: 500 }}>
                View all →
              </Link>
            </div>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Username</th>
                  <th>Role</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {loading && (
                  <tr><td colSpan={4}>Loading users&hellip;</td></tr>
                )}
                {!loading && data.users.slice(0, 5).map((u) => (
                  <tr key={u.UserID}>
                    <td>{u.FullName}</td>
                    <td className="mono">{u.Username}</td>
                    <td>{u.Role}</td>
                    <td>
                      <span className={`status-dot ${u.Status === 'Active' ? 'success' : 'fail'}`}>{u.Status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="panel">
            <div className="panel-head">
              <span className="panel-title">Recent login activity</span>
              <Link to="/admin/activity" className="panel-meta" style={{ color: 'var(--navy-600)', fontWeight: 500 }}>
                View all →
              </Link>
            </div>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Username</th>
                  <th>Time</th>
                  <th>IP address</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {loading && (
                  <tr><td colSpan={4}>Loading activity&hellip;</td></tr>
                )}
                {!loading && data.recentLogs.slice(0, 5).map((log) => (
                  <tr key={log.LogID}>
                    <td className="mono">{log.Username}</td>
                    <td>{new Date(log.LoginTime).toLocaleString()}</td>
                    <td className="mono">{log.IPAddress}</td>
                    <td>
                      <span className={`status-dot ${log.LoginStatus === 'Success' ? 'success' : 'fail'}`}>
                        {log.LoginStatus}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </main>
      </div>
    </div>
  );
}
