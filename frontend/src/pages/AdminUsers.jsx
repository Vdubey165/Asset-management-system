import { useEffect, useState, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import Sidebar from '../components/Sidebar';
import Topbar from '../components/Topbar';
import Modal from '../components/Modal';
import { IconPlus } from '../components/icons';
import { userApi } from '../api/client';
import '../styles/dashboard.css';
import '../styles/login.css';

const ROLES = ['Admin', 'Asset Manager', 'Employee'];

export default function AdminUsers() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [addOpen, setAddOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await userApi.list();
      setUsers(res.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function toggleStatus(u) {
    const nextStatus = u.Status === 'Active' ? 'Inactive' : 'Active';
    if (!confirm(`${nextStatus === 'Inactive' ? 'Deactivate' : 'Reactivate'} ${u.FullName}?`)) return;
    try {
      await userApi.setStatus(u.UserID, nextStatus);
      load();
    } catch (err) {
      alert(err.message);
    }
  }

  async function handleResetPassword(u) {
    if (!confirm(`Reset ${u.FullName}'s password? Their current password will stop working immediately.`)) return;
    try {
      const res = await userApi.resetPassword(u.UserID);
      alert(`New temporary password for ${u.FullName}:\n\n${res.tempPassword}\n\nShare this with them directly - it won't be shown again.`);
    } catch (err) {
      alert(err.message);
    }
  }

  return (
    <div className="app-shell">
      <Sidebar role="Admin" />
      <div className="main-col">
        <Topbar title="Users" />
        <main className="content">
          <div className="page-head-row">
            <div>
              <div className="page-eyebrow">Admin</div>
              <h1 className="page-heading">Users</h1>
              <p className="page-subheading" style={{ marginBottom: 0 }}>
                {users.length} account{users.length === 1 ? '' : 's'}, across all roles.
              </p>
            </div>
            <button className="btn-solid" onClick={() => setAddOpen(true)}>
              <IconPlus /> New user
            </button>
          </div>

          {error && <div className="form-banner" style={{ maxWidth: 480 }}>{error}</div>}

          <div className="panel">
            <div className="panel-head">
              <span className="panel-title">All users</span>
              <span className="panel-meta">{loading ? 'Loading…' : `${users.length} total`}</span>
            </div>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Username</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Created</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {loading && (
                  <tr><td colSpan={7}>Loading users&hellip;</td></tr>
                )}
                {!loading && users.map((u) => (
                  <tr key={u.UserID}>
                    <td>{u.FullName}</td>
                    <td className="mono">{u.Username}</td>
                    <td>{u.Email}</td>
                    <td>{u.Role}</td>
                    <td>
                      <span className={`status-dot ${u.Status === 'Active' ? 'success' : 'fail'}`}>{u.Status}</span>
                    </td>
                    <td>{new Date(u.CreatedDate).toLocaleDateString()}</td>
                    <td>
                      <button
                        className="btn-ghost"
                        style={{ padding: '5px 10px', marginRight: 'var(--sp-2)' }}
                        onClick={() => handleResetPassword(u)}
                      >
                        Reset password
                      </button>
                      <button
                        className="btn-ghost"
                        style={{ padding: '5px 10px' }}
                        disabled={u.UserID === currentUser?.id}
                        title={u.UserID === currentUser?.id ? "You can't deactivate your own account" : ''}
                        onClick={() => toggleStatus(u)}
                      >
                        {u.Status === 'Active' ? 'Deactivate' : 'Reactivate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </main>
      </div>

      {addOpen && (
        <NewUserModal onClose={() => setAddOpen(false)} onSaved={() => { setAddOpen(false); load(); }} />
      )}
    </div>
  );
}

function NewUserModal({ onClose, onSaved }) {
  const [form, setForm] = useState({ fullName: '', username: '', email: '', password: '', role: 'Employee' });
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
      await userApi.create(form);
      onSaved();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title="New user" onClose={onClose}>
      {error && <div className="form-banner">{error}</div>}
      <form onSubmit={handleSubmit} id="new-user-form">
        <div className="field-group">
          <label className="field-label">Full name</label>
          <input className="field-input" required value={form.fullName} onChange={(e) => set('fullName', e.target.value)} />
        </div>
        <div className="field-group">
          <label className="field-label">Username</label>
          <input className="field-input" required value={form.username} onChange={(e) => set('username', e.target.value)} />
        </div>
        <div className="field-group">
          <label className="field-label">Email</label>
          <input className="field-input" type="email" required value={form.email} onChange={(e) => set('email', e.target.value)} />
        </div>
        <div className="field-group">
          <label className="field-label">Temporary password</label>
          <input className="field-input" type="password" required minLength={8} value={form.password}
            onChange={(e) => set('password', e.target.value)} />
          <div className="field-hint">At least 8 characters. Share this with them directly - there's no reset-by-email flow yet.</div>
        </div>
        <div className="field-group">
          <label className="field-label">Role</label>
          <select className="field-select" value={form.role} onChange={(e) => set('role', e.target.value)}>
            {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>
      </form>
      <div className="modal-foot" style={{ padding: 0, border: 'none', marginTop: 'var(--sp-4)' }}>
        <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
        <button type="submit" form="new-user-form" className="btn-solid" disabled={saving}>
          {saving ? 'Creating…' : 'Create user'}
        </button>
      </div>
    </Modal>
  );
}
