/**
 * requirePermission
 * 
 * Policy to check if user has required permission
 * Usage in routes: { policy: 'requirePermission', permission: 'CREATE_COMPETITION' }
 */

module.exports = async function (req, res, proceed) {

  // Get the required permission from route config
  const requiredPermission = req.options?.permission || req._sails.config.routes[req.route.path]?.permission;

  if (!requiredPermission) {
    sails.log.warn('requirePermission policy used but no permission specified');
    return res.forbidden({
      error: 'Permission configuration error'
    });
  }

  // Get user ID from request (assumes authentication middleware has run)
  const userId = req.user?.id;

  if (!userId) {
    return res.unauthorized({
      error: 'Authentication required'
    });
  }

  // Extract resource scope from request if provided
  const resourceScope = req.body?.scope || req.query?.scope;
  let parsedScope = null;

  if (resourceScope) {
    try {
      parsedScope = typeof resourceScope === 'string' ? JSON.parse(resourceScope) : resourceScope;
    } catch (e) {
      // Ignore invalid scope
    }
  }

  // Check permission
  const hasPermission = await PermissionService.checkPermission(userId, requiredPermission, parsedScope);

  if (!hasPermission) {
    return res.forbidden({
      error: `Permission denied. Required permission: ${requiredPermission}`
    });
  }

  // User has permission, continue
  return proceed();

};
