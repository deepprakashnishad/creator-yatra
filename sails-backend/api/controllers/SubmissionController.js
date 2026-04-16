/**
 * SubmissionController
 *
 * @description :: Server-side actions for handling video submissions
 * @help        :: See https://sailsjs.com/docs/concepts/actions
 */

const ONE_HOUR_MS = 60 * 60 * 1000;
const MAX_SUBMISSIONS_PER_HOUR = 5;
const MAX_SUBMISSIONS_PER_HOUR_PER_COMPETITION = 3;

module.exports = {

  /**
   * Create a new submission
   * POST /api/submissions
   * 
   * Required body:
   * - competitionId
   * - videoUrl
  * - submissionType
   */
  create: async function(req, res) {
    try {
      const { competitionId, videoUrl, submissionType, isOwnerClaimed } = req.body;
      const userId = req.user?.id;

      // Validate required fields
      if (!competitionId) {
        return res.badRequest({ message: 'Competition ID is required' });
      }

      if (!videoUrl) {
        return res.badRequest({ message: 'Video URL is required' });
      }

      if (!submissionType) {
        return res.badRequest({ message: 'submissionType is required' });
      }

      if (!userId) {
        return res.badRequest({ message: 'User ID is required' });
      }

      const parsedVideo = await VideoParser.extractYouTubeDetails(videoUrl);
      if (!parsedVideo || !parsedVideo.videoId || !parsedVideo.channelId) {
        return res.badRequest({
          message: 'Invalid video URL. Could not extract video/channel details.'
        });
      }

      const competition = await Competition.findOne({ id: competitionId });
      if (!competition) {
        return res.notFound({ message: 'Competition not found' });
      }

      if (competition.status !== 'active') {
        if (competition.status === 'judging' || competition.status === 'completed') {
          return res.badRequest({ message: 'Submissions are closed for this competition' });
        }

        return res.badRequest({ message: 'Submissions are accepted only when competition is active' });
      }

      // Enforce anti-spam limits in a rolling 1-hour window.
      const rollingWindowStart = Date.now() - ONE_HOUR_MS;
      const [recentTotalSubmissions, recentCompetitionSubmissions] = await Promise.all([
        Submission.count({
          userId,
          submittedAt: { '>=': rollingWindowStart }
        }),
        Submission.count({
          userId,
          competitionId,
          submittedAt: { '>=': rollingWindowStart }
        })
      ]);

      if (recentTotalSubmissions >= MAX_SUBMISSIONS_PER_HOUR) {
        return sendRateLimitError(
          res,
          'Submission limit reached: maximum 5 submissions are allowed per hour across all competitions.',
          {
            scope: 'global',
            limit: MAX_SUBMISSIONS_PER_HOUR,
            windowMinutes: 60
          }
        );
      }

      if (recentCompetitionSubmissions >= MAX_SUBMISSIONS_PER_HOUR_PER_COMPETITION) {
        return sendRateLimitError(
          res,
          'Submission limit reached: maximum 3 submissions are allowed per hour for this competition.',
          {
            scope: 'competition',
            competitionId,
            limit: MAX_SUBMISSIONS_PER_HOUR_PER_COMPETITION,
            windowMinutes: 60
          }
        );
      }

      // Find participant; if not found, auto-register logged-in user.
      let participant = await Participant.findOne({
        competitionId,
        userId
      });

      if (!participant) {
        participant = await Participant.create({
          competitionId,
          userId,
          status: 'registered'
        }).fetch();
      }

      // Check if participant is disqualified or withdrawn
      if (participant.status === 'disqualified' || participant.status === 'withdrawn') {
        return res.forbidden({
          message: `Cannot submit - participant status is ${participant.status}`
        });
      }

      // Validate and create submission
      const result = await SubmissionValidationService.validateAndCreateSubmission({
        competitionId,
        userId,
        participantId: participant.id,
        videoUrl,
        submissionType,
        isOwnerClaimed: Boolean(isOwnerClaimed),
        parsedVideo
      });

      const isAdminViewer = await checkIsAdmin(userId);
      const sanitizedSubmission = sanitizeSubmissionVisibility(result.submission, isAdminViewer);

      // Determine response based on validation status
      if (result.validation.status === 'valid') {
        return res.ok({
          success: true,
          message: 'Submission created and validated successfully',
          submission: sanitizedSubmission,
          validation: {
            status: 'valid',
            errors: []
          }
        });
      } else {
        // Submission created but has validation errors
        return res.ok({
          success: false,
          message: 'Submission created but validation failed',
          submission: sanitizedSubmission,
          validation: {
            status: 'invalid',
            errors: result.validation.errors
          },
          canResubmit: true,
          instructions: 'Please fix the issues below and submit again'
        });
      }

    } catch (error) {
      sails.log.error('Error creating submission:', error);

      return res.serverError({
        success: false,
        message: 'Failed to create submission',
        error: error.message
      });
    }
  },

  /**
   * Get submission by ID
   * GET /api/submissions/:id
   */
  findOne: async function(req, res) {
    try {
      const { id } = req.params;
      const userId = req.user?.id;
      const canViewFraudData = await checkIsAdmin(userId);

      const submission = await Submission.findOne({ id })
        .populate('competitionId')
        .populate('userId')
        .populate('participantId');

      if (!submission) {
        return res.notFound({ message: 'Submission not found' });
      }

      return res.ok({ submission: sanitizeSubmissionVisibility(submission, canViewFraudData) });

    } catch (error) {
      sails.log.error('Error fetching submission:', error);
      return res.serverError({
        message: 'Failed to fetch submission',
        error: error.message
      });
    }
  },

  /**
   * Get all submissions for a competition
   * GET /api/competitions/:competitionId/submissions
   */
  findByCompetition: async function(req, res) {
    try {
      const { competitionId } = req.params;
      const { status, isBestOnly, isSuspicious, fraudFlag } = req.query;
      const userId = req.user?.id;

      const competition = await Competition.findOne({ id: competitionId });
      if (!competition) {
        return res.notFound({ message: 'Competition not found' });
      }

      const canViewAll = await canViewAllSubmissionData(userId, competition);
      const isAdminViewer = await checkIsAdmin(userId);
      const visibilityType = competition.visibilityMode || 'limited';

      if (!canViewAll && competition.status === 'active' && visibilityType === 'hidden') {
        const ownSubmissions = await Submission.find({
          competitionId,
          userId
        })
          .populate('userId')
          .populate('participantId')
          .sort('submittedAt DESC');

        return res.ok({
          submissions: sanitizeSubmissionList(ownSubmissions, isAdminViewer),
          count: ownSubmissions.length,
          visibilityType,
          scope: 'own-only'
        });
      }

      if (!canViewAll && competition.status === 'active' && visibilityType === 'limited') {
        const [ownSubmissions, curatedSubmissions] = await Promise.all([
          Submission.find({ competitionId, userId })
            .populate('userId')
            .populate('participantId')
            .sort('submittedAt DESC'),
          getCuratedSubmissions(competitionId)
        ]);

        const merged = mergeSubmissionsById(ownSubmissions, curatedSubmissions);

        return res.ok({
          submissions: sanitizeSubmissionList(merged, isAdminViewer),
          count: merged.length,
          visibilityType,
          scope: 'limited'
        });
      }

      const criteria = { competitionId };

      if (status) {
        criteria.status = status;
      }

      if (isBestOnly === 'true') {
        criteria.isBestSubmission = true;
      }

      if (isAdminViewer && isSuspicious === 'true') {
        criteria.isSuspicious = true;
      }

      if (isAdminViewer && fraudFlag) {
        criteria.fraudFlags = { contains: fraudFlag };
      }

      if (!canViewAll && competition.status === 'judging') {
        criteria.status = 'shortlisted';
      }

      const limit = Math.min(parseInt(req.query.limit, 10) || 50, 100);
      const offset = Math.max(parseInt(req.query.offset, 10) || 0, 0);

      const submissions = await Submission.find(criteria)
        .populate('userId')
        .populate('participantId')
        .sort('score DESC')
        .limit(limit)
        .skip(offset);

      return res.ok({
        submissions: sanitizeSubmissionList(submissions, isAdminViewer),
        count: submissions.length,
        visibilityType,
        pagination: {
          limit,
          offset
        }
      });

    } catch (error) {
      sails.log.error('Error fetching submissions:', error);
      return res.serverError({
        message: 'Failed to fetch submissions',
        error: error.message
      });
    }
  },

  /**
   * Get visibility-filtered submissions for competition page
   * GET /api/competitions/:id/submissions/visible
   */
  visible: async function(req, res) {
    try {
      const competitionId = req.params.id;
      const userId = req.user?.id || null;

      const competition = await Competition.findOne({ id: competitionId });
      if (!competition) {
        return res.notFound({ message: 'Competition not found' });
      }

      const visibilityType = competition.visibilityMode || 'limited';
      const status = competition.status;
      const canViewAll = await canViewAllSubmissionData(userId, competition);
      const isAdminViewer = await checkIsAdmin(userId);

      const userSubmissions = userId
        ? await Submission.find({
          competitionId,
          userId
        })
          .sort('submittedAt DESC')
        : [];

      const responsePayload = {
        userSubmissions: sanitizeSubmissionList(userSubmissions, isAdminViewer),
        curatedSubmissions: [],
        shortlistedSubmissions: [],
        leaderboard: [],
        visibilityType,
        status,
        winners: []
      };

      if (status === 'active') {
        if (visibilityType === 'hidden' && !canViewAll) {
          return res.ok(responsePayload);
        }

        if (visibilityType === 'limited' && !canViewAll) {
          responsePayload.curatedSubmissions = sanitizeSubmissionList(await getCuratedSubmissions(competitionId), isAdminViewer);
          return res.ok(responsePayload);
        }

        // public mode or privileged override
        const limit = Math.min(parseInt(req.query.limit, 10) || 20, 100);
        const offset = Math.max(parseInt(req.query.offset, 10) || 0, 0);

        responsePayload.curatedSubmissions = sanitizeSubmissionList(await Submission.find({ competitionId })
          .populate('userId')
          .sort('submittedAt DESC')
          .limit(limit)
          .skip(offset), isAdminViewer);
        responsePayload.pagination = {
          limit,
          offset
        };

        return res.ok(responsePayload);
      }

      if (status === 'judging') {
        const shortlistSize = competition.shortlistSize || 20;
        const partialLimit = Math.min(shortlistSize, 10);

        const shortlisted = await Submission.find({
          competitionId,
          status: 'shortlisted'
        })
          .populate('userId')
          .sort('score DESC')
          .limit(shortlistSize);

        responsePayload.shortlistedSubmissions = sanitizeSubmissionList(shortlisted, isAdminViewer);
        responsePayload.leaderboard = shortlisted.slice(0, partialLimit).map((submission, index) => ({
          submissionId: submission.id,
          userId: submission.userId?.id || submission.userId,
          score: submission.score,
          rank: index + 1
        }));

        return res.ok(responsePayload);
      }

      if (status === 'completed') {
        const [allSubmissions, leaderboardSource] = await Promise.all([
          Submission.find({ competitionId })
            .populate('userId')
            .sort('submittedAt DESC'),
          Submission.find({
            competitionId,
            isBestSubmission: true,
            status: 'valid'
          })
            .populate('userId')
            .sort('score DESC')
        ]);

        responsePayload.curatedSubmissions = sanitizeSubmissionList(allSubmissions, isAdminViewer);
        responsePayload.shortlistedSubmissions = sanitizeSubmissionList(await Submission.find({
          competitionId,
          status: 'shortlisted'
        })
          .populate('userId')
          .sort('score DESC'), isAdminViewer);

        responsePayload.leaderboard = leaderboardSource.map((submission, index) => ({
          submissionId: submission.id,
          userId: submission.userId?.id || submission.userId,
          score: submission.score,
          rank: index + 1
        }));
        responsePayload.winners = responsePayload.leaderboard.slice(0, 3);

        return res.ok(responsePayload);
      }

      return res.ok(responsePayload);
    } catch (error) {
      sails.log.error('Error fetching visible submissions:', error);
      return res.serverError({
        message: 'Failed to fetch visible submissions',
        error: error.message
      });
    }
  },

  /**
   * Get user's submissions for a competition
   * GET /api/competitions/:competitionId/my-submissions
   */
  findMySubmissions: async function(req, res) {
    try {
      const { competitionId } = req.params;
      const userId = req.user?.id;

      if (!userId) {
        return res.forbidden({ message: 'Authentication required' });
      }

      const submissions = await Submission.find({
        competitionId,
        userId
      }).sort('submittedAt DESC');

      const isAdminViewer = await checkIsAdmin(userId);

      return res.ok({
        submissions: sanitizeSubmissionList(submissions, isAdminViewer),
        count: submissions.length
      });

    } catch (error) {
      sails.log.error('Error fetching user submissions:', error);
      return res.serverError({
        message: 'Failed to fetch submissions',
        error: error.message
      });
    }
  },

  /**
   * Re-validate a submission
   * POST /api/submissions/:id/revalidate
   * 
   * Useful after user fixes issues (e.g., makes video public, adds hashtag)
   */
  revalidate: async function(req, res) {
    try {
      const { id } = req.params;

      const result = await SubmissionValidationService.revalidateSubmission(id);

      // Provide clear feedback based on validation result
      if (result.validation.status === 'valid') {
        return res.ok({
          success: true,
          message: 'Submission is now valid!',
          submission: result.submission,
          validation: {
            status: 'valid',
            errors: []
          }
        });
      } else {
        return res.ok({
          success: false,
          message: 'Submission still has validation errors',
          submission: result.submission,
          validation: {
            status: 'invalid',
            errors: result.validation.errors
          },
          instructions: 'Please fix the remaining issues and revalidate again'
        });
      }

    } catch (error) {
      sails.log.error('Error revalidating submission:', error);
      return res.serverError({
        message: 'Failed to revalidate submission',
        error: error.message
      });
    }
  },

  /**
   * Update submission stats from YouTube
   * POST /api/submissions/:id/update-stats
   */
  updateStats: async function(req, res) {
    try {
      const { id } = req.params;

      const result = await SubmissionValidationService.updateSubmissionStats(id);

      return res.ok({
        message: 'Stats updated successfully',
        submission: result.submission
      });

    } catch (error) {
      sails.log.error('Error updating submission stats:', error);
      return res.serverError({
        message: 'Failed to update stats',
        error: error.message
      });
    }
  },

  /**
   * Update submission score (admin/judge only)
   * PUT /api/submissions/:id/score
   */
  updateScore: async function(req, res) {
    try {
      const { id } = req.params;
      const { score } = req.body;

      if (typeof score !== 'number' || score < 0) {
        return res.badRequest({ message: 'Invalid score value' });
      }

      const submission = await Submission.updateOne({ id }).set({ score });

      if (!submission) {
        return res.notFound({ message: 'Submission not found' });
      }

      return res.ok({
        message: 'Score updated successfully',
        submission
      });

    } catch (error) {
      sails.log.error('Error updating submission score:', error);
      return res.serverError({
        message: 'Failed to update score',
        error: error.message
      });
    }
  },

  /**
   * Delete a submission
   * DELETE /api/submissions/:id
   */
  destroy: async function(req, res) {
    try {
      const { id } = req.params;
      const userId = req.user?.id;

      const submission = await Submission.findOne({ id });

      if (!submission) {
        return res.notFound({ message: 'Submission not found' });
      }

      // Only allow deletion by submission owner or admin
      if (submission.userId !== userId && !req.user?.isAdmin) {
        return res.forbidden({
          message: 'You do not have permission to delete this submission'
        });
      }

      await Submission.destroyOne({ id });

      return res.ok({ message: 'Submission deleted successfully' });

    } catch (error) {
      sails.log.error('Error deleting submission:', error);
      return res.serverError({
        message: 'Failed to delete submission',
        error: error.message
      });
    }
  },

  /**
   * Get leaderboard for a competition
   * GET /api/competitions/:competitionId/leaderboard
   * 
   * Query params:
   * - limit (optional, default: 50) - Number of top results to return
   * - offset (optional, default: 0) - Pagination offset
   */
  getLeaderboard: async function(req, res) {
    try {
      const { competitionId } = req.params;
      const limit = parseInt(req.query.limit) || 50;
      const offset = parseInt(req.query.offset) || 0;
      const userId = req.user?.id;
      const isAdminViewer = await checkIsAdmin(userId);

      // Validate competition exists
      const competition = await Competition.findOne({ id: competitionId });
      if (!competition) {
        return res.notFound({ message: 'Competition not found' });
      }

      // Fetch best submissions with valid status, sorted by score descending
      const submissions = await Submission.find({
        competitionId: competitionId,
        isBestSubmission: true,
        status: 'valid'
      })
        .populate('userId')
        .populate('participantId')
        .sort('score DESC')
        .limit(limit)
        .skip(offset);

      // Get total count for pagination
      const totalCount = await Submission.count({
        competitionId: competitionId,
        isBestSubmission: true,
        status: 'valid'
      });

      // Format leaderboard entries
      const leaderboard = submissions.map((submission, index) => ({
        rank: offset + index + 1,
        submissionId: submission.id,
        user: {
          id: submission.userId?.id,
          username: submission.userId?.username,
          email: submission.userId?.email
        },
        videoUrl: submission.videoUrl,
        channelTitle: submission.channelTitle || '',
        isSuspicious: Boolean(submission.isSuspicious),
        fraudFlags: isAdminViewer ? (submission.fraudFlags || []) : undefined,
        score: submission.score,
        derivedMetrics: submission.derivedMetrics,
        stats: submission.stats,
        submittedAt: submission.submittedAt
      }));

      return res.ok({
        competition: {
          id: competition.id,
          name: competition.name,
          status: competition.status
        },
        leaderboard,
        pagination: {
          total: totalCount,
          limit,
          offset,
          hasMore: (offset + limit) < totalCount
        }
      });

    } catch (error) {
      sails.log.error('Error fetching leaderboard:', error);
      return res.serverError({
        message: 'Failed to fetch leaderboard',
        error: error.message
      });
    }
  },

  /**
   * Create shortlist for a competition (Admin only)
   * GET /api/competitions/:competitionId/shortlist
   * 
   * Selects top N submissions (based on competition.shortlistSize) and marks them as "shortlisted"
   */
  createShortlist: async function(req, res) {
    try {
      const { competitionId } = req.params;
      const userId = req.user?.id;

      if (!userId) {
        return res.unauthorized({ message: 'Authentication required' });
      }

      // Check if user is admin
      const userRoles = await UserRole.find({ user: userId, isActive: true })
        .populate('role');

      const isAdmin = userRoles.some(userRole => userRole.role.name === 'admin');

      if (!isAdmin) {
        return res.forbidden({
          message: 'Only administrators can create shortlists'
        });
      }

      // Get competition
      const competition = await Competition.findOne({ id: competitionId });
      if (!competition) {
        return res.notFound({ message: 'Competition not found' });
      }

      const shortlistSize = competition.shortlistSize || 20;

      // Get top N submissions based on score
      // Only consider best submissions with valid status
      const topSubmissions = await Submission.find({
        competitionId: competitionId,
        isBestSubmission: true,
        status: 'valid'
      })
        .sort('score DESC')
        .limit(shortlistSize);

      if (!topSubmissions || topSubmissions.length === 0) {
        return res.ok({
          message: 'No valid submissions found to shortlist',
          shortlisted: 0,
          submissions: []
        });
      }

      // Update status to 'shortlisted' for top submissions
      const submissionIds = topSubmissions.map(s => s.id);
      
      await Submission.update({
        id: { in: submissionIds }
      }).set({
        status: 'shortlisted'
      });

      // Fetch updated submissions with user data
      const shortlistedSubmissions = await Submission.find({
        id: { in: submissionIds }
      })
        .populate('userId')
        .populate('participantId')
        .sort('score DESC');

      // Format response
      const shortlist = shortlistedSubmissions.map((submission, index) => ({
        rank: index + 1,
        submissionId: submission.id,
        user: {
          id: submission.userId?.id,
          name: submission.userId?.name,
          email: submission.userId?.email
        },
        videoUrl: submission.videoUrl,
        channelTitle: submission.channelTitle || '',
        isSuspicious: Boolean(submission.isSuspicious),
        fraudFlags: isAdmin ? (submission.fraudFlags || []) : undefined,
        score: submission.score,
        derivedMetrics: submission.derivedMetrics,
        stats: submission.stats,
        submittedAt: submission.submittedAt
      }));

      sails.log.info(`Shortlist created for competition ${competitionId}: ${shortlistedSubmissions.length} submissions`);

      return res.ok({
        message: `Successfully shortlisted top ${shortlistedSubmissions.length} submissions`,
        competition: {
          id: competition.id,
          name: competition.name,
          shortlistSize: shortlistSize
        },
        shortlisted: shortlistedSubmissions.length,
        submissions: shortlist
      });

    } catch (error) {
      sails.log.error('Error creating shortlist:', error);
      return res.serverError({
        message: 'Failed to create shortlist',
        error: error.message
      });
    }
  }

};

