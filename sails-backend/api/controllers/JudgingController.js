/**
 * JudgingController
 *
 * @description :: Server-side actions for handling judging and competition results
 * @help        :: See https://sailsjs.com/docs/concepts/actions
 */

module.exports = {

  /**
   * Submit or update judge score for a submission
   * POST /api/judging
   * 
   * Required body:
   * - submissionId
   * - competitionId
   * - judgeScore (1-10)
   * 
   * Optional body:
   * - remarks
   * - criteriaScores (JSON object)
   */
  create: async function(req, res) {
    try {
      const { submissionId, competitionId, judgeScore, remarks, criteriaScores } = req.body;
      const judgeId = req.user?.id;

      // Validation
      if (!judgeId) {
        return res.unauthorized({ message: 'Authentication required' });
      }

      if (!submissionId) {
        return res.badRequest({ message: 'Submission ID is required' });
      }

      if (!competitionId) {
        return res.badRequest({ message: 'Competition ID is required' });
      }

      if (!judgeScore) {
        return res.badRequest({ message: 'Judge score is required' });
      }

      if (judgeScore < 1 || judgeScore > 10) {
        return res.badRequest({ message: 'Judge score must be between 1 and 10' });
      }

      // Check if user is admin/judge
      const userRoles = await UserRole.find({ user: judgeId, isActive: true })
        .populate('role');

      const isAdmin = userRoles.some(userRole => userRole.role.name === 'admin');

      if (!isAdmin) {
        return res.forbidden({
          message: 'Only administrators can judge submissions'
        });
      }

      // Verify submission exists and is shortlisted
      const submission = await Submission.findOne({ id: submissionId });

      if (!submission) {
        return res.notFound({ message: 'Submission not found' });
      }

      if (submission.status !== 'shortlisted') {
        return res.badRequest({
          message: 'Only shortlisted submissions can be judged'
        });
      }

      if (submission.competitionId !== competitionId) {
        return res.badRequest({
          message: 'Submission does not belong to this competition'
        });
      }

      // Check if judge has already scored this submission
      const existingJudging = await Judging.findOne({
        submissionId: submissionId,
        judgeId: judgeId
      });

      let judging;

      if (existingJudging) {
        // Update existing judging
        judging = await Judging.updateOne({ id: existingJudging.id }).set({
          judgeScore: judgeScore,
          remarks: remarks || existingJudging.remarks,
          criteriaScores: criteriaScores || existingJudging.criteriaScores
        });

        sails.log.info(`Judge ${judgeId} updated score for submission ${submissionId}`);

        return res.ok({
          message: 'Judge score updated successfully',
          judging: judging,
          updated: true
        });
      } else {
        // Create new judging record
        judging = await Judging.create({
          submissionId: submissionId,
          competitionId: competitionId,
          judgeId: judgeId,
          judgeScore: judgeScore,
          remarks: remarks || null,
          criteriaScores: criteriaScores || {}
        }).fetch();

        sails.log.info(`Judge ${judgeId} scored submission ${submissionId}: ${judgeScore}/10`);

        return res.ok({
          message: 'Judge score submitted successfully',
          judging: judging,
          updated: false
        });
      }

    } catch (error) {
      sails.log.error('Error submitting judge score:', error);
      return res.serverError({
        message: 'Failed to submit judge score',
        error: error.message
      });
    }
  },

  /**
   * Get competition results with final scores
   * GET /api/results/:competitionId
   * 
   * Returns all shortlisted submissions with final scores (system + judge scores)
   */
  getResults: async function(req, res) {
    try {
      const { competitionId } = req.params;

      if (!competitionId) {
        return res.badRequest({ message: 'Competition ID is required' });
      }

      // Get competition results
      const results = await JudgingService.getCompetitionResults(competitionId);

      return res.ok(results);

    } catch (error) {
      sails.log.error('Error fetching competition results:', error);

      if (error.message === 'Competition not found') {
        return res.notFound({ message: error.message });
      }

      return res.serverError({
        message: 'Failed to fetch competition results',
        error: error.message
      });
    }
  },

  /**
   * Get judging statistics for a competition
   * GET /api/judging/stats/:competitionId
   */
  getStats: async function(req, res) {
    try {
      const { competitionId } = req.params;

      if (!competitionId) {
        return res.badRequest({ message: 'Competition ID is required' });
      }

      const stats = await JudgingService.getJudgingStats(competitionId);

      return res.ok({
        competitionId: competitionId,
        stats: stats
      });

    } catch (error) {
      sails.log.error('Error fetching judging stats:', error);
      return res.serverError({
        message: 'Failed to fetch judging statistics',
        error: error.message
      });
    }
  },

  /**
   * Get all judgings for a submission
   * GET /api/judging/submission/:submissionId
   */
  getSubmissionJudgings: async function(req, res) {
    try {
      const { submissionId } = req.params;

      if (!submissionId) {
        return res.badRequest({ message: 'Submission ID is required' });
      }

      const judgings = await Judging.find({ submissionId: submissionId })
        .populate('judgeId')
        .sort('judgedAt DESC');

      return res.ok({
        submissionId: submissionId,
        judgingCount: judgings.length,
        judgings: judgings.map(j => ({
          id: j.id,
          judge: {
            id: j.judgeId?.id,
            name: j.judgeId?.name,
            email: j.judgeId?.email
          },
          judgeScore: j.judgeScore,
          remarks: j.remarks,
          criteriaScores: j.criteriaScores,
          judgedAt: j.judgedAt
        }))
      });

    } catch (error) {
      sails.log.error('Error fetching submission judgings:', error);
      return res.serverError({
        message: 'Failed to fetch submission judgings',
        error: error.message
      });
    }
  }

};
