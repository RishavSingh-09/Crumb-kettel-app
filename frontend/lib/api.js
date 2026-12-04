// Server side (runs inside the frontend pod): talk to Strapi directly.
const SERVER_API = process.env.STRAPI_URL || 'http://localhost:1337';

export async function fetchMenuServer() {
  try {
    const q = 'populate[0]=category&populate[1]=image&pagination[pageSize]=100&sort=name:asc';
    const [m, c] = await Promise.all([
      fetch(`${SERVER_API}/api/menu-items?${q}`, { cache: 'no-store' }),
      fetch(`${SERVER_API}/api/categories?sort=position:asc&pagination[pageSize]=50`, { cache: 'no-store' }),
    ]);
    if (!m.ok || !c.ok) return null;
    return { items: (await m.json()).data, categories: (await c.json()).data };
  } catch {
    return null;
  }
}

// Browser side: same-origin /api, routed to Strapi by the ingress or by next.config.js rewrites.
export async function api(path, options = {}) {
  const res = await fetch(`/api${path}`, {
    headers: { 'Content-Type': 'application/json' },
    cache: 'no-store',
    ...options,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((json && json.error && json.error.message) || 'Something went wrong. Please try again.');
  return json;
}

export const money = (n) => '$' + Number(n || 0).toFixed(2);

export function imageUrl(item) {
  const u = item && item.image && item.image.url;
  return u || null;
}
