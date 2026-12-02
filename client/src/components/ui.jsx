import { useEffect, useState } from 'react';

export function Modal({ title, onClose, wide, children }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="modal-back" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal${wide ? ' wide' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
        <div className="spread">
          <h2>{title}</h2>
          <button className="btn ghost sm" onClick={onClose} aria-label="Close">✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

let showToast = () => {};
export function Toaster() {
  const [msg, setMsg] = useState('');
  useEffect(() => {
    let t;
    showToast = (m) => {
      setMsg(m);
      clearTimeout(t);
      t = setTimeout(() => setMsg(''), 2400);
    };
  }, []);
  return msg ? <div className="toast" role="status">{msg}</div> : null;
}
export const toast = (m) => showToast(m);

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    toast('Link copied');
  } catch {
    window.prompt('Copy this link', text);
  }
}

export function CopyLink({ link }) {
  return (
    <div className="linkbox">
      <code title={link}>{link}</code>
      <button className="btn sm" onClick={() => copyText(link)}>Copy</button>
      <a className="btn sm" href={`https://wa.me/?text=${encodeURIComponent(`You're invited! ${link}`)}`} target="_blank" rel="noreferrer">WhatsApp</a>
      <a className="btn sm" href={link} target="_blank" rel="noreferrer">Open</a>
    </div>
  );
}

export function useLoad(fn, deps = []) {
  const [state, setState] = useState({ data: null, error: '', loading: true });
  const [n, setN] = useState(0);
  useEffect(() => {
    let live = true;
    setState((s) => ({ ...s, loading: true }));
    fn().then(
      (data) => live && setState({ data, error: '', loading: false }),
      (e) => live && setState({ data: null, error: e.message, loading: false }),
    );
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, n]);
  return { ...state, reload: () => setN((x) => x + 1) };
}
