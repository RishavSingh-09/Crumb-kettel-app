const { createCoreController } = require('@strapi/strapi').factories;

module.exports = createCoreController('api::reservation.reservation', ({ strapi }) => ({
  async create(ctx) {
    const b = (ctx.request.body && ctx.request.body.data) || {};
    const guests = parseInt(b.guests, 10);
    const when = new Date(b.date);

    if (!b.name || !b.phone || !(guests >= 1 && guests <= 12) || isNaN(when.getTime())) {
      return ctx.badRequest('Name, phone, date and 1 to 12 guests are required');
    }
    if (when.getTime() < Date.now()) return ctx.badRequest('Please pick a time in the future');

    const e = await strapi.documents('api::reservation.reservation').create({
      data: {
        name: String(b.name).slice(0, 80),
        phone: String(b.phone).slice(0, 30),
        date: when.toISOString(),
        guests,
        notes: b.notes ? String(b.notes).slice(0, 300) : null,
        status: 'pending', // clients can never set this
      },
    });
    ctx.body = { data: { documentId: e.documentId, status: e.status } };
  },
}));
