/**
 * RolePermission.js
 *
 * @description :: Model for mapping roles to permissions
 * @docs        :: https://sailsjs.com/docs/concepts/models-and-orm/models
 */

module.exports = {

  attributes: {

    // Role reference
    role: {
      model: 'role',
      required: true
    },

    // Permission reference
    permission: {
      model: 'permission',
      required: true
    },

    // When this permission was granted to the role
    grantedAt: {
      type: 'number',
      autoCreatedAt: true
    },

    // Is this role-permission mapping active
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
