/**
 * Model Configuration
 * (sails.config.models)
 */

module.exports.models = {

  /***************************************************************************
  *                                                                          *
  * Primary datastore for models that don't specify one                     *
  *                                                                          *
  ***************************************************************************/
  datastore: 'default',

  /***************************************************************************
  *                                                                          *
  * Schema settings for MongoDB                                             *
  *                                                                          *
  ***************************************************************************/
  schema: true,

  /***************************************************************************
  *                                                                          *
  * Automatically add timestamp attributes (createdAt, updatedAt)           *
  *                                                                          *
  ***************************************************************************/
  attributes: {
    createdAt: { type: 'number', autoCreatedAt: true },
    updatedAt: { type: 'number', autoUpdatedAt: true },
    id: { type: 'string', columnName: '_id' }
  },

  /***************************************************************************
  *                                                                          *
  * Database migrations strategy                                            *
  * - alter: Auto-migration enabled (dev only)                              *
  * - safe: No auto-migration (production)                                   *
  *                                                                          *
  ***************************************************************************/
  migrate: process.env.NODE_ENV === 'production' ? 'safe' : 'alter',

  /***************************************************************************
  *                                                                          *
  * Cascade on delete (for associations)                                    *
  *                                                                          *
  ***************************************************************************/
  cascadeOnDestroy: true

};
