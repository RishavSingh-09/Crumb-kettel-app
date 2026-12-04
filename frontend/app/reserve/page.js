'use client';
import { useState } from 'react';
import { api } from '../../lib/api';

function defaultTime() {
  const d = new Date(Date.now() + 24 * 3600 * 1000);
  d.setHours(10, 0, 0, 0);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}

export default function Reserve() {
  const [f, setF] = useState({ name: '', phone: '', date: defaultTime(), guests: 2, notes: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api('/reservations', { method: 'POST', body: JSON.stringify({ data: { ...f, date: new Date(f.date).toISOString(), guests: Number(f.guests) } }) });
      setDone(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <section className="container narrow">
        <div className="panel center">
          <p className="big">🎉</p>
          <h1>Table requested</h1>
          <p>Thanks {f.name}! We will call {f.phone} to confirm {f.guests} {Number(f.guests) === 1 ? 'seat' : 'seats'} on {new Date(f.date).toLocaleString()}.</p>
          <button className="btn ghost" onClick={() => { setDone(false); setF({ ...f, notes: '' }); }}>Make another booking</button>
        </div>
      </section>
    );
  }

  return (
    <section className="container narrow">
      <h1>Reserve a table</h1>
      <p className="muted">We hold tables for 15 minutes. Parties of more than 12, please call us.</p>
      <form className="panel" onSubmit={submit}>
        <label className="field">Name<input required value={f.name} onChange={set('name')} autoComplete="name" /></label>
        <label className="field">Phone<input required value={f.phone} onChange={set('phone')} inputMode="tel" autoComplete="tel" /></label>
        <label className="field">Date and time<input type="datetime-local" required value={f.date} onChange={set('date')} /></label>
        <div className="field">Guests
          <div className="stepper lg">
            <button type="button" onClick={() => setF({ ...f, guests: Math.max(1, Number(f.guests) - 1) })} aria-label="Fewer guests">−</button>
            <span aria-live="polite">{f.guests}</span>
            <button type="button" onClick={() => setF({ ...f, guests: Math.min(12, Number(f.guests) + 1) })} aria-label="More guests">+</button>
          </div>
        </div>
        <label className="field">Anything we should know? (optional)<textarea rows="3" value={f.notes} onChange={set('notes')} /></label>
        {error && <p className="notice error" role="alert">{error}</p>}
        <button className="btn big-btn" disabled={busy}>{busy ? 'Sending…' : 'Request this table'}</button>
      </form>
    </section>
  );
}
