/**
 * Blueprints Configuration
 * (sails.config.blueprints)
 *
 * Configure the behavior of blueprint/shadow routes
 */

module.exports.blueprints = {

  /***************************************************************************
  *                                                                          *
  * RESTful routes: Automatically expose REST API for models                *
  * (GET /model, POST /model, PUT /model/:id, DELETE /model/:id)            *
  *                                                                          *
  ***************************************************************************/
  rest: true,

  /***************************************************************************
  *                                                                          *
  * Shortcut routes: Quick development routes                               *
  * Disabled for production                                                 *
  *                                                                          *
  ***************************************************************************/
  shortcuts: process.env.NODE_ENV === 'development',

  /***************************************************************************
  *                                                                          *
  * Action routes                                                            *
  *                                                                          *
  ***************************************************************************/
  actions: true,

  /***************************************************************************
  *                                                                          *
  * REST blueprints route prefix                                            *
  *                                                                          *
  ***************************************************************************/
  prefix: '/api',

  /***************************************************************************
  *                                                                          *
  * Automatically populate req.options for blueprint enabled routes          *
  *                                                                          *
  ***************************************************************************/
  parseBlueprintOptions: true,

  /***************************************************************************
  *                                                                          *
  * Pluralize blueprint routes                                               *
  *                                                                          *
  ***************************************************************************/
  pluralize: true

};
