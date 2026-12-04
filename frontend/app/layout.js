import './globals.css';
import CartProvider from '../components/CartProvider';
import Header from '../components/Header';
import CartDrawer from '../components/CartDrawer';

export const metadata = {
  title: 'Crumb & Kettle',
  description: 'Coffee, pastries and sandwiches. Order ahead, track it live, or book a table.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <CartProvider>
          <Header />
          <main>{children}</main>
          <CartDrawer />
          <footer className="footer container">
            <span>Crumb &amp; Kettle · open daily 7am to 4pm</span>
            <a href="/admin">Staff login</a>
          </footer>
        </CartProvider>
      </body>
    </html>
  );
}
