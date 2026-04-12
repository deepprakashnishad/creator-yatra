/**
 * Globals Configuration
 * (sails.config.globals)
 *
 * Configure which globals should be exposed
 */

module.exports.globals = {

  // Expose global _ (lodash)
  _: require('@sailshq/lodash'),

  // Expose async library globally
  async: false,

  // Expose models as global variables
  models: true,

  // Expose sails instance
  sails: true

};
