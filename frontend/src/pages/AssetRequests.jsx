import { useEffect, useState, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import Sidebar from '../components/Sidebar';
import Topbar from '../components/Topbar';
import Modal from '../components/Modal';
import { EmptyState } from '../components/StatCard';
import { IconPlus, IconInbox } from '../components/icons';
import { requestApi, catalogApi, assetApi } from '../api/client';
import '../styles/dashboard.css';
import '../styles/login.css';

const STATUS_CLASS = { Pending: 'pending', Approved: 'approved', Rejected: 'rejected', Fulfilled: 'fulfilled' };
const isManager = (role) => role === 'Admin' || role === 'Asset Manager';

export default function AssetRequests() {
  const { user } = useAuth();
  const managerView = isManager(user?.role);

  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [newOpen, setNewOpen] = useState(false);
  const [decideTarget, setDecideTarget] = useState(null);
  const [fulfillTarget, setFulfillTarget] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = managerView ? await requestApi.list(statusFilter) : await requestApi.mine();
      setRequests(res.data);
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
        <Topbar title="Requests" />
        <main className="content">
          <div className="page-head-row">
            <div>
              <div className="page-eyebrow">{user?.role}</div>
              <h1 className="page-heading">Asset requests</h1>
              <p className="page-subheading" style={{ marginBottom: 0 }}>
                {managerView ? 'Employee requests for new equipment.' : 'Equipment you\'ve requested.'}
              </p>
            </div>
            {!managerView && (
              <button className="btn-solid" onClick={() => setNewOpen(true)}>
                <IconPlus /> New request
              </button>
            )}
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
            ) : requests.length === 0 ? (
              <EmptyState icon={IconInbox} title="No requests"
                body={managerView ? 'No one has requested equipment yet.' : "You haven't requested any equipment yet."} />
            ) : (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Category</th>
                    {managerView && <th>Requested by</th>}
                    <th>Justification</th>
                    <th>Status</th>
                    <th>Requested</th>
                    {managerView && <th></th>}
                  </tr>
                </thead>
                <tbody>
                  {requests.map((r) => (
                    <tr key={r.RequestID}>
                      <td>{r.CategoryName}</td>
                      {managerView && <td>{r.RequestedByName}</td>}
                      <td style={{ maxWidth: 240 }}>{r.Justification || '—'}</td>
                      <td><span className={`status-pill ${STATUS_CLASS[r.Status] || ''}`}>{r.Status}</span></td>
                      <td>{new Date(r.RequestedDate).toLocaleDateString()}</td>
                      {managerView && (
                        <td style={{ display: 'flex', gap: 6 }}>
                          {r.Status === 'Pending' && (
                            <button className="btn-ghost" style={{ padding: '5px 10px' }} onClick={() => setDecideTarget(r)}>
                              Decide
                            </button>
                          )}
                          {r.Status === 'Approved' && (
                            <button className="btn-ghost" style={{ padding: '5px 10px' }} onClick={() => setFulfillTarget(r)}>
                              Fulfill
                            </button>
                          )}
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

      {newOpen && (
        <NewRequestModal onClose={() => setNewOpen(false)} onSaved={() => { setNewOpen(false); load(); }} />
      )}
      {decideTarget && (
        <DecideModal request={decideTarget} onClose={() => setDecideTarget(null)} onSaved={() => { setDecideTarget(null); load(); }} />
      )}
      {fulfillTarget && (
        <FulfillModal request={fulfillTarget} onClose={() => setFulfillTarget(null)} onSaved={() => { setFulfillTarget(null); load(); }} />
      )}
    </div>
  );
}

function NewRequestModal({ onClose, onSaved }) {
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState({ categoryId: '', justification: '' });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => { catalogApi.categories().then((res) => setCategories(res.data)).catch(() => {}); }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await requestApi.create(form);
      onSaved();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title="Request equipment" onClose={onClose}>
      {error && <div className="form-banner">{error}</div>}
      <form onSubmit={handleSubmit} id="new-request-form">
        <div className="field-group">
          <label className="field-label">Category</label>
          <select className="field-select" required onChange={(e) => setForm((f) => ({ ...f, categoryId: e.target.value }))}>
            <option value="">Select…</option>
            {categories.map((c) => <option key={c.CategoryID} value={c.CategoryID}>{c.Name}</option>)}
          </select>
        </div>
        <div className="field-group">
          <label className="field-label">Why do you need this? (optional)</label>
          <textarea className="field-textarea" onChange={(e) => setForm((f) => ({ ...f, justification: e.target.value }))} />
        </div>
      </form>
      <div className="modal-foot" style={{ padding: 0, border: 'none', marginTop: 'var(--sp-4)' }}>
        <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
        <button type="submit" form="new-request-form" className="btn-solid" disabled={saving}>
          {saving ? 'Submitting…' : 'Submit request'}
        </button>
      </div>
    </Modal>
  );
}

function DecideModal({ request, onClose, onSaved }) {
  const [status, setStatus] = useState('Approved');
  const [decisionNotes, setDecisionNotes] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await requestApi.decide(request.RequestID, { status, decisionNotes: decisionNotes || null });
      onSaved();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title={`Decide - ${request.CategoryName} request`} onClose={onClose}>
      {error && <div className="form-banner">{error}</div>}
      <p style={{ fontSize: 'var(--fs-sm)', color: 'var(--gray-600)', marginBottom: 'var(--sp-4)' }}>
        Requested by <strong>{request.RequestedByName}</strong>{request.Justification ? `: "${request.Justification}"` : ''}
      </p>
      <form onSubmit={handleSubmit} id="decide-form">
        <div className="field-group">
          <label className="field-label">Decision</label>
          <select className="field-select" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="Approved">Approve</option>
            <option value="Rejected">Reject</option>
          </select>
        </div>
        <div className="field-group">
          <label className="field-label">Notes (optional)</label>
          <textarea className="field-textarea" value={decisionNotes} onChange={(e) => setDecisionNotes(e.target.value)} />
        </div>
      </form>
      <div className="modal-foot" style={{ padding: 0, border: 'none', marginTop: 'var(--sp-4)' }}>
        <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
        <button type="submit" form="decide-form" className="btn-solid" disabled={saving}>
          {saving ? 'Saving…' : 'Confirm decision'}
        </button>
      </div>
    </Modal>
  );
}

function FulfillModal({ request, onClose, onSaved }) {
  const [assets, setAssets] = useState([]);
  const [assetId, setAssetId] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    assetApi.list({ status: 'In Stock', categoryId: request.CategoryID })
      .then((res) => setAssets(res.data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [request]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await requestApi.fulfill(request.RequestID, { assetId });
      onSaved();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title={`Fulfill - ${request.CategoryName} request`} onClose={onClose}>
      {error && <div className="form-banner">{error}</div>}
      {loading ? (
        <div style={{ color: 'var(--gray-400)', fontSize: 'var(--fs-sm)' }}>Loading available assets…</div>
      ) : assets.length === 0 ? (
        <div className="form-banner">No "In Stock" assets in this category right now. Add one in Asset Inventory first.</div>
      ) : (
        <form onSubmit={handleSubmit} id="fulfill-form">
          <div className="field-group">
            <label className="field-label">Assign this asset</label>
            <select className="field-select" required value={assetId} onChange={(e) => setAssetId(e.target.value)}>
              <option value="">Select…</option>
              {assets.map((a) => <option key={a.AssetID} value={a.AssetID}>{a.AssetTag} - {a.ManufacturerName} {a.ModelName}</option>)}
            </select>
          </div>
        </form>
      )}
      {!loading && assets.length > 0 && (
        <div className="modal-foot" style={{ padding: 0, border: 'none', marginTop: 'var(--sp-4)' }}>
          <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" form="fulfill-form" className="btn-solid" disabled={saving}>
            {saving ? 'Fulfilling…' : 'Fulfill request'}
          </button>
        </div>
      )}
    </Modal>
  );
}
