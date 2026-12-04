'use client';
import { createContext, useContext, useEffect, useState } from 'react';

const Ctx = createContext(null);
export const useCart = () => useContext(Ctx);

export default function CartProvider({ children }) {
  const [lines, setLines] = useState([]);
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try { setLines(JSON.parse(localStorage.getItem('ck_cart') || '[]')); } catch {}
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready) try { localStorage.setItem('ck_cart', JSON.stringify(lines)); } catch {}
  }, [lines, ready]);

  const add = (item) =>
    setLines((ls) => {
      const found = ls.find((l) => l.documentId === item.documentId);
      if (found) return ls.map((l) => (l.documentId === item.documentId ? { ...l, qty: Math.min(l.qty + 1, 20) } : l));
      return [...ls, { documentId: item.documentId, name: item.name, price: Number(item.price), emoji: item.emoji || '🍽️', qty: 1 }];
    });
  const setQty = (id, qty) =>
    setLines((ls) => (qty <= 0 ? ls.filter((l) => l.documentId !== id) : ls.map((l) => (l.documentId === id ? { ...l, qty: Math.min(qty, 20) } : l))));
  const clear = () => setLines([]);
  const qtyOf = (id) => (lines.find((l) => l.documentId === id) || {}).qty || 0;
  const count = lines.reduce((s, l) => s + l.qty, 0);
  const total = lines.reduce((s, l) => s + l.qty * l.price, 0);

  return <Ctx.Provider value={{ lines, add, setQty, clear, qtyOf, count, total, open, setOpen }}>{children}</Ctx.Provider>;
}
