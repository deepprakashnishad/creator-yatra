/**
 * Role Seeder
 * 
 * Seeds default user roles into the database
 * This seeder is idempotent - can be run multiple times safely
 */

module.exports = {

  getRoleModel: function() {
    return (global.sails && global.sails.models && global.sails.models.role) || global.Role;
  },

  /**
   * Seed roles
   * @returns {Promise<Object>} Seeding statistics
   */
  seed: async function() {
    sails.log.info('🌱 Seeding roles...');

    try {
      const RoleModel = this.getRoleModel();
      if (!RoleModel) {
        throw new Error('Role model is not available. Ensure Sails ORM is loaded before running seeders.');
      }

      const roles = [
        {
          name: 'participant',
          displayName: 'Participant',
          description: 'Regular user who can participate in competitions',
          isActive: true
        },
        {
          name: 'creator',
          displayName: 'Creator',
          description: 'Content creator with YouTube channel who can host competitions',
          isActive: true
        },
        {
          name: 'admin',
          displayName: 'Administrator',
          description: 'System administrator with full access to all features',
          isActive: true
        }
      ];

      let created = 0;
      let existing = 0;
      let updated = 0;

      for (const roleData of roles) {
        const existingRole = await RoleModel.findOne({ name: roleData.name });
        
        if (!existingRole) {
          // Create new role
          await RoleModel.create(roleData);
          created++;
          sails.log.verbose(`  ✓ Created: ${roleData.name}`);
        } else {
          existing++;
          
          // Optional: Update existing role details if changed
          const needsUpdate = 
            existingRole.displayName !== roleData.displayName ||
            existingRole.description !== roleData.description;
          
          if (needsUpdate) {
            await RoleModel.updateOne({ id: existingRole.id }).set({
              displayName: roleData.displayName,
              description: roleData.description
            });
            updated++;
            sails.log.verbose(`  ↻ Updated: ${roleData.name}`);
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

      sails.log.info(`✅ Roles seeded: ${created} created, ${updated} updated, ${existing} unchanged (${total} total)`);
      
      return stats;

    } catch (err) {
      sails.log.error('❌ Error seeding roles:', err);
      return {
        success: false,
        error: err.message
      };
    }
  },

  /**
   * Remove all roles (use with caution!)
   * @returns {Promise<Object>} Cleanup statistics
   */
  clear: async function() {
    sails.log.warn('🗑️  Clearing all roles...');
    
    try {
      const RoleModel = this.getRoleModel();
      if (!RoleModel) {
        throw new Error('Role model is not available. Ensure Sails ORM is loaded before running seeders.');
      }

      const result = await RoleModel.destroy({});
      sails.log.info(`✅ Cleared ${result.length} roles`);
      
      return {
        success: true,
        deleted: result.length
      };
    } catch (err) {
      sails.log.error('❌ Error clearing roles:', err);
      return {
        success: false,
        error: err.message
      };
    }
  }

};
