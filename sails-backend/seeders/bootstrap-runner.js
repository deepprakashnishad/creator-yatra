/**
 * Bootstrap Seeder Runner
 * 
 * Use this file to run seeders during application bootstrap
 * Import this in config/bootstrap.js if you want automatic seeding on server start
 * 
 * Usage in bootstrap.js:
 * ```javascript
 * const seedRunner = require('../seeders/bootstrap-runner');
 * await seedRunner.run();
 * ```
 */

const seeders = require('./index');

module.exports = {

  /**
   * Run seeders during bootstrap
   * @param {Object} options - Bootstrap seeding options
   * @param {boolean} options.enabled - Enable/disable seeding
   * @param {Array<string>} options.only - Run only specific seeders
   * @param {boolean} options.skipOnProduction - Skip seeding in production
   * @returns {Promise<Object>} Seeding results
   */
  run: async function(options = {}) {
    const {
      enabled = true,
      only = null,
      skipOnProduction = true
    } = options;

    // Skip if disabled
    if (!enabled) {
      sails.log.info('⊗ Database seeding is disabled');
      return { skipped: true, reason: 'disabled' };
    }

    // Skip in production if configured
    if (skipOnProduction && sails.config.environment === 'production') {
      sails.log.info('⊗ Skipping database seeding in production environment');
      return { skipped: true, reason: 'production' };
    }

    try {
      // Run seeders
      const result = await seeders.runAll({ only });
      return result;
    } catch (err) {
      sails.log.error('❌ Error running bootstrap seeders:', err);
      return {
        success: false,
        error: err.message
      };
    }
  },

  /**
   * Run seeders with custom configuration
   * @param {Object} config - Custom seeding configuration
   * @returns {Promise<Object>} Seeding results
   */
  runWithConfig: async function(config) {
    return await this.run(config);
  }

};
