/**
 * Route Configuration
 * (sails.config.routes)
 *
 * Custom routes for the application
 */

module.exports.routes = {

  /***************************************************************************
  *                                                                          *
  * API Routes                                                               *
  *                                                                          *
  ***************************************************************************/

  'GET /api/health': 'HealthController.check',

  /***************************************************************************
  *                                                                          *
  * Custom routes for modular services                                      *
  * Add routes for auth, youtube, competition, scoring modules here         *
  *                                                                          *
  ***************************************************************************/

  // Auth routes
  'POST /api/auth/login': 'AuthController.login',
  'POST /api/auth/register': 'AuthController.register',
  'POST /api/auth/forgot-password': 'AuthController.forgotPassword',
  'POST /api/auth/reset-password': 'AuthController.resetPassword',
  'POST /api/auth/change-password': 'AuthController.changePassword',
  'POST /api/auth/logout': 'AuthController.logout',
  'GET /api/auth/me': 'AuthController.me',
  
  // Google OAuth routes
  'GET /api/auth/google': 'AuthController.google',
  'GET /api/auth/google/callback': 'AuthController.googleCallback',

  // Role Management routes
  'GET /api/roles': 'RoleController.list',
  'POST /api/roles/assign': 'RoleController.assign',
  'DELETE /api/roles/remove': 'RoleController.remove',
  'GET /api/users/:userId/roles': 'RoleController.getUserRoles',
  'GET /api/users/:userId/roles/check': 'RoleController.checkUserRole',

  // Permission Management routes
  'GET /api/permissions': 'PermissionController.list',
  'GET /api/roles/:roleId/permissions': 'PermissionController.getRolePermissions',
  'POST /api/permissions/check': 'PermissionController.check',
  'GET /api/users/:userId/permissions': 'PermissionController.getUserPermissions',

  // YouTube routes (to be implemented)
  // 'GET /api/youtube/videos': 'youtube/YouTubeController.list',

  // Competition routes
  'GET /api/competitions': 'CompetitionController.list',
  'GET /api/competitions/:id': 'CompetitionController.findOne',
  'POST /api/competitions': 'CompetitionController.create',
  'PUT /api/competitions/:id': 'CompetitionController.update',
  'DELETE /api/competitions/:id': 'CompetitionController.destroy',
  'POST /api/competitions/:competitionId/submit': 'CompetitionController.submit',

  // Submission routes
  'POST /api/submissions': 'SubmissionController.create',
  'GET /api/submissions/:id': 'SubmissionController.findOne',
  'GET /api/competitions/:competitionId/submissions': 'SubmissionController.findByCompetition',
  'GET /api/competitions/:id/submissions/visible': 'SubmissionController.visible',
  'GET /api/competitions/:competitionId/my-submissions': 'SubmissionController.findMySubmissions',
  'GET /api/competitions/:competitionId/leaderboard': 'SubmissionController.getLeaderboard',
  'GET /api/competitions/:competitionId/shortlist': 'SubmissionController.createShortlist',
  'POST /api/submissions/:id/revalidate': 'SubmissionController.revalidate',
  'POST /api/submissions/:id/update-stats': 'SubmissionController.updateStats',
  'PUT /api/submissions/:id/score': 'SubmissionController.updateScore',
  'DELETE /api/submissions/:id': 'SubmissionController.destroy',

  // Judging routes
  'POST /api/judging': 'JudgingController.create',
  'GET /api/results/:competitionId': 'JudgingController.getResults',
  'GET /api/judging/stats/:competitionId': 'JudgingController.getStats',
  'GET /api/judging/submission/:submissionId': 'JudgingController.getSubmissionJudgings',

  // Scoring routes (to be implemented)
  // 'GET /api/scores': 'scoring/ScoringController.list',
  // 'POST /api/scores': 'scoring/ScoringController.calculate',

};
