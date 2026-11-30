import { useState } from 'react';
import { api } from '../../api.js';
import { Modal, toast, useLoad } from '../../components/ui.jsx';

const EMPTY = { name: '', email: '', phone: '', password: '' };

export default function Customers() {
  const { data, error, reload } = useLoad(() => api.get('/admin/customers'), []);
  const [editing, setEditing] = useState(null); // null | {} (new) | customer
  const [form, setForm] = useState(EMPTY);
  const [formError, setFormError] = useState('');
  const [q, setQ] = useState('');

  const open = (c) => {
    setEditing(c || {});
    setForm(c ? { name: c.name, email: c.email, phone: c.phone || '', password: '' } : EMPTY);
    setFormError('');
  };

  const save = async (e) => {
    e.preventDefault();
    setFormError('');
    try {
      if (editing.id) await api.patch(`/admin/customers/${editing.id}`, form);
      else await api.post('/admin/customers', form);
      toast(editing.id ? 'Customer updated' : 'Customer created');
      setEditing(null);
      reload();
    } catch (err) {
      setFormError(err.message);
    }
  };

  const remove = async (c) => {
    if (!window.confirm(`Delete ${c.name}? Their ${c.event_count} invitation(s) and all replies will be deleted too.`)) return;
    await api.del(`/admin/customers/${c.id}`);
    toast('Customer deleted');
    reload();
  };

  const list = (data?.customers || []).filter((c) => `${c.name} ${c.email}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <>
      <div className="page-head">
        <div><h1>Customers</h1><p>People who order invitations and log in to see their replies.</p></div>
        <button className="btn primary" onClick={() => open(null)}>Add customer</button>
      </div>
      <input placeholder="Search by name or email" value={q} onChange={(e) => setQ(e.target.value)} style={{ maxWidth: 360 }} />
      {error && <p className="error">{error}</p>}
      <div className="table-wrap">
        <table>
          <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th className="num">Invitations</th><th>Joined</th><th /></tr></thead>
          <tbody>
            {list.map((c) => (
              <tr key={c.id}>
                <td><b>{c.name}</b></td>
                <td>{c.email}</td>
                <td>{c.phone || '—'}</td>
                <td className="num">{c.event_count}</td>
                <td>{new Date(c.created_at).toLocaleDateString()}</td>
                <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                  <button className="btn sm" onClick={() => open(c)}>Edit</button>{' '}
                  <button className="btn sm danger" onClick={() => remove(c)}>Delete</button>
                </td>
              </tr>
            ))}
            {data && list.length === 0 && <tr><td colSpan={6} className="empty">No customers yet. Add one to create their first invitation.</td></tr>}
          </tbody>
        </table>
      </div>

      {editing && (
        <Modal title={editing.id ? 'Edit customer' : 'New customer'} onClose={() => setEditing(null)}>
          <form className="stack" onSubmit={save}>
            <label className="field">Full name<input id="c-name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
            <div className="grid2">
              <label className="field">Email (login)<input id="c-email" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>
              <label className="field">Phone<input id="c-phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></label>
            </div>
            <label className="field">
              {editing.id ? 'New password (leave empty to keep current)' : 'Initial password (min 8 characters)'}
              <input id="c-password" type="text" minLength={8} required={!editing.id} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} autoComplete="new-password" />
            </label>
            {formError && <p className="error">{formError}</p>}
            <div className="row" style={{ justifyContent: 'flex-end' }}>
              <button type="button" className="btn" onClick={() => setEditing(null)}>Cancel</button>
              <button className="btn primary">Save</button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
