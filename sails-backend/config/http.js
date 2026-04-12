/**
 * HTTP Configuration
 * (sails.config.http)
 *
 * Configuration for the underlying HTTP server
 */

module.exports.http = {

  /****************************************************************************
  *                                                                           *
  * Middleware configuration                                                  *
  *                                                                           *
  ****************************************************************************/

  middleware: {
    
    order: [
      'cookieParser',
      'session',
      'bodyParser',
      'compress',
      'poweredBy',
      'router',
      'www',
      'favicon'
    ],

    // Body parser for JSON
    bodyParser: (function() {
      const bodyParser = require('skipper');
      return bodyParser({
        strict: false
      });
    })()

  },

  /****************************************************************************
  *                                                                           *
  * Trust proxy setting (useful when behind load balancer/reverse proxy)     *
  *                                                                           *
  ****************************************************************************/
  
  trustProxy: true

};
