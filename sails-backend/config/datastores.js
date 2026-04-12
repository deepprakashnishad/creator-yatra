/**
 * Datastore Configuration
 * (sails.config.datastores)
 *
 * MongoDB configuration using sails-mongo adapter
 */

module.exports.datastores = {
  
  default: {
    adapter: 'sails-mongo',
    url: process.env.MONGODB_URI || 'mongodb://localhost:27017/creator-yatra'
  }

};
