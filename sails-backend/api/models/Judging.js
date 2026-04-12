/**
 * Judging.js
 *
 * @description :: Model for storing judge scores and remarks for submissions
 * @docs        :: https://sailsjs.com/docs/concepts/models-and-orm/models
 */

module.exports = {

  attributes: {

    // Reference to submission being judged
    submissionId: {
      model: 'Submission',
      required: true,
      columnName: 'submissionId'
    },

    // Reference to competition
    competitionId: {
      model: 'Competition',
      required: true,
      columnName: 'competitionId'
    },

    // Reference to judge (admin user)
    judgeId: {
      model: 'User',
      required: true,
      columnName: 'judgeId'
    },

    // Judge's score (1-10)
    judgeScore: {
      type: 'number',
      required: true,
      min: 1,
      max: 10
    },

    // Judge's remarks/feedback
    remarks: {
      type: 'string',
      columnType: 'text',
      allowNull: true
    },

    // Judging criteria scores (optional breakdown)
    criteriaScores: {
      type: 'json',
      defaultsTo: {}
      // Example: { creativity: 8, quality: 9, relevance: 7 }
    },

    // Judging timestamp
    judgedAt: {
      type: 'number',
      autoCreatedAt: true
    },

    // Last updated timestamp
    updatedAt: {
      type: 'number',
      autoUpdatedAt: true
    }

  },

  /**
   * Recommended Indexes (create in bootstrap.js):
   * 
   * 1. db.judging.createIndex({ submissionId: 1, judgeId: 1 }, { unique: true })
   * 2. db.judging.createIndex({ competitionId: 1 })
   * 3. db.judging.createIndex({ judgeId: 1 })
   */

  // Lifecycle callbacks

  /**
   * Before creating a judging record, validate submission status
   */
  beforeCreate: async function(values, proceed) {
    try {
      // Verify submission exists and is shortlisted
      const submission = await Submission.findOne({ id: values.submissionId });
      
      if (!submission) {
        return proceed(new Error('Submission not found'));
      }

      if (submission.status !== 'shortlisted') {
        return proceed(new Error('Only shortlisted submissions can be judged'));
      }

      // Verify judge is admin
      const userRoles = await UserRole.find({ 
        user: values.judgeId, 
        isActive: true 
      }).populate('role');

      const isAdmin = userRoles.some(userRole => userRole.role.name === 'admin');

      if (!isAdmin) {
        return proceed(new Error('Only administrators can judge submissions'));
      }

      // Check if judge has already judged this submission
      const existingJudging = await Judging.findOne({
        submissionId: values.submissionId,
        judgeId: values.judgeId
      });

      if (existingJudging) {
        return proceed(new Error('Judge has already scored this submission. Use update instead.'));
      }

      return proceed();
    } catch (error) {
      return proceed(error);
    }
  },

  /**
   * After creating or updating a judging record, recalculate final score
   */
  afterCreate: async function(record, proceed) {
    try {
      // Recalculate final score for the submission
      await JudgingService.calculateFinalScore(record.submissionId);
      return proceed();
    } catch (error) {
      sails.log.error('Error recalculating final score after judging:', error);
      return proceed(); // Don't block the create operation
    }
  },

  afterUpdate: async function(record, proceed) {
    try {
      // Recalculate final score for the submission
      await JudgingService.calculateFinalScore(record.submissionId);
      return proceed();
    } catch (error) {
      sails.log.error('Error recalculating final score after judging update:', error);
      return proceed(); // Don't block the update operation
    }
  }

};
