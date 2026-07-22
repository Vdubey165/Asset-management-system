import { useEffect, useState } from 'react';
import Sidebar from '../components/Sidebar';
import Topbar from '../components/Topbar';
import { StatCard } from '../components/StatCard';
import { dashboardApi } from '../api/client';
import '../styles/dashboard.css';

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    dashboardApi
      .admin()
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const activeCount = data?.users?.filter((u) => u.Status === 'Active').length ?? 0;
  const failedRecent = data?.recentLogs?.filter((l) => l.LoginStatus === 'Failure').length ?? 0;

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
            <StatCard label="Assets tracked" value="0" note="Ships in Task 2" accent="amber" />
          </div>

          <div className="panel">
            <div className="panel-head">
              <span className="panel-title">Users</span>
              <span className="panel-meta">{data?.users?.length ?? 0} total</span>
            </div>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Username</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Created</th>
                </tr>
              </thead>
              <tbody>
                {loading && (
                  <tr><td colSpan={5}>Loading users&hellip;</td></tr>
                )}
                {!loading && data?.users?.map((u) => (
                  <tr key={u.UserID}>
                    <td>{u.FullName}</td>
                    <td className="mono">{u.Username}</td>
                    <td>{u.Role}</td>
                    <td>
                      <span className={`status-dot ${u.Status === 'Active' ? 'success' : 'fail'}`}>{u.Status}</span>
                    </td>
                    <td>{new Date(u.CreatedDate).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="panel">
            <div className="panel-head">
              <span className="panel-title">Recent login activity</span>
              <span className="panel-meta">Last 20 attempts</span>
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
                {!loading && data?.recentLogs?.map((log) => (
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
