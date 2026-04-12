/**
 * Custom Configuration
 * (sails.config.custom)
 *
 * Use this to define custom configuration values
 * (environment variables, API keys, etc.)
 */

module.exports.custom = {

  /***************************************************************************
  *                                                                          *
  * Application environment variables                                        *
  *                                                                          *
  ***************************************************************************/

  // Base URL for the API
  baseUrl: process.env.BASE_URL || 'http://localhost:1337',

  // Frontend URL (for CORS and redirects)
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3000',

  // JWT configuration (for future auth implementation)
  jwtSecret: process.env.JWT_SECRET || 'change-this-secret-in-production',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',

  // MongoDB URI
  mongodbUri: process.env.MONGODB_URI || 'mongodb://localhost:27017/creator-yatra',

  // Session secret
  sessionSecret: process.env.SESSION_SECRET || 'change-this-session-secret',

  // API rate limiting (requests per minute)
  rateLimit: {
    max: parseInt(process.env.RATE_LIMIT_MAX) || 100,
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 60000
  },

  // File upload settings
  fileUpload: {
    maxBytes: 10 * 1024 * 1024 // 10MB
  }

};
