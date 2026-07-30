import { useEffect, useState, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import Sidebar from '../components/Sidebar';
import Topbar from '../components/Topbar';
import Modal from '../components/Modal';
import { EmptyState } from '../components/StatCard';
import AttachmentsPanel from '../components/AttachmentsPanel';
import { IconPlus, IconWrench } from '../components/icons';
import { maintenanceApi, assetApi, assignmentApi, userApi, catalogApi } from '../api/client';
import '../styles/dashboard.css';
import '../styles/login.css';

const STATUS_CLASS = { Open: 'open', 'In Progress': 'inprogress', Completed: 'completed', Cancelled: 'cancelled' };
const isManager = (role) => role === 'Admin' || role === 'Asset Manager';

export default function MaintenanceTickets() {
  const { user } = useAuth();
  const managerView = isManager(user?.role);

  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [reportOpen, setReportOpen] = useState(false);
  const [editTicket, setEditTicket] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = managerView ? await maintenanceApi.list(statusFilter) : await maintenanceApi.mine();
      setTickets(res.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [managerView, statusFilter]);

  useEffect(() => { load(); }, [load]);

  return (
    <div className="app-shell">
      <Sidebar role={user?.role} />
      <div className="main-col">
        <Topbar title="Maintenance" />
        <main className="content">
          <div className="page-head-row">
            <div>
              <div className="page-eyebrow">{user?.role}</div>
              <h1 className="page-heading">Maintenance {managerView ? 'tickets' : 'requests'}</h1>
              <p className="page-subheading" style={{ marginBottom: 0 }}>
                {managerView ? 'All reported issues across the org.' : 'Issues you\'ve reported on your equipment.'}
              </p>
            </div>
            <button className="btn-solid" onClick={() => setReportOpen(true)}>
              <IconPlus /> Report an issue
            </button>
          </div>

          {error && <div className="form-banner" style={{ maxWidth: 480 }}>{error}</div>}

          {managerView && (
            <div className="filter-bar">
              <select className="filter-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                <option value="">All statuses</option>
                {Object.keys(STATUS_CLASS).map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          )}

          <div className="panel">
            {loading ? (
              <div style={{ padding: 'var(--sp-6)', color: 'var(--gray-400)', fontSize: 'var(--fs-sm)' }}>Loading…</div>
            ) : tickets.length === 0 ? (
              <EmptyState icon={IconWrench} title="No maintenance tickets" body="Report an issue on any asset to get started." />
            ) : (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Asset</th>
                    <th>Issue</th>
                    {managerView && <th>Reported by</th>}
                    <th>Status</th>
                    <th>Reported</th>
                    {managerView && <th></th>}
                  </tr>
                </thead>
                <tbody>
                  {tickets.map((t) => (
                    <tr key={t.MaintenanceID}>
                      <td className="mono">{t.AssetTag}</td>
                      <td style={{ maxWidth: 260 }}>{t.IssueDescription}</td>
                      {managerView && <td>{t.ReportedByName}</td>}
                      <td><span className={`status-pill ${STATUS_CLASS[t.Status] || ''}`}>{t.Status}</span></td>
                      <td>{new Date(t.CreatedDate).toLocaleDateString()}</td>
                      {managerView && (
                        <td>
                          <button className="btn-ghost" style={{ padding: '5px 10px' }} onClick={() => setEditTicket(t)}>
                            Manage
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </main>
      </div>

      {reportOpen && (
        <ReportIssueModal
          managerView={managerView}
          onClose={() => setReportOpen(false)}
          onSaved={() => { setReportOpen(false); load(); }}
        />
      )}

      {editTicket && (
        <ManageTicketModal
          ticket={editTicket}
          onClose={() => setEditTicket(null)}
          onSaved={() => { setEditTicket(null); load(); }}
        />
      )}
    </div>
  );
}

function ReportIssueModal({ managerView, onClose, onSaved }) {
  const [assetOptions, setAssetOptions] = useState([]);
  const [form, setForm] = useState({ assetId: '', issueDescription: '' });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [loadingAssets, setLoadingAssets] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        if (managerView) {
          const res = await assetApi.list();
          setAssetOptions(res.data.map((a) => ({ id: a.AssetID, label: `${a.AssetTag} - ${a.ManufacturerName} ${a.ModelName}` })));
        } else {
          const res = await assignmentApi.mine();
          const active = res.data.filter((a) => !a.ReturnedDate);
          setAssetOptions(active.map((a) => ({ id: a.AssetID, label: a.AssetTag })));
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoadingAssets(false);
      }
    }
    load();
  }, [managerView]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await maintenanceApi.report(form);
      onSaved();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title="Report an issue" onClose={onClose}>
      {error && <div className="form-banner">{error}</div>}
      {loadingAssets ? (
        <div style={{ color: 'var(--gray-400)', fontSize: 'var(--fs-sm)' }}>Loading assets…</div>
      ) : assetOptions.length === 0 ? (
        <div className="form-banner">
          {managerView ? 'No assets in inventory yet.' : "You don't have any assets assigned to report an issue on."}
        </div>
      ) : (
        <form onSubmit={handleSubmit} id="report-form">
          <div className="field-group">
            <label className="field-label">Asset</label>
            <select className="field-select" required onChange={(e) => setForm((f) => ({ ...f, assetId: e.target.value }))}>
              <option value="">Select…</option>
              {assetOptions.map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}
            </select>
          </div>
          <div className="field-group">
            <label className="field-label">What's wrong?</label>
            <textarea className="field-textarea" required
              onChange={(e) => setForm((f) => ({ ...f, issueDescription: e.target.value }))} />
          </div>
        </form>
      )}
      {!loadingAssets && assetOptions.length > 0 && (
        <div className="modal-foot" style={{ padding: 0, border: 'none', marginTop: 'var(--sp-4)' }}>
          <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" form="report-form" className="btn-solid" disabled={saving}>
            {saving ? 'Submitting…' : 'Submit'}
          </button>
        </div>
      )}
    </Modal>
  );
}

function ManageTicketModal({ ticket, onClose, onSaved }) {
  const { user } = useAuth();
  const role = user?.role;
  const [vendors, setVendors] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [form, setForm] = useState({
    Status: ticket.Status,
    AssignedToUserID: ticket.AssignedToUserID || '',
    VendorID: ticket.VendorID || '',
    Cost: ticket.Cost || '',
    Notes: ticket.Notes || ''
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([catalogApi.vendors(), userApi.list()])
      .then(([v, u]) => { setVendors(v.data); setEmployees(u.data); })
      .catch(() => {});
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const payload = { ...form };
      Object.keys(payload).forEach((k) => { if (payload[k] === '') payload[k] = null; });
      await maintenanceApi.update(ticket.MaintenanceID, payload);
      onSaved();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title={`Manage ticket - ${ticket.AssetTag}`} onClose={onClose}>
      {error && <div className="form-banner">{error}</div>}
      <p style={{ fontSize: 'var(--fs-sm)', color: 'var(--gray-600)', marginBottom: 'var(--sp-4)' }}>{ticket.IssueDescription}</p>
      <form onSubmit={handleSubmit} id="manage-ticket-form">
        <div className="field-group">
          <label className="field-label">Status</label>
          <select className="field-select" value={form.Status} onChange={(e) => setForm((f) => ({ ...f, Status: e.target.value }))}>
            {['Open', 'In Progress', 'Completed', 'Cancelled'].map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="field-group">
          <label className="field-label">Assign to technician (optional)</label>
          <select className="field-select" value={form.AssignedToUserID} onChange={(e) => setForm((f) => ({ ...f, AssignedToUserID: e.target.value }))}>
            <option value="">Unassigned</option>
            {employees.map((e) => <option key={e.UserID} value={e.UserID}>{e.FullName}</option>)}
          </select>
        </div>
        <div className="field-group">
          <label className="field-label">Vendor (optional)</label>
          <select className="field-select" value={form.VendorID} onChange={(e) => setForm((f) => ({ ...f, VendorID: e.target.value }))}>
            <option value="">None</option>
            {vendors.map((v) => <option key={v.VendorID} value={v.VendorID}>{v.Name}</option>)}
          </select>
        </div>
        <div className="field-group">
          <label className="field-label">Cost (optional)</label>
          <input className="field-input" type="number" step="0.01" value={form.Cost}
            onChange={(e) => setForm((f) => ({ ...f, Cost: e.target.value }))} />
        </div>
        <div className="field-group">
          <label className="field-label">Notes (optional)</label>
          <textarea className="field-textarea" value={form.Notes} onChange={(e) => setForm((f) => ({ ...f, Notes: e.target.value }))} />
        </div>
      </form>

      <AttachmentsPanel
        entityType="MaintenanceRecord"
        entityId={ticket.MaintenanceID}
        canAdd={role === 'Admin' || role === 'Asset Manager'}
        canDelete={role === 'Admin'}
      />

      <div className="modal-foot" style={{ padding: 0, border: 'none', marginTop: 'var(--sp-4)' }}>
        <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
        <button type="submit" form="manage-ticket-form" className="btn-solid" disabled={saving}>
          {saving ? 'Saving…' : 'Save'}
        </button>
      </div>
    </Modal>
  );
}
