'use client';
import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import OrderTracker from '../../components/OrderTracker';

function TrackInner() {
  const params = useSearchParams();
  const router = useRouter();
  const code = (params.get('code') || '').toUpperCase();
  const [input, setInput] = useState(code);
  const [recent, setRecent] = useState([]);

  useEffect(() => {
    try { setRecent(JSON.parse(localStorage.getItem('ck_orders') || '[]')); } catch {}
  }, []);
  useEffect(() => setInput(code), [code]);

  function go(e) {
    e.preventDefault();
    const c = input.trim().toUpperCase();
    if (c) router.push(`/track?code=${encodeURIComponent(c)}`);
  }

  return (
    <section className="container narrow">
      <h1>Track your order</h1>
      <form className="track-form" onSubmit={go}>
        <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="CK-A1B2C3" aria-label="Order code" />
        <button className="btn">Track</button>
      </form>
      {recent.length > 0 && (
        <div className="chips">
          <span className="muted small">Your recent orders:</span>
          {recent.map((c) => <button key={c} className={c === code ? 'chip on' : 'chip'} onClick={() => router.push(`/track?code=${c}`)}>{c}</button>)}
        </div>
      )}
      <div className="panel">
        {code ? <OrderTracker code={code} /> : <p className="muted">Enter the code from your confirmation to see where your order is.</p>}
      </div>
    </section>
  );
}

export default function Track() {
  return <Suspense fallback={<p className="container muted">Loading…</p>}><TrackInner /></Suspense>;
}
