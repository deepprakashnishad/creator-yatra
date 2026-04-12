/**
 * AuthService
 * 
 * Service for authentication and authorization
 * Implements JWT-based authentication
 */

module.exports = {

  /**
   * Generate JWT token for user
   * @param {Object} user - User object
   * @returns {String} JWT token
   */
  generateToken: function(user) {
    const jwt = require('jsonwebtoken');
    const secret = sails.config.custom.jwtSecret;
    const expiresIn = sails.config.custom.jwtExpiresIn;

    return jwt.sign(
      { 
        id: user.id,
        email: user.email
      },
      secret,
      { expiresIn }
    );
  },

  /**
   * Verify JWT token
   * @param {String} token - JWT token
   * @returns {Object} Decoded token payload
   */
  verifyToken: async function(token) {
    const jwt = require('jsonwebtoken');
    const secret = sails.config.custom.jwtSecret;

    try {
      return jwt.verify(token, secret);
    } catch (err) {
      throw new Error('Invalid token');
    }
  },

  /**
   * Hash password
   * @param {String} password - Plain text password
   * @returns {String} Hashed password
   */
  hashPassword: async function(password) {
    const bcrypt = require('bcrypt');
    const saltRounds = 10;
    return await bcrypt.hash(password, saltRounds);
  },

  /**
   * Compare password with hash
   * @param {String} password - Plain text password
   * @param {String} hash - Hashed password
   * @returns {Boolean} Match result
   */
  comparePassword: async function(password, hash) {
    const bcrypt = require('bcrypt');
    return await bcrypt.compare(password, hash);
  }

};
