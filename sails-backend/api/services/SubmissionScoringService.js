/**
 * SubmissionScoringService
 * 
 * Service for calculating submission scores based on engagement, fairness, and growth
 * Implements a weighted scoring algorithm that favors quality engagement over raw views
 */

module.exports = {

  /**
   * Scoring weights (easily adjustable)
   */
  WEIGHTS: {
    engagementRate: 0.35,
    commentRate: 0.20,
    performanceScore: 0.20,
    viewVelocity: 0.15,
    reachScore: 0.10
  },

  /**
   * Caps for extreme values
   */
  CAPS: {
    engagementRate: 0.2,
    commentRate: 0.1,
    performanceScore: 10
  },

  /**
   * Thresholds
   */
  THRESHOLDS: {
    minViewsForScoring: 100,
    underdogSubscriberLimit: 5000,
    underdogBoostMultiplier: 1.2
  },

  /**
   * Calculate comprehensive score for a submission
   * @param {Object} submission - Submission record with stats populated
   * @returns {Object} Updated submission with derivedMetrics and score
   */
  calculateScore: async function(submission) {
    try {
      if (!submission) {
        throw new Error('Submission is required');
      }

      // Extract stats with defaults
      const stats = submission.stats || {};
      const views = parseInt(stats.views) || 0;
      const likes = parseInt(stats.likes) || 0;
      const comments = parseInt(stats.comments) || 0;
      const subscriberCount = parseInt(stats.subscriberCount) || 0;
      const publishedAt = parseInt(stats.publishedAt) || Date.now();

      // Apply safeguard: minimum views threshold
      if (views < this.THRESHOLDS.minViewsForScoring) {
        sails.log.info(`Submission ${submission.id}: Views (${views}) below threshold. Score set to 0.`);
        
        const updated = await Submission.updateOne({ id: submission.id }).set({
          derivedMetrics: {},
          score: 0
        });

        return updated;
      }

      // Calculate derived metrics
      const derivedMetrics = this._calculateMetrics(
        views,
        likes,
        comments,
        subscriberCount,
        publishedAt
      );

      // Calculate weighted final score
      let finalScore = this._calculateWeightedScore(derivedMetrics);

      // Apply underdog boost for small channels
      if (subscriberCount < this.THRESHOLDS.underdogSubscriberLimit) {
        finalScore *= this.THRESHOLDS.underdogBoostMultiplier;
        sails.log.info(`Submission ${submission.id}: Underdog boost applied (${subscriberCount} subscribers)`);
      }

      // Apply type-based normalization for fair comparison across content formats.
      const normalizationFactor = typeof submission.normalizationFactor === 'number'
        ? submission.normalizationFactor
        : 1;
      finalScore *= normalizationFactor;

      // Round to 4 decimal places
      finalScore = Math.round(finalScore * 10000) / 10000;

      sails.log.info(`Submission ${submission.id}: Score calculated = ${finalScore}`);

      // Update submission with derived metrics and final score
      const updated = await Submission.updateOne({ id: submission.id }).set({
        derivedMetrics: derivedMetrics,
        score: finalScore
      });

      return updated;

    } catch (error) {
      sails.log.error('Error calculating submission score:', error);
      throw error;
    }
  },

  /**
   * Calculate derived metrics from stats
   * @private
   */
  _calculateMetrics: function(views, likes, comments, subscriberCount, publishedAt) {
    // Engagement Rate: (likes + comments) / views
    let engagementRate = views > 0 ? (likes + comments) / views : 0;
    engagementRate = Math.min(engagementRate, this.CAPS.engagementRate);

    // Comment Rate: comments / views
    let commentRate = views > 0 ? comments / views : 0;
    commentRate = Math.min(commentRate, this.CAPS.commentRate);

    // Performance Score: views / max(subscriberCount, 1)
    // Measures how well video performed relative to channel size
    let performanceScore = views / Math.max(subscriberCount, 1);
    performanceScore = Math.min(performanceScore, this.CAPS.performanceScore);

    // View Velocity: views / hours since upload
    const currentTime = Date.now();
    const hoursSinceUpload = (currentTime - publishedAt) / (1000 * 60 * 60);
    const viewVelocity = views / Math.max(hoursSinceUpload, 1);

    // Reach Score: log10(views + 1)
    // Logarithmic scale to prevent large view counts from dominating
    const reachScore = Math.log10(views + 1);

    return {
      engagementRate: Math.round(engagementRate * 100000) / 100000,
      commentRate: Math.round(commentRate * 100000) / 100000,
      performanceScore: Math.round(performanceScore * 100) / 100,
      viewVelocity: Math.round(viewVelocity * 100) / 100,
      reachScore: Math.round(reachScore * 100) / 100
    };
  },

  /**
   * Calculate weighted final score
   * @private
   */
  _calculateWeightedScore: function(metrics) {
    const score =
      (this.WEIGHTS.engagementRate * metrics.engagementRate) +
      (this.WEIGHTS.commentRate * metrics.commentRate) +
      (this.WEIGHTS.performanceScore * metrics.performanceScore) +
      (this.WEIGHTS.viewVelocity * metrics.viewVelocity) +
      (this.WEIGHTS.reachScore * metrics.reachScore);

    return score;
  },

  /**
   * Recalculate scores for all best submissions in active competitions
   * Used by cron job
   * @returns {Object} Statistics about recalculation
   */
  recalculateAllScores: async function() {
    try {
      sails.log.info('=== Starting score recalculation for best submissions ===');

      // Find active competitions
      const activeCompetitions = await Competition.find({
        status: 'active',
        endDate: { '>': new Date() }
      });

      if (!activeCompetitions || activeCompetitions.length === 0) {
        sails.log.info('No active competitions found');
        return {
          success: true,
          activeCompetitions: 0,
          submissionsProcessed: 0,
          successCount: 0,
          errorCount: 0
        };
      }

      const competitionIds = activeCompetitions.map(c => c.id);
      sails.log.info(`Found ${activeCompetitions.length} active competitions`);

      // Find all best submissions for active competitions with valid status
      const submissions = await Submission.find({
        competitionId: { in: competitionIds },
        isBestSubmission: true,
        status: 'valid'
      });

      if (!submissions || submissions.length === 0) {
        sails.log.info('No best submissions found to score');
        return {
          success: true,
          activeCompetitions: activeCompetitions.length,
          submissionsProcessed: 0,
          successCount: 0,
          errorCount: 0
        };
      }

      sails.log.info(`Recalculating scores for ${submissions.length} best submissions...`);

      let successCount = 0;
      let errorCount = 0;

      // Recalculate score for each submission
      for (const submission of submissions) {
        try {
          // First refresh stats from YouTube
          const videoId = YouTubeService.extractVideoId(submission.videoUrl);
          if (videoId) {
            const videoDetails = await YouTubeService.getVideoDetails(videoId);
            
            if (videoDetails.success) {
              // Update stats with fresh data
              await Submission.updateOne({ id: submission.id }).set({
                stats: {
                  views: videoDetails.viewCount,
                  likes: videoDetails.likeCount,
                  comments: videoDetails.commentCount,
                  subscriberCount: submission.stats?.subscriberCount || 0, // Keep existing
                  publishedAt: submission.stats?.publishedAt || Date.now() // Keep existing
                }
              });

              // Refetch with updated stats
              const updatedSubmission = await Submission.findOne({ id: submission.id });
              
              // Calculate score
              await this.calculateScore(updatedSubmission);
              successCount++;

              // Log progress every 10 submissions
              if (successCount % 10 === 0) {
                sails.log.info(`Progress: ${successCount}/${submissions.length} scores recalculated`);
              }
            } else {
              errorCount++;
              sails.log.warn(`Failed to fetch video details for submission ${submission.id}`);
            }
          } else {
            errorCount++;
            sails.log.warn(`Invalid video URL for submission ${submission.id}`);
          }
        } catch (error) {
          errorCount++;
          sails.log.error(`Error recalculating score for submission ${submission.id}:`, error.message);
        }
      }

      sails.log.info('=== Score recalculation completed ===');
      sails.log.info(`Success: ${successCount}, Errors: ${errorCount}`);

      return {
        success: true,
        activeCompetitions: activeCompetitions.length,
        submissionsProcessed: submissions.length,
        successCount,
        errorCount
      };

    } catch (error) {
      sails.log.error('Error in recalculateAllScores:', error);
      throw error;
    }
  },

  /**
   * Get scoring configuration (for API/admin purposes)
   * @returns {Object} Current scoring configuration
   */
  getConfig: function() {
    return {
      weights: this.WEIGHTS,
      caps: this.CAPS,
      thresholds: this.THRESHOLDS
    };
  }

};
