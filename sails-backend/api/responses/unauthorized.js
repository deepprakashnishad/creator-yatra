/**
 * unauthorized.js
 *
 * Standard 401 response helper for Sails actions and policies.
 */

module.exports = function unauthorized(data) {
  const res = this.res;

  const payload = data || { error: 'Unauthorized' };
  return res.status(401).json(payload);
};