function sendRateLimitError(res, message, details) {
  return res.status(429).json({
    success: false,
    message,
    error: message,
    details
  });
}

async function checkIsAdmin(userId) {
  if (!userId) {
    return false;
  }

  const userRoles = await UserRole.find({ user: userId, isActive: true }).populate('role');
  return userRoles.some(function(userRole) {
    return userRole.role && userRole.role.name === 'admin';
  });
}

async function canViewAllSubmissionData(userId, competition) {
  if (!userId || !competition) {
    return false;
  }

  if (competition.createdBy === userId) {
    return true;
  }

  return checkIsAdmin(userId);
}

function mergeSubmissionsById(primaryList, secondaryList) {
  const seen = new Set();
  const merged = [];

  const append = function(list) {
    if (!Array.isArray(list)) {
      return;
    }

    list.forEach(function(item) {
      const key = item && item.id ? item.id : null;
      if (!key || seen.has(key)) {
        return;
      }

      seen.add(key);
      merged.push(item);
    });
  };

  append(primaryList);
  append(secondaryList);

  return merged;
}

async function getCuratedSubmissions(competitionId) {
  const [recent, highScore] = await Promise.all([
    Submission.find({ competitionId, status: 'valid' })
      .populate('userId')
      .sort('submittedAt DESC')
      .limit(10),
    Submission.find({ competitionId, status: 'valid' })
      .populate('userId')
      .sort('score DESC')
      .limit(10)
  ]);

  const mixed = [];
  const seen = new Set();

  for (let i = 0; i < 10; i += 1) {
    const recentItem = recent[i];
    if (recentItem && !seen.has(recentItem.id)) {
      mixed.push(recentItem);
      seen.add(recentItem.id);
    }

    const scoreItem = highScore[i];

    if (scoreItem && !seen.has(scoreItem.id)) {
      mixed.push(scoreItem);
      seen.add(scoreItem.id);
    }
  }

  const randomized = mixed
    .map(function(item) {
      return { item, weight: Math.random() };
    })
    .sort(function(a, b) {
      return a.weight - b.weight;
    })
    .map(function(wrapper) {
      return wrapper.item;
    });

  const limit = Math.min(10, Math.max(5, randomized.length >= 5 ? 8 : randomized.length));
  return randomized.slice(0, limit);
}

function sanitizeSubmissionVisibility(submission, canViewFraudData) {
  if (!submission || canViewFraudData) {
    return submission;
  }

  const sanitized = { ...submission };
  delete sanitized.fraudFlags;
  return sanitized;
}

function sanitizeSubmissionList(submissions, canViewFraudData) {
  if (!Array.isArray(submissions)) {
    return submissions;
  }

  return submissions.map(function(submission) {
    return sanitizeSubmissionVisibility(submission, canViewFraudData);
  });
}
