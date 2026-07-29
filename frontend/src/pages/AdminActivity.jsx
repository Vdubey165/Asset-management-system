import { useEffect, useState } from 'react';
import Sidebar from '../components/Sidebar';
import Topbar from '../components/Topbar';
import { dashboardApi } from '../api/client';
import '../styles/dashboard.css';

export default function AdminActivity() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    // Reuses the admin overview endpoint - it already returns the last
    // 20 login attempts, no need for a separate API call.
    dashboardApi.admin()
      .then((data) => setLogs(data.recentLogs || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="app-shell">
      <Sidebar role="Admin" />
      <div className="main-col">
        <Topbar title="Login Activity" />
        <main className="content">
          <div className="page-eyebrow">Admin</div>
          <h1 className="page-heading">Login activity</h1>
          <p className="page-subheading">The last 20 login attempts, successful and failed.</p>

          {error && <div className="form-banner" style={{ maxWidth: 480 }}>{error}</div>}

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
                {!loading && logs.map((log) => (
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
