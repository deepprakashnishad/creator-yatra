/**
 * Permission.js
 *
 * @description :: Model for storing permission definitions
 * @docs        :: https://sailsjs.com/docs/concepts/models-and-orm/models
 */

module.exports = {

  attributes: {

    // Permission name (unique identifier)
    // Format: ACTION_RESOURCE (e.g., CREATE_COMPETITION, SUBMIT_VIDEO)
    name: {
      type: 'string',
      required: true,
      unique: true,
      maxLength: 100
    },

    // Display name for UI
    displayName: {
      type: 'string',
      required: true,
      maxLength: 150
    },

    // Permission description
    description: {
      type: 'string',
      allowNull: true,
      maxLength: 500
    },

    // Permission category for organization
    category: {
      type: 'string',
      isIn: ['competition', 'submission', 'judging', 'user', 'analytics', 'admin', 'system'],
      defaultsTo: 'system'
    },

    // Is this permission active
    isActive: {
      type: 'boolean',
      defaultsTo: true
    },

    // Roles that have this permission (many-to-many through RolePermission)
    roles: {
      collection: 'rolepermission',
      via: 'permission'
    }

  },

  // Custom toJSON
  customToJSON: function() {
    return this;
  }

};
