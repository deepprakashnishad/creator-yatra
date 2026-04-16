/**
 * User.js
 *
 * @description :: Model for storing user data with multi-role support
 * @docs        :: https://sailsjs.com/docs/concepts/models-and-orm/models
 */

module.exports = {

  attributes: {

    // User name
    name: {
      type: 'string',
      required: true,
      maxLength: 100
    },

    // User email (unique identifier)
    email: {
      type: 'string',
      required: true,
      unique: true,
      isEmail: true,
      maxLength: 200
    },

    // Profile image URL
    profileImage: {
      type: 'string',
      allowNull: true
    },

    // User password (hashed) - Optional for OAuth users
    password: {
      type: 'string',
      required: false,
      minLength: 6,
      allowNull: true
    },

    // YouTube channel ID (if connected)
    youtubeChannelId: {
      type: 'string',
      allowNull: true
    },

    // Soft ownership tracking for first validated submission channel.
    primaryChannelId: {
      type: 'string',
      allowNull: true
    },

    // Google OAuth ID
    googleId: {
      type: 'string',
      allowNull: true,
      unique: true
    },

    // Account status
    isActive: {
      type: 'boolean',
      defaultsTo: true
    },

    // Email verification
    isEmailVerified: {
      type: 'boolean',
      defaultsTo: false
    },

    // Last login timestamp
    lastLoginAt: {
      type: 'number',
      allowNull: true
    },

    // Password reset token (hashed)
    resetPasswordToken: {
      type: 'string',
      allowNull: true
    },

    // Password reset expiry timestamp
    resetPasswordExpiresAt: {
      type: 'number',
      allowNull: true
    },

    // User roles (many-to-many through UserRole)
    roles: {
      collection: 'userrole',
      via: 'user'
    }

  },

  // Before creating user, hash password (if provided)
  beforeCreate: async function (values, proceed) {
    // Only hash password if it's provided and not an OAuth placeholder
    if (values.password && values.password !== 'OAUTH_USER') {
      values.password = await AuthService.hashPassword(values.password);
    }
    return proceed();
  },

  // Custom toJSON to exclude password from responses
  customToJSON: function() {
    return _.omit(this, ['password', 'resetPasswordToken', 'resetPasswordExpiresAt']);
  }

};
