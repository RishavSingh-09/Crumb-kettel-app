'use client';
import { useEffect, useState } from 'react';
import { api, money } from '../lib/api';

const STEPS = [
  ['received', 'Received', 'We have your order.'],
  ['preparing', 'Preparing', 'The kitchen is on it.'],
  ['ready', 'Ready', 'Come and get it, or it is on the way.'],
  ['completed', 'Completed', 'Enjoy!'],
];

export default function OrderTracker({ code }) {
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let stop = false;
    let timer;
    setOrder(null);
    setError('');
    async function load() {
      try {
        const r = await api(`/orders/track/${encodeURIComponent(code)}`);
        if (stop) return;
        setOrder(r.data);
        setError('');
        if (!['completed', 'cancelled'].includes(r.data.status)) timer = setTimeout(load, 5000);
      } catch (e) {
        if (!stop) setError(e.message);
      }
    }
    load();
    return () => { stop = true; clearTimeout(timer); };
  }, [code]);

  if (error) return <p className="notice error" role="alert">{error}</p>;
  if (!order) return <p className="muted">Looking up {code}…</p>;

  const idx = STEPS.findIndex((s) => s[0] === order.status);
  const cancelled = order.status === 'cancelled';

  return (
    <div className="tracker">
      <div className="tracker-head">
        <div>
          <div className="muted small">Order code</div>
          <div className="code">{order.code}</div>
        </div>
        <div className="right">
          <div className="muted small">{order.type === 'delivery' ? 'Delivery' : 'Pickup'}</div>
          <strong>{money(order.total)}</strong>
        </div>
      </div>
      {cancelled ? (
        <p className="notice error">This order was cancelled. Please contact the café.</p>
      ) : (
        <ol className="steps">
          {STEPS.map((s, i) => (
            <li key={s[0]} className={i < idx ? 'done' : i === idx ? 'now' : ''}>
              <span className="dot" aria-hidden="true">{i < idx ? '✓' : i + 1}</span>
              <span><strong>{s[1]}</strong><br /><span className="muted small">{s[2]}</span></span>
            </li>
          ))}
        </ol>
      )}
      <ul className="lines">
        {(order.items || []).map((l) => (
          <li key={l.documentId}><span>{l.emoji} {l.qty} × {l.name}</span><span>{money(l.qty * l.price)}</span></li>
        ))}
      </ul>
      {!cancelled && order.status !== 'completed' && <p className="muted small">This page updates by itself every few seconds.</p>}
    </div>
  );
}
