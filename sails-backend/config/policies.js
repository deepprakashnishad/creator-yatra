/**
 * Policy Mappings
 * (sails.config.policies)
 *
 * Define which policies should be applied to which controllers/actions
 */

module.exports.policies = {

  /***************************************************************************
  *                                                                          *
  * Default policy: Allow all (public access)                               *
  * Override for specific controllers below                                 *
  *                                                                          *
  ***************************************************************************/

  '*': true,

  /***************************************************************************
  *                                                                          *
  * Health check: Public access                                             *
  *                                                                          *
  ***************************************************************************/

  HealthController: {
    '*': true
  },

  AuthController: {
    google: true,
    googleCallback: true,
    login: true,
    register: true,
    forgotPassword: true,
    resetPassword: true,
    me: ['isAuthenticated'],
    logout: ['isAuthenticated'],
    changePassword: ['isAuthenticated']
  },

  CompetitionController: {
    list: ['optionalAuth'],
    findOne: ['optionalAuth'],
    create: ['isAuthenticated'],
    update: ['isAuthenticated'],
    destroy: ['isAuthenticated'],
    submit: ['isAuthenticated']
  },

  SubmissionController: {
    create: ['isAuthenticated'],
    findOne: ['optionalAuth'],
    findByCompetition: ['optionalAuth'],
    visible: ['optionalAuth'],
    findMySubmissions: ['isAuthenticated'],
    getLeaderboard: ['optionalAuth'],
    createShortlist: ['isAuthenticated'],
    revalidate: ['isAuthenticated'],
    updateStats: ['isAuthenticated'],
    updateScore: ['isAuthenticated'],
    destroy: ['isAuthenticated']
  }

  /***************************************************************************
  *                                                                          *
  * Example: Protect all user routes with authentication                    *
  *                                                                          *
  ***************************************************************************/

  // UserController: {
  //   '*': ['isAuthenticated'],
  //   'find': true,  // Public access to list users
  //   'findOne': true  // Public access to view user
  // }

  /***************************************************************************
  *                                                                          *
  * Example: Competition routes                                             *
  *                                                                          *
  ***************************************************************************/

  // CompetitionController: {
  //   '*': ['isAuthenticated'],  // All actions require auth
  //   'find': true,  // Public access to list competitions
  //   'findOne': true  // Public access to view competition
  // }

};
