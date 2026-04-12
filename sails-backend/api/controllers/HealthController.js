/**
 * HealthController
 *
 * @description :: Server-side controller for health checks
 * @help        :: See https://sailsjs.com/docs/concepts/actions
 */

module.exports = {

  /**
   * Health check endpoint
   * GET /api/health
   * 
   * Returns the health status of the API server
   */
  check: async function (req, res) {
    
    try {
      // Check database connection
      let dbStatus = 'connected';
      let dbMessage = 'MongoDB is responding';
      
      try {
        const db = sails.getDatastore();
        await db.driver.db.admin().ping();
      } catch (dbErr) {
        dbStatus = 'disconnected';
        dbMessage = dbErr.message;
      }

      // Calculate uptime
      const uptime = process.uptime();
      
      // Memory usage
      const memoryUsage = process.memoryUsage();
      const memoryUsageMB = {
        rss: Math.round(memoryUsage.rss / 1024 / 1024 * 100) / 100,
        heapTotal: Math.round(memoryUsage.heapTotal / 1024 / 1024 * 100) / 100,
        heapUsed: Math.round(memoryUsage.heapUsed / 1024 / 1024 * 100) / 100,
        external: Math.round(memoryUsage.external / 1024 / 1024 * 100) / 100
      };

      // Build response
      const healthData = {
        status: dbStatus === 'connected' ? 'healthy' : 'degraded',
        timestamp: new Date().toISOString(),
        environment: sails.config.environment,
        version: require('../../package.json').version,
        uptime: {
          seconds: Math.floor(uptime),
          formatted: formatUptime(uptime)
        },
        services: {
          database: {
            status: dbStatus,
            message: dbMessage,
            type: 'MongoDB'
          }
        },
        system: {
          platform: process.platform,
          nodeVersion: process.version,
          memory: memoryUsageMB
        }
      };

      return res.json(healthData);

    } catch (err) {
      sails.log.error('Health check error:', err);
      
      return res.status(503).json({
        status: 'unhealthy',
        timestamp: new Date().toISOString(),
        error: err.message
      });
    }
  }

};

/**
 * Format uptime in human-readable format
 * @param {Number} seconds - Uptime in seconds
 * @returns {String} Formatted uptime
 */
function formatUptime(seconds) {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);

  const parts = [];
  if (days > 0) parts.push(`${days}d`);
  if (hours > 0) parts.push(`${hours}h`);
  if (minutes > 0) parts.push(`${minutes}m`);
  if (secs > 0 || parts.length === 0) parts.push(`${secs}s`);

  return parts.join(' ');
}
