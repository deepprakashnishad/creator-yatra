/**
 * JudgingService
 * 
 * Service for managing judging process and calculating hybrid final scores
 * Combines system algorithm score (50%) with average judge score (50%)
 */

module.exports = {

  /**
   * Weight configuration for final score calculation
   */
  WEIGHTS: {
    systemScore: 0.50,  // 50% from algorithm
    judgeScore: 0.50    // 50% from judges
  },

  /**
   * Calculate final score for a submission
   * Formula: finalScore = (50% * systemScore) + (50% * averageJudgeScore)
   * 
   * @param {String} submissionId - Submission ID
   * @returns {Object} Updated submission with final score
   */
  calculateFinalScore: async function(submissionId) {
    try {
      const submission = await Submission.findOne({ id: submissionId });
      
      if (!submission) {
        throw new Error('Submission not found');
      }

      // Get system-calculated score (from SubmissionScoringService)
      const systemScore = submission.score || 0;

      // Get all judge scores for this submission
      const judgings = await Judging.find({ submissionId: submissionId });

      let finalScore = systemScore;

      if (judgings && judgings.length > 0) {
        // Calculate average judge score
        const totalJudgeScore = judgings.reduce((sum, judging) => sum + judging.judgeScore, 0);
        const averageJudgeScore = totalJudgeScore / judgings.length;

        // Normalize judge score (1-10 scale) to match system score scale
        // Assuming system score is typically 0-10 range
        const normalizedJudgeScore = averageJudgeScore;

        // Calculate weighted final score
        finalScore = (this.WEIGHTS.systemScore * systemScore) + 
                     (this.WEIGHTS.judgeScore * normalizedJudgeScore);

        sails.log.info(`Final score calculated for submission ${submissionId}: System=${systemScore.toFixed(2)}, Judge Avg=${averageJudgeScore.toFixed(2)}, Final=${finalScore.toFixed(2)}`);
      } else {
        // No judge scores yet, use system score only
        sails.log.info(`No judge scores for submission ${submissionId}, using system score only: ${systemScore.toFixed(2)}`);
      }

      // Round to 4 decimal places
      finalScore = Math.round(finalScore * 10000) / 10000;

      // Update submission with final score
      const updated = await Submission.updateOne({ id: submissionId }).set({
        score: finalScore
      });

      return {
        success: true,
        submission: updated,
        systemScore,
        judgeCount: judgings.length,
        finalScore
      };

    } catch (error) {
      sails.log.error('Error calculating final score:', error);
      throw error;
    }
  },

  /**
   * Get judging statistics for a competition
   * @param {String} competitionId - Competition ID
   * @returns {Object} Judging statistics
   */
  getJudgingStats: async function(competitionId) {
    try {
      // Get all shortlisted submissions
      const shortlistedSubmissions = await Submission.find({
        competitionId: competitionId,
        status: 'shortlisted'
      });

      const totalShortlisted = shortlistedSubmissions.length;

      // Get all judgings for this competition
      const judgings = await Judging.find({ competitionId: competitionId });

      // Calculate submissions judged (have at least one judge score)
      const submissionsWithJudging = new Set(judgings.map(j => j.submissionId));
      const submissionsJudged = submissionsWithJudging.size;

      // Get unique judges
      const uniqueJudges = new Set(judgings.map(j => j.judgeId));
      const judgeCount = uniqueJudges.size;

      // Calculate average scores
      const totalJudgeScore = judgings.reduce((sum, j) => sum + j.judgeScore, 0);
      const averageJudgeScore = judgings.length > 0 ? totalJudgeScore / judgings.length : 0;

      return {
        totalShortlisted,
        submissionsJudged,
        pendingJudging: totalShortlisted - submissionsJudged,
        totalJudgings: judgings.length,
        judgeCount,
        averageJudgeScore: Math.round(averageJudgeScore * 100) / 100,
        completionPercentage: totalShortlisted > 0 ? 
          Math.round((submissionsJudged / totalShortlisted) * 100) : 0
      };

    } catch (error) {
      sails.log.error('Error getting judging stats:', error);
      throw error;
    }
  },

  /**
   * Get competition results with final scores
   * @param {String} competitionId - Competition ID
   * @returns {Object} Competition results with rankings
   */
  getCompetitionResults: async function(competitionId) {
    try {
      const competition = await Competition.findOne({ id: competitionId });
      
      if (!competition) {
        throw new Error('Competition not found');
      }

      // Get all shortlisted submissions with final scores
      const submissions = await Submission.find({
        competitionId: competitionId,
        status: 'shortlisted'
      })
        .populate('userId')
        .populate('participantId')
        .sort('score DESC');

      // Get judging stats
      const stats = await this.getJudgingStats(competitionId);

      // Format results with rankings
      const results = [];

      for (let i = 0; i < submissions.length; i++) {
        const submission = submissions[i];

        // Get all judgings for this submission
        const judgings = await Judging.find({ submissionId: submission.id })
          .populate('judgeId');

        // Calculate judge score average
        const judgeScores = judgings.map(j => j.judgeScore);
        const averageJudgeScore = judgeScores.length > 0 ?
          judgeScores.reduce((sum, score) => sum + score, 0) / judgeScores.length : null;

        results.push({
          rank: i + 1,
          submissionId: submission.id,
          user: {
            id: submission.userId?.id,
            name: submission.userId?.name,
            email: submission.userId?.email
          },
          videoUrl: submission.videoUrl,
          finalScore: submission.score,
          systemScore: submission.derivedMetrics?.performanceScore || 0,
          judgeScore: averageJudgeScore,
          judgeCount: judgings.length,
          judgings: judgings.map(j => ({
            judgeId: j.judgeId?.id,
            judgeName: j.judgeId?.name,
            score: j.judgeScore,
            remarks: j.remarks,
            judgedAt: j.judgedAt
          })),
          stats: submission.stats,
          derivedMetrics: submission.derivedMetrics,
          submittedAt: submission.submittedAt
        });
      }

      return {
        competition: {
          id: competition.id,
          name: competition.name,
          status: competition.status,
          shortlistSize: competition.shortlistSize
        },
        judgingStats: stats,
        results,
        totalResults: results.length
      };

    } catch (error) {
      sails.log.error('Error getting competition results:', error);
      throw error;
    }
  }

};
