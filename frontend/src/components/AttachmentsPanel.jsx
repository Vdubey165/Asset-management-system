import { useEffect, useState } from 'react';
import { IconPaperclip, IconPlus, IconTrash, IconX } from './icons';
import { attachmentApi } from '../api/client';

/**
 * Embeddable attachments list for any entity the backend supports
 * (Asset, MaintenanceRecord, AssetRequest). Stores a name + URL, not a
 * raw uploaded file - there's no file storage backend (S3 etc.) wired
 * up, so this expects a link to something already hosted (Google Drive,
 * Dropbox, etc.) rather than a real upload widget.
 */
export default function AttachmentsPanel({ entityType, entityId, canAdd, canDelete }) {
  const [attachments, setAttachments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [addingOpen, setAddingOpen] = useState(false);
  const [form, setForm] = useState({ fileName: '', fileUrl: '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!entityId) return;
    setLoading(true);
    attachmentApi.listForEntity(entityType, entityId)
      .then((res) => setAttachments(res.data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [entityType, entityId]);

  async function handleAdd(e) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await attachmentApi.add({ entityType, entityId, fileName: form.fileName, fileUrl: form.fileUrl });
      const res = await attachmentApi.listForEntity(entityType, entityId);
      setAttachments(res.data);
      setForm({ fileName: '', fileUrl: '' });
      setAddingOpen(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleRemove(id) {
    if (!confirm('Remove this attachment?')) return;
    try {
      await attachmentApi.remove(id);
      setAttachments((prev) => prev.filter((a) => a.AttachmentID !== id));
    } catch (err) {
      setError(err.message);
    }
  }

  if (!entityId) return null;

  return (
    <div style={{ marginTop: 'var(--sp-2)' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--sp-2)' }}>
        <label className="field-label" style={{ margin: 0 }}>Attachments</label>
        {canAdd && !addingOpen && (
          <button type="button" className="btn-icon-ghost" onClick={() => setAddingOpen(true)} aria-label="Add attachment">
            <IconPlus />
          </button>
        )}
      </div>

      {error && <div className="form-banner" style={{ marginBottom: 'var(--sp-2)' }}>{error}</div>}

      {addingOpen && (
        <form onSubmit={handleAdd} style={{ display: 'flex', gap: 6, marginBottom: 'var(--sp-3)' }}>
          <input
            className="field-input"
            placeholder="File name (e.g. Invoice.pdf)"
            required
            value={form.fileName}
            onChange={(e) => setForm((f) => ({ ...f, fileName: e.target.value }))}
            style={{ flex: 1 }}
          />
          <input
            className="field-input"
            placeholder="Link (Drive, Dropbox, etc.)"
            required
            type="url"
            value={form.fileUrl}
            onChange={(e) => setForm((f) => ({ ...f, fileUrl: e.target.value }))}
            style={{ flex: 1.4 }}
          />
          <button type="submit" className="btn-solid" disabled={saving} style={{ padding: '10px 14px' }}>
            {saving ? '…' : 'Add'}
          </button>
          <button type="button" className="btn-icon-ghost" onClick={() => setAddingOpen(false)} aria-label="Cancel">
            <IconX />
          </button>
        </form>
      )}

      {loading ? (
        <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--gray-400)' }}>Loading…</div>
      ) : attachments.length === 0 ? (
        <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--gray-400)', display: 'flex', alignItems: 'center', gap: 6 }}>
          <IconPaperclip style={{ width: 14, height: 14 }} /> No attachments yet.
        </div>
      ) : (
        <div style={{ border: '1px solid var(--gray-200)', borderRadius: 'var(--radius-sm)' }}>
          {attachments.map((a) => (
            <div key={a.AttachmentID} className="simple-list-item">
              <a href={a.FileUrl} target="_blank" rel="noreferrer" className="simple-list-item-name" style={{ color: 'var(--navy-600)', display: 'flex', alignItems: 'center', gap: 6 }}>
                <IconPaperclip style={{ width: 13, height: 13 }} /> {a.FileName}
              </a>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span className="simple-list-item-meta">{a.UploadedByName}</span>
                {canDelete && (
                  <button type="button" className="btn-icon-ghost" onClick={() => handleRemove(a.AttachmentID)} aria-label="Remove">
                    <IconTrash style={{ width: 13, height: 13 }} />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
