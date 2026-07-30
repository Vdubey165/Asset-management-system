import { useEffect, useState, useCallback } from 'react';
import { useAuth } from '../../../frontend-latest/src/context/AuthContext';
import Sidebar from '../components/Sidebar';
import Topbar from '../../../frontend-latest/src/components/Topbar';
import Modal from '../../../frontend-latest/src/components/Modal';
import { EmptyState } from '../../../frontend-latest/src/components/StatCard';
import AttachmentsPanel from '../components/AttachmentsPanel';
import { IconPlus, IconMonitor, IconEdit, IconTrash, IconUsers } from '../components/icons';
import { assetApi, catalogApi, assignmentApi, userApi } from '../api/client';
import '../styles/dashboard.css';
import '../styles/login.css';

const STATUS_CLASS = {
  'In Stock': 'instock', 'Assigned': 'assigned', 'In Repair': 'repair',
  'Reserved': 'reserved', 'Retired': 'retired', 'Lost': 'lost', 'Disposed': 'disposed'
};

export default function AssetInventory() {
  const { user } = useAuth();
  const [assets, setAssets] = useState([]);
  const [catalog, setCatalog] = useState({ models: [], locations: [], vendors: [], categories: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [modalAsset, setModalAsset] = useState(null); // null = closed, {} = new, {...} = editing
  const [assignAsset, setAssignAsset] = useState(null); // asset being checked out/in, null = closed
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 25;
  const [pagination, setPagination] = useState({ total: 0, page: 1, pageSize: PAGE_SIZE });

  const loadAssets = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const filters = { page, pageSize: PAGE_SIZE };
      if (statusFilter) filters.status = statusFilter;
      if (categoryFilter) filters.categoryId = categoryFilter;
      const res = await assetApi.list(filters);
      setAssets(res.data);
      if (res.pagination) setPagination(res.pagination);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, categoryFilter, page]);

  useEffect(() => { loadAssets(); }, [loadAssets]);

  // Filter changes should always jump back to page 1, otherwise you can
  // land on "page 3" of a filtered set that only has 1 page.
  useEffect(() => { setPage(1); }, [statusFilter, categoryFilter]);

  useEffect(() => {
    Promise.all([catalogApi.models(), catalogApi.locations(), catalogApi.vendors(), catalogApi.categories()])
      .then(([models, locations, vendors, categories]) => {
        setCatalog({ models: models.data, locations: locations.data, vendors: vendors.data, categories: categories.data });
      })
      .catch(() => {});
  }, []);

  async function handleDelete(asset) {
    if (!confirm(`Retire asset ${asset.AssetTag}? This can't be undone.`)) return;
    try {
      await assetApi.remove(asset.AssetID);
      loadAssets();
    } catch (err) {
      alert(err.message);
    }
  }

  return (
    <div className="app-shell">
      <Sidebar role={user?.role} />
      <div className="main-col">
        <Topbar title="Assets" />
        <main className="content">
          <div className="page-head-row">
            <div>
              <div className="page-eyebrow">{user?.role}</div>
              <h1 className="page-heading">Asset inventory</h1>
              <p className="page-subheading" style={{ marginBottom: 0 }}>
                {pagination.total} asset{pagination.total === 1 ? '' : 's'} tracked
              </p>
            </div>
            <button className="btn-solid" onClick={() => setModalAsset({})}>
              <IconPlus /> Add asset
            </button>
          </div>

          {error && <div className="form-banner" style={{ maxWidth: 480 }}>{error}</div>}

          <div className="filter-bar">
            <select className="filter-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="">All statuses</option>
              {Object.keys(STATUS_CLASS).map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <select className="filter-select" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
              <option value="">All categories</option>
              {catalog.categories.map((c) => <option key={c.CategoryID} value={c.CategoryID}>{c.Name}</option>)}
            </select>
          </div>

          <div className="panel">
            {loading ? (
              <div style={{ padding: 'var(--sp-6)', color: 'var(--gray-400)', fontSize: 'var(--fs-sm)' }}>Loading assets…</div>
            ) : assets.length === 0 ? (
              <EmptyState
                icon={IconMonitor}
                title="No assets match these filters"
                body={catalog.models.length === 0
                  ? 'Add a manufacturer, category, and model in Catalog setup first, then add your first asset.'
                  : 'Add your first asset to get started.'}
              />
            ) : (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Tag</th>
                    <th>Model</th>
                    <th>Status</th>
                    <th>Assigned to</th>
                    <th>Location</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {assets.map((a) => (
                    <tr key={a.AssetID}>
                      <td className="mono">{a.AssetTag}</td>
                      <td>{a.ManufacturerName} {a.ModelName}</td>
                      <td><span className={`status-pill ${STATUS_CLASS[a.Status] || ''}`}>{a.Status}</span></td>
                      <td>{a.AssignedToName || '—'}</td>
                      <td>{a.LocationName || '—'}</td>
                      <td style={{ display: 'flex', gap: 4 }}>
                        {a.Status === 'In Stock' && (
                          <button className="btn-icon-ghost" onClick={() => setAssignAsset(a)} aria-label="Assign">
                            <IconUsers />
                          </button>
                        )}
                        {a.Status === 'Assigned' && (
                          <button className="btn-icon-ghost" onClick={() => setAssignAsset(a)} aria-label="Check in">
                            <IconUsers />
                          </button>
                        )}
                        <button className="btn-icon-ghost" onClick={() => setModalAsset(a)} aria-label="Edit">
                          <IconEdit />
                        </button>
                        {user?.role === 'Admin' && (
                          <button className="btn-icon-ghost" onClick={() => handleDelete(a)} aria-label="Retire">
                            <IconTrash />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {pagination.total > pagination.pageSize && (
            <div className="pager-row">
              <span className="pager-meta">
                {(pagination.page - 1) * pagination.pageSize + 1}
                –{Math.min(pagination.page * pagination.pageSize, pagination.total)} of {pagination.total}
              </span>
              <div className="pager-buttons">
                <button className="btn-ghost" disabled={pagination.page <= 1}
                  onClick={() => setPage((p) => p - 1)}>
                  Previous
                </button>
                <button className="btn-ghost" disabled={pagination.page * pagination.pageSize >= pagination.total}
                  onClick={() => setPage((p) => p + 1)}>
                  Next
                </button>
              </div>
            </div>
          )}
        </main>
      </div>

      {modalAsset !== null && (
        <AssetFormModal
          asset={modalAsset}
          catalog={catalog}
          onClose={() => setModalAsset(null)}
          onSaved={() => { setModalAsset(null); loadAssets(); }}
        />
      )}

      {assignAsset !== null && (
        <AssignmentModal
          asset={assignAsset}
          onClose={() => setAssignAsset(null)}
          onSaved={() => { setAssignAsset(null); loadAssets(); }}
        />
      )}
    </div>
  );
}

function AssetFormModal({ asset, catalog, onClose, onSaved }) {
  const { user } = useAuth();
  const role = user?.role;
  const isEdit = Boolean(asset.AssetID);
  const [form, setForm] = useState({
    assetTag: asset.AssetTag || '',
    modelId: asset.ModelID || '',
    serialNumber: asset.SerialNumber || '',
    status: asset.Status || 'In Stock',
    conditionGrade: asset.ConditionGrade || 'New',
    locationId: asset.LocationID || '',
    vendorId: asset.VendorID || '',
    purchaseDate: asset.PurchaseDate ? asset.PurchaseDate.slice(0, 10) : '',
    purchaseCost: asset.PurchaseCost || '',
    warrantyExpiry: asset.WarrantyExpiry ? asset.WarrantyExpiry.slice(0, 10) : '',
    notes: asset.Notes || ''
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  function set(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      if (isEdit) {
        // assetRepository.update() only accepts an allow-listed set of
        // PascalCase DB columns - camelCase keys silently match nothing
        // and the request comes back "No valid fields to update." Model
        // isn't in that allow-list at all (assets don't change type
        // after creation), so it's intentionally left out here.
        const payload = {
          AssetTag: form.assetTag,
          SerialNumber: form.serialNumber || null,
          Status: form.status,
          ConditionGrade: form.conditionGrade,
          LocationID: form.locationId || null,
          VendorID: form.vendorId || null,
          PurchaseDate: form.purchaseDate || null,
          PurchaseCost: form.purchaseCost || null,
          WarrantyExpiry: form.warrantyExpiry || null,
          Notes: form.notes || null
        };
        await assetApi.update(asset.AssetID, payload);
      } else {
        const payload = { ...form };
        Object.keys(payload).forEach((k) => { if (payload[k] === '') payload[k] = null; });
        await assetApi.create(payload);
      }
      onSaved();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title={isEdit ? `Edit ${asset.AssetTag}` : 'Add asset'} onClose={onClose}>
      {error && <div className="form-banner">{error}</div>}
      <form onSubmit={handleSubmit} id="asset-form" className="form-grid">
        <div className="field-group">
          <label className="field-label">Asset tag</label>
          <input className="field-input" required placeholder="e.g. LAP-0042" value={form.assetTag}
            onChange={(e) => set('assetTag', e.target.value)} />
        </div>
        <div className="field-group">
          <label className="field-label">Model{isEdit ? ' (fixed after creation)' : ''}</label>
          <select className="field-select" required disabled={isEdit} value={form.modelId} onChange={(e) => set('modelId', e.target.value)}>
            <option value="">Select…</option>
            {catalog.models.map((m) => (
              <option key={m.ModelID} value={m.ModelID}>{m.ManufacturerName} {m.ModelName}</option>
            ))}
          </select>
        </div>

        <div className="field-group">
          <label className="field-label">Serial number (optional)</label>
          <input className="field-input" value={form.serialNumber} onChange={(e) => set('serialNumber', e.target.value)} />
        </div>
        <div className="field-group">
          <label className="field-label">Status</label>
          <select className="field-select" value={form.status} onChange={(e) => set('status', e.target.value)}>
            {['In Stock', 'Assigned', 'In Repair', 'Reserved', 'Retired', 'Lost', 'Disposed'].map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>

        <div className="field-group">
          <label className="field-label">Condition</label>
          <select className="field-select" value={form.conditionGrade} onChange={(e) => set('conditionGrade', e.target.value)}>
            {['New', 'Good', 'Fair', 'Damaged'].map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div className="field-group">
          <label className="field-label">Location (optional)</label>
          <select className="field-select" value={form.locationId} onChange={(e) => set('locationId', e.target.value)}>
            <option value="">None</option>
            {catalog.locations.map((l) => <option key={l.LocationID} value={l.LocationID}>{l.Name}</option>)}
          </select>
        </div>

        <div className="field-group">
          <label className="field-label">Vendor (optional)</label>
          <select className="field-select" value={form.vendorId} onChange={(e) => set('vendorId', e.target.value)}>
            <option value="">None</option>
            {catalog.vendors.map((v) => <option key={v.VendorID} value={v.VendorID}>{v.Name}</option>)}
          </select>
        </div>
        <div className="field-group">
          <label className="field-label">Purchase cost (optional)</label>
          <input className="field-input" type="number" step="0.01" value={form.purchaseCost}
            onChange={(e) => set('purchaseCost', e.target.value)} />
        </div>

        <div className="field-group">
          <label className="field-label">Purchase date (optional)</label>
          <input className="field-input" type="date" value={form.purchaseDate} onChange={(e) => set('purchaseDate', e.target.value)} />
        </div>
        <div className="field-group">
          <label className="field-label">Warranty expiry (optional)</label>
          <input className="field-input" type="date" value={form.warrantyExpiry} onChange={(e) => set('warrantyExpiry', e.target.value)} />
        </div>

        <div className="field-group full">
          <label className="field-label">Notes (optional)</label>
          <textarea className="field-textarea" value={form.notes} onChange={(e) => set('notes', e.target.value)} />
        </div>
      </form>

      {isEdit && (
        <AttachmentsPanel
          entityType="Asset"
          entityId={asset.AssetID}
          canAdd={role === 'Admin' || role === 'Asset Manager'}
          canDelete={role === 'Admin'}
        />
      )}

      <div className="modal-foot" style={{ padding: 0, border: 'none', marginTop: 'var(--sp-4)' }}>
        <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
        <button type="submit" form="asset-form" className="btn-solid" disabled={saving}>
          {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Add asset'}
        </button>
      </div>
    </Modal>
  );
}

// Handles both checkout ('In Stock' asset -> pick an employee) and
// checkin ('Assigned' asset -> record its return), since they're really
// two sides of the same "who has this asset" question.
function AssignmentModal({ asset, onClose, onSaved }) {
  const isCheckout = asset.Status === 'In Stock';
  const [employees, setEmployees] = useState([]);
  const [activeAssignment, setActiveAssignment] = useState(null);
  const [form, setForm] = useState({ assignedToUserId: '', dueDate: '', notes: '', returnCondition: 'Good' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        if (isCheckout) {
          const res = await userApi.list();
          setEmployees(res.data);
        } else {
          const res = await assignmentApi.byAsset(asset.AssetID);
          const current = res.data.find((a) => !a.ReturnedDate);
          setActiveAssignment(current || null);
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [asset, isCheckout]);

  function set(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      if (isCheckout) {
        await assignmentApi.checkout({
          assetId: asset.AssetID,
          assignedToUserId: form.assignedToUserId,
          dueDate: form.dueDate || null,
          notes: form.notes || null
        });
      } else {
        await assignmentApi.checkin(activeAssignment.AssignmentID, {
          returnCondition: form.returnCondition,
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
    <Modal title={isCheckout ? `Assign ${asset.AssetTag}` : `Check in ${asset.AssetTag}`} onClose={onClose}>
      {error && <div className="form-banner">{error}</div>}

      {loading ? (
        <div style={{ color: 'var(--gray-400)', fontSize: 'var(--fs-sm)' }}>Loading…</div>
      ) : isCheckout ? (
        <form onSubmit={handleSubmit} id="assign-form">
          <div className="field-group">
            <label className="field-label">Assign to</label>
            <select className="field-select" required value={form.assignedToUserId}
              onChange={(e) => set('assignedToUserId', e.target.value)}>
              <option value="">Select an employee…</option>
              {employees.map((emp) => (
                <option key={emp.UserID} value={emp.UserID}>{emp.FullName} ({emp.Role})</option>
              ))}
            </select>
          </div>
          <div className="field-group">
            <label className="field-label">Due date (optional)</label>
            <input className="field-input" type="date" value={form.dueDate} onChange={(e) => set('dueDate', e.target.value)} />
          </div>
          <div className="field-group">
            <label className="field-label">Notes (optional)</label>
            <textarea className="field-textarea" value={form.notes} onChange={(e) => set('notes', e.target.value)} />
          </div>
        </form>
      ) : !activeAssignment ? (
        <div className="form-banner">No active assignment found for this asset.</div>
      ) : (
        <form onSubmit={handleSubmit} id="assign-form">
          <p style={{ fontSize: 'var(--fs-sm)', color: 'var(--gray-600)', marginBottom: 'var(--sp-4)' }}>
            Currently with <strong>{activeAssignment.AssignedToName}</strong>, checked out{' '}
            {new Date(activeAssignment.AssignedDate).toLocaleDateString()}.
          </p>
          <div className="field-group">
            <label className="field-label">Return condition</label>
            <select className="field-select" value={form.returnCondition} onChange={(e) => set('returnCondition', e.target.value)}>
              {['Good', 'Fair', 'Damaged', 'Lost'].map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="field-group">
            <label className="field-label">Notes (optional)</label>
            <textarea className="field-textarea" value={form.notes} onChange={(e) => set('notes', e.target.value)} />
          </div>
        </form>
      )}

      {!loading && (isCheckout || activeAssignment) && (
        <div className="modal-foot" style={{ padding: 0, border: 'none', marginTop: 'var(--sp-4)' }}>
          <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" form="assign-form" className="btn-solid" disabled={saving}>
            {saving ? 'Saving…' : isCheckout ? 'Assign' : 'Check in'}
          </button>
        </div>
      )}
    </Modal>
  );
}
