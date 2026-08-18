export default {
  routes: [
    { method: 'GET', path: '/operators', handler: 'operator.find', config: { policies: ['global::is-administrator'] } },
    { method: 'POST', path: '/operators', handler: 'operator.create', config: { policies: ['global::is-administrator'] } },
    { method: 'PUT', path: '/operators/:id', handler: 'operator.update', config: { policies: ['global::is-administrator'] } },
    { method: 'DELETE', path: '/operators/:id', handler: 'operator.delete', config: { policies: ['global::is-administrator'] } },
  ],
};
