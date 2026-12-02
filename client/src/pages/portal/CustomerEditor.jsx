import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, CATEGORY_LABEL } from '../../api.js';
import FieldForm from '../../components/FieldForm.jsx';
import SharePanel from '../../components/SharePanel.jsx';
import useFollowPreview from '../../components/followPreview.js';
import { CopyLink, toast } from '../../components/ui.jsx';
import InvitationView from '../../invitations/InvitationView.jsx';
import { previewSrc } from '../Home.jsx';

const THEME_LABEL = {
  primary: 'Main colour', accent: 'Accent', background: 'Background', flower: 'Flowers', leaf: 'Leaves', ink: 'Text',
  balloon1: 'Balloon 1', balloon2: 'Balloon 2', balloon3: 'Balloon 3', stone: 'Gem stone', paper: 'Paper', highlight: 'Highlight',
  blush: 'Blush', sage: 'Sage', outfit: 'Bride’s outfit', petal: 'Petals', rose: 'Rose', glow: 'Glow', bulb: 'Bulbs', wall: 'Wall',
};
const isImage = (f) => f.type === 'image' || f.type === 'images';
const filled = (v) => !(v == null || v === '' || (Array.isArray(v) && !v.length));

/* Customer: edit names, dates, venue, schedule, colours and the design,
   with the invitation updating live in a phone preview beside the form. */
