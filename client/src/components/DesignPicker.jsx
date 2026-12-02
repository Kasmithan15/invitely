import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { previewSrc } from '../pages/Home.jsx';
import { toast, useLoad } from './ui.jsx';

// Customer: choose between the designs available for this event type. Details and photos carry over.
export default function DesignPicker({ base, onChanged }) {
  const { data, error, reload } = useLoad(() => api.get(`${base}/designs`), [base]);
  const [busy, setBusy] = useState('');
  if (error) return <p className="error">{error}</p>;
  if (!data) return <div className="page-loading">Loading designs…</div>;
  const choose = async (d) => {
    setBusy(d.id);
    try {
      await api.patch(`${base}/design`, { templateId: d.id });
      toast(`Your invitation now uses ${d.name}`);
      reload();
      onChanged?.();
    } catch (e) {
      toast(e.message);
    } finally {
      setBusy('');
    }
  };
  return (
    <div className="stack">
      <p className="muted" style={{ margin: 0 }}>To change names, dates and colours with a live preview, use <b>Edit invitation</b> at the top. Pick the look you like. Your names, dates, schedule and photos stay the same; only the design changes. Your invitation link stays the same too.</p>
      <div className="design-pick">
        {data.designs.map((d) => {
          const current = d.id === data.current;
          return (
            <article key={d.id} className={`design-opt${current ? ' current' : ''}`}>
              <Link className="design-opt-img" to={`/preview/${d.key}`} target="_blank" aria-label={`Preview ${d.name}`}>
                <img src={previewSrc(d.key)} alt="" loading="lazy" />
              </Link>
              <div className="design-opt-body">
                <h3>{d.name}</h3>
                <p className="small muted">{d.description}</p>
                {current ? <span className="badge published">Current design</span> : (
                  <button className="btn sm primary" disabled={Boolean(busy)} onClick={() => choose(d)}>{busy === d.id ? 'Applying…' : 'Use this design'}</button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
