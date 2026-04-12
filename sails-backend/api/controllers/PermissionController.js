/**
 * PermissionController
 *
 * @description :: Server-side actions for managing permissions
 * @help        :: See https://sailsjs.com/docs/concepts/actions
 */

module.exports = {

  /**
   * Get all permissions
   * GET /api/permissions
   */
  list: async function(req, res) {
    try {
      const { category } = req.query;

      const query = { isActive: true };
      if (category) {
        query.category = category;
      }

      const permissions = await Permission.find(query).sort('category ASC, name ASC');

      return res.ok({
        permissions
      });

    } catch (error) {
      sails.log.error('Error listing permissions:', error);
      return res.serverError({
        error: 'An error occurred while fetching permissions'
      });
    }
  },

  /**
   * Get permissions for a specific role
   * GET /api/roles/:roleId/permissions
   */
  getRolePermissions: async function(req, res) {
    try {
      const { roleId } = req.params;

      const role = await Role.findOne({ id: roleId });
      if (!role) {
        return res.notFound({
          error: 'Role not found'
        });
      }

      const rolePermissions = await RolePermission.find({
        role: roleId,
        isActive: true
      }).populate('permission');

      const permissions = rolePermissions
        .filter(rp => rp.permission && rp.permission.isActive)
        .map(rp => rp.permission);

      return res.ok({
        roleId,
        roleName: role.name,
        permissions
      });

    } catch (error) {
      sails.log.error('Error getting role permissions:', error);
      return res.serverError({
        error: 'An error occurred while fetching role permissions'
      });
    }
  },

  /**
   * Check if user has permission
   * POST /api/permissions/check
   * 
   * Body: {
   *   userId: "user-id",
   *   permission: "CREATE_COMPETITION",
   *   scope: { competitionId: "123" } // optional
   * }
   */
  check: async function(req, res) {
    try {
      const { userId, permission, scope } = req.body;

      if (!userId || !permission) {
        return res.badRequest({
          error: 'userId and permission are required'
        });
      }

      const hasPermission = await PermissionService.checkPermission(userId, permission, scope);

      return res.ok({
        hasPermission,
        userId,
        permission,
        scope: scope || null
      });

    } catch (error) {
      sails.log.error('Error checking permission:', error);
      return res.serverError({
        error: 'An error occurred while checking permission'
      });
    }
  },

  /**
   * Get all permissions for a user (across all their roles)
   * GET /api/users/:userId/permissions
   */
  getUserPermissions: async function(req, res) {
    try {
      const { userId } = req.params;

      const user = await User.findOne({ id: userId });
      if (!user) {
        return res.notFound({
          error: 'User not found'
        });
      }

      const permissions = await PermissionService.getUserPermissions(userId);

      return res.ok({
        userId,
        permissions
      });

    } catch (error) {
      sails.log.error('Error getting user permissions:', error);
      return res.serverError({
        error: 'An error occurred while fetching user permissions'
      });
    }
  }

};
