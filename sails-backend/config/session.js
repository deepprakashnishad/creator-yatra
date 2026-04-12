/**
 * Session Configuration
 * (sails.config.session)
 *
 * Use existing session middleware (for passport.js compatibility if needed)
 */

module.exports.session = {

  /***************************************************************************
  *                                                                          *
  * Session secret (change in production)                                   *
  *                                                                          *
  ***************************************************************************/

  secret: process.env.SESSION_SECRET || 'change-this-session-secret-in-production',

  /***************************************************************************
  *                                                                          *
  * Session cookie name                                                     *
  *                                                                          *
  ***************************************************************************/

  name: 'sails.sid',

  /***************************************************************************
  *                                                                          *
  * Cookie settings                                                          *
  *                                                                          *
  ***************************************************************************/

  cookie: {
    maxAge: 24 * 60 * 60 * 1000, // 24 hours
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax'
  },

  /***************************************************************************
  *                                                                          *
  * Store sessions in memory (for development)                              *
  * In production, use Redis or MongoDB for session storage                 *
  *                                                                          *
  ***************************************************************************/

  // adapter: '@sailshq/connect-redis',
  // url: process.env.REDIS_URL || 'redis://localhost:6379',

};
