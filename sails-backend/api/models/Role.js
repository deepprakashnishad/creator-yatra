/**
 * Role.js
 *
 * @description :: Model for storing role definitions
 * @docs        :: https://sailsjs.com/docs/concepts/models-and-orm/models
 */

module.exports = {

  attributes: {

    // Role name (unique identifier)
    name: {
      type: 'string',
      required: true,
      unique: true,
      isIn: ['admin', 'creator', 'participant'],
      maxLength: 50
    },

    // Role display name
    displayName: {
      type: 'string',
      required: true,
      maxLength: 100
    },

    // Role description
    description: {
      type: 'string',
      allowNull: true,
      maxLength: 500
    },

    // Is this role active
    isActive: {
      type: 'boolean',
      defaultsTo: true
    },

    // Users with this role (many-to-many through UserRole)
    users: {
      collection: 'userrole',
      via: 'role'
    },

    // Permissions for this role (many-to-many through RolePermission)
    permissions: {
      collection: 'rolepermission',
      via: 'role'
    }

  },

  // Custom toJSON
  customToJSON: function() {
    return this;
  }

};