export default function CustomerEditor() {
  const { id } = useParams();
  const base = `/me/events/${id}`;
  const [loaded, setLoaded] = useState(null);
  const [designs, setDesigns] = useState([]);
  const [designId, setDesignId] = useState('');
  const [details, setDetails] = useState(null);
  const [theme, setTheme] = useState(null);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [frame, setFrame] = useState('phone');
  const [replay, setReplay] = useState(0);
  const [saved, setSaved] = useState(false);
  const [showIntro, setShowIntro] = useState(false);
  const [share, setShare] = useState(false);

  const load = () => Promise.all([api.get(`${base}/form`), api.get(`${base}/designs`)]).then(([f, d]) => {
    setLoaded(f);
    setDesigns(d.designs);
    setDesignId(d.current);
    setDetails(f.event.details);
    setTheme(f.event.theme);
    setDirty(false);
  }, (e) => setError(e.message));
  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [base]);

  // warn before leaving with unsaved changes (closing the tab, or the links on this page)
  const leave = (e) => { if (dirty && !window.confirm('You have unsaved changes. Leave without saving?')) e.preventDefault(); };
  useEffect(() => {
    const warn = (e) => { if (dirty) { e.preventDefault(); e.returnValue = ''; } };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const design = designs.find((x) => x.id === designId);
  const { frame: previewFrame, label: editingLabel, formProps } = useFollowPreview(loaded?.schema);
  const formSchema = useMemo(() => (loaded?.schema || [])
    .map((g) => ({ ...g, fields: g.fields.filter((f) => !isImage(f)) }))
    .filter((g) => g.fields.length), [loaded]);

  if (error && !loaded) return <p className="error">{error}</p>;
  if (!loaded || !details || !design) return <div className="page-loading">Opening the editor…</div>;
  const event = loaded.event;

  const change = (next) => { setDetails(next); setDirty(true); if (showIntro) setShowIntro(false); };
  const pickDesign = (d) => {
    if (d.id === designId) return;
    setDesignId(d.id);
    setTheme(d.default_theme);
    setDirty(true);
    setShowIntro(false);
    setReplay((r) => r + 1);
  };

  // what the guest would see: the chosen design's samples fill anything the customer has not set (e.g. photos)
  const previewDetails = { ...design.default_details };
  for (const [k, v] of Object.entries(details)) if (filled(v)) previewDetails[k] = v;
  const invitation = {
    event: { title: event.title, slug: event.slug, template_key: design.key, category: event.category, details: previewDetails, theme, rsvp_deadline: event.rsvp_deadline, rsvpOpen: true },
    guest: null,
    rsvp: null,
  };

  const save = async (e) => {
    e?.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (designId !== event.template_id) await api.patch(`${base}/design`, { templateId: designId });
      await api.patch(`${base}/details`, { details, theme });
      toast('Saved. Your guests see the new version now.');
      await load();
      setSaved(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="page-head">
        <div>
          <p className="small" style={{ margin: 0 }}><Link to={`/portal/events/${id}`} onClick={leave}>← Back to replies</Link></p>
          <h1>Edit invitation</h1>
          <p>{event.title} · {CATEGORY_LABEL[event.category]}. Change anything on the left; the phone shows exactly what guests will see.</p>
        </div>
        <div className="row">
          {dirty && <span className="badge draft">Unsaved changes</span>}
          <button className="btn primary" onClick={save} disabled={busy || !dirty}>{busy ? 'Saving…' : 'Save changes'}</button>
        </div>
      </div>
      {saved && !dirty && (
        <div className="saved-bar" role="status">
          <span><b>Saved.</b> {event.status === 'published' ? 'Guests now see this version.' : 'Publish it from the invitation page when you are ready.'}</span>
          <span className="row" style={{ gap: 8 }}>
            <Link className="btn sm primary" to={`/portal/events/${id}/view`}>Preview as guest</Link>
            <button className="btn sm" onClick={() => setShare(true)}>Share</button>
          </span>
        </div>
      )}
      {event.status === 'draft' && <p className="status-bar draft" style={{ margin: 0 }}><span><b>Not live yet.</b> Guests can’t open the link until you publish it on the <Link to={`/portal/events/${id}`} onClick={leave}>invitation page</Link>.</span></p>}
      {event.status !== 'draft' && <CopyLink link={event.link} />}
      {share && <SharePanel event={event} previewTo={`/portal/events/${id}/view`} onClose={() => setShare(false)} />}

      <div className={`editor${frame === 'desktop' ? ' wide' : ''}`}>
        <form className="stack" onSubmit={save} {...formProps}>
          <fieldset>
            <legend>Design</legend>
            <div className="ce-designs" role="radiogroup" aria-label="Design">
              {designs.map((d) => (
                <button key={d.id} type="button" role="radio" aria-checked={d.id === designId} className={`ce-design${d.id === designId ? ' on' : ''}`} onClick={() => pickDesign(d)}>
                  <img src={previewSrc(d.key)} alt="" loading="lazy" />
                  <span>{d.name}</span>
                </button>
              ))}
            </div>
            <p className="small muted" style={{ margin: 0 }}>Switching design keeps everything you have typed. It is applied when you save.</p>
          </fieldset>

          <FieldForm schema={formSchema} values={details} onChange={change} />

          <fieldset>
            <legend>Colours</legend>
            <div className="row">
              {Object.keys(design.default_theme).map((k) => (
                <label key={k} className="field" style={{ width: 'auto' }}>
                  {THEME_LABEL[k] || k}
                  <input type="color" value={theme?.[k] || design.default_theme[k]} onChange={(e) => { setTheme((t) => ({ ...t, [k]: e.target.value })); setDirty(true); }} />
                </label>
              ))}
              <button type="button" className="btn sm" style={{ alignSelf: 'end' }} onClick={() => { setTheme(design.default_theme); setDirty(true); }}>Reset colours</button>
            </div>
          </fieldset>

          <p className="small muted" style={{ margin: 0 }}>Photos are added in the <Link to={`/portal/events/${id}`} state={{ tab: 'photos' }} onClick={leave}>Photos tab</Link>; they already show in the preview.</p>
          {error && <p className="error" role="alert">{error}</p>}
          <div className="row ce-savebar">
            <button className="btn primary" disabled={busy || !dirty}>{busy ? 'Saving…' : 'Save changes'}</button>
            <button type="button" className="btn" disabled={busy || !dirty} onClick={load}>Discard changes</button>
          </div>
        </form>

        <div className="preview-col">
          <div className="spread">
            <div className="tabs" style={{ border: 0 }}>
              <button type="button" className={frame === 'phone' ? 'on' : ''} onClick={() => setFrame('phone')}>Phone</button>
              <button type="button" className={frame === 'desktop' ? 'on' : ''} onClick={() => setFrame('desktop')}>Wide</button>
            </div>
            <span className="row" style={{ gap: 6 }}>
              <button type="button" className="btn sm" onClick={() => { setShowIntro(true); setReplay((r) => r + 1); }}>Replay opening</button>
              <Link className="btn sm" to={`/portal/events/${id}/view`} onClick={leave}>Full screen</Link>
            </span>
          </div>
          <div className="phone-wrap">
            <div className={`phone ${frame === 'desktop' ? 'desktop' : ''}`} ref={previewFrame}>
              <InvitationView key={`${design.key}-${replay}`} invitation={invitation} preview intro={showIntro} />
            </div>
            {editingLabel && <span className="editing-chip" aria-live="polite">Editing: {editingLabel}</span>}
          </div>
          <p className="small muted" style={{ textAlign: 'center', margin: 0 }}>Live preview · replies sent here are not saved</p>
        </div>
      </div>
    </>
  );
}
