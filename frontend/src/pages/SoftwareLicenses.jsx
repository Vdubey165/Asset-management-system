import { useEffect, useState, useCallback } from 'react';
import { useAuth } from '../../../frontend-latest/src/context/AuthContext';
import Sidebar from '../../../frontend-latest/src/components/Sidebar';
import Topbar from '../../../frontend-latest/src/components/Topbar';
import Modal from '../../../frontend-latest/src/components/Modal';
import { EmptyState } from '../../../frontend-latest/src/components/StatCard';
import { IconPlus, IconKey, IconEdit, IconTrash, IconUsers } from '../components/icons';
import { licenseApi, catalogApi, userApi } from '../api/client';
import '../styles/dashboard.css';
import '../styles/login.css';

const isManager = (role) => role === 'Admin' || role === 'Asset Manager';

function isExpiringSoon(dateStr) {
  if (!dateStr) return false;
  const days = (new Date(dateStr) - new Date()) / (1000 * 60 * 60 * 24);
  return days >= 0 && days <= 30;
}
function isExpired(dateStr) {
  return dateStr && new Date(dateStr) < new Date();
}

export default function SoftwareLicenses() {
  const { user } = useAuth();
  const managerView = isManager(user?.role);

  const [licenses, setLicenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formTarget, setFormTarget] = useState(null); // {} = new, {...} = edit, null = closed
  const [seatsTarget, setSeatsTarget] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = managerView ? await licenseApi.list() : await licenseApi.mine();
      setLicenses(res.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [managerView]);

  useEffect(() => { load(); }, [load]);

  async function handleDelete(license) {
    if (!confirm(`Delete "${license.ProductName}"? All seats must be revoked first.`)) return;
    try {
      await licenseApi.remove(license.LicenseID);
      load();
    } catch (err) {
      alert(err.message);
    }
  }

  return (
    <div className="app-shell">
      <Sidebar role={user?.role} />
      <div className="main-col">
        <Topbar title="Licenses" />
        <main className="content">
          <div className="page-head-row">
            <div>
              <div className="page-eyebrow">{user?.role}</div>
              <h1 className="page-heading">Software licenses</h1>
              <p className="page-subheading" style={{ marginBottom: 0 }}>
                {managerView ? 'Bulk-purchased licenses and seat usage.' : 'Software licensed to you.'}
              </p>
            </div>
            {managerView && (
              <button className="btn-solid" onClick={() => setFormTarget({})}>
                <IconPlus /> Add license
              </button>
            )}
          </div>

          {error && <div className="form-banner" style={{ maxWidth: 480 }}>{error}</div>}

          <div className="panel">
            {loading ? (
              <div style={{ padding: 'var(--sp-6)', color: 'var(--gray-400)', fontSize: 'var(--fs-sm)' }}>Loading…</div>
            ) : licenses.length === 0 ? (
              <EmptyState icon={IconKey} title="No licenses"
                body={managerView ? 'Add your first software license to start tracking seats.' : 'No software is currently licensed to you.'} />
            ) : managerView ? (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Vendor</th>
                    <th>Seats</th>
                    <th>Expiry</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {licenses.map((l) => (
                    <tr key={l.LicenseID}>
                      <td>{l.ProductName}</td>
                      <td>{l.VendorName || '—'}</td>
                      <td>
                        <span className={`status-pill ${l.SeatsUsed >= l.TotalSeats ? 'rejected' : 'approved'}`}>
                          {l.SeatsUsed} / {l.TotalSeats}
                        </span>
                      </td>
                      <td>
                        {l.ExpiryDate ? (
                          <span className={`status-pill ${isExpired(l.ExpiryDate) ? 'rejected' : isExpiringSoon(l.ExpiryDate) ? 'pending' : 'instock'}`}>
                            {new Date(l.ExpiryDate).toLocaleDateString()}
                          </span>
                        ) : '—'}
                      </td>
                      <td style={{ display: 'flex', gap: 4 }}>
                        <button className="btn-icon-ghost" onClick={() => setSeatsTarget(l)} aria-label="Manage seats">
                          <IconUsers />
                        </button>
                        <button className="btn-icon-ghost" onClick={() => setFormTarget(l)} aria-label="Edit">
                          <IconEdit />
                        </button>
                        {user?.role === 'Admin' && (
                          <button className="btn-icon-ghost" onClick={() => handleDelete(l)} aria-label="Delete">
                            <IconTrash />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <table className="data-table">
                <thead>
                  <tr><th>Product</th><th>Vendor</th><th>Assigned</th><th>Expiry</th></tr>
                </thead>
                <tbody>
                  {licenses.map((l) => (
                    <tr key={l.LicenseAssignmentID}>
                      <td>{l.ProductName}</td>
                      <td>{l.VendorName || '—'}</td>
                      <td>{new Date(l.AssignedDate).toLocaleDateString()}</td>
                      <td>{l.ExpiryDate ? new Date(l.ExpiryDate).toLocaleDateString() : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </main>
      </div>

      {formTarget !== null && (
        <LicenseFormModal license={formTarget} onClose={() => setFormTarget(null)} onSaved={() => { setFormTarget(null); load(); }} />
      )}
      {seatsTarget && (
        <SeatsModal license={seatsTarget} onClose={() => setSeatsTarget(null)} onSaved={load} />
      )}
    </div>
  );
}

function LicenseFormModal({ license, onClose, onSaved }) {
  const isEdit = Boolean(license.LicenseID);
  const [vendors, setVendors] = useState([]);
  const [form, setForm] = useState({
    productName: license.ProductName || '',
    vendorId: license.VendorID || '',
    totalSeats: license.TotalSeats || 1,
    purchaseDate: license.PurchaseDate ? license.PurchaseDate.slice(0, 10) : '',
    expiryDate: license.ExpiryDate ? license.ExpiryDate.slice(0, 10) : '',
    cost: license.Cost || '',
    notes: license.Notes || ''
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => { catalogApi.vendors().then((res) => setVendors(res.data)).catch(() => {}); }, []);

  function set(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      if (isEdit) {
        // Update endpoint expects PascalCase field names matching the DB columns.
        await licenseApi.update(license.LicenseID, {
          ProductName: form.productName,
          VendorID: form.vendorId || null,
          TotalSeats: form.totalSeats,
          PurchaseDate: form.purchaseDate || null,
          ExpiryDate: form.expiryDate || null,
          Cost: form.cost || null,
          Notes: form.notes || null
        });
      } else {
        await licenseApi.create({
          ...form,
          vendorId: form.vendorId || null,
          purchaseDate: form.purchaseDate || null,
          expiryDate: form.expiryDate || null,
          cost: form.cost || null,
          notes: form.notes || null
        });
      }
      onSaved();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title={isEdit ? `Edit ${license.ProductName}` : 'Add software license'} onClose={onClose}>
      {error && <div className="form-banner">{error}</div>}
      <form onSubmit={handleSubmit} id="license-form" className="form-grid">
        <div className="field-group full">
          <label className="field-label">Product name</label>
          <input className="field-input" required placeholder="e.g. Microsoft 365 Business" value={form.productName}
            onChange={(e) => set('productName', e.target.value)} />
        </div>
        <div className="field-group">
          <label className="field-label">Vendor (optional)</label>
          <select className="field-select" value={form.vendorId} onChange={(e) => set('vendorId', e.target.value)}>
            <option value="">None</option>
            {vendors.map((v) => <option key={v.VendorID} value={v.VendorID}>{v.Name}</option>)}
          </select>
        </div>
        <div className="field-group">
          <label className="field-label">Total seats</label>
          <input className="field-input" type="number" min="1" required value={form.totalSeats}
            onChange={(e) => set('totalSeats', e.target.value)} />
        </div>
        <div className="field-group">
          <label className="field-label">Purchase date (optional)</label>
          <input className="field-input" type="date" value={form.purchaseDate} onChange={(e) => set('purchaseDate', e.target.value)} />
        </div>
        <div className="field-group">
          <label className="field-label">Expiry date (optional)</label>
          <input className="field-input" type="date" value={form.expiryDate} onChange={(e) => set('expiryDate', e.target.value)} />
        </div>
        <div className="field-group full">
          <label className="field-label">Cost (optional)</label>
          <input className="field-input" type="number" step="0.01" value={form.cost} onChange={(e) => set('cost', e.target.value)} />
        </div>
        <div className="field-group full">
          <label className="field-label">Notes (optional)</label>
          <textarea className="field-textarea" value={form.notes} onChange={(e) => set('notes', e.target.value)} />
        </div>
      </form>
      <div className="modal-foot" style={{ padding: 0, border: 'none', marginTop: 'var(--sp-4)' }}>
        <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
        <button type="submit" form="license-form" className="btn-solid" disabled={saving}>
          {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Add license'}
        </button>
      </div>
    </Modal>
  );
}

function SeatsModal({ license, onClose, onSaved }) {
  const [assignments, setAssignments] = useState(license.assignments || []);
  const [employees, setEmployees] = useState([]);
  const [selected, setSelected] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const [detail, users] = await Promise.all([licenseApi.getById(license.LicenseID), userApi.list()]);
      setAssignments(detail.data.assignments);
      setEmployees(users.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [license.LicenseID]);

  useEffect(() => { refresh(); }, [refresh]);

  const active = assignments.filter((a) => !a.RevokedDate);

  async function handleAssign(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await licenseApi.assignSeat(license.LicenseID, selected);
      setSelected('');
      await refresh();
      onSaved();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleRevoke(assignmentId) {
    setError('');
    setBusy(true);
    try {
      await licenseApi.revokeSeat(license.LicenseID, assignmentId);
      await refresh();
      onSaved();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title={`Seats - ${license.ProductName}`} onClose={onClose}>
      {error && <div className="form-banner">{error}</div>}
      {loading ? (
        <div style={{ color: 'var(--gray-400)', fontSize: 'var(--fs-sm)' }}>Loading…</div>
      ) : (
        <>
          <p style={{ fontSize: 'var(--fs-sm)', color: 'var(--gray-600)', marginBottom: 'var(--sp-4)' }}>
            {active.length} of {license.TotalSeats} seats in use.
          </p>

          {active.length > 0 && (
            <div style={{ border: '1px solid var(--gray-200)', borderRadius: 'var(--radius-sm)', marginBottom: 'var(--sp-4)' }}>
              {active.map((a) => (
                <div key={a.LicenseAssignmentID} className="simple-list-item">
                  <span className="simple-list-item-name">{a.UserName}</span>
                  <button type="button" className="btn-danger-ghost" disabled={busy} onClick={() => handleRevoke(a.LicenseAssignmentID)}>
                    Revoke
                  </button>
                </div>
              ))}
            </div>
          )}

          {active.length < license.TotalSeats ? (
            <form onSubmit={handleAssign} style={{ display: 'flex', gap: 8 }}>
              <select className="field-select" required value={selected} onChange={(e) => setSelected(e.target.value)} style={{ flex: 1 }}>
                <option value="">Assign to…</option>
                {employees
                  .filter((emp) => !active.some((a) => a.UserID === emp.UserID))
                  .map((emp) => <option key={emp.UserID} value={emp.UserID}>{emp.FullName} ({emp.Role})</option>)}
              </select>
              <button type="submit" className="btn-solid" disabled={busy}>Assign</button>
            </form>
          ) : (
            <div className="form-banner" style={{ background: 'var(--amber-100)', color: 'var(--amber-600)', border: 'none' }}>
              All seats are in use. Revoke one before assigning another.
            </div>
          )}
        </>
      )}
    </Modal>
  );
}
