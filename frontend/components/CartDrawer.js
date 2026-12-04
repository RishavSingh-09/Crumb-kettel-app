'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useCart } from './CartProvider';
import OrderTracker from './OrderTracker';
import { api, money } from '../lib/api';

export default function CartDrawer() {
  const { lines, setQty, clear, total, count, open, setOpen } = useCart();
  const [form, setForm] = useState({ customerName: '', phone: '', type: 'pickup', notes: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [placed, setPlaced] = useState(null);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setOpen]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const r = await api('/orders', {
        method: 'POST',
        body: JSON.stringify({ data: { ...form, items: lines.map((l) => ({ documentId: l.documentId, qty: l.qty })) } }),
      });
      try {
        const old = JSON.parse(localStorage.getItem('ck_orders') || '[]');
        localStorage.setItem('ck_orders', JSON.stringify([r.data.code, ...old.filter((c) => c !== r.data.code)].slice(0, 5)));
      } catch {}
      setPlaced(r.data.code);
      clear();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function close() {
    setOpen(false);
    if (placed) setPlaced(null);
  }

  if (!open) return null;

  return (
    <div className="overlay" onClick={close}>
      <aside className="drawer" role="dialog" aria-modal="true" aria-label="Your cart" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-head">
          <h2>{placed ? 'Order placed' : 'Your cart'}</h2>
          <button className="icon-btn" onClick={close} aria-label="Close cart">✕</button>
        </div>

        {placed ? (
          <div className="drawer-body">
            <p>Thank you! Keep this code to follow your order.</p>
            <OrderTracker code={placed} />
            <Link href={`/track?code=${placed}`} className="btn ghost" onClick={close}>Open tracking page</Link>
          </div>
        ) : count === 0 ? (
          <div className="drawer-body empty">
            <p className="big">🧺</p>
            <p>Your cart is empty.</p>
            <button className="btn" onClick={close}>Browse the menu</button>
          </div>
        ) : (
          <form className="drawer-body" onSubmit={submit}>
            <ul className="cart-lines">
              {lines.map((l) => (
                <li key={l.documentId}>
                  <span className="cl-name">{l.emoji} {l.name}<br /><span className="muted small">{money(l.price)} each</span></span>
                  <span className="stepper">
                    <button type="button" onClick={() => setQty(l.documentId, l.qty - 1)} aria-label={`Remove one ${l.name}`}>−</button>
                    <span aria-live="polite">{l.qty}</span>
                    <button type="button" onClick={() => setQty(l.documentId, l.qty + 1)} aria-label={`Add one ${l.name}`}>+</button>
                  </span>
                  <span className="cl-total">{money(l.qty * l.price)}</span>
                </li>
              ))}
            </ul>

            <div className="seg" role="radiogroup" aria-label="Order type">
              {['pickup', 'delivery'].map((t) => (
                <label key={t} className={form.type === t ? 'on' : ''}>
                  <input type="radio" name="type" value={t} checked={form.type === t} onChange={set('type')} />
                  {t === 'pickup' ? 'Pickup' : 'Delivery'}
                </label>
              ))}
            </div>
            <label className="field">Your name
              <input required value={form.customerName} onChange={set('customerName')} autoComplete="name" />
            </label>
            <label className="field">Phone
              <input value={form.phone} onChange={set('phone')} inputMode="tel" autoComplete="tel" />
            </label>
            <label className="field">Notes for the kitchen (optional)
              <textarea rows="2" value={form.notes} onChange={set('notes')} />
            </label>

            {error && <p className="notice error" role="alert">{error}</p>}
            <div className="total-row"><span>Total</span><strong>{money(total)}</strong></div>
            <button className="btn big-btn" disabled={busy}>{busy ? 'Placing order…' : `Place order · ${money(total)}`}</button>
          </form>
        )}
      </aside>
    </div>
  );
}
