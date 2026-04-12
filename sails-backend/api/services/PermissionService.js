/**
 * PermissionService
 * 
 * Service for permission checking and validation
 */

module.exports = {

  /**
   * Check if a user has a specific permission
   * @param {string} userId - User ID
   * @param {string} permissionName - Name of the permission to check
   * @param {Object} resourceScope - Optional scope to validate against user's role scope
   * @returns {Promise<boolean>} Whether user has the permission
   */
  checkPermission: async function(userId, permissionName, resourceScope = null) {
    try {
      // Check if user exists
      const user = await User.findOne({ id: userId, isActive: true });
      if (!user) {
        return false;
      }

      // Get all active roles for this user
      const userRoles = await UserRole.find({
        user: userId,
        isActive: true
      }).populate('role');

      // Filter out expired roles
      const now = Date.now();
      const activeUserRoles = userRoles.filter(ur => {
        return ur.role && ur.role.isActive && (!ur.expiresAt || ur.expiresAt > now);
      });

      if (activeUserRoles.length === 0) {
        return false;
      }

      // Check if permission exists
      const permission = await Permission.findOne({ 
        name: permissionName, 
        isActive: true 
      });

      if (!permission) {
        sails.log.warn(`Permission '${permissionName}' not found`);
        return false;
      }

      // Check each role for the permission
      for (const userRole of activeUserRoles) {
        // If resourceScope is provided, validate against user's role scope
        if (resourceScope && userRole.scope) {
          // Check if scopes match
          const scopeMatches = this._validateScope(userRole.scope, resourceScope);
          if (!scopeMatches) {
            continue; // Skip this role if scope doesn't match
          }
        }

        // Check if this role has the required permission
        const rolePermission = await RolePermission.findOne({
          role: userRole.role.id,
          permission: permission.id,
          isActive: true
        });

        if (rolePermission) {
          return true; // User has permission through this role
        }

        // Special case: Admin role has all permissions
        if (userRole.role.name === 'admin') {
          return true;
        }
      }

      return false;

    } catch (error) {
      sails.log.error('Error checking permission:', error);
      return false;
    }
  },

  /**
   * Check if a user has any of the specified permissions
   * @param {string} userId - User ID
   * @param {Array<string>} permissionNames - Array of permission names
   * @param {Object} resourceScope - Optional scope to validate
   * @returns {Promise<boolean>} Whether user has any of the permissions
   */
  checkAnyPermission: async function(userId, permissionNames, resourceScope = null) {
    for (const permissionName of permissionNames) {
      const hasPermission = await this.checkPermission(userId, permissionName, resourceScope);
      if (hasPermission) {
        return true;
      }
    }
    return false;
  },

  /**
   * Check if a user has all of the specified permissions
   * @param {string} userId - User ID
   * @param {Array<string>} permissionNames - Array of permission names
   * @param {Object} resourceScope - Optional scope to validate
   * @returns {Promise<boolean>} Whether user has all of the permissions
   */
  checkAllPermissions: async function(userId, permissionNames, resourceScope = null) {
    for (const permissionName of permissionNames) {
      const hasPermission = await this.checkPermission(userId, permissionName, resourceScope);
      if (!hasPermission) {
        return false;
      }
    }
    return true;
  },

  /**
   * Get all permissions for a user
   * @param {string} userId - User ID
   * @returns {Promise<Array>} Array of permissions
   */
  getUserPermissions: async function(userId) {
    try {
      // Get all active roles for this user
      const userRoles = await UserRole.find({
        user: userId,
        isActive: true
      }).populate('role');

      // Filter out expired roles
      const now = Date.now();
      const activeUserRoles = userRoles.filter(ur => {
        return ur.role && ur.role.isActive && (!ur.expiresAt || ur.expiresAt > now);
      });

      const permissions = new Map(); // Use Map to avoid duplicates

      for (const userRole of activeUserRoles) {
        // Admin has all permissions
        if (userRole.role.name === 'admin') {
          const allPermissions = await Permission.find({ isActive: true });
          allPermissions.forEach(p => {
            permissions.set(p.id, {
              ...p,
              scope: userRole.scope
            });
          });
          continue;
        }

        // Get permissions for this role
        const rolePermissions = await RolePermission.find({
          role: userRole.role.id,
          isActive: true
        }).populate('permission');

        rolePermissions.forEach(rp => {
          if (rp.permission && rp.permission.isActive) {
            permissions.set(rp.permission.id, {
              ...rp.permission,
              scope: userRole.scope
            });
          }
        });
      }

      return Array.from(permissions.values());

    } catch (error) {
      sails.log.error('Error getting user permissions:', error);
      return [];
    }
  },

  /**
   * Validate if resource scope matches role scope
   * @param {Object} roleScope - Scope from user's role assignment
   * @param {Object} resourceScope - Scope of the resource being accessed
   * @returns {boolean} Whether scopes match
   * @private
   */
  _validateScope: function(roleScope, resourceScope) {
    if (!roleScope || !resourceScope) {
      return true; // If either is null, consider it a match (global scope)
    }

    // Check if all keys in resourceScope exist and match in roleScope
    for (const key in resourceScope) {
      if (roleScope[key] !== resourceScope[key]) {
        return false;
      }
    }

    return true;
  }

};
