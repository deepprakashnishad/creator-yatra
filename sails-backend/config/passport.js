/**
 * Passport Configuration
 * 
 * Modular configuration for Passport.js authentication strategies
 * Supports multiple OAuth providers (Google, Facebook, GitHub, etc.)
 */

const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;

module.exports.passport = {

  /**
   * Initialize Passport with all configured strategies
   */
  initialize: function() {
    // Serialize user for session (if using sessions)
    passport.serializeUser((user, done) => {
      done(null, user.id);
    });

    // Deserialize user from session (if using sessions)
    passport.deserializeUser(async (id, done) => {
      try {
        const user = await sails.models.user.findOne({ id });
        done(null, user);
      } catch (err) {
        done(err, null);
      }
    });

    // Initialize all strategies
    this.initializeGoogleStrategy();
    
    // Add more strategies here as needed:
    // this.initializeFacebookStrategy();
    // this.initializeGitHubStrategy();

    return passport;
  },

  /**
   * Google OAuth Strategy
   */
  initializeGoogleStrategy: function() {
    passport.use(new GoogleStrategy({
        clientID: process.env.GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        callbackURL: process.env.GOOGLE_CALLBACK_URL || 'http://localhost:1337/api/auth/google/callback',
        scope: ['profile', 'email']
      },
      async (accessToken, refreshToken, profile, done) => {
        try {
          // Extract user information from Google profile
          const email = profile.emails && profile.emails[0] ? profile.emails[0].value : null;
          const name = profile.displayName || '';
          const profilePicture = profile.photos && profile.photos[0] ? profile.photos[0].value : null;

          if (!email) {
            return done(new Error('No email found in Google profile'), null);
          }

          // Find or create user
          let user = await sails.models.user.findOne({ email });

          if (user) {
            // Update existing user
            user = await sails.models.user.updateOne({ id: user.id })
              .set({
                name: name,
                profileImage: profilePicture,
                lastLoginAt: Date.now(),
                googleId: profile.id
              });
          } else {
            // Create new user
            user = await sails.models.user.create({
              email: email,
              name: name,
              profileImage: profilePicture,
              isEmailVerified: true, // Email is verified by Google
              lastLoginAt: Date.now(),
              googleId: profile.id,
              password: 'OAUTH_USER' // Placeholder for OAuth users
            }).fetch();

            // Assign default 'participant' role to new user
            const participantRole = await sails.models.role.findOne({ name: 'participant' });
            if (participantRole) {
              await sails.models.userrole.create({
                user: user.id,
                role: participantRole.id,
                scope: null
              });
            }
          }

          return done(null, user);
        } catch (err) {
          sails.log.error('Error in Google OAuth strategy:', err);
          return done(err, null);
        }
      }
    ));
  },

  /**
   * Facebook OAuth Strategy (placeholder for future implementation)
   */
  initializeFacebookStrategy: function() {
    // Implement Facebook strategy here
    // const FacebookStrategy = require('passport-facebook').Strategy;
    // passport.use(new FacebookStrategy({ ... }));
  },

  /**
   * GitHub OAuth Strategy (placeholder for future implementation)
   */
  initializeGitHubStrategy: function() {
    // Implement GitHub strategy here
    // const GitHubStrategy = require('passport-github2').Strategy;
    // passport.use(new GitHubStrategy({ ... }));
  }

};
