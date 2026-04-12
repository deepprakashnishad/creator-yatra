/**
 * Role-Permission Mapping Seeder
 * 
 * Seeds role-permission relationships into the database
 * This seeder is idempotent - can be run multiple times safely
 * 
 * IMPORTANT: Run this AFTER permission.seeder and role.seeder
 */

module.exports = {

  getModels: function() {
    const models = (global.sails && global.sails.models) || {};
    return {
      RoleModel: models.role || global.Role,
      PermissionModel: models.permission || global.Permission,
      RolePermissionModel: models.rolepermission || global.RolePermission
    };
  },

  /**
   * Seed role-permission mappings
   * @returns {Promise<Object>} Seeding statistics
   */
  seed: async function() {
    sails.log.info('🌱 Seeding role-permission mappings...');

    try {
      const { RoleModel, PermissionModel, RolePermissionModel } = this.getModels();
      if (!RoleModel || !PermissionModel || !RolePermissionModel) {
        throw new Error('Required models are not available. Ensure Sails ORM is loaded before running seeders.');
      }

      const rolePermissionMappings = {
        // ============================================
        // PARTICIPANT ROLE
        // Basic users who participate in competitions
        // ============================================
        'participant': [
          // Competition access
          'VIEW_COMPETITIONS',
          
          // Submission capabilities
          'SUBMIT_VIDEO',
          'VIEW_OWN_SUBMISSIONS',
          'EDIT_SUBMISSION',
          'REVALIDATE_SUBMISSION',
          
          // Public analytics
          'VIEW_LEADERBOARD'
        ],
        
        // ============================================
        // CREATOR ROLE
        // Content creators who can host competitions
        // ============================================
        'creator': [
          // Competition management (own competitions)
          'CREATE_COMPETITION',
          'EDIT_COMPETITION',
          'DELETE_COMPETITION',
          'VIEW_COMPETITIONS',
          'PUBLISH_COMPETITION',
          'ARCHIVE_COMPETITION',
          'MANAGE_PARTICIPANTS',
          'VIEW_COMPETITION_ANALYTICS',
          
          // Submission capabilities
          'SUBMIT_VIDEO',
          'VIEW_OWN_SUBMISSIONS',
          'VIEW_ALL_SUBMISSIONS',
          'EDIT_SUBMISSION',
          'REVALIDATE_SUBMISSION',
          'CREATE_SHORTLIST',
          'VIEW_SUBMISSION_STATS',
          
          // Judging capabilities
          'MANAGE_JUDGES',
          'VIEW_JUDGING_RESULTS',
          'VIEW_ALL_SCORES',
          
          // Analytics
          'VIEW_ANALYTICS',
          'VIEW_LEADERBOARD',
          'EXPORT_REPORTS',
          'VIEW_PLATFORM_STATS'
        ],

        // ============================================
        // ADMIN ROLE
        // Full system access
        // ============================================
        'admin': [
          // Competition permissions
          'CREATE_COMPETITION',
          'EDIT_COMPETITION',
          'DELETE_COMPETITION',
          'VIEW_COMPETITIONS',
          'PUBLISH_COMPETITION',
          'ARCHIVE_COMPETITION',
          'MANAGE_PARTICIPANTS',
          'VIEW_COMPETITION_ANALYTICS',
          
          // Submission permissions
          'SUBMIT_VIDEO',
          'VIEW_OWN_SUBMISSIONS',
          'VIEW_ALL_SUBMISSIONS',
          'EDIT_SUBMISSION',
          'DELETE_SUBMISSION',
          'REVALIDATE_SUBMISSION',
          'CREATE_SHORTLIST',
          'VIEW_SUBMISSION_STATS',
          
          // Judging permissions
          'JUDGE_VIDEO',
          'VIEW_JUDGING_RESULTS',
          'MANAGE_JUDGES',
          'VIEW_ALL_SCORES',
          'OVERRIDE_SCORES',
          
          // User management
          'CREATE_USER',
          'EDIT_USER',
          'DELETE_USER',
          'VIEW_USERS',
          'ASSIGN_ROLES',
          'REMOVE_ROLES',
          'MANAGE_USER_PERMISSIONS',
          'BAN_USER',
          
          // Analytics
          'VIEW_ANALYTICS',
          'VIEW_LEADERBOARD',
          'EXPORT_REPORTS',
          'VIEW_PLATFORM_STATS',
          'VIEW_USER_ACTIVITY',
          
          // Admin and system
          'MANAGE_PERMISSIONS',
          'MANAGE_ROLES',
          'SYSTEM_CONFIG',
          'VIEW_LOGS',
          'MANAGE_API_KEYS',
          'RUN_CRON_JOBS',
          'DATABASE_BACKUP',
          'FULL_ADMIN_ACCESS'
        ]
      };

      let created = 0;
      let existing = 0;
      let skipped = 0;

      for (const roleName in rolePermissionMappings) {
        const role = await RoleModel.findOne({ name: roleName });
        
        if (!role) {
          sails.log.warn(`  ⚠ Role "${roleName}" not found, skipping its permissions`);
          skipped += rolePermissionMappings[roleName].length;
          continue;
        }

        const permissionNames = rolePermissionMappings[roleName];

        for (const permName of permissionNames) {
          const permission = await PermissionModel.findOne({ name: permName });
          
          if (!permission) {
            sails.log.warn(`  ⚠ Permission "${permName}" not found, skipping`);
            skipped++;
            continue;
          }

          // Check if mapping already exists
          const existingMapping = await RolePermissionModel.findOne({
            role: role.id,
            permission: permission.id
          });

          if (!existingMapping) {
            await RolePermissionModel.create({
              role: role.id,
              permission: permission.id
            });
            created++;
            sails.log.verbose(`  ✓ Assigned ${permName} to ${roleName}`);
          } else {
            existing++;
          }
        }
      }

      const total = created + existing;
      const stats = {
        total,
        created,
        existing,
        skipped,
        success: true
      };

      sails.log.info(`✅ Role-Permission mappings: ${created} created, ${existing} unchanged, ${skipped} skipped (${total} total)`);
      
      return stats;

    } catch (err) {
      sails.log.error('❌ Error seeding role-permission mappings:', err);
      return {
        success: false,
        error: err.message
      };
    }
  },

  /**
   * Remove all role-permission mappings (use with caution!)
   * @returns {Promise<Object>} Cleanup statistics
   */
  clear: async function() {
    sails.log.warn('🗑️  Clearing all role-permission mappings...');
    
    try {
      const { RolePermissionModel } = this.getModels();
      if (!RolePermissionModel) {
        throw new Error('RolePermission model is not available. Ensure Sails ORM is loaded before running seeders.');
      }

      const result = await RolePermissionModel.destroy({});
      sails.log.info(`✅ Cleared ${result.length} role-permission mappings`);
      
      return {
        success: true,
        deleted: result.length
      };
    } catch (err) {
      sails.log.error('❌ Error clearing role-permission mappings:', err);
      return {
        success: false,
        error: err.message
      };
    }
  }

};
