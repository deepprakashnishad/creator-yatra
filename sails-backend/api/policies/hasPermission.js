/**
 * hasPermission
 * 
 * Policy middleware to check if authenticated user has required permission
 * Extracts user from JWT, checks permission, validates scope
 * 
 * Usage in routes.js:
 * 'PUT /api/competitions/:id': {
 *   controller: 'CompetitionController',
 *   action: 'update',
 *   policy: 'hasPermission',
 *   permission: 'EDIT_COMPETITION',
 *   scopeParam: 'id' // Extract competitionId from route param
 * }
 * 
 * Or with custom scope extraction:
 * 'POST /api/competitions/:competitionId/videos': {
 *   controller: 'VideoController',
 *   action: 'submit',
 *   policy: 'hasPermission',
 *   permission: 'SUBMIT_VIDEO',
 *   scopeKey: 'competitionId' // Will extract from params
 * }
 */

module.exports = async function (req, res, proceed) {

  try {
    // Step 1: Extract and verify JWT token
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.unauthorized({
        error: 'No authorization token provided. Please include Bearer token in Authorization header.'
      });
    }

    const token = authHeader.substring(7);

    // Step 2: Verify token and extract user
    let decoded;
    try {
      decoded = await AuthService.verifyToken(token);
    } catch (err) {
      return res.unauthorized({
        error: 'Invalid or expired token'
      });
    }

    // Step 3: Get user from database
    const user = await User.findOne({ id: decoded.id, isActive: true });

    if (!user) {
      return res.unauthorized({
        error: 'User not found or inactive'
      });
    }

    // Attach user to request for use in controllers
    req.user = user;

    // Step 4: Get required permission from route config
    const permission = req.options?.permission || 
                      req._sails.config.routes[req.route.path]?.permission;

    if (!permission) {
      sails.log.warn('hasPermission policy used but no permission specified');
      return res.serverError({
        error: 'Permission configuration error'
      });
    }

    // Step 5: Extract resource scope
    const scope = extractScope(req);

    // Step 6: Check permission
    const hasPermission = await PermissionService.checkPermission(
      user.id,
      permission,
      scope
    );

    if (!hasPermission) {
      sails.log.info(`Permission denied for user ${user.id}: ${permission}`, scope ? `with scope ${JSON.stringify(scope)}` : '');
      
      return res.forbidden({
        error: 'Permission denied',
        details: `You do not have the required permission: ${permission}`,
        required: permission,
        scope: scope
      });
    }

    // Step 7: User has permission, continue to controller
    sails.log.debug(`Permission granted for user ${user.id}: ${permission}`);
    return proceed();

  } catch (error) {
    sails.log.error('Error in hasPermission policy:', error);
    return res.serverError({
      error: 'An error occurred while checking permissions'
    });
  }

};

/**
 * Extract resource scope from request
 * Checks route config for scopeParam or scopeKey, or builds scope from common patterns
 * @param {Object} req - Sails request object
 * @returns {Object|null} Scope object or null
 */
function extractScope(req) {
  const routeConfig = req.options || req._sails.config.routes[req.route.path] || {};
  
  // Option 1: Explicit scopeParam - extract from route params
  // Example: scopeParam: 'id' with route '/competitions/:id'
  if (routeConfig.scopeParam) {
    const paramValue = req.params[routeConfig.scopeParam];
    if (paramValue) {
      // Determine scope key from route or use default pattern
      const scopeKey = routeConfig.scopeKey || inferScopeKey(req.route.path);
      return { [scopeKey]: paramValue };
    }
  }

  // Option 2: Explicit scopeKey - look in params, body, or query
  // Example: scopeKey: 'competitionId'
  if (routeConfig.scopeKey) {
    const key = routeConfig.scopeKey;
    const value = req.params[key] || req.body?.[key] || req.query?.[key];
    if (value) {
      return { [key]: value };
    }
  }

  // Option 3: Custom scope from request body or query
  if (req.body?.scope) {
    return typeof req.body.scope === 'string' 
      ? JSON.parse(req.body.scope) 
      : req.body.scope;
  }

  if (req.query?.scope) {
    return typeof req.query.scope === 'string' 
      ? JSON.parse(req.query.scope) 
      : req.query.scope;
  }

  // Option 4: Auto-detect common scope patterns from route params
  const scope = {};
  
  if (req.params.competitionId) {
    scope.competitionId = req.params.competitionId;
  }
  
  if (req.params.creatorId) {
    scope.creatorId = req.params.creatorId;
  }
  
  if (req.params.userId) {
    scope.userId = req.params.userId;
  }

  if (req.params.videoId) {
    scope.videoId = req.params.videoId;
  }

  // Return scope if any keys were found, otherwise null (global scope)
  return Object.keys(scope).length > 0 ? scope : null;
}

/**
 * Infer scope key from route path
 * Example: '/api/competitions/:id' -> 'competitionId'
 * @param {String} path - Route path
 * @returns {String} Inferred scope key
 */
function inferScopeKey(path) {
  if (path.includes('/competitions/')) return 'competitionId';
  if (path.includes('/videos/')) return 'videoId';
  if (path.includes('/users/')) return 'userId';
  if (path.includes('/creators/')) return 'creatorId';
  return 'resourceId'; // Default fallback
}
