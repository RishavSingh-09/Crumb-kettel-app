module.exports = {
  routes: [
    { method: 'GET', path: '/orders/track/:code', handler: 'order.track', config: { auth: false } },
  ],
};
