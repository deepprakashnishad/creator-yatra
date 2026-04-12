/**
 * Cron Configuration
 * 
 * Configure scheduled jobs for the application
 * Uses node-cron for scheduling: https://www.npmjs.com/package/node-cron
 * 
 * Cron Expression Format:
 * ┌────────────── second (optional, 0-59)
 * │ ┌──────────── minute (0-59)
 * │ │ ┌────────── hour (0-23)
 * │ │ │ ┌──────── day of month (1-31)
 * │ │ │ │ ┌────── month (1-12)
 * │ │ │ │ │ ┌──── day of week (0-6, Sunday to Saturday)
 * │ │ │ │ │ │
 * * * * * * *
 */

const cron = require('node-cron');

module.exports.cron = {

  /**
   * Enable or disable all cron jobs
   */
  enabled: true,

  /**
   * Jobs configuration
   */
  jobs: {

    /**
     * Refresh submission stats from YouTube every 6 hours
     * Runs at: 00:00, 06:00, 12:00, 18:00 daily
     */
    refreshSubmissionStats: {
      schedule: '0 0 */6 * * *', // Every 6 hours
      enabled: true,
      task: async function() {
        try {
          sails.log.info('=== Starting submission stats refresh cron job ===');

          // Find all active competitions
          const activeCompetitions = await Competition.find({
            status: 'active',
            endDate: { '>': new Date() }
          });

          if (!activeCompetitions || activeCompetitions.length === 0) {
            sails.log.info('No active competitions found. Skipping stats refresh.');
            return;
          }

          const competitionIds = activeCompetitions.map(c => c.id);
          sails.log.info(`Found ${activeCompetitions.length} active competitions`);

          // Find all valid submissions for active competitions
          const submissions = await Submission.find({
            competitionId: { in: competitionIds },
            status: 'valid'
          });

          if (!submissions || submissions.length === 0) {
            sails.log.info('No valid submissions found for active competitions');
            return;
          }

          sails.log.info(`Refreshing stats for ${submissions.length} submissions...`);

          let successCount = 0;
          let errorCount = 0;

          // Update stats for each submission
          for (const submission of submissions) {
            try {
              await SubmissionValidationService.updateSubmissionStats(submission.id);
              successCount++;
              
              // Log progress every 10 submissions
              if (successCount % 10 === 0) {
                sails.log.info(`Progress: ${successCount}/${submissions.length} submissions updated`);
              }
            } catch (error) {
              errorCount++;
              sails.log.error(`Failed to update stats for submission ${submission.id}:`, error.message);
            }
          }

          sails.log.info(`=== Submission stats refresh completed ===`);
          sails.log.info(`Success: ${successCount}, Errors: ${errorCount}`);

        } catch (error) {
          sails.log.error('Error in refreshSubmissionStats cron job:', error);
        }
      }
    },

    /**
     * Recalculate submission scores every 6 hours
     * Runs at: 00:30, 06:30, 12:30, 18:30 daily (offset from stats refresh)
     */
    recalculateScores: {
      schedule: '0 30 */6 * * *', // Every 6 hours at :30 minutes
      enabled: true,
      task: async function() {
        try {
          sails.log.info('=== Starting score recalculation cron job ===');
          
          const result = await SubmissionScoringService.recalculateAllScores();
          
          sails.log.info(`=== Score recalculation completed ===`);
          sails.log.info(`Active competitions: ${result.activeCompetitions}`);
          sails.log.info(`Submissions processed: ${result.submissionsProcessed}`);
          sails.log.info(`Success: ${result.successCount}, Errors: ${result.errorCount}`);

        } catch (error) {
          sails.log.error('Error in recalculateScores cron job:', error);
        }
      }
    },

    /**
     * Clean up expired submissions and old data
     * Runs daily at 2:00 AM
     */
    cleanupExpiredData: {
      schedule: '0 0 2 * * *', // Daily at 2 AM
      enabled: false, // Disabled by default
      task: async function() {
        try {
          sails.log.info('=== Starting data cleanup cron job ===');

          // Find competitions that ended more than 30 days ago
          const thirtyDaysAgo = new Date();
          thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

          const expiredCompetitions = await Competition.find({
            status: 'completed',
            endDate: { '<': thirtyDaysAgo }
          });

          if (!expiredCompetitions || expiredCompetitions.length === 0) {
            sails.log.info('No expired competitions found');
            return;
          }

          sails.log.info(`Found ${expiredCompetitions.length} expired competitions`);

          // Archive or delete old submissions (implement as needed)
          // Example: Mark submissions as archived
          const competitionIds = expiredCompetitions.map(c => c.id);
          
          const archivedCount = await Submission.update({
            competitionId: { in: competitionIds },
            status: { '!=': 'archived' }
          }).set({
            // Add archived flag when implemented
            // archived: true
          });

          sails.log.info(`=== Data cleanup completed ===`);
          sails.log.info(`Processed ${expiredCompetitions.length} competitions`);

        } catch (error) {
          sails.log.error('Error in cleanupExpiredData cron job:', error);
        }
      }
    }

  }

};
