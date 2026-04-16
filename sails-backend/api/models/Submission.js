/**
 * Submission.js
 *
 * @description :: Model for handling video submissions in competitions
 *                 Supports multiple submissions per participant with best submission tracking
 * @docs        :: https://sailsjs.com/docs/concepts/models-and-orm/models
 */

module.exports = {

  attributes: {

    // Reference to competition
    competitionId: {
      model: 'Competition',
      required: true,
      columnName: 'competitionId'
    },

    // Reference to user
    userId: {
      model: 'User',
      required: true,
      columnName: 'userId'
    },

    // Reference to participant
    participantId: {
      model: 'Participant',
      required: true,
      columnName: 'participantId'
    },

    // Video URL
    videoUrl: {
      type: 'string',
      required: true
    },

    // Normalized video identifier extracted from source URL.
    videoId: {
      type: 'string',
      required: true
    },

    // Source channel identifier.
    channelId: {
      type: 'string',
      required: true
    },

    // Display name of channel at the time of submission.
    channelTitle: {
      type: 'string',
      allowNull: true
    },

    // User declares ownership/authorization for the submitted content.
    isOwnerClaimed: {
      type: 'boolean',
      defaultsTo: false
    },

    // Fraud/suspicion annotations for manual review.
    fraudFlags: {
      type: 'json',
      columnType: 'array',
      defaultsTo: []
    },

    // Quick boolean derived from fraudFlags.
    isSuspicious: {
      type: 'boolean',
      defaultsTo: false
    },

    // Type of submitted content
    submissionType: {
      type: 'string',
      required: true,
      isIn: ['short', 'full', 'audio']
    },

    // Fairness multiplier applied to score based on submission type
    normalizationFactor: {
      type: 'number',
      defaultsTo: 1
    },

    // Validation SLA window in hours based on submission type
    validationWindowHours: {
      type: 'number',
      defaultsTo: 48
    },

    // Expected time by which validation should complete
    validationDueAt: {
      type: 'number',
      allowNull: true
    },

    // Platform
    platform: {
      type: 'string',
      isIn: ['youtube', 'instagram', 'tiktok', 'twitter'],
      defaultsTo: 'youtube'
    },

    // Submission status
    status: {
      type: 'string',
      isIn: ['pending', 'valid', 'invalid', 'shortlisted'],
      defaultsTo: 'pending'
    },

    // Validation errors if any
    validationErrors: {
      type: 'json',
      columnType: 'array',
      defaultsTo: []
    },

    // Video statistics from YouTube
    // Expected structure: { views, likes, comments, subscriberCount, publishedAt }
    stats: {
      type: 'json',
      defaultsTo: {}
    },

    // Derived metrics for scoring
    // Structure: { engagementRate, commentRate, performanceScore, viewVelocity, reachScore }
    derivedMetrics: {
      type: 'json',
      defaultsTo: {}
    },

    // Final submission score (calculated by SubmissionScoringService)
    score: {
      type: 'number',
      defaultsTo: 0
    },

    // Submission number for this participant (1-based)
    submissionNumber: {
      type: 'number',
      required: true
    },

    // Flag indicating if this is the best submission for scoring
    // Only one submission per participant should have this as true
    isBestSubmission: {
      type: 'boolean',
      defaultsTo: false
    },

    // Submission timestamp
    submittedAt: {
      type: 'number',
      autoCreatedAt: true
    }

  },

  /**
   * Recommended Indexes (create in bootstrap.js or migration):
   * 
  * 1. db.submission.createIndex({ competitionId: 1 })
  * 2. db.submission.createIndex({ userId: 1 })
  * 3. db.submission.createIndex({ participantId: 1 })
  * 4. db.submission.createIndex({ isBestSubmission: 1 })
  * 5. db.submission.createIndex({ competitionId: 1, isBestSubmission: 1 })
  * 6. db.submission.createIndex({ status: 1, score: -1 })
  * 7. db.submission.createIndex({ competitionId: 1, videoId: 1 })
  * 8. db.submission.createIndex({ channelId: 1 })
   */

  // Lifecycle callbacks

  /**
   * Before creating a submission:
   * 1. Calculate submission number for this participant
   * 2. Mark as isBestSubmission if it's valid and latest
   */
  beforeCreate: async function(values, proceed) {
    try {
      // Set normalization and validation timing from submission type
      values.normalizationFactor = getNormalizationFactor(values.submissionType);
      values.validationWindowHours = getValidationWindowHours(values.submissionType);
      values.validationDueAt = Date.now() + (values.validationWindowHours * 60 * 60 * 1000);

      const SubmissionModel = sails.models.submission;

      // Generate sequential submission number based on previous submissions.
      // Primary key: participantId; fallback key: competitionId + userId.
      let submissionCount = 0;
      if (values.participantId) {
        submissionCount = await SubmissionModel.count({
          participantId: values.participantId
        });
      } else if (values.competitionId && values.userId) {
        submissionCount = await SubmissionModel.count({
          competitionId: values.competitionId,
          userId: values.userId
        });
      }

      // Always assign required submissionNumber (1-based).
      values.submissionNumber = (parseInt(submissionCount, 10) || 0) + 1;

      // If this is a valid submission, mark it as best and unmark previous ones
      if (values.status === 'valid') {
        values.isBestSubmission = true;

        // Unmark previous best submissions for this participant
        if (values.participantId) {
          await SubmissionModel.update({
            participantId: values.participantId,
            isBestSubmission: true
          }).set({
            isBestSubmission: false
          });
        }
      }

      return proceed();
    } catch (error) {
      sails.log.error('Submission.beforeCreate failed:', error);

      // Last-resort guard so required field is present even if count fails.
      if (!values.submissionNumber) {
        values.submissionNumber = 1;
      }

      return proceed();
    }
  },

  /**
   * After updating a submission:
   * If status changed to 'valid', mark as best and unmark others
   */
  afterUpdate: async function(updatedRecord, proceed) {
    try {
      const SubmissionModel = sails.models.submission;

      // If this submission was just marked as valid, make it the best submission
      if (updatedRecord.status === 'valid' && !updatedRecord.isBestSubmission) {
        // Unmark all other best submissions for this participant
        await SubmissionModel.update({
          participantId: updatedRecord.participantId,
          isBestSubmission: true,
          id: { '!=': updatedRecord.id }
        }).set({
          isBestSubmission: false
        });

        // Mark this one as best
        await SubmissionModel.updateOne({ id: updatedRecord.id }).set({
          isBestSubmission: true
        });
      }

      return proceed();
    } catch (error) {
      return proceed(error);
    }
  }

};

function getNormalizationFactor(submissionType) {
  const factors = {
    short: 1.0,
    full: 0.7,
    audio: 0.6
  };

  return factors[submissionType] || 1;
}

function getValidationWindowHours(submissionType) {
  const windows = {
    short: 24,
    full: 72,
    audio: 48
  };

  return windows[submissionType] || 48;
}
