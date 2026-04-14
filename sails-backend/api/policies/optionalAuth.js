/**
 * optionalAuth
 *
 * Best-effort JWT parsing for endpoints that are public but can personalize
 * the response when a valid authenticated user is present.
 */

module.exports = async function(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    return next();
  }

  const parts = authHeader.split(' ');
  if (parts.length !== 2 || parts[0] !== 'Bearer') {
    return next();
  }

  const token = parts[1];

  try {
    const decoded = await AuthService.verifyToken(token);
    req.user = decoded;
  } catch (error) {
    // Ignore invalid tokens on public routes so anonymous browsing still works.
  }

  return next();
};