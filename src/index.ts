import type { Core } from '@strapi/strapi';

const CONTENT_ACTIONS = [
  'api::category.category.find', 'api::category.category.findOne', 'api::category.category.create', 'api::category.category.update', 'api::category.category.delete',
  'api::client.client.find', 'api::client.client.findOne', 'api::client.client.create', 'api::client.client.update', 'api::client.client.delete',
  'api::order.order.find', 'api::order.order.findOne', 'api::order.order.create', 'api::order.order.update', 'api::order.order.delete',
  'api::paid-register.paid-register.find', 'api::paid-register.paid-register.findOne', 'api::paid-register.paid-register.create', 'api::paid-register.paid-register.update', 'api::paid-register.paid-register.delete',
  'api::product.product.find', 'api::product.product.findOne', 'api::product.product.create', 'api::product.product.update', 'api::product.product.delete',
  'plugin::users-permissions.auth.changePassword', 'plugin::users-permissions.auth.logout', 'plugin::users-permissions.user.me',
];

// Strapi authorizes its local login callback through the Public role. This is
// the only public action retained; it does not expose content or registration.
const PUBLIC_ACTIONS = ['plugin::users-permissions.auth.callback'];

async function ensureRole(strapi: Core.Strapi, name: string, type: string, description: string) {
  const roleQuery = strapi.db.query('plugin::users-permissions.role');
  let role = await roleQuery.findOne({ where: { type } });
  if (!role) {
    role = await roleQuery.create({ data: { name, type, description } });
  }
  return role;
}

async function setPermissions(strapi: Core.Strapi, roleId: number, actions: string[]) {
  const permissionQuery = strapi.db.query('plugin::users-permissions.permission');
  const current = await permissionQuery.findMany({ where: { role: roleId } });
  await Promise.all(current.map((permission) => permissionQuery.delete({ where: { id: permission.id } })));
  await Promise.all(actions.map((action) => permissionQuery.create({ data: { action, role: roleId } })));
}

export default {
  /**
   * An asynchronous register function that runs before
   * your application is initialized.
   *
   * This gives you an opportunity to extend code.
   */
  register(/* { strapi }: { strapi: Core.Strapi } */) {},

  /**
   * An asynchronous bootstrap function that runs before
   * your application gets started.
   *
   * This gives you an opportunity to set up your data model,
   * run jobs, or perform some special logic.
   */
  async bootstrap({ strapi }: { strapi: Core.Strapi }) {
    const administrator = await ensureRole(strapi, 'Administrador', 'administrator', 'Gestión completa del sistema y de operadores');
    const operator = await ensureRole(strapi, 'Operador', 'operator', 'Gestión de ventas sin administración de usuarios');
    const publicRole = await strapi.db.query('plugin::users-permissions.role').findOne({
      where: { type: 'public' },
      populate: ['permissions'],
    });

    if (publicRole) {
      await setPermissions(strapi, publicRole.id, PUBLIC_ACTIONS);
    }

    await setPermissions(strapi, operator.id, CONTENT_ACTIONS);
    await setPermissions(strapi, administrator.id, [
      ...CONTENT_ACTIONS,
      'api::operator.operator.find', 'api::operator.operator.create', 'api::operator.operator.update', 'api::operator.operator.delete',
    ]);

    // Never promote the old "Authenticated" role to administrator automatically.
    // That role may contain accounts created while registration was public.
    const legacyUsers = await strapi.db.query('plugin::users-permissions.user').findMany({
      where: { role: { type: 'authenticated' } },
      select: ['id', 'email'],
    });
    const bootstrapAdministrators = new Set(
      (process.env.ADMIN_BOOTSTRAP_EMAILS || '')
        .split(',')
        .map((email) => email.trim().toLowerCase())
        .filter(Boolean)
    );
    await Promise.all(legacyUsers.map((user) =>
      strapi.db.query('plugin::users-permissions.user').update({
        where: { id: user.id },
        data: { role: bootstrapAdministrators.has(user.email.toLowerCase()) ? administrator.id : operator.id },
      })
    ));

    if (legacyUsers.length > 0 && bootstrapAdministrators.size === 0) {
      strapi.log.warn('No se configuró ADMIN_BOOTSTRAP_EMAILS: los usuarios heredados se asignaron al rol Operador. Asigne el administrador explícitamente antes de publicar.');
    }

    const pluginStore = await strapi.store({ type: 'plugin', name: 'users-permissions' });
    const advanced = await pluginStore.get({ key: 'advanced' });
    await pluginStore.set({
      key: 'advanced',
      value: {
        ...(advanced && typeof advanced === 'object' ? advanced : {}),
        allow_register: false,
        default_role: operator.type,
      },
    });
  },
};
