import { useEffect, useState, Fragment } from 'react';
import Sidebar from '../components/Sidebar';
import Topbar from '../components/Topbar';
import { EmptyState } from '../components/StatCard';
import { IconListChecks } from '../components/icons';
import { auditLogApi } from '../api/client';
import '../styles/dashboard.css';

const ACTION_CLASS = { INSERT: 'approved', UPDATE: 'pending', DELETE: 'rejected' };

export default function AuditLogViewer() {
  const [logs, setLogs] = useState([]);
  const [entityFilter, setEntityFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expanded, setExpanded] = useState(null);

  useEffect(() => {
    setLoading(true);
    auditLogApi.list(entityFilter ? { entityType: entityFilter } : {})
      .then((res) => setLogs(res.data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [entityFilter]);

  return (
    <div className="app-shell">
      <Sidebar role="Admin" />
      <div className="main-col">
        <Topbar title="Audit Log" />
        <main className="content">
          <div className="page-eyebrow">Admin</div>
          <h1 className="page-heading">Audit log</h1>
          <p className="page-subheading">Every insert, update, and delete on assets, assignments, and users - captured automatically.</p>

          {error && <div className="form-banner" style={{ maxWidth: 480 }}>{error}</div>}

          <div className="filter-bar">
            <select className="filter-select" value={entityFilter} onChange={(e) => setEntityFilter(e.target.value)}>
              <option value="">All entities</option>
              <option value="Assets">Assets</option>
              <option value="AssetAssignments">Assignments</option>
              <option value="Users">Users</option>
            </select>
          </div>

          <div className="panel">
            {loading ? (
              <div style={{ padding: 'var(--sp-6)', color: 'var(--gray-400)', fontSize: 'var(--fs-sm)' }}>Loading…</div>
            ) : logs.length === 0 ? (
              <EmptyState icon={IconListChecks} title="No activity yet" body="Changes to assets, assignments, and users will show up here." />
            ) : (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Entity</th>
                    <th>Action</th>
                    <th>Changed by</th>
                    <th>Date</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((log) => (
                    <Fragment key={log.AuditID}>
                      <tr>
                        <td>{log.EntityType} #{log.EntityID}</td>
                        <td><span className={`status-pill ${ACTION_CLASS[log.Action] || ''}`}>{log.Action}</span></td>
                        <td>{log.ChangedByName || 'System'}</td>
                        <td>{new Date(log.ChangedDate).toLocaleString()}</td>
                        <td>
                          <button className="btn-ghost" style={{ padding: '4px 10px' }}
                            onClick={() => setExpanded(expanded === log.AuditID ? null : log.AuditID)}>
                            {expanded === log.AuditID ? 'Hide' : 'Details'}
                          </button>
                        </td>
                      </tr>
                      {expanded === log.AuditID && (
                        <tr>
                          <td colSpan={5} style={{ background: 'var(--gray-25)' }}>
                            <div style={{ display: 'flex', gap: 'var(--sp-6)', padding: 'var(--sp-2) 0', fontSize: 'var(--fs-xs)' }}>
                              {log.OldValues && (
                                <div>
                                  <div style={{ fontWeight: 600, color: 'var(--gray-500)', marginBottom: 4 }}>Before</div>
                                  <pre className="mono" style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{JSON.stringify(log.OldValues, null, 2)}</pre>
                                </div>
                              )}
                              {log.NewValues && (
                                <div>
                                  <div style={{ fontWeight: 600, color: 'var(--gray-500)', marginBottom: 4 }}>After</div>
                                  <pre className="mono" style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{JSON.stringify(log.NewValues, null, 2)}</pre>
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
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
