/**
 * isAuthenticated
 *
 * Policy to check if user is authenticated via JWT token
 */

module.exports = async function (req, res, next) {

  // Get token from Authorization header
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    return res.status(401).json({
      error: 'No authorization header provided',
      message: 'Please provide a valid JWT token'
    });
  }

  // Extract token (format: "Bearer <token>")
  const parts = authHeader.split(' ');
  if (parts.length !== 2 || parts[0] !== 'Bearer') {
    return res.status(401).json({
      error: 'Invalid authorization header format',
      message: 'Use format: Authorization: Bearer <token>'
    });
  }

  const token = parts[1];

  try {
    // Verify token using AuthService
    const decoded = await AuthService.verifyToken(token);
    
    // Attach user info to request object
    req.user = decoded;
    
    // Continue to next middleware/controller
    return next();

  } catch (err) {
    return res.status(401).json({
      error: 'Invalid or expired token',
      message: err.message
    });
  }

};
