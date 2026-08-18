import type { Core } from '@strapi/strapi';

export default async (context: { state: { user?: { role?: { id?: number } | number } } }, _config: unknown, { strapi }: { strapi: Core.Strapi }) => {
  const roleValue = context.state.user?.role;
  const roleId = typeof roleValue === 'number' ? roleValue : roleValue?.id;
  if (!roleId) return false;

  const role = await strapi.db.query('plugin::users-permissions.role').findOne({ where: { id: roleId } });
  return role?.type === 'administrator';
};
