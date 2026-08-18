import type { Core } from '@strapi/strapi';

const userFields = ['id', 'username', 'email', 'phone', 'blocked'];

const serializeUser = (user: Record<string, unknown>) => ({
  id: user.id,
  username: user.username,
  email: user.email,
  phone: user.phone,
  blocked: user.blocked,
});

export default ({ strapi }: { strapi: Core.Strapi }) => ({
  async find(ctx: any) {
    const users = await strapi.db.query('plugin::users-permissions.user').findMany({
      where: { role: { type: 'operator' } },
      select: userFields,
      orderBy: { username: 'asc' },
    });
    ctx.body = users.map(serializeUser);
  },

  async create(ctx: any) {
    const { username, email, password, phone } = ctx.request.body || {};
    if (!username || !email || !password) return ctx.badRequest('Usuario, correo y contraseña son obligatorios');

    const role = await strapi.db.query('plugin::users-permissions.role').findOne({ where: { type: 'operator' } });
    const user = await strapi.plugin('users-permissions').service('user').add({
      username: username.trim(),
      email: email.trim().toLowerCase(),
      password,
      phone: phone?.trim() || null,
      provider: 'local',
      confirmed: true,
      role: role.id,
    });
    ctx.status = 201;
    ctx.body = serializeUser(user);
  },

  async update(ctx: any) {
    const operator = await strapi.db.query('plugin::users-permissions.user').findOne({
      where: { id: ctx.params.id, role: { type: 'operator' } },
      select: ['id'],
    });
    if (!operator) return ctx.notFound('Operador no encontrado');

    const { username, email, phone, blocked } = ctx.request.body || {};
    const user = await strapi.plugin('users-permissions').service('user').edit(operator.id, {
      ...(username !== undefined ? { username: username.trim() } : {}),
      ...(email !== undefined ? { email: email.trim().toLowerCase() } : {}),
      ...(phone !== undefined ? { phone: phone?.trim() || null } : {}),
      ...(blocked !== undefined ? { blocked: Boolean(blocked) } : {}),
    });
    ctx.body = serializeUser(user);
  },

  async delete(ctx: any) {
    const operator = await strapi.db.query('plugin::users-permissions.user').findOne({
      where: { id: ctx.params.id, role: { type: 'operator' } },
      select: ['id'],
    });
    if (!operator) return ctx.notFound('Operador no encontrado');
    await strapi.plugin('users-permissions').service('user').remove({ id: operator.id });
    ctx.status = 204;
  },
});
