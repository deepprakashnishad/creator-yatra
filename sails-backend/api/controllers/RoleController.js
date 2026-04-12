/**
 * RoleController
 *
 * @description :: Server-side actions for handling role assignments
 * @help        :: See https://sailsjs.com/docs/concepts/actions
 */

module.exports = {

  /**
   * Assign a role to a user
   * POST /api/roles/assign
   * 
   * Body: {
   *   userId: "user-id",
   *   roleName: "creator",
   *   scope: { competitionId: "123" } // optional
   * }
   */
  assign: async function(req, res) {
    try {
      const { userId, roleName, scope, expiresAt } = req.body;

      // Validate input
      if (!userId || !roleName) {
        return res.badRequest({
          error: 'userId and roleName are required'
        });
      }

      // Check if user exists
      const user = await User.findOne({ id: userId });
      if (!user) {
        return res.notFound({
          error: 'User not found'
        });
      }

      // Check if role exists
      const role = await Role.findOne({ name: roleName, isActive: true });
      if (!role) {
        return res.notFound({
          error: `Role '${roleName}' not found or inactive`
        });
      }

      // Check if user already has this role with the same scope
      const existingAssignment = await UserRole.findOne({
        user: userId,
        role: role.id,
        scope: scope || null,
        isActive: true
      });

      if (existingAssignment) {
        return res.badRequest({
          error: 'User already has this role assignment'
        });
      }

      // Get current user (for assignedBy tracking)
      const currentUserId = req.user?.id || null;

      // Create role assignment
      const userRole = await UserRole.create({
        user: userId,
        role: role.id,
        scope: scope || null,
        expiresAt: expiresAt || null,
        assignedBy: currentUserId
      }).fetch();

      // Populate the assignment with role details
      const populatedAssignment = await UserRole.findOne({ id: userRole.id })
        .populate('role')
        .populate('user');

      sails.log.info(`Role '${roleName}' assigned to user ${userId}`);

      return res.ok({
        message: 'Role assigned successfully',
        assignment: populatedAssignment
      });

    } catch (error) {
      sails.log.error('Error assigning role:', error);
      return res.serverError({
        error: 'An error occurred while assigning role'
      });
    }
  },

  /**
   * Remove a role from a user
   * DELETE /api/roles/remove
   * 
   * Body: {
   *   userId: "user-id",
   *   roleName: "creator",
   *   scope: { competitionId: "123" } // optional, must match assignment
   * }
   */
  remove: async function(req, res) {
    try {
      const { userId, roleName, scope } = req.body;

      // Validate input
      if (!userId || !roleName) {
        return res.badRequest({
          error: 'userId and roleName are required'
        });
      }

      // Find the role
      const role = await Role.findOne({ name: roleName });
      if (!role) {
        return res.notFound({
          error: `Role '${roleName}' not found`
        });
      }

      // Find the role assignment
      const assignment = await UserRole.findOne({
        user: userId,
        role: role.id,
        scope: scope || null,
        isActive: true
      });

      if (!assignment) {
        return res.notFound({
          error: 'Role assignment not found'
        });
      }

      // Soft delete - mark as inactive
      await UserRole.updateOne({ id: assignment.id })
        .set({ isActive: false });

      sails.log.info(`Role '${roleName}' removed from user ${userId}`);

      return res.ok({
        message: 'Role removed successfully'
      });

    } catch (error) {
      sails.log.error('Error removing role:', error);
      return res.serverError({
        error: 'An error occurred while removing role'
      });
    }
  },

  /**
   * Get all roles assigned to a user
   * GET /api/users/:userId/roles
   */
  getUserRoles: async function(req, res) {
    try {
      const { userId } = req.params;

      // Check if user exists
      const user = await User.findOne({ id: userId });
      if (!user) {
        return res.notFound({
          error: 'User not found'
        });
      }

      // Get all active role assignments for this user
      const userRoles = await UserRole.find({
        user: userId,
        isActive: true
      }).populate('role');

      // Filter out expired roles
      const now = Date.now();
      const activeRoles = userRoles.filter(ur => {
        return !ur.expiresAt || ur.expiresAt > now;
      });

      // Format response
      const roles = activeRoles.map(ur => ({
        id: ur.id,
        roleName: ur.role.name,
        displayName: ur.role.displayName,
        scope: ur.scope,
        assignedAt: ur.assignedAt,
        expiresAt: ur.expiresAt
      }));

      return res.ok({
        userId: userId,
        roles: roles
      });

    } catch (error) {
      sails.log.error('Error getting user roles:', error);
      return res.serverError({
        error: 'An error occurred while fetching user roles'
      });
    }
  },

  /**
   * Get all available roles
   * GET /api/roles
   */
  list: async function(req, res) {
    try {
      const roles = await Role.find({ isActive: true })
        .sort('name ASC');

      return res.ok({
        roles: roles
      });

    } catch (error) {
      sails.log.error('Error listing roles:', error);
      return res.serverError({
        error: 'An error occurred while fetching roles'
      });
    }
  },

  /**
   * Check if a user has a specific role
   * GET /api/users/:userId/roles/check
   * 
   * Query params:
   *   roleName: "creator"
   *   scope: JSON string (optional)
   */
  checkUserRole: async function(req, res) {
    try {
      const { userId } = req.params;
      const { roleName, scope } = req.query;

      if (!roleName) {
        return res.badRequest({
          error: 'roleName query parameter is required'
        });
      }

      // Parse scope if provided
      let parsedScope = null;
      if (scope) {
        try {
          parsedScope = JSON.parse(scope);
        } catch (e) {
          return res.badRequest({
            error: 'Invalid scope JSON'
          });
        }
      }

      // Find the role
      const role = await Role.findOne({ name: roleName, isActive: true });
      if (!role) {
        return res.ok({
          hasRole: false,
          message: 'Role not found'
        });
      }

      // Check if user has this role
      const assignment = await UserRole.findOne({
        user: userId,
        role: role.id,
        scope: parsedScope,
        isActive: true
      });

      // Check expiration
      const hasRole = assignment && (!assignment.expiresAt || assignment.expiresAt > Date.now());

      return res.ok({
        hasRole: hasRole,
        assignment: hasRole ? assignment : null
      });

    } catch (error) {
      sails.log.error('Error checking user role:', error);
      return res.serverError({
        error: 'An error occurred while checking user role'
      });
    }
  }

};
