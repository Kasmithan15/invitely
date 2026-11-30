import { useRef, useState } from 'react';
import { api } from '../api.js';
import { Modal, useLoad } from './ui.jsx';

export function UploadButton({ eventId, onUploaded, label = 'Upload image' }) {
  const input = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const upload = async (file) => {
    if (!file) return;
    setBusy(true);
    setError('');
    const fd = new FormData();
    fd.append('file', file);
    if (eventId) fd.append('eventId', eventId);
    try {
      const { media } = await api.post('/admin/media', fd);
      onUploaded?.(media);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
      if (input.current) input.current.value = '';
    }
  };
  return (
    <span className="row">
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/gif" hidden onChange={(e) => upload(e.target.files[0])} />
      <button type="button" className="btn sm" disabled={busy} onClick={() => input.current.click()}>{busy ? 'Uploading…' : label}</button>
      {error && <span className="error small">{error}</span>}
    </span>
  );
}

// Choose one (or several) images from the central media library, or upload new ones
export default function MediaPicker({ multiple, selected = [], eventId, onDone, onClose }) {
  const { data, reload } = useLoad(() => api.get('/admin/media'), []);
  const [picked, setPicked] = useState(selected);
  const toggle = (url) => {
    if (!multiple) return onDone([url]);
    setPicked((p) => (p.includes(url) ? p.filter((u) => u !== url) : [...p, url]));
  };
  return (
    <Modal title={multiple ? 'Choose photos' : 'Choose an image'} onClose={onClose} wide>
      <div className="spread">
        <span className="muted small">JPEG, PNG, WebP or GIF up to 5 MB.</span>
        <UploadButton eventId={eventId} onUploaded={(m) => { reload(); if (multiple) setPicked((p) => [...p, m.url]); else onDone([m.url]); }} />
      </div>
      <div className="media-grid">
        {(data?.media || []).map((m) => (
          <figure key={m.id} className={picked.includes(m.url) ? 'sel' : ''}>
            <button type="button" className="pick" onClick={() => toggle(m.url)} aria-pressed={picked.includes(m.url)}>
              <img src={m.url} alt={m.file_name} loading="lazy" />
            </button>
            <figcaption className="muted">{m.file_name}</figcaption>
          </figure>
        ))}
      </div>
      {data && data.media.length === 0 && <p className="empty">The library is empty. Upload the first image.</p>}
      {multiple && (
        <div className="row" style={{ justifyContent: 'flex-end' }}>
          <span className="muted small">{picked.length} selected</span>
          <button type="button" className="btn primary" onClick={() => onDone(picked)}>Use selected</button>
        </div>
      )}
    </Modal>
  );
}
