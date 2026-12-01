import { useRef, useState } from 'react';
import { api } from '../api.js';
import { imageUrl } from '../invitations/shared/index.jsx';
import { toast, useLoad } from './ui.jsx';

const TIPS = {
  heroPhoto: 'Your best photo together. It appears behind the palace doors and the camera slowly glides towards it.',
  gallery: 'Add as many photos as you like. They cross-fade one after another.',
  backgroundPhoto: 'A wide landscape photo of the venue or a scene. No people needed.',
  groomPhoto: 'Full-body picture facing right, with the background removed (PNG). He walks in from the left.',
  bridePhoto: 'Full-body picture facing left, with the background removed (PNG). She walks in from the right.',
  couplePhoto: 'One picture of you both, with the background removed (PNG). Used if groom and bride pictures are not added.',
};

function Slot({ base, photo, onChange }) {
  const input = useRef(null);
  const [busy, setBusy] = useState(false);
  const upload = async (file) => {
    if (!file) return;
    setBusy(true);
    const fd = new FormData();
    fd.append('file', file);
    try {
      const res = await api.post(`${base}/photos/${photo.key}`, fd);
      onChange(res.photos);
      toast('Picture added to your invitation');
    } catch (e) {
      toast(e.message);
    } finally {
      setBusy(false);
      if (input.current) input.current.value = '';
    }
  };
  const remove = async (url) => {
    const res = await api.del(`${base}/photos/${photo.key}${url ? `?url=${encodeURIComponent(url)}` : ''}`);
    onChange(res.photos);
  };
  const values = photo.type === 'images' ? photo.value : photo.value ? [photo.value] : [];
  const label = photo.label.split(' (')[0].split(',')[0];
  return (
    <div className="photo-slot">
      <div>
        <b>{label}</b>
        <p className="small muted">{TIPS[photo.key] || (photo.type === 'images' ? 'Add as many photos as you like.' : 'JPEG, PNG or WebP.')}</p>
      </div>
      <div className="photo-thumbs">
        {values.map((url) => (
          <figure key={url} className="checker">
            <img src={imageUrl(url)} alt={label} />
            <button type="button" className="btn sm danger" onClick={() => remove(photo.type === 'images' ? url : '')}>Remove</button>
          </figure>
        ))}
        {(photo.type === 'images' || !values.length) && (
          <button type="button" className="photo-add" disabled={busy} onClick={() => input.current.click()}>
            {busy ? 'Uploading…' : '+ Add picture'}
          </button>
        )}
        {photo.type === 'image' && values.length > 0 && (
          <button type="button" className="btn sm" disabled={busy} onClick={() => input.current.click()}>{busy ? 'Uploading…' : 'Replace'}</button>
        )}
      </div>
      <input ref={input} type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden onChange={(e) => upload(e.target.files[0])} />
    </div>
  );
}

// Customer: add your own pictures (couple, groom, bride, background, album) to an invitation
export default function PhotoManager({ base, link }) {
  const { data, error } = useLoad(() => api.get(`${base}/photos`), [base]);
  const [photos, setPhotos] = useState(null);
  const list = photos || data?.photos;
  if (error) return <p className="error">{error}</p>;
  if (!list) return <div className="page-loading">Loading…</div>;
  if (!list.length) return <div className="card empty">This design has no picture slots.</div>;
  return (
    <div className="stack">
      <p className="muted" style={{ margin: 0 }}>
        Add your own pictures and they appear on your invitation straight away.
        {link && <> <a href={link} target="_blank" rel="noreferrer">Open the invitation</a> to see them.</>}
        {' '}Tip: for people, a picture with the background removed (PNG) looks best. Free sites such as remove.bg do this.
      </p>
      {list.map((p) => <Slot key={p.key} base={base} photo={p} onChange={setPhotos} />)}
    </div>
  );
}
