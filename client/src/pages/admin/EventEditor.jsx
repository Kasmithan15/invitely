import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api, CATEGORY_LABEL } from '../../api.js';
import FieldForm from '../../components/FieldForm.jsx';
import useFollowPreview from '../../components/followPreview.js';
import { CopyLink, toast } from '../../components/ui.jsx';
import InvitationView from '../../invitations/InvitationView.jsx';

const THEME_LABEL = {
  primary: 'Main colour', accent: 'Accent', background: 'Background', flower: 'Flowers', leaf: 'Leaves',
  balloon1: 'Balloon 1', balloon2: 'Balloon 2', balloon3: 'Balloon 3', stone: 'Gem stone', paper: 'Paper', highlight: 'Highlight', blush: 'Blush', sage: 'Sage', outfit: 'Bride’s outfit', wall: 'Wall', petal: 'Petals',
};

export default function EventEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [search] = useSearchParams();
  const [templates, setTemplates] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [form, setForm] = useState(null);
  const [saved, setSaved] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [frame, setFrame] = useState('phone');
  const [replay, setReplay] = useState(0);
  const [showIntro, setShowIntro] = useState(false);

  useEffect(() => {
    Promise.all([api.get('/admin/templates'), api.get('/admin/customers'), id ? api.get(`/admin/events/${id}`) : null]).then(
      ([t, c, e]) => {
        setTemplates(t.templates);
        setCustomers(c.customers);
        if (e) {
          const ev = e.event;
          setSaved(ev);
          setForm({ customerId: ev.customer_id, templateId: ev.template_id, title: ev.title, status: ev.status, rsvpDeadline: ev.rsvp_deadline || '', details: ev.details, theme: ev.theme });
        } else {
          const wanted = search.get('template');
          const first = t.templates.find((x) => x.id === wanted) || t.templates.find((x) => x.is_active) || t.templates[0];
          setForm({ customerId: c.customers[0]?.id || '', templateId: first.id, title: '', status: 'draft', rsvpDeadline: '', details: first.default_details, theme: first.default_theme });
        }
      },
      (err) => setError(err.message),
    );
  }, [id]);

  const template = useMemo(() => templates.find((t) => t.id === form?.templateId), [templates, form?.templateId]);
  const { frame: previewFrame, label: editingLabel, formProps } = useFollowPreview(template?.field_schema);

  if (error && !form) return <p className="error">{error}</p>;
  if (!form || !template) return <div className="page-loading">Loading editor…</div>;

  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v?.target ? v.target.value : v }));

  const changeTemplate = (templateId) => {
    const t = templates.find((x) => x.id === templateId);
    // Keep anything the admin already typed that the new design also uses; fill the rest with the design's samples
    const keep = Object.fromEntries(Object.entries(form.details).filter(([k, v]) => k in t.default_details && v !== '' && !(Array.isArray(v) && !v.length)));
    setForm((f) => ({ ...f, templateId, details: { ...t.default_details, ...(f.templateId === templateId ? f.details : keep) }, theme: t.default_theme }));
  };

  const save = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const body = { ...form, rsvpDeadline: form.rsvpDeadline || null };
      const res = id ? await api.patch(`/admin/events/${id}`, body) : await api.post('/admin/events', body);
      setSaved(res.event);
      setForm((f) => ({ ...f, details: res.event.details, theme: res.event.theme }));
      toast(form.status === 'published' ? 'Saved and published' : 'Saved');
      if (!id) navigate(`/admin/events/${res.event.id}/edit`, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const invitation = {
    event: { title: form.title || template.name, slug: saved?.slug || 'preview', template_key: template.key, category: template.category, details: form.details, theme: form.theme, rsvp_deadline: form.rsvpDeadline, rsvpOpen: true },
    guest: null,
    rsvp: null,
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{id ? 'Edit invitation' : 'New invitation'}</h1>
          <p>Fill in the details on the left; the preview updates as you type.</p>
        </div>
        {saved && <Link className="btn" to={`/admin/events/${saved.id}`}>View replies</Link>}
      </div>

      {saved?.status === 'published' && <CopyLink link={saved.link} />}

      <div className={`editor${frame === 'desktop' ? ' wide' : ''}`}>
        <form className="stack" onSubmit={save} {...formProps} onChange={() => showIntro && setShowIntro(false)}>
          <fieldset>
            <legend>Invitation</legend>
            <label className="field">Title (shown in portals and the browser tab)<input id="e-title" required value={form.title} onChange={set('title')} placeholder="e.g. Aria & Samuel Wedding" /></label>
            <div className="grid2">
              <label className="field">Customer
                <select id="e-customer" required value={form.customerId} onChange={set('customerId')}>
                  {customers.length === 0 && <option value="">Add a customer first</option>}
                  {customers.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.email})</option>)}
                </select>
              </label>
              <label className="field">Design
                <select id="e-template" value={form.templateId} onChange={(e) => changeTemplate(e.target.value)}>
                  {templates.filter((t) => t.is_active || t.id === form.templateId).map((t) => (
                    <option key={t.id} value={t.id}>{CATEGORY_LABEL[t.category]} · {t.name}</option>
                  ))}
                </select>
              </label>
              <label className="field">Status
                <select id="e-status" value={form.status} onChange={set('status')}>
                  <option value="draft">Draft (link not live)</option>
                  <option value="published">Published (guests can open and reply)</option>
                  <option value="closed">Closed (visible, replies closed)</option>
                </select>
              </label>
              <label className="field">Reply deadline (optional)<input id="e-deadline" type="date" value={form.rsvpDeadline} onChange={set('rsvpDeadline')} /></label>
            </div>
          </fieldset>

          <FieldForm schema={template.field_schema} values={form.details} onChange={set('details')} eventId={saved?.id} />

          <fieldset>
            <legend>Colours</legend>
            <div className="row">
              {Object.keys(template.default_theme).map((k) => (
                <label key={k} className="field" style={{ width: 'auto' }}>
                  {THEME_LABEL[k] || k}
                  <input type="color" value={form.theme[k] || template.default_theme[k]} onChange={(e) => setForm((f) => ({ ...f, theme: { ...f.theme, [k]: e.target.value } }))} />
                </label>
              ))}
              <button type="button" className="btn sm" style={{ alignSelf: 'end' }} onClick={() => setForm((f) => ({ ...f, theme: template.default_theme }))}>Reset colours</button>
            </div>
          </fieldset>

          {error && <p className="error" role="alert">{error}</p>}
          <div className="row" style={{ position: 'sticky', bottom: 0, background: 'var(--bg)', padding: '12px 0' }}>
            <button className="btn primary" disabled={busy || !customers.length}>{busy ? 'Saving…' : 'Save invitation'}</button>
            <Link className="btn" to="/admin/events">Back to list</Link>
          </div>
        </form>

        <div className="preview-col">
          <div className="spread">
            <div className="tabs" style={{ border: 0 }}>
              <button type="button" className={frame === 'phone' ? 'on' : ''} onClick={() => setFrame('phone')}>Phone</button>
              <button type="button" className={frame === 'desktop' ? 'on' : ''} onClick={() => setFrame('desktop')}>Wide</button>
            </div>
            <button type="button" className="btn sm" onClick={() => { setShowIntro(true); setReplay((r) => r + 1); }}>Replay animation</button>
          </div>
          <div className="phone-wrap">
            <div className={`phone ${frame === 'desktop' ? 'desktop' : ''}`} ref={previewFrame}>
              <InvitationView key={`${template.key}-${replay}`} invitation={invitation} preview intro={showIntro} />
            </div>
            {editingLabel && <span className="editing-chip" aria-live="polite">Editing: {editingLabel}</span>}
          </div>
          <p className="small muted" style={{ textAlign: 'center', margin: 0 }}>Preview: replies sent here are not saved.</p>
        </div>
      </div>
    </>
  );
}
