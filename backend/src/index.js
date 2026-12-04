const PUBLIC_ACTIONS = [
  'api::category.category.find',
  'api::category.category.findOne',
  'api::menu-item.menu-item.find',
  'api::menu-item.menu-item.findOne',
  'api::order.order.create',
  'api::reservation.reservation.create',
];

const MENU = [
  { name: 'Coffee', emoji: '☕', items: [
    ['Flat White', 'Double ristretto, silky steamed milk.', 4.5, false, true, 4],
    ['Cappuccino', 'Equal parts espresso, milk and foam.', 4.5, false, false, 4],
    ['Cold Brew', 'Steeped 18 hours, served over ice.', 5.0, true, true, 2],
    ['Oat Latte', 'Espresso with creamy oat milk.', 5.2, true, false, 4],
  ]},
  { name: 'Tea', emoji: '🍵', items: [
    ['Masala Chai', 'Black tea simmered with cardamom, ginger and cloves.', 4.0, false, true, 5],
    ['Matcha Latte', 'Ceremonial matcha whisked with oat milk.', 5.5, true, false, 4],
    ['Mint & Lemon', 'Fresh mint and lemon, caffeine free.', 3.8, true, false, 3],
  ]},
  { name: 'Pastries', emoji: '🥐', items: [
    ['Butter Croissant', 'Laminated for three days, baked at dawn.', 4.2, false, true, 2],
    ['Pain au Chocolat', 'Two bars of dark chocolate inside.', 4.8, false, false, 2],
    ['Cardamom Bun', 'Soft, sticky and spiced.', 4.5, false, true, 2],
    ['Almond Danish', 'Frangipane, toasted flaked almonds.', 5.0, false, false, 2],
  ]},
  { name: 'Sandwiches', emoji: '🥪', items: [
    ['Avocado Sourdough', 'Smashed avocado, chilli, lemon, seeds.', 11.0, true, true, 8],
    ['Pesto Mozzarella Toastie', 'Basil pesto, tomato, melted mozzarella.', 9.5, false, false, 8],
    ['Chicken Caesar Wrap', 'Grilled chicken, cos, parmesan, caesar.', 10.5, false, false, 7],
  ]},
  { name: 'Sweets', emoji: '🍰', items: [
    ['Lemon Tart', 'Sharp curd in a buttery shell.', 6.0, false, true, 2],
    ['Fudge Brownie', 'Dense, dark and slightly salted.', 4.8, false, false, 2],
    ['Vegan Choc Cookie', 'Big, chewy, no dairy or eggs.', 3.5, true, false, 2],
  ]},
];

async function allowPublic(strapi) {
  const role = await strapi.db.query('plugin::users-permissions.role').findOne({ where: { type: 'public' } });
  if (!role) return;
  for (const action of PUBLIC_ACTIONS) {
    const exists = await strapi.db.query('plugin::users-permissions.permission').findOne({ where: { action, role: role.id } });
    if (!exists) await strapi.db.query('plugin::users-permissions.permission').create({ data: { action, role: role.id } });
  }
}

async function seed(strapi) {
  const cats = strapi.documents('api::category.category');
  const items = strapi.documents('api::menu-item.menu-item');
  const existing = await cats.findMany({ limit: 1, status: 'draft' });
  if (existing.length) return;

  for (let i = 0; i < MENU.length; i++) {
    const c = MENU[i];
    const cat = await cats.create({ data: { name: c.name, position: i }, status: 'published' });
    for (const [name, description, price, vegan, popular, prepMinutes] of c.items) {
      await items.create({
        data: { name, description, price, vegan, popular, prepMinutes, emoji: c.emoji, available: true, category: cat.documentId },
        status: 'published',
      });
    }
  }
  strapi.log.info('Crumb & Kettle: demo menu created');
}

module.exports = {
  register() {},
  async bootstrap({ strapi }) {
    try {
      await allowPublic(strapi);
      await seed(strapi);
    } catch (err) {
      strapi.log.error('Bootstrap failed: ' + err.message);
    }
  },
};
