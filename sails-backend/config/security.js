/**
 * CORS Configuration
 * (sails.config.security.cors)
 *
 * Enable CORS for React frontend
 * 
 * Note: For security reasons, you cannot use origin: '*' with credentials: true
 * Specify exact origin(s) instead.
 * 
 * For multiple origins, use a comma-separated list in .env:
 * CORS_ALLOWED_ORIGINS=http://localhost:3000,https://yourdomain.com
 */

module.exports.security = {

  /***************************************************************************
  *                                                                          *
  * CORS is enabled by default for all routes.                              *
  * Configure origin, credentials, methods, headers, etc.                    *
  *                                                                          *
  ***************************************************************************/

  cors: {
    
    // Enable CORS for all routes
    allRoutes: true,
    
    // Allowed origins - specify your frontend URL
    // For development: http://localhost:3000
    // For production: use environment variable
    allowOrigins: process.env.CORS_ALLOWED_ORIGINS || 'http://localhost:3000',
    
    // Allow credentials (cookies, authorization headers)
    allowCredentials: true,
    
    // Allowed HTTP methods
    allowRequestMethods: 'GET, POST, PUT, DELETE, OPTIONS, HEAD, PATCH',
    
    // Allowed headers
    allowRequestHeaders: 'content-type, authorization',
    
    // Expose headers
    allowResponseHeaders: '',
    
    // Max age for preflight requests (in seconds)
    maxAge: 86400

  }

};
