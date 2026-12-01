import { Link } from 'react-router-dom';
import { api, CATEGORY_LABEL } from '../../api.js';
import { toast, useLoad } from '../../components/ui.jsx';
import { SWATCH } from '../../invitations/registry.js';
import { previewSrc } from '../Home.jsx';

export default function Templates() {
  const { data, error, reload } = useLoad(() => api.get('/admin/templates'), []);

  const toggle = async (t) => {
    await api.patch(`/admin/templates/${t.id}`, { is_active: !t.is_active });
    toast(t.is_active ? 'Design hidden from new invitations' : 'Design available again');
    reload();
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Designs</h1>
          <p>Reusable templates. Each one can power any number of customers’ invitations at the same time.</p>
        </div>
      </div>
      {error && <p className="error">{error}</p>}
      <div className="cards">
        {(data?.templates || []).map((t) => (
          <article key={t.id} className="tcard" style={{ opacity: t.is_active ? 1 : 0.6 }}>
            <div className="swatch" style={{ background: SWATCH[t.category], height: 180 }}><img src={previewSrc(t.key)} alt={`${t.name} preview`} /></div>
            <div className="body">
              <div className="spread">
                <span className="badge">{CATEGORY_LABEL[t.category]}</span>
                <span className="small muted">Used by {t.usage_count} invitation{t.usage_count === 1 ? '' : 's'}</span>
              </div>
              <p className="muted" style={{ margin: 0 }}>{t.description}</p>
              <p className="small muted" style={{ margin: 0 }}>
                {t.field_schema.reduce((n, g) => n + g.fields.length, 0)} editable fields · {Object.keys(t.default_theme).length} colours
              </p>
              <div className="row">
                <Link className="btn sm" to={`/preview/${t.key}`} target="_blank">Preview</Link>
                <Link className="btn sm primary" to={`/admin/events/new?template=${t.id}`}>Use design</Link>
                <button className="btn sm ghost" onClick={() => toggle(t)}>{t.is_active ? 'Hide' : 'Show'}</button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
