import Menu from '../components/Menu';
import { fetchMenuServer } from '../lib/api';

// Rendered on every request, so nothing calls Strapi during `next build`.
export const dynamic = 'force-dynamic';

export default async function Home() {
  const initial = await fetchMenuServer();
  return (
    <>
      <section className="hero">
        <div className="container">
          <h1>Fresh from the oven, ready when you are.</h1>
          <p>Order ahead, follow it live, then walk in and pick it up.</p>
        </div>
      </section>
      <Menu initial={initial} />
    </>
  );
}
