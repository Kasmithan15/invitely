import { useCallback, useRef, useState } from 'react';

/* Keeps the live preview on the part of the invitation being edited.
   Focus or type in a field: the preview scrolls there and the section glows briefly. */
const TARGET = {
  schedule: '.inv-schedule, .cp-agenda',
  speakers: '.gx-speakers, .cp-speakers',
  dressCode: '.inv-info',
  notes: '.inv-info',
  contactName: '.inv-info',
  contactPhone: '.inv-info',
  venueAddress: '.inv-venue',
  mapUrl: '.inv-venue',
  message: '.gx-msg, .ry-msg, .wed-msg, .bd-msg, .eng-msg, .cv-msg, .ann-msg, .cp-tagline',
  tagline: '.cp-tagline, .ps-sub, .nl-sub, .sl-sub, .sr-sub, .mm-sub, .bw-sub, .fc-sub',
};
const TOP = '.ry-names, .wed-names, .bd-title h1, .eng-names h1, .cp-copy h1, .ann-book, .cv-sign, .ps-title h1, .fc-card, .nl-title h1, .bw-center, .sr-hero h1, .mm-title h1, .sl-title h1, h1';

export function fieldKey(target) {
  const id = target?.id || '';
  if (!id.startsWith('f-')) return null;
  return id.slice(2).split('-')[0];
}

export default function useFollowPreview(schema) {
  const frame = useRef(null);
  const [label, setLabel] = useState('');
  const last = useRef({ key: '', at: 0 });
  const timer = useRef(null);

  const labelFor = useCallback((key) => {
    for (const g of schema || []) for (const f of g.fields) if (f.key === key) return f.label.split(' (')[0];
    return '';
  }, [schema]);

  const follow = useCallback((key) => {
    const box = frame.current;
    if (!box || !key) return;
    // wait a frame so the preview has re-rendered with the new value
    requestAnimationFrame(() => {
      const el = box.querySelector(TARGET[key] || TOP);
      const scroller = box;
      if (!el) return;
      const top = el.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop;
      const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches;
      scroller.scrollTo({ top: TARGET[key] ? Math.max(0, top - 60) : 0, behavior: smooth ? 'smooth' : 'auto' });
      el.classList.remove('edit-flash');
      void el.offsetWidth; // restart the glow
      el.classList.add('edit-flash');
      setLabel(labelFor(key));
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setLabel(''), 2200);
    });
  }, [labelFor]);

  // focus moves the preview; typing keeps it there without re-scrolling on every key
  const onFocus = (e) => {
    const key = fieldKey(e.target);
    if (key) { last.current = { key, at: Date.now() }; follow(key); }
  };
  const onInput = (e) => {
    const key = fieldKey(e.target);
    if (!key) return;
    if (key !== last.current.key || Date.now() - last.current.at > 1500) follow(key);
    last.current = { key, at: Date.now() };
  };

  return { frame, label, formProps: { onFocusCapture: onFocus, onInputCapture: onInput } };
}
