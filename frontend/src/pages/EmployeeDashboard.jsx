import { useEffect, useState } from 'react';
import Sidebar from '../components/Sidebar';
import Topbar from '../components/Topbar';
import { EmptyState } from '../components/StatCard';
import { IconFolder } from '../components/icons';
import { useAuth } from '../context/AuthContext';
import { assignmentApi } from '../api/client';
import '../styles/dashboard.css';

const STATUS_CLASS = { 'In Stock': 'instock', 'Assigned': 'assigned', 'In Repair': 'repair' };

export default function EmployeeDashboard() {
  const { user } = useAuth();
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    assignmentApi.mine()
      .then((res) => setAssignments(res.data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const current = assignments.filter((a) => !a.ReturnedDate);
  const past = assignments.filter((a) => a.ReturnedDate);

  return (
    <div className="app-shell">
      <Sidebar role="Employee" />
      <div className="main-col">
        <Topbar title="Overview" />
        <main className="content">
          <div className="page-eyebrow">Employee</div>
          <h1 className="page-heading">Welcome, {user?.fullName?.split(' ')[0]}</h1>
          <p className="page-subheading">Equipment assigned to you.</p>

          {error && <div className="form-banner" style={{ maxWidth: 480 }}>{error}</div>}

          <div className="panel">
            <div className="panel-head">
              <span className="panel-title">My assets</span>
              <span className="panel-meta">{loading ? 'Loading…' : `${current.length} assigned`}</span>
            </div>

            {!loading && current.length === 0 && (
              <EmptyState
                icon={IconFolder}
                title="No assets assigned yet"
                body="Once your Asset Manager assigns you equipment, it'll be listed here with its tag and status."
              />
            )}

            {!loading && current.length > 0 && (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Asset tag</th>
                    <th>Assigned on</th>
                    <th>Due date</th>
                  </tr>
                </thead>
                <tbody>
                  {current.map((a) => (
                    <tr key={a.AssignmentID}>
                      <td className="mono">{a.AssetTag}</td>
                      <td>{new Date(a.AssignedDate).toLocaleDateString()}</td>
                      <td>{a.DueDate ? new Date(a.DueDate).toLocaleDateString() : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {!loading && past.length > 0 && (
            <div className="panel">
              <div className="panel-head">
                <span className="panel-title">Assignment history</span>
                <span className="panel-meta">{past.length} returned</span>
              </div>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Asset tag</th>
                    <th>Assigned</th>
                    <th>Returned</th>
                    <th>Condition on return</th>
                  </tr>
                </thead>
                <tbody>
                  {past.map((a) => (
                    <tr key={a.AssignmentID}>
                      <td className="mono">{a.AssetTag}</td>
                      <td>{new Date(a.AssignedDate).toLocaleDateString()}</td>
                      <td>{new Date(a.ReturnedDate).toLocaleDateString()}</td>
                      <td>{a.ReturnCondition || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
