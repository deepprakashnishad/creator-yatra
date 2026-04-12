/**
 * Permission Seeder
 * 
 * Seeds all application permissions into the database
 * This seeder is idempotent - can be run multiple times safely
 */

module.exports = {

  getPermissionModel: function() {
    return (global.sails && global.sails.models && global.sails.models.permission) || global.Permission;
  },

  /**
   * Seed permissions
   * @returns {Promise<Object>} Seeding statistics
   */
  seed: async function() {
    sails.log.info('🌱 Seeding permissions...');

    try {
      const PermissionModel = this.getPermissionModel();
      if (!PermissionModel) {
        throw new Error('Permission model is not available. Ensure Sails ORM is loaded before running seeders.');
      }

      const permissions = [
        // ============================================
        // COMPETITION PERMISSIONS
        // ============================================
        { 
          name: 'CREATE_COMPETITION', 
          displayName: 'Create Competition', 
          description: 'Create new video competitions', 
          category: 'competition' 
        },
        { 
          name: 'EDIT_COMPETITION', 
          displayName: 'Edit Competition', 
          description: 'Edit existing competitions (own or all)', 
          category: 'competition' 
        },
        { 
          name: 'DELETE_COMPETITION', 
          displayName: 'Delete Competition', 
          description: 'Delete competitions permanently', 
          category: 'competition' 
        },
        { 
          name: 'VIEW_COMPETITIONS', 
          displayName: 'View Competitions', 
          description: 'View all competitions and details', 
          category: 'competition' 
        },
        { 
          name: 'PUBLISH_COMPETITION', 
          displayName: 'Publish Competition', 
          description: 'Publish draft competitions to make them live', 
          category: 'competition' 
        },
        { 
          name: 'ARCHIVE_COMPETITION', 
          displayName: 'Archive Competition', 
          description: 'Archive completed or cancelled competitions', 
          category: 'competition' 
        },
        { 
          name: 'MANAGE_PARTICIPANTS', 
          displayName: 'Manage Participants', 
          description: 'Manage competition participants and registrations', 
          category: 'competition' 
        },
        { 
          name: 'VIEW_COMPETITION_ANALYTICS', 
          displayName: 'View Competition Analytics', 
          description: 'View detailed analytics for competitions', 
          category: 'competition' 
        },

        // ============================================
        // SUBMISSION PERMISSIONS
        // ============================================
        { 
          name: 'SUBMIT_VIDEO', 
          displayName: 'Submit Video', 
          description: 'Submit YouTube videos to competitions', 
          category: 'submission' 
        },
        { 
          name: 'VIEW_OWN_SUBMISSIONS', 
          displayName: 'View Own Submissions', 
          description: 'View own video submissions and status', 
          category: 'submission' 
        },
        { 
          name: 'VIEW_ALL_SUBMISSIONS', 
          displayName: 'View All Submissions', 
          description: 'View all submissions across all competitions', 
          category: 'submission' 
        },
        { 
          name: 'EDIT_SUBMISSION', 
          displayName: 'Edit Submission', 
          description: 'Edit submission details', 
          category: 'submission' 
        },
        { 
          name: 'DELETE_SUBMISSION', 
          displayName: 'Delete Submission', 
          description: 'Delete video submissions', 
          category: 'submission' 
        },
        { 
          name: 'REVALIDATE_SUBMISSION', 
          displayName: 'Revalidate Submission', 
          description: 'Trigger revalidation of submissions', 
          category: 'submission' 
        },
        { 
          name: 'CREATE_SHORTLIST', 
          displayName: 'Create Shortlist', 
          description: 'Create shortlist from submissions for judging', 
          category: 'submission' 
        },
        { 
          name: 'VIEW_SUBMISSION_STATS', 
          displayName: 'View Submission Stats', 
          description: 'View detailed statistics for submissions', 
          category: 'submission' 
        },

        // ============================================
        // JUDGING PERMISSIONS
        // ============================================
        { 
          name: 'JUDGE_VIDEO', 
          displayName: 'Judge Video', 
          description: 'Score and provide feedback on shortlisted videos', 
          category: 'judging' 
        },
        { 
          name: 'VIEW_JUDGING_RESULTS', 
          displayName: 'View Judging Results', 
          description: 'View judging scores and results', 
          category: 'judging' 
        },
        { 
          name: 'MANAGE_JUDGES', 
          displayName: 'Manage Judges', 
          description: 'Assign and manage judges for competitions', 
          category: 'judging' 
        },
        { 
          name: 'VIEW_ALL_SCORES', 
          displayName: 'View All Scores', 
          description: 'View all scoring details including system and judge scores', 
          category: 'judging' 
        },
        { 
          name: 'OVERRIDE_SCORES', 
          displayName: 'Override Scores', 
          description: 'Override system or judge scores manually', 
          category: 'judging' 
        },

        // ============================================
        // USER MANAGEMENT PERMISSIONS
        // ============================================
        { 
          name: 'CREATE_USER', 
          displayName: 'Create User', 
          description: 'Create new user accounts', 
          category: 'user' 
        },
        { 
          name: 'EDIT_USER', 
          displayName: 'Edit User', 
          description: 'Edit user profiles and information', 
          category: 'user' 
        },
        { 
          name: 'DELETE_USER', 
          displayName: 'Delete User', 
          description: 'Delete user accounts permanently', 
          category: 'user' 
        },
        { 
          name: 'VIEW_USERS', 
          displayName: 'View Users', 
          description: 'View user profiles and information', 
          category: 'user' 
        },
        { 
          name: 'ASSIGN_ROLES', 
          displayName: 'Assign Roles', 
          description: 'Assign roles to users', 
          category: 'user' 
        },
        { 
          name: 'REMOVE_ROLES', 
          displayName: 'Remove Roles', 
          description: 'Remove roles from users', 
          category: 'user' 
        },
        { 
          name: 'MANAGE_USER_PERMISSIONS', 
          displayName: 'Manage User Permissions', 
          description: 'Grant or revoke specific permissions from users', 
          category: 'user' 
        },
        { 
          name: 'BAN_USER', 
          displayName: 'Ban User', 
          description: 'Ban or suspend user accounts', 
          category: 'user' 
        },

        // ============================================
        // ANALYTICS & REPORTING PERMISSIONS
        // ============================================
        { 
          name: 'VIEW_ANALYTICS', 
          displayName: 'View Analytics', 
          description: 'View platform analytics and insights', 
          category: 'analytics' 
        },
        { 
          name: 'VIEW_LEADERBOARD', 
          displayName: 'View Leaderboard', 
          description: 'View competition leaderboards and rankings', 
          category: 'analytics' 
        },
        { 
          name: 'EXPORT_REPORTS', 
          displayName: 'Export Reports', 
          description: 'Export data and generate reports', 
          category: 'analytics' 
        },
        { 
          name: 'VIEW_PLATFORM_STATS', 
          displayName: 'View Platform Stats', 
          description: 'View overall platform statistics and metrics', 
          category: 'analytics' 
        },
        { 
          name: 'VIEW_USER_ACTIVITY', 
          displayName: 'View User Activity', 
          description: 'View user activity logs and engagement metrics', 
          category: 'analytics' 
        },

        // ============================================
        // ADMIN & SYSTEM PERMISSIONS
        // ============================================
        { 
          name: 'MANAGE_PERMISSIONS', 
          displayName: 'Manage Permissions', 
          description: 'Create, edit, and delete permissions', 
          category: 'admin' 
        },
        { 
          name: 'MANAGE_ROLES', 
          displayName: 'Manage Roles', 
          description: 'Create, edit, and delete roles', 
          category: 'admin' 
        },
        { 
          name: 'SYSTEM_CONFIG', 
          displayName: 'System Configuration', 
          description: 'Configure system settings and parameters', 
          category: 'admin' 
        },
        { 
          name: 'VIEW_LOGS', 
          displayName: 'View System Logs', 
          description: 'View system logs and error reports', 
          category: 'admin' 
        },
        { 
          name: 'MANAGE_API_KEYS', 
          displayName: 'Manage API Keys', 
          description: 'Manage YouTube API and other external service keys', 
          category: 'admin' 
        },
        { 
          name: 'RUN_CRON_JOBS', 
          displayName: 'Run Cron Jobs', 
          description: 'Manually trigger scheduled tasks and cron jobs', 
          category: 'admin' 
        },
        { 
          name: 'DATABASE_BACKUP', 
          displayName: 'Database Backup', 
          description: 'Create and restore database backups', 
          category: 'admin' 
        },
        { 
          name: 'FULL_ADMIN_ACCESS', 
          displayName: 'Full Admin Access', 
          description: 'Complete administrative access to all features', 
          category: 'admin' 
        }
      ];

      let created = 0;
      let existing = 0;
      let updated = 0;

      for (const permData of permissions) {
        const existingPerm = await PermissionModel.findOne({ name: permData.name });
        
        if (!existingPerm) {
          // Create new permission
          await PermissionModel.create(permData);
          created++;
          sails.log.verbose(`  ✓ Created: ${permData.name}`);
        } else {
          existing++;
          
          // Optional: Update existing permission details if changed
          const needsUpdate = 
            existingPerm.displayName !== permData.displayName ||
            existingPerm.description !== permData.description ||
            existingPerm.category !== permData.category;
          
          if (needsUpdate) {
            await PermissionModel.updateOne({ id: existingPerm.id }).set({
              displayName: permData.displayName,
              description: permData.description,
              category: permData.category
            });
            updated++;
            sails.log.verbose(`  ↻ Updated: ${permData.name}`);
          }
        }
      }

      const total = created + existing;
      const stats = {
        total,
        created,
        existing,
        updated,
        success: true
      };

      sails.log.info(`✅ Permissions seeded: ${created} created, ${updated} updated, ${existing} unchanged (${total} total)`);
      
      return stats;

    } catch (err) {
      sails.log.error('❌ Error seeding permissions:', err);
      return {
        success: false,
        error: err.message
      };
    }
  },

  /**
   * Remove all permissions (use with caution!)
   * @returns {Promise<Object>} Cleanup statistics
   */
  clear: async function() {
    sails.log.warn('🗑️  Clearing all permissions...');
    
    try {
      const PermissionModel = this.getPermissionModel();
      if (!PermissionModel) {
        throw new Error('Permission model is not available. Ensure Sails ORM is loaded before running seeders.');
      }

      const result = await PermissionModel.destroy({});
      sails.log.info(`✅ Cleared ${result.length} permissions`);
      
      return {
        success: true,
        deleted: result.length
      };
    } catch (err) {
      sails.log.error('❌ Error clearing permissions:', err);
      return {
        success: false,
        error: err.message
      };
    }
  }

};
