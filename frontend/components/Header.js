'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCart } from './CartProvider';

export default function Header() {
  const path = usePathname();
  const { count, setOpen } = useCart();
  const link = (href, label) => (
    <Link href={href} className={path === href ? 'nav-link active' : 'nav-link'}>{label}</Link>
  );
  return (
    <header className="header">
      <div className="container header-in">
        <Link href="/" className="brand"><span className="brand-mark">☕</span> Crumb &amp; Kettle</Link>
        <nav className="nav" aria-label="Main">
          {link('/', 'Menu')}
          {link('/reserve', 'Reserve a table')}
          {link('/track', 'Track order')}
        </nav>
        <button className="cart-btn" onClick={() => setOpen(true)} aria-label={`Open cart, ${count} items`}>
          Cart <span className={count ? 'badge on' : 'badge'}>{count}</span>
        </button>
      </div>
    </header>
  );
}
