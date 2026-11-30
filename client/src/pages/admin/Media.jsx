import { api } from '../../api.js';
import { UploadButton } from '../../components/MediaPicker.jsx';
import { copyText, toast, useLoad } from '../../components/ui.jsx';

const kb = (n) => (n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.round(n / 1024)} KB`);

export default function Media() {
  const { data, error, reload } = useLoad(() => api.get('/admin/media'), []);
  const remove = async (m) => {
    if (!window.confirm('Delete this image? Invitations using it will show no image.')) return;
    await api.del(`/admin/media/${m.id}`);
    toast('Image deleted');
    reload();
  };
  return (
    <>
      <div className="page-head">
        <div><h1>Media library</h1><p>One central store for photos and logos used across all invitations.</p></div>
        <UploadButton onUploaded={() => { toast('Uploaded'); reload(); }} />
      </div>
      {error && <p className="error">{error}</p>}
      <div className="media-grid">
        {(data?.media || []).map((m) => (
          <figure key={m.id}>
            <img src={m.url} alt={m.file_name} loading="lazy" />
            <figcaption>
              <span title={m.file_name} style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{m.file_name}</span>
              <span className="muted">{kb(m.size)}{m.event_title ? ` · ${m.event_title}` : ''}</span>
              <span className="row" style={{ gap: 6 }}>
                <button className="btn sm" onClick={() => copyText(new URL(m.url, window.location.origin).href)}>Copy URL</button>
                <button className="btn sm danger" onClick={() => remove(m)}>Delete</button>
              </span>
            </figcaption>
          </figure>
        ))}
      </div>
      {data && data.media.length === 0 && <div className="card empty">No images yet. Upload photos and logos here, then pick them in the invitation editor.</div>}
    </>
  );
}
