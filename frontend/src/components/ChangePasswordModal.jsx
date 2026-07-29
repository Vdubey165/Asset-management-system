import { useState } from 'react';
import Modal from './Modal';
import { authApi } from '../api/client';

export default function ChangePasswordModal({ onClose }) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirm) {
      setError("New passwords don't match.");
      return;
    }

    setSaving(true);
    try {
      await authApi.changePassword(currentPassword, newPassword);
      setSuccess(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title="Change password" onClose={onClose}>
      {success ? (
        <>
          <p style={{ fontSize: 'var(--fs-sm)', color: 'var(--gray-500)' }}>
            Your password has been updated.
          </p>
          <div className="modal-foot" style={{ padding: 0, border: 'none', marginTop: 'var(--sp-4)' }}>
            <button type="button" className="btn-solid" onClick={onClose}>Done</button>
          </div>
        </>
      ) : (
        <>
          {error && <div className="form-banner">{error}</div>}
          <form onSubmit={handleSubmit} id="change-password-form">
            <div className="field-group">
              <label className="field-label">Current password</label>
              <input className="field-input" type="password" required autoComplete="current-password"
                value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
            </div>
            <div className="field-group">
              <label className="field-label">New password</label>
              <input className="field-input" type="password" required minLength={8} autoComplete="new-password"
                value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
            </div>
            <div className="field-group">
              <label className="field-label">Confirm new password</label>
              <input className="field-input" type="password" required minLength={8} autoComplete="new-password"
                value={confirm} onChange={(e) => setConfirm(e.target.value)} />
            </div>
          </form>
          <div className="modal-foot" style={{ padding: 0, border: 'none', marginTop: 'var(--sp-4)' }}>
            <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" form="change-password-form" className="btn-solid" disabled={saving}>
              {saving ? 'Updating…' : 'Update password'}
            </button>
          </div>
        </>
      )}
    </Modal>
  );
}
