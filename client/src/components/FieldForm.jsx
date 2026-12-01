import { useState } from 'react';
import { imageUrl } from '../invitations/shared/index.jsx';
import MediaPicker from './MediaPicker.jsx';

// Builds the edit form from a template's field_schema, so every design is customised without touching code.
function Input({ field, value, onChange, eventId }) {
  const [picking, setPicking] = useState(false);
  const id = `f-${field.key}`;
  switch (field.type) {
    case 'textarea':
      return <textarea id={id} value={value ?? ''} onChange={(e) => onChange(e.target.value)} />;
    case 'number':
      return <input id={id} type="number" value={value ?? ''} onChange={(e) => onChange(e.target.value === '' ? '' : Number(e.target.value))} />;
    case 'date':
    case 'time':
    case 'url':
      return <input id={id} type={field.type} value={value ?? ''} onChange={(e) => onChange(e.target.value)} placeholder={field.type === 'url' ? 'https://' : undefined} />;
    case 'image':
      return (
        <div className="img-pick">
          {value && <img src={imageUrl(value)} alt="" />}
          <button type="button" className="btn sm" onClick={() => setPicking(true)}>{value ? 'Change' : 'Choose image'}</button>
          {value && <button type="button" className="btn sm ghost" onClick={() => onChange('')}>Remove</button>}
          {picking && <MediaPicker eventId={eventId} onClose={() => setPicking(false)} onDone={([url]) => { onChange(url); setPicking(false); }} />}
        </div>
      );
    case 'images': {
      const list = Array.isArray(value) ? value : [];
      return (
        <div className="img-pick">
          {list.map((u) => <img key={u} src={imageUrl(u)} alt="" />)}
          <button type="button" className="btn sm" onClick={() => setPicking(true)}>{list.length ? `Edit photos (${list.length})` : 'Choose photos'}</button>
          {picking && <MediaPicker multiple selected={list} eventId={eventId} onClose={() => setPicking(false)} onDone={(urls) => { onChange(urls); setPicking(false); }} />}
        </div>
      );
    }
    case 'list': {
      const items = Array.isArray(value) ? value : [];
      const blank = Object.fromEntries(field.fields.map((f) => [f.key, '']));
      const update = (i, k, v) => onChange(items.map((it, n) => (n === i ? { ...it, [k]: v } : it)));
      const move = (i, d) => {
        const next = [...items];
        [next[i], next[i + d]] = [next[i + d], next[i]];
        onChange(next);
      };
      return (
        <div className="stack" style={{ gap: 8 }}>
          {items.map((it, i) => (
            <div key={i} className="list-item">
              <div className={field.fields.length === 3 ? 'grid3' : 'grid2'}>
                {field.fields.map((sub) => (
                  <label key={sub.key} className="field">{sub.label}
                    <Input field={{ ...sub, key: `${field.key}-${i}-${sub.key}` }} value={it[sub.key]} onChange={(v) => update(i, sub.key, v)} />
                  </label>
                ))}
              </div>
              <div className="row">
                <button type="button" className="btn sm" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Move up">↑</button>
                <button type="button" className="btn sm" disabled={i === items.length - 1} onClick={() => move(i, 1)} aria-label="Move down">↓</button>
                <button type="button" className="btn sm danger" onClick={() => onChange(items.filter((_, n) => n !== i))}>Remove</button>
              </div>
            </div>
          ))}
          <button type="button" className="btn sm" style={{ justifySelf: 'start' }} onClick={() => onChange([...items, blank])}>+ Add {field.label.toLowerCase()} item</button>
        </div>
      );
    }
    default:
      return <input id={id} value={value ?? ''} onChange={(e) => onChange(e.target.value)} />;
  }
}

export default function FieldForm({ schema, values, onChange, eventId }) {
  return schema.map((group) => (
    <fieldset key={group.group}>
      <legend>{group.group}</legend>
      {group.fields.map((f) => (
        <label key={f.key} className="field">
          <span>{f.label}{f.required && <span style={{ color: 'var(--accent)' }}> *</span>}</span>
          <Input field={f} value={values[f.key]} eventId={eventId} onChange={(v) => onChange({ ...values, [f.key]: v })} />
        </label>
      ))}
    </fieldset>
  ));
}
