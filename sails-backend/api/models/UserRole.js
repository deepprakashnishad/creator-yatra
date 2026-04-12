/**
 * UserRole.js
 *
 * @description :: Model for mapping users to roles with optional scopes
 * @docs        :: https://sailsjs.com/docs/concepts/models-and-orm/models
 */

module.exports = {

  attributes: {

    // User reference
    user: {
      model: 'user',
      required: true
    },

    // Role reference
    role: {
      model: 'role',
      required: true
    },

    // Optional scope for this role assignment (JSON)
    // Examples:
    // - { competitionId: "123" } - Creator role scoped to specific competition
    // - { creatorId: "abc" } - Admin role scoped to specific creator
    // - null/undefined - Global role
    scope: {
      type: 'json'
    },

    // When this role was assigned
    assignedAt: {
      type: 'number',
      autoCreatedAt: true
    },

    // Who assigned this role (optional)
    assignedBy: {
      model: 'user'
    },

    // Role assignment expiration (optional)
    expiresAt: {
      type: 'number',
      allowNull: true
    },

    // Is this role assignment active
    isActive: {
      type: 'boolean',
      defaultsTo: true
    }

  },

  // Custom toJSON
  customToJSON: function() {
    return this;
  }

};
