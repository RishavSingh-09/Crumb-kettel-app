const { createCoreRouter } = require('@strapi/strapi').factories;
module.exports = createCoreRouter('api::reservation.reservation', { only: ['create'] });
