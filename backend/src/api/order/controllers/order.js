const crypto = require('crypto');
const { createCoreController } = require('@strapi/strapi').factories;

const MENU = 'api::menu-item.menu-item';
const ORDER = 'api::order.order';

module.exports = createCoreController(ORDER, ({ strapi }) => ({
  // Prices are always recalculated on the server. The browser only sends ids and quantities.
  async create(ctx) {
    const body = (ctx.request.body && ctx.request.body.data) || {};
    const { customerName, phone, notes, type, items } = body;

    if (!customerName || !String(customerName).trim()) return ctx.badRequest('Please enter your name');
    if (!Array.isArray(items) || items.length === 0) return ctx.badRequest('Your cart is empty');

    const ids = items.map((i) => String(i.documentId));
    const found = await strapi.documents(MENU).findMany({
      filters: { documentId: { $in: ids }, available: true },
      status: 'published',
      limit: 100,
    });

    const lines = [];
    let total = 0;
    for (const it of items) {
      const m = found.find((f) => f.documentId === it.documentId);
      const qty = Math.min(Math.max(parseInt(it.qty, 10) || 0, 0), 20);
      if (!m || !qty) continue;
      const price = Number(m.price);
      lines.push({ documentId: m.documentId, name: m.name, emoji: m.emoji || null, price, qty });
      total += price * qty;
    }
    if (!lines.length) return ctx.badRequest('None of those items are available right now');

    const code = 'CK-' + crypto.randomBytes(3).toString('hex').toUpperCase();
    const entry = await strapi.documents(ORDER).create({
      data: {
        code,
        customerName: String(customerName).trim().slice(0, 80),
        phone: phone ? String(phone).slice(0, 30) : null,
        notes: notes ? String(notes).slice(0, 300) : null,
        type: type === 'delivery' ? 'delivery' : 'pickup',
        items: lines,
        total: Math.round(total * 100) / 100,
        status: 'received',
      },
    });

    ctx.body = { data: { code: entry.code, total: entry.total, status: entry.status } };
  },

  async track(ctx) {
    const code = String(ctx.params.code || '').trim().toUpperCase();
    const [o] = await strapi.documents(ORDER).findMany({ filters: { code }, limit: 1 });
    if (!o) return ctx.notFound('We could not find that order code');
    ctx.body = {
      data: {
        code: o.code,
        status: o.status,
        type: o.type,
        total: o.total,
        items: o.items,
        createdAt: o.createdAt,
      },
    };
  },
}));
