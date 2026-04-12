/**
 * Production Environment Configuration
 * (sails.config)
 */

module.exports = {

  // Models configuration for production
  models: {
    migrate: 'safe' // Never auto-migrate in production
  },

  // Blueprints configuration for production
  blueprints: {
    shortcuts: false // Disable shortcuts in production
  },

  // Session configuration
  session: {
    cookie: {
      secure: true, // Require HTTPS
      maxAge: 24 * 60 * 60 * 1000 // 24 hours
    }
  },

  // Security
  security: {
    cors: {
      allowOrigins: process.env.CORS_ALLOWED_ORIGINS || 'https://yourdomain.com'
    }
  },

  // Logging
  log: {
    level: 'info'
  }

};
