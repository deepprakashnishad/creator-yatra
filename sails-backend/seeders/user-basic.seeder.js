/**
 * User Basic Seeder
 *
 * Seeds only two users for quick setup:
 * - 1 admin
 * - 1 creator
 */

module.exports = {

  SEED_PASSWORD: 'Password@123',

  getModels: function() {
    const models = (global.sails && global.sails.models) || {};
    return {
      UserModel: models.user || global.User,
      RoleModel: models.role || global.Role,
      UserRoleModel: models.userrole || global.UserRole
    };
  },

  buildSeedUsers: function() {
    return [
      {
        name: 'Basic Admin',
        email: 'basic.admin@creatoryatra.com',
        password: this.SEED_PASSWORD,
        isEmailVerified: true,
        roleName: 'admin'
      },
      {
        name: 'Basic Creator',
        email: 'basic.creator@creatoryatra.com',
        password: this.SEED_PASSWORD,
        isEmailVerified: true,
        roleName: 'creator'
      }
    ];
  },

  seed: async function() {
    sails.log.info('🌱 Seeding basic users (admin + creator)...');

    try {
      const { UserModel, RoleModel, UserRoleModel } = this.getModels();
      if (!UserModel || !RoleModel || !UserRoleModel) {
        throw new Error('Required models are not available. Ensure Sails ORM is loaded before running seeders.');
      }

      const seedUsers = this.buildSeedUsers();
      const roles = await RoleModel.find({ name: ['admin', 'creator'] });

      const roleMap = {};
      for (const role of roles) {
        roleMap[role.name] = role;
      }

      let created = 0;
      let updated = 0;
      let existing = 0;
      let rolesAssigned = 0;
      let rolesExisting = 0;

      for (const userData of seedUsers) {
        const existingUser = await UserModel.findOne({ email: userData.email });

        let user;
        if (!existingUser) {
          const seedGoogleId = `seed-basic-${userData.email.replace(/[^a-zA-Z0-9]/g, '-')}`;
          user = await UserModel.create({
            name: userData.name,
            email: userData.email,
            password: userData.password,
            googleId: seedGoogleId,
            isEmailVerified: userData.isEmailVerified,
            isActive: true
          }).fetch();
          created++;
        } else {
          user = existingUser;
          existing++;

          const hasBcryptPassword =
            typeof existingUser.password === 'string' && existingUser.password.startsWith('$2');
          const needsPasswordRepair =
            !existingUser.password || existingUser.password === 'OAUTH_USER' || !hasBcryptPassword;

          const needsUpdate =
            existingUser.name !== userData.name ||
            existingUser.isEmailVerified !== userData.isEmailVerified ||
            existingUser.isActive !== true ||
            needsPasswordRepair;

          if (needsUpdate) {
            const updatePayload = {
              name: userData.name,
              isEmailVerified: userData.isEmailVerified,
              isActive: true
            };

            // beforeUpdate does not hash password, so hash explicitly.
            if (needsPasswordRepair) {
              updatePayload.password = await AuthService.hashPassword(userData.password);
            }

            user = await UserModel.updateOne({ id: existingUser.id }).set(updatePayload);
            updated++;
          }
        }

        const role = roleMap[userData.roleName];
        if (!role) {
          sails.log.warn(`  ⚠ Role "${userData.roleName}" not found for ${userData.email}. Skipping assignment.`);
          continue;
        }

        const existingAssignment = await UserRoleModel.findOne({
          user: user.id,
          role: role.id
        });

        if (!existingAssignment) {
          await UserRoleModel.create({
            user: user.id,
            role: role.id,
            isActive: true
          });
          rolesAssigned++;
        } else {
          rolesExisting++;
        }
      }

      const total = seedUsers.length;
      sails.log.info(
        `✅ Basic users seeded: ${created} created, ${updated} updated, ${existing} unchanged (${total} total). Role assignments: ${rolesAssigned} created, ${rolesExisting} unchanged.`
      );

      return {
        success: true,
        total,
        created,
        updated,
        existing,
        rolesAssigned,
        rolesExisting
      };
    } catch (err) {
      sails.log.error('❌ Error seeding basic users:', err);
      return {
        success: false,
        error: err.message
      };
    }
  },

  clear: async function() {
    sails.log.warn('🗑️  Clearing basic seeded users...');

    try {
      const { UserModel, UserRoleModel } = this.getModels();
      if (!UserModel || !UserRoleModel) {
        throw new Error('Required models are not available. Ensure Sails ORM is loaded before running seeders.');
      }

      const seedUsers = this.buildSeedUsers();
      const seedEmails = seedUsers.map((u) => u.email);

      const users = await UserModel.find({ email: seedEmails });
      const userIds = users.map((u) => u.id);

      let assignmentsDeleted = 0;
      if (userIds.length > 0) {
        const deletedAssignments = await UserRoleModel.destroy({ user: userIds }).fetch();
        assignmentsDeleted = deletedAssignments.length;
      }

      const deletedUsers = await UserModel.destroy({ email: seedEmails }).fetch();

      sails.log.info(`✅ Cleared ${deletedUsers.length} basic users and ${assignmentsDeleted} user-role assignments`);

      return {
        success: true,
        deleted: deletedUsers.length,
        assignmentsDeleted
      };
    } catch (err) {
      sails.log.error('❌ Error clearing basic users:', err);
      return {
        success: false,
        error: err.message
      };
    }
  }

};
