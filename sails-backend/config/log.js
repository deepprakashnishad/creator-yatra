/**
 * Logging Configuration
 * (sails.config.log)
 */

module.exports.log = {

  /***************************************************************************
  *                                                                          *
  * Valid log levels:                                                        *
  * - error: Only errors                                                     *
  * - warn: Errors and warnings                                              *
  * - debug: Everything (verbose)                                            *
  * - info: Errors, warnings, and info                                       *
  * - verbose: Even more detailed than debug                                 *
  * - silly: Everything including trivial messages                           *
  *                                                                          *
  ***************************************************************************/

  level: process.env.LOG_LEVEL || 'info',

  // Custom log colors (optional)
  inspect: true

};
