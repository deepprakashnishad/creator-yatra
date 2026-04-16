/**
 * Submission Seeder
 *
 * Seeds submissions across competitions for testing visibility and lifecycle scenarios.
 */

module.exports = {

  URL_TAG: 'seedSubmission',

  getModels: function() {
    const models = (global.sails && global.sails.models) || {};
    return {
      CompetitionModel: models.competition || global.Competition,
      SubmissionModel: models.submission || global.Submission,
      ParticipantModel: models.participant || global.Participant,
      UserModel: models.user || global.User
    };
  },

  seed: async function() {
    sails.log.info('🌱 Seeding submissions...');

    try {
      const { CompetitionModel, SubmissionModel, ParticipantModel, UserModel } = this.getModels();
      if (!CompetitionModel || !SubmissionModel || !ParticipantModel || !UserModel) {
        throw new Error('Required models are not available. Ensure Sails ORM is loaded before running seeders.');
      }

      const competitions = await CompetitionModel.find({}).sort('createdAt DESC');
      if (!competitions || competitions.length === 0) {
        throw new Error('No competitions found. Seed competitions first.');
      }

      const users = await UserModel.find({ isActive: true }).select(['id', 'email']);
      if (!users || users.length === 0) {
        throw new Error('No active users found for submission seeding. Seed users first.');
      }

      let created = 0;
      let existing = 0;
      const participantSubmissionCountCache = new Map();

      for (let i = 0; i < competitions.length; i += 1) {
        const competition = competitions[i];
        const perCompetitionPlan = this.getPlanForCompetition(competition, i);

        for (let j = 0; j < perCompetitionPlan.totalEntries; j += 1) {
          const user = users[(i + j) % users.length];
          const participant = await this.findOrCreateParticipant(ParticipantModel, competition.id, user.id);

          const scenario = this.getScenarioForEntry(competition, j, perCompetitionPlan);
          const videoUrl = this.buildSeedVideoUrl(competition.id, user.id, j, scenario.type);
          const parsedVideoId = this.extractSeedVideoId(videoUrl);
          const seededChannelId = this.buildChannelId(user.id);

          const alreadySeeded = await SubmissionModel.findOne({ videoUrl });
          if (alreadySeeded) {
            existing += 1;
            continue;
          }

          const payload = {
            competitionId: competition.id,
            userId: user.id,
            participantId: participant.id,
            submissionNumber: await this.getNextSubmissionNumber(
              SubmissionModel,
              participant.id,
              participantSubmissionCountCache
            ),
            videoUrl,
            videoId: parsedVideoId,
            channelId: seededChannelId,
            channelTitle: `Seed Channel ${String(user.id).slice(-4)}`,
            isOwnerClaimed: true,
            fraudFlags: [],
            isSuspicious: false,
            submissionType: scenario.type,
            platform: 'youtube',
            status: scenario.status,
            validationErrors: scenario.validationErrors,
            score: scenario.score,
            isBestSubmission: scenario.isBestSubmission,
            submittedAt: this.buildSubmittedAt(competition, j)
          };

          await SubmissionModel.create(payload);
          created += 1;
        }
      }

      const total = created + existing;
      sails.log.info(`✅ Submissions seeded: ${created} created, ${existing} unchanged (${total} total)`);

      return {
        success: true,
        total,
        created,
        existing,
        updated: 0
      };
    } catch (err) {
      sails.log.error('❌ Error seeding submissions:', err);
      return {
        success: false,
        error: err.message
      };
    }
  },

  clear: async function() {
    sails.log.warn('🗑️  Clearing seeded submissions...');

    try {
      const { SubmissionModel } = this.getModels();
      if (!SubmissionModel) {
        throw new Error('Submission model is not available. Ensure Sails ORM is loaded before running seeders.');
      }

      const deleted = await SubmissionModel.destroy({
        videoUrl: { contains: this.URL_TAG }
      }).fetch();

      sails.log.info(`✅ Cleared ${deleted.length} seeded submissions`);
      return {
        success: true,
        deleted: deleted.length
      };
    } catch (err) {
      sails.log.error('❌ Error clearing seeded submissions:', err);
      return {
        success: false,
        error: err.message
      };
    }
  },

  findOrCreateParticipant: async function(ParticipantModel, competitionId, userId) {
    const existing = await ParticipantModel.findOne({ competitionId, userId });
    if (existing) {
      return existing;
    }

    return ParticipantModel.create({
      competitionId,
      userId,
      status: 'active'
    }).fetch();
  },

  getNextSubmissionNumber: async function(SubmissionModel, participantId, cache) {
    if (!participantId) {
      return 1;
    }

    if (!cache.has(participantId)) {
      const existingCount = await SubmissionModel.count({ participantId });
      cache.set(participantId, existingCount || 0);
    }

    const nextNumber = (cache.get(participantId) || 0) + 1;
    cache.set(participantId, nextNumber);

    return nextNumber;
  },

  getPlanForCompetition: function(competition, index) {
    if (competition.status === 'draft') {
      return { totalEntries: 2 + (index % 2) };
    }

    if (competition.status === 'active') {
      return { totalEntries: 8 + (index % 8) };
    }

    if (competition.status === 'judging') {
      return { totalEntries: 15 + (index % 10) };
    }

    return { totalEntries: 20 + (index % 15) };
  },

  getScenarioForEntry: function(competition, entryIndex, plan) {
    const types = ['short', 'full', 'audio'];
    const type = types[entryIndex % types.length];

    if (competition.status === 'completed') {
      const score = this.generateScore(55, 98, entryIndex);
      return {
        type,
        status: entryIndex < Math.max(3, Math.floor(plan.totalEntries * 0.35)) ? 'shortlisted' : 'valid',
        score,
        isBestSubmission: entryIndex % 4 === 0,
        validationErrors: []
      };
    }

    if (competition.status === 'judging') {
      const score = this.generateScore(40, 92, entryIndex);
      return {
        type,
        status: entryIndex < Math.max(5, Math.floor(plan.totalEntries * 0.4)) ? 'shortlisted' : 'valid',
        score,
        isBestSubmission: entryIndex % 3 === 0,
        validationErrors: []
      };
    }

    if (competition.status === 'active') {
      if (entryIndex % 7 === 0) {
        return {
          type,
          status: 'invalid',
          score: 0,
          isBestSubmission: false,
          validationErrors: [
            {
              code: 'MISSING_HASHTAG',
              message: 'Missing required hashtag',
              details: 'Please add required hashtag in title or description.'
            }
          ]
        };
      }

      if (entryIndex % 5 === 0) {
        return {
          type,
          status: 'pending',
          score: 0,
          isBestSubmission: false,
          validationErrors: []
        };
      }

      return {
        type,
        status: 'valid',
        score: this.generateScore(20, 85, entryIndex),
        isBestSubmission: entryIndex % 4 === 0,
        validationErrors: []
      };
    }

    return {
      type,
      status: 'pending',
      score: 0,
      isBestSubmission: false,
      validationErrors: []
    };
  },

  buildSeedVideoUrl: function(competitionId, userId, entryIndex, type) {
    const compactCompetitionId = String(competitionId).slice(-6);
    const compactUserId = String(userId).slice(-6);
    const videoId = this.buildVideoId(`${compactCompetitionId}${compactUserId}${entryIndex}${type}`);
    return `https://youtu.be/${videoId}?${this.URL_TAG}=1`;
  },

  buildVideoId: function(seedText) {
    const normalized = String(seedText || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    return normalized.slice(0, 11).padEnd(11, 'x');
  },

  extractSeedVideoId: function(url) {
    const match = String(url || '').match(/youtu\.be\/([a-zA-Z0-9_-]{11})/);
    return match ? match[1] : this.buildVideoId(url);
  },

  buildChannelId: function(userId) {
    const compact = String(userId || '').replace(/[^a-zA-Z0-9]/g, '').slice(-12) || 'seeduser';
    return `seed-channel-${compact}`;
  },

  buildSubmittedAt: function(competition, entryIndex) {
    const base = Number(competition.startDate || Date.now());
    const interval = 2 * 60 * 60 * 1000;
    return base + ((entryIndex + 1) * interval);
  },

  generateScore: function(min, max, seed) {
    const span = Math.max(max - min, 1);
    const value = min + ((seed * 13) % span);
    return Number(value.toFixed(2));
  }

};
