/**
 * User Seeder
 *
 * Seeds users and role assignments into the database.
 * Target set:
 * - 2 admins
 * - 2 creators
 * - 30 participants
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
    const users = [];

    users.push(
      {
        name: 'Seed Admin 1',
        email: 'seed.admin1@creatoryatra.com',
        password: this.SEED_PASSWORD,
        isEmailVerified: true,
        roleName: 'admin'
      },
      {
        name: 'Seed Admin 2',
        email: 'seed.admin2@creatoryatra.com',
        password: this.SEED_PASSWORD,
        isEmailVerified: true,
        roleName: 'admin'
      },
      {
        name: 'Seed Creator 1',
        email: 'seed.creator1@creatoryatra.com',
        password: this.SEED_PASSWORD,
        isEmailVerified: true,
        roleName: 'creator'
      },
      {
        name: 'Seed Creator 2',
        email: 'seed.creator2@creatoryatra.com',
        password: this.SEED_PASSWORD,
        isEmailVerified: true,
        roleName: 'creator'
      }
    );

    for (let i = 1; i <= 30; i++) {
      users.push({
        name: `Seed Participant ${i}`,
        email: `seed.participant${i}@creatoryatra.com`,
        password: this.SEED_PASSWORD,
        isEmailVerified: true,
        roleName: 'participant'
      });
    }

    return users;
  },

  seed: async function() {
    sails.log.info('🌱 Seeding users...');

    try {
      const { UserModel, RoleModel, UserRoleModel } = this.getModels();
      if (!UserModel || !RoleModel || !UserRoleModel) {
        throw new Error('Required models are not available. Ensure Sails ORM is loaded before running seeders.');
      }

      const seedUsers = this.buildSeedUsers();

      const roles = await RoleModel.find({
        name: ['admin', 'creator', 'participant']
      });

      const roleMap = {};
      for (const role of roles) {
        roleMap[role.name] = role;
      }

      let userCreated = 0;
      let userExisting = 0;
      let userUpdated = 0;
      let roleAssigned = 0;
      let roleExisting = 0;

      for (const userData of seedUsers) {
        const existingUser = await UserModel.findOne({ email: userData.email });

        let user;
        if (!existingUser) {
          const seedGoogleId = `seed-${userData.email.replace(/[^a-zA-Z0-9]/g, '-')}`;
          user = await UserModel.create({
            name: userData.name,
            email: userData.email,
            password: userData.password,
            googleId: seedGoogleId,
            isEmailVerified: userData.isEmailVerified,
            isActive: true
          }).fetch();
          userCreated++;
        } else {
          user = existingUser;
          userExisting++;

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

            // User.beforeUpdate does not hash password, so we hash explicitly here.
            if (needsPasswordRepair) {
              updatePayload.password = await AuthService.hashPassword(userData.password);
            }

            user = await UserModel.updateOne({ id: existingUser.id }).set(updatePayload);
            userUpdated++;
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
          roleAssigned++;
        } else {
          roleExisting++;
        }
      }

      const total = seedUsers.length;
      sails.log.info(
        `✅ Users seeded: ${userCreated} created, ${userUpdated} updated, ${userExisting} unchanged (${total} total). Role assignments: ${roleAssigned} created, ${roleExisting} unchanged.`
      );

      return {
        success: true,
        total,
        created: userCreated,
        updated: userUpdated,
        existing: userExisting,
        rolesAssigned: roleAssigned,
        rolesExisting: roleExisting
      };
    } catch (err) {
      sails.log.error('❌ Error seeding users:', err);
      return {
        success: false,
        error: err.message
      };
    }
  },

  clear: async function() {
    sails.log.warn('🗑️  Clearing seeded users...');

    try {
      const { UserModel, UserRoleModel } = this.getModels();
      if (!UserModel || !UserRoleModel) {
        throw new Error('Required models are not available. Ensure Sails ORM is loaded before running seeders.');
      }

      const seedUsers = this.buildSeedUsers();
      const seedEmails = seedUsers.map(u => u.email);

      const users = await UserModel.find({ email: seedEmails });
      const userIds = users.map(u => u.id);

      let assignmentsDeleted = 0;
      if (userIds.length > 0) {
        const deletedAssignments = await UserRoleModel.destroy({ user: userIds }).fetch();
        assignmentsDeleted = deletedAssignments.length;
      }

      const deletedUsers = await UserModel.destroy({ email: seedEmails }).fetch();

      sails.log.info(`✅ Cleared ${deletedUsers.length} seeded users and ${assignmentsDeleted} user-role assignments`);

      return {
        success: true,
        deleted: deletedUsers.length,
        assignmentsDeleted
      };
    } catch (err) {
      sails.log.error('❌ Error clearing seeded users:', err);
      return {
        success: false,
        error: err.message
      };
    }
  }

};
