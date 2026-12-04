'use client';
import { useEffect, useMemo, useState } from 'react';
import { useCart } from './CartProvider';
import { api, money, imageUrl } from '../lib/api';

const SORTS = {
  popular: ['Popular first', (a, b) => Number(b.popular) - Number(a.popular) || a.name.localeCompare(b.name)],
  low: ['Price: low to high', (a, b) => Number(a.price) - Number(b.price)],
  high: ['Price: high to low', (a, b) => Number(b.price) - Number(a.price)],
  fast: ['Quickest', (a, b) => (a.prepMinutes || 0) - (b.prepMinutes || 0)],
};

export default function Menu({ initial }) {
  const [data, setData] = useState(initial);
  const [failed, setFailed] = useState(false);
  const [cat, setCat] = useState('all');
  const [q, setQ] = useState('');
  const [vegan, setVegan] = useState(false);
  const [sort, setSort] = useState('popular');
  const { add, setQty, qtyOf, setOpen, count } = useCart();

  useEffect(() => {
    if (initial) return;
    api('/menu-items?populate[0]=category&populate[1]=image&pagination[pageSize]=100')
      .then(async (m) => {
        const c = await api('/categories?sort=position:asc&pagination[pageSize]=50');
        setData({ items: m.data, categories: c.data });
      })
      .catch(() => setFailed(true));
  }, [initial]);

  const items = data ? data.items : [];
  const cats = data ? data.categories : [];

  const counts = useMemo(() => {
    const c = { all: items.length };
    items.forEach((i) => { const k = i.category && i.category.documentId; if (k) c[k] = (c[k] || 0) + 1; });
    return c;
  }, [items]);

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return items
      .filter((i) => cat === 'all' || (i.category && i.category.documentId === cat))
      .filter((i) => !vegan || i.vegan)
      .filter((i) => !needle || (i.name + ' ' + (i.description || '')).toLowerCase().includes(needle))
      .sort(SORTS[sort][1]);
  }, [items, cat, q, vegan, sort]);

  if (failed) return <p className="notice error container">We could not load the menu. Please refresh in a moment.</p>;
  if (!data) return <p className="muted container">Loading the menu…</p>;

  return (
    <section className="container" aria-labelledby="menu-h">
      <h2 id="menu-h" className="sr">Menu</h2>
      <div className="controls">
        <input className="search" type="search" placeholder="Search coffee, croissant, vegan…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search the menu" />
        <label className="check"><input type="checkbox" checked={vegan} onChange={(e) => setVegan(e.target.checked)} /> Vegan only</label>
        <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort menu">
          {Object.entries(SORTS).map(([k, v]) => <option key={k} value={k}>{v[0]}</option>)}
        </select>
      </div>

      <div className="chips" role="tablist" aria-label="Categories">
        <button role="tab" aria-selected={cat === 'all'} className={cat === 'all' ? 'chip on' : 'chip'} onClick={() => setCat('all')}>All <span>{counts.all}</span></button>
        {cats.map((c) => (
          <button key={c.documentId} role="tab" aria-selected={cat === c.documentId} className={cat === c.documentId ? 'chip on' : 'chip'} onClick={() => setCat(c.documentId)}>
            {c.name} <span>{counts[c.documentId] || 0}</span>
          </button>
        ))}
      </div>

      {shown.length === 0 ? (
        <div className="empty-state">
          <p className="big">🔍</p>
          <p>Nothing matches that. Try clearing the search or filters.</p>
          <button className="btn ghost" onClick={() => { setQ(''); setVegan(false); setCat('all'); }}>Reset filters</button>
        </div>
      ) : (
        <ul className="grid">
          {shown.map((i) => {
            const qty = qtyOf(i.documentId);
            const img = imageUrl(i);
            return (
              <li key={i.documentId} className={i.available === false ? 'card sold' : 'card'}>
                <div className="card-art">{img ? <img src={img} alt="" loading="lazy" /> : <span>{i.emoji || '🍽️'}</span>}</div>
                <div className="card-body">
                  <div className="tags">
                    {i.popular && <span className="tag gold">Popular</span>}
                    {i.vegan && <span className="tag green">Vegan</span>}
                    <span className="tag">{i.prepMinutes || 5} min</span>
                  </div>
                  <h3>{i.name}</h3>
                  <p className="muted">{i.description}</p>
                </div>
                <div className="card-foot">
                  <strong>{money(i.price)}</strong>
                  {i.available === false ? (
                    <span className="muted">Sold out</span>
                  ) : qty === 0 ? (
                    <button className="btn small-btn" onClick={() => add(i)}>Add</button>
                  ) : (
                    <span className="stepper">
                      <button onClick={() => setQty(i.documentId, qty - 1)} aria-label={`Remove one ${i.name}`}>−</button>
                      <span>{qty}</span>
                      <button onClick={() => setQty(i.documentId, qty + 1)} aria-label={`Add one ${i.name}`}>+</button>
                    </span>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {count > 0 && (
        <button className="float-cart" onClick={() => setOpen(true)}>View cart · {count} item{count > 1 ? 's' : ''}</button>
      )}
    </section>
  );
}
