/**
 * Competition Seeder
 *
 * Seeds 50 competitions for testing.
 */

module.exports = {

  SEED_PREFIX: 'Seed Competition',
  SEED_COUNT: 50,

  getModels: function() {
    const models = (global.sails && global.sails.models) || {};
    return {
      CompetitionModel: models.competition || global.Competition,
      UserModel: models.user || global.User
    };
  },

  seed: async function() {
    sails.log.info('🌱 Seeding competitions...');

    try {
      const { CompetitionModel, UserModel } = this.getModels();
      if (!CompetitionModel || !UserModel) {
        throw new Error('Required models are not available. Ensure Sails ORM is loaded before running seeders.');
      }

      const creatorPool = await this.getCreatorPool(UserModel);
      if (!Array.isArray(creatorPool) || creatorPool.length === 0) {
        throw new Error('No users found for competition createdBy field. Seed users first.');
      }

      let created = 0;
      let existing = 0;

      for (let i = 1; i <= this.SEED_COUNT; i += 1) {
        const seedData = this.buildCompetition(i, creatorPool);
        const existingCompetition = await CompetitionModel.findOne({ name: seedData.name });

        if (!existingCompetition) {
          await CompetitionModel.create(seedData);
          created += 1;
        } else {
          existing += 1;
        }
      }

      const total = created + existing;
      sails.log.info(`✅ Competitions seeded: ${created} created, ${existing} unchanged (${total} total)`);

      return {
        success: true,
        total,
        created,
        existing,
        updated: 0
      };
    } catch (err) {
      sails.log.error('❌ Error seeding competitions:', err);
      return {
        success: false,
        error: err.message
      };
    }
  },

  clear: async function() {
    sails.log.warn('🗑️  Clearing seeded competitions...');

    try {
      const { CompetitionModel } = this.getModels();
      if (!CompetitionModel) {
        throw new Error('Competition model is not available. Ensure Sails ORM is loaded before running seeders.');
      }

      const deleted = await CompetitionModel.destroy({
        name: { contains: this.SEED_PREFIX }
      }).fetch();

      sails.log.info(`✅ Cleared ${deleted.length} seeded competitions`);
      return {
        success: true,
        deleted: deleted.length
      };
    } catch (err) {
      sails.log.error('❌ Error clearing seeded competitions:', err);
      return {
        success: false,
        error: err.message
      };
    }
  },

  getCreatorPool: async function(UserModel) {
    const preferredCreators = await UserModel.find({
      email: { contains: 'seed.creator' }
    }).select(['id', 'email']);

    if (preferredCreators.length > 0) {
      return preferredCreators;
    }

    const preferredAdmins = await UserModel.find({
      email: { contains: 'seed.admin' }
    }).select(['id', 'email']);

    if (preferredAdmins.length > 0) {
      return preferredAdmins;
    }

    return UserModel.find().limit(10).select(['id', 'email']);
  },

  buildCompetition: function(index, creatorPool) {
    const now = Date.now();
    const oneDayMs = 24 * 60 * 60 * 1000;

    const statusCycle = ['draft', 'active', 'active', 'judging', 'completed'];
    const visibilityCycle = ['limited', 'hidden', 'public'];
    const categoryCycle = ['video', 'engagement', 'channel', 'custom'];

    const status = statusCycle[(index - 1) % statusCycle.length];
    const visibilityMode = visibilityCycle[(index - 1) % visibilityCycle.length];
    const category = categoryCycle[(index - 1) % categoryCycle.length];

    const startDate = now - ((index + 4) * oneDayMs);
    let endDate = now + ((index % 12) + 2) * oneDayMs;

    if (status === 'completed') {
      endDate = now - ((index % 7) + 1) * oneDayMs;
    }

    if (status === 'judging') {
      endDate = now - ((index % 3) + 1) * oneDayMs;
    }

    const creator = creatorPool[(index - 1) % creatorPool.length];
    const hashtag = `SeedChallenge${index}`;

    return {
      name: `${this.SEED_PREFIX} ${index}`,
      description: `Test competition ${index}. Create short-form content using the provided reference media and submit your best attempt.`,
      startDate,
      endDate,
      status,
      category,
      visibilityMode,
      createdBy: creator.id,
      requiredHashtag: hashtag,
      shortlistSize: 10 + (index % 15),
      platform: 'youtube',
      mediaSources: [
        {
          platform: 'youtube',
          url: `https://youtu.be/${this.generateVideoId(index)}`,
          type: index % 2 === 0 ? 'short' : 'full'
        }
      ],
      primarySourceIndex: 0,
      rules: [
        'Include the required hashtag in title or description',
        'Video must be public and embeddable',
        'Original content only'
      ],
      prizes: [
        { position: 1, value: '$500 Gift Voucher' },
        { position: 2, value: '$250 Gift Voucher' },
        { position: 3, value: '$100 Gift Voucher' }
      ],
      maxParticipants: 100 + (index * 5),
      registrationDeadline: startDate + (3 * oneDayMs),
      publishStartDate: startDate - oneDayMs,
      publishEndDate: endDate + (2 * oneDayMs)
    };
  },

  generateVideoId: function(index) {
    // Build deterministic 11-char pseudo YouTube IDs for seed records.
    const core = `seed${index.toString(36)}videoid`;
    return core.slice(0, 11).padEnd(11, 'x');
  }

};
