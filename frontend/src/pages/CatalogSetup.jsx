import { useEffect, useState, useCallback } from 'react';
import Sidebar from '../components/Sidebar';
import Topbar from '../components/Topbar';
import Modal from '../components/Modal';
import { EmptyState } from '../components/StatCard';
import { IconPlus, IconFolder } from '../components/icons';
import { catalogApi } from '../api/client';
import '../styles/dashboard.css';
import '../styles/login.css';

const TABS = [
  { key: 'manufacturers', label: 'Manufacturers' },
  { key: 'categories', label: 'Categories' },
  { key: 'models', label: 'Models' },
  { key: 'vendors', label: 'Vendors' },
  { key: 'locations', label: 'Locations' },
  { key: 'departments', label: 'Departments' }
];

export default function CatalogSetup() {
  const [activeTab, setActiveTab] = useState('manufacturers');
  const [data, setData] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [manufacturers, categories, models, vendors, locations, departments] = await Promise.all([
        catalogApi.manufacturers(),
        catalogApi.categories(),
        catalogApi.models(),
        catalogApi.vendors(),
        catalogApi.locations(),
        catalogApi.departments()
      ]);
      setData({
        manufacturers: manufacturers.data,
        categories: categories.data,
        models: models.data,
        vendors: vendors.data,
        locations: locations.data,
        departments: departments.data
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadAll(); }, [loadAll]);

  return (
    <div className="app-shell">
      <Sidebar role="Admin" />
      <div className="main-col">
        <Topbar title="Catalog" />
        <main className="content">
          <div className="page-head-row">
            <div>
              <div className="page-eyebrow">Admin</div>
              <h1 className="page-heading">Catalog setup</h1>
              <p className="page-subheading" style={{ marginBottom: 0 }}>
                Reference data assets are built from - set this up before adding inventory.
              </p>
            </div>
            <button className="btn-solid" onClick={() => setModalOpen(true)}>
              <IconPlus /> Add {TABS.find((t) => t.key === activeTab)?.label.replace(/s$/, '')}
            </button>
          </div>

          {error && <div className="form-banner" style={{ maxWidth: 480 }}>{error}</div>}

          <div className="tab-row">
            {TABS.map((tab) => (
              <button
                key={tab.key}
                className={`tab-btn${activeTab === tab.key ? ' active' : ''}`}
                onClick={() => setActiveTab(tab.key)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="panel">
            <div className="panel-head">
              <span className="panel-title">{TABS.find((t) => t.key === activeTab)?.label}</span>
              <span className="panel-meta">{loading ? 'Loading…' : `${(data[activeTab] || []).length} total`}</span>
            </div>

            {!loading && (data[activeTab] || []).length === 0 && (
              <EmptyState
                icon={IconFolder}
                title="Nothing here yet"
                body={`Add your first ${TABS.find((t) => t.key === activeTab)?.label.toLowerCase().replace(/s$/, '')} to get started.`}
              />
            )}

            {!loading && (data[activeTab] || []).map((item) => (
              <CatalogRow key={rowKey(activeTab, item)} type={activeTab} item={item} />
            ))}
          </div>
        </main>
      </div>

      {modalOpen && (
        <AddCatalogModal
          type={activeTab}
          catalog={data}
          onClose={() => setModalOpen(false)}
          onSaved={() => { setModalOpen(false); loadAll(); }}
        />
      )}
    </div>
  );
}

function rowKey(type, item) {
  const idField = {
    manufacturers: 'ManufacturerID', categories: 'CategoryID', models: 'ModelID',
    vendors: 'VendorID', locations: 'LocationID', departments: 'DepartmentID'
  }[type];
  return item[idField];
}

function CatalogRow({ type, item }) {
  switch (type) {
    case 'manufacturers':
      return (
        <div className="simple-list-item">
          <span className="simple-list-item-name">{item.Name}</span>
          {item.SupportUrl && <span className="simple-list-item-meta">{item.SupportUrl}</span>}
        </div>
      );
    case 'categories':
      return (
        <div className="simple-list-item">
          <span className="simple-list-item-name">{item.Name}</span>
          <span className="simple-list-item-meta">
            {item.ParentCategoryName ? `Under ${item.ParentCategoryName}` : 'Top-level'}
          </span>
        </div>
      );
    case 'models':
      return (
        <div className="simple-list-item">
          <span className="simple-list-item-name">{item.ManufacturerName} {item.ModelName}</span>
          <span className="simple-list-item-meta">{item.CategoryName}{item.ModelNumber ? ` · ${item.ModelNumber}` : ''}</span>
        </div>
      );
    case 'vendors':
      return (
        <div className="simple-list-item">
          <span className="simple-list-item-name">{item.Name}</span>
          <span className="simple-list-item-meta">{item.ContactEmail || item.ContactPhone || ''}</span>
        </div>
      );
    case 'locations':
      return (
        <div className="simple-list-item">
          <span className="simple-list-item-name">{item.Name}</span>
          <span className="simple-list-item-meta">{[item.City, item.Country].filter(Boolean).join(', ')}</span>
        </div>
      );
    case 'departments':
      return (
        <div className="simple-list-item">
          <span className="simple-list-item-name">{item.Name}</span>
        </div>
      );
    default:
      return null;
  }
}

function AddCatalogModal({ type, catalog, onClose, onSaved }) {
  const [form, setForm] = useState({});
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
      if (type === 'manufacturers') await catalogApi.addManufacturer(form);
      else if (type === 'categories') await catalogApi.addCategory(form);
      else if (type === 'models') await catalogApi.addModel(form);
      else if (type === 'vendors') await catalogApi.addVendor(form);
      else if (type === 'locations') await catalogApi.addLocation(form);
      else if (type === 'departments') await catalogApi.addDepartment(form.name);
      onSaved();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  const label = { manufacturers: 'manufacturer', categories: 'category', models: 'model', vendors: 'vendor', locations: 'location', departments: 'department' }[type];

  return (
    <Modal title={`Add ${label}`} onClose={onClose}>
      {error && <div className="form-banner">{error}</div>}
      <form onSubmit={handleSubmit} id="catalog-form">
        {type === 'manufacturers' && (
          <>
            <div className="field-group">
              <label className="field-label">Name</label>
              <input className="field-input" required onChange={(e) => set('name', e.target.value)} />
            </div>
            <div className="field-group">
              <label className="field-label">Support URL (optional)</label>
              <input className="field-input" onChange={(e) => set('supportUrl', e.target.value)} />
            </div>
          </>
        )}

        {type === 'categories' && (
          <>
            <div className="field-group">
              <label className="field-label">Name</label>
              <input className="field-input" required onChange={(e) => set('name', e.target.value)} />
            </div>
            <div className="field-group">
              <label className="field-label">Parent category (optional)</label>
              <select className="field-select" onChange={(e) => set('parentCategoryId', e.target.value || null)}>
                <option value="">None - top level</option>
                {(catalog.categories || []).map((c) => (
                  <option key={c.CategoryID} value={c.CategoryID}>{c.Name}</option>
                ))}
              </select>
            </div>
          </>
        )}

        {type === 'models' && (
          <>
            <div className="field-group">
              <label className="field-label">Manufacturer</label>
              <select className="field-select" required onChange={(e) => set('manufacturerId', e.target.value)}>
                <option value="">Select…</option>
                {(catalog.manufacturers || []).map((m) => (
                  <option key={m.ManufacturerID} value={m.ManufacturerID}>{m.Name}</option>
                ))}
              </select>
            </div>
            <div className="field-group">
              <label className="field-label">Category</label>
              <select className="field-select" required onChange={(e) => set('categoryId', e.target.value)}>
                <option value="">Select…</option>
                {(catalog.categories || []).map((c) => (
                  <option key={c.CategoryID} value={c.CategoryID}>{c.Name}</option>
                ))}
              </select>
            </div>
            <div className="field-group">
              <label className="field-label">Model name</label>
              <input className="field-input" required placeholder="e.g. XPS 15 9530" onChange={(e) => set('modelName', e.target.value)} />
            </div>
            <div className="field-group">
              <label className="field-label">Model number (optional)</label>
              <input className="field-input" onChange={(e) => set('modelNumber', e.target.value)} />
            </div>
          </>
        )}

        {type === 'vendors' && (
          <>
            <div className="field-group">
              <label className="field-label">Name</label>
              <input className="field-input" required onChange={(e) => set('name', e.target.value)} />
            </div>
            <div className="field-group">
              <label className="field-label">Contact email (optional)</label>
              <input className="field-input" type="email" onChange={(e) => set('contactEmail', e.target.value)} />
            </div>
            <div className="field-group">
              <label className="field-label">Contact phone (optional)</label>
              <input className="field-input" onChange={(e) => set('contactPhone', e.target.value)} />
            </div>
          </>
        )}

        {type === 'locations' && (
          <>
            <div className="field-group">
              <label className="field-label">Name</label>
              <input className="field-input" required placeholder="e.g. HQ - 4th Floor" onChange={(e) => set('name', e.target.value)} />
            </div>
            <div className="field-group">
              <label className="field-label">City (optional)</label>
              <input className="field-input" onChange={(e) => set('city', e.target.value)} />
            </div>
            <div className="field-group">
              <label className="field-label">Country (optional)</label>
              <input className="field-input" onChange={(e) => set('country', e.target.value)} />
            </div>
          </>
        )}

        {type === 'departments' && (
          <div className="field-group">
            <label className="field-label">Name</label>
            <input className="field-input" required onChange={(e) => set('name', e.target.value)} />
          </div>
        )}
      </form>

      <div className="modal-foot" style={{ padding: 0, border: 'none', marginTop: 'var(--sp-2)' }}>
        <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
        <button type="submit" form="catalog-form" className="btn-solid" disabled={saving}>
          {saving ? 'Saving…' : 'Save'}
        </button>
      </div>
    </Modal>
  );
}
