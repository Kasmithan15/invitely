import QRCode from 'qrcode';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { copyText, Modal } from './ui.jsx';

// Everything a host needs to send the invitation: preview, copy, WhatsApp, email and a printable QR code
export default function SharePanel({ event, previewTo, onClose }) {
  const [qr, setQr] = useState('');
  const link = event.link;
  const message = `You're invited! ${event.title}\n${link}`;
  useEffect(() => {
    QRCode.toDataURL(link, { width: 560, margin: 1, color: { dark: '#2b231f', light: '#ffffff' } }).then(setQr, () => setQr(''));
  }, [link]);
  const downloadQr = () => {
    const a = Object.assign(document.createElement('a'), { href: qr, download: `${event.slug}-qr.png` });
    document.body.appendChild(a);
    a.click();
    a.remove();
  };
  return (
    <Modal title="Share your invitation" onClose={onClose}>
      {event.status === 'draft' && <p className="share-warn">This invitation is not live yet. Publish it so guests can open the link.</p>}
      {event.status === 'closed' && <p className="share-warn">Replies are closed. Guests can still view the invitation.</p>}
      <div className="share-grid">
        <div className="stack" style={{ gap: 10 }}>
          <Link className="btn primary" to={previewTo} onClick={onClose}>Preview as guest</Link>
          <button className="btn" onClick={() => copyText(link)}>Copy link</button>
          <a className="btn" href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noreferrer">Send on WhatsApp</a>
          <a className="btn" href={`mailto:?subject=${encodeURIComponent(`Invitation: ${event.title}`)}&body=${encodeURIComponent(message)}`}>Send by email</a>
          <p className="small muted" style={{ margin: 0, overflowWrap: 'anywhere' }}>{link}</p>
        </div>
        <figure className="share-qr">
          {qr ? <img src={qr} alt={`QR code for ${event.title}`} /> : <span className="muted small">Making QR code…</span>}
          <figcaption className="small muted">Guests scan this to open the invitation. Print it on cards or show it at the venue.</figcaption>
          {qr && <button className="btn sm" onClick={downloadQr}>Download QR code</button>}
        </figure>
      </div>
      <p className="small muted" style={{ margin: 0 }}>Want named guests? Add them in the Guest list tab to get a personal link for each one.</p>
    </Modal>
  );
}
