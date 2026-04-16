/**
 * CompetitionController
 *
 * Handles competition CRUD APIs.
 */

const SubmissionController = require('./SubmissionController');

module.exports = {

  /**
   * GET /api/competitions
   */
  list: async function(req, res) {
    try {
      const { status, category } = req.query;
      const criteria = {};
      const currentUser = req.user;
      const isAdmin = await isUserAdmin(currentUser);
      const now = Date.now();
      const limit = normalizePositiveInteger(req.query.limit, 12);
      const offset = normalizePositiveInteger(req.query.offset, 0);

      if (!isAdmin) {
        const publicAccessCriteria = {
          and: [
            { status: { '!=': 'draft' } },
            {
              or: [
                { publishStartDate: null },
                { publishStartDate: { '<=': now } }
              ]
            },
            {
              or: [
                { publishEndDate: null },
                { publishEndDate: { '>=': now } }
              ]
            }
          ]
        };

        if (currentUser && currentUser.id) {
          criteria.or = [
            { createdBy: currentUser.id },
            publicAccessCriteria
          ];
        } else {
          Object.assign(criteria, publicAccessCriteria);
        }
      }

      if (status) {
        criteria.status = status;
      }

      if (category) {
        criteria.category = category;
      }

      const totalCount = await sails.models.competition.count(criteria);
      const competitions = await sails.models.competition.find(criteria)
        .sort('createdAt DESC')
        .skip(offset)
        .limit(limit);
      const competitionsWithMetrics = await attachCompetitionEngagementMetrics(competitions);

      return res.ok({
        competitions: competitionsWithMetrics,
        count: competitionsWithMetrics.length,
        totalCount,
        limit,
        offset,
        hasMore: offset + competitionsWithMetrics.length < totalCount
      });
    } catch (error) {
      sails.log.error('Competition list error:', error);
      return res.serverError({
        message: 'Failed to fetch competitions',
        error: error.message
      });
    }
  },

  /**
   * GET /api/competitions/:id
   */
  findOne: async function(req, res) {
    try {
      const { id } = req.params;
      const competition = await sails.models.competition.findOne({ id });

      if (!competition) {
        return res.notFound({
          message: 'Competition not found'
        });
      }

      const canView = await canUserViewCompetition(req.user, competition);
      if (!canView) {
        return res.notFound({
          message: 'Competition not found'
        });
      }

      const [competitionWithMetrics] = await attachCompetitionEngagementMetrics([competition]);

      return res.ok({ competition: competitionWithMetrics });
    } catch (error) {
      sails.log.error('Competition findOne error:', error);
      return res.serverError({
        message: 'Failed to fetch competition',
        error: error.message
      });
    }
  },

  /**
   * POST /api/competitions
   */
  create: async function(req, res) {
    try {
      const payload = {
        ...normalizeCompetitionPayload(req.body),
        createdBy: req.body.createdBy || req.user?.id
      };

      if (!payload.createdBy) {
        return res.badRequest({
          message: 'createdBy is required'
        });
      }

      const competition = await sails.models.competition.create(payload).fetch();

      return res.status(201).json({ competition });
    } catch (error) {
      sails.log.error('Competition create error:', error);
      return res.serverError({
        message: 'Failed to create competition',
        error: error.message
      });
    }
  },

  /**
   * PUT /api/competitions/:id
   */
  update: async function(req, res) {
    try {
      const { id } = req.params;
      const existingCompetition = await sails.models.competition.findOne({ id });

      if (!existingCompetition) {
        return res.notFound({
          message: 'Competition not found'
        });
      }

      const canEdit = await canUserEditCompetition(req.user, existingCompetition);
      if (!canEdit) {
        return res.forbidden({
          message: 'You can only edit your own competitions unless you are an admin'
        });
      }

      const incomingPayload = normalizeCompetitionPayload(req.body);
      const userIsAdmin = await isUserAdmin(req.user);
      const payload = applyStatusBasedUpdateRules(existingCompetition, incomingPayload, userIsAdmin);
      const competition = await sails.models.competition.updateOne({ id }).set(payload);

      return res.ok({ competition });
    } catch (error) {
      sails.log.error('Competition update error:', error);

      if (error && error.code === 'INVALID_UPDATE') {
        return res.badRequest({
          message: error.message
        });
      }

      return res.serverError({
        message: 'Failed to update competition',
        error: error.message
      });
    }
  },

  /**
   * DELETE /api/competitions/:id
   */
  destroy: async function(req, res) {
    try {
      const { id } = req.params;
      const deleted = await sails.models.competition.destroyOne({ id });

      if (!deleted) {
        return res.notFound({
          message: 'Competition not found'
        });
      }

      return res.ok({
        message: 'Competition deleted successfully'
      });
    } catch (error) {
      sails.log.error('Competition delete error:', error);
      return res.serverError({
        message: 'Failed to delete competition',
        error: error.message
      });
    }
  },

  /**
   * POST /api/competitions/:competitionId/submit
   * Maps frontend payload to SubmissionController expectations.
   */
  submit: async function(req, res) {
    try {
      req.body.competitionId = req.params.competitionId;
      req.body.videoUrl = req.body.videoUrl || req.body.videoLink;
      return await SubmissionController.create(req, res);
    } catch (error) {
      sails.log.error('Competition submit error:', error);
      return res.serverError({
        message: 'Failed to submit entry',
        error: error.message
      });
    }
  }

};

/**
 * Normalize incoming competition payloads to prefer mediaSources while
 * preserving backwards compatibility with legacy youtubeLink payloads.
 */
function normalizeCompetitionPayload(body) {
  const payload = { ...(body || {}) };

  if ((!Array.isArray(payload.mediaSources) || payload.mediaSources.length === 0) && payload.youtubeLink) {
    payload.mediaSources = [
      {
        platform: 'youtube',
        url: payload.youtubeLink,
        videoId: null,
        type: 'full'
      }
    ];
  }

  if (Array.isArray(payload.mediaSources) && payload.mediaSources.length > 0) {
    if (typeof payload.primarySourceIndex !== 'number' || payload.primarySourceIndex < 0) {
      payload.primarySourceIndex = 0;
    }

    if (payload.primarySourceIndex >= payload.mediaSources.length) {
      payload.primarySourceIndex = 0;
    }
  }

  if (Array.isArray(payload.allowedSubmissionTypes)) {
    payload.allowedSubmissionTypes = normalizeSubmissionTypes(payload.allowedSubmissionTypes);
  }

  if (Array.isArray(payload.prizes)) {
    payload.prizes = normalizePrizes(payload.prizes);
  }

  return payload;
}

function applyStatusBasedUpdateRules(existingCompetition, incomingPayload, userIsAdmin) {
  const payload = { ...(incomingPayload || {}) };

  const nextStatus = Object.prototype.hasOwnProperty.call(payload, 'status')
    ? payload.status
    : existingCompetition.status;

  const nextMediaSources = Object.prototype.hasOwnProperty.call(payload, 'mediaSources')
    ? payload.mediaSources
    : existingCompetition.mediaSources;

  if (nextStatus === 'active' && !hasAtLeastOneValidMediaSource(nextMediaSources)) {
    throw invalidUpdateError('Competition cannot be active without at least one valid media source');
  }

  if (Object.prototype.hasOwnProperty.call(payload, 'status') && payload.status !== existingCompetition.status) {
    const nextStatus = payload.status;

    if (!userIsAdmin) {
      throw invalidUpdateError('Only admin can change lifecycle status once competition is running');
    }

    const isValidTransition =
      (existingCompetition.status === 'active' && nextStatus === 'judging') ||
      (existingCompetition.status === 'judging' && nextStatus === 'completed');

    if (!isValidTransition) {
      throw invalidUpdateError('Invalid status transition. Allowed: active -> judging, judging -> completed');
    }

    if (existingCompetition.status === 'active' && nextStatus === 'judging' && !payload.judgingStartedAt) {
      payload.judgingStartedAt = Date.now();
    }

    if (existingCompetition.status === 'judging' && nextStatus === 'completed' && !payload.resultsDeclaredAt) {
      payload.resultsDeclaredAt = Date.now();
    }
  }

  if (existingCompetition.status !== 'active') {
    return payload;
  }

  const allowedFieldsForActive = ['mediaSources', 'primarySourceIndex', 'requiredHashtag', 'endDate', 'allowedSubmissionTypes', 'prizes', 'registrationDeadline', 'bannerImage'];
  if (userIsAdmin) {
    allowedFieldsForActive.push('status', 'judgingStartedAt');
  }

  const payloadKeys = Object.keys(payload || {});
  const disallowedKeys = payloadKeys.filter(function(key) {
    return !allowedFieldsForActive.includes(key);
  });

  if (disallowedKeys.length > 0) {
    throw invalidUpdateError('Active competitions only allow updates to mediaSources, primarySourceIndex, requiredHashtag, endDate, allowedSubmissionTypes, prizes, registrationDeadline, and bannerImage');
  }

  const restrictedPayload = {};

  if (Object.prototype.hasOwnProperty.call(payload, 'requiredHashtag')) {
    restrictedPayload.requiredHashtag = payload.requiredHashtag;
  }

  if (Object.prototype.hasOwnProperty.call(payload, 'endDate')) {
    restrictedPayload.endDate = payload.endDate;
  }

  const existingMediaSources = Array.isArray(existingCompetition.mediaSources) ? existingCompetition.mediaSources : [];

  if (Object.prototype.hasOwnProperty.call(payload, 'mediaSources')) {
    if (!Array.isArray(payload.mediaSources)) {
      throw invalidUpdateError('mediaSources must be an array');
    }

    const existingSignatures = new Set(existingMediaSources.map(mediaSourceSignature));
    const incomingSignatures = new Set(payload.mediaSources.map(mediaSourceSignature));

    const hasRemovedExistingSource = Array.from(existingSignatures).some(function(signature) {
      return !incomingSignatures.has(signature);
    });

    if (hasRemovedExistingSource) {
      throw invalidUpdateError('Cannot remove existing media sources once competition is active');
    }

    restrictedPayload.mediaSources = payload.mediaSources;
  }

  if (Object.prototype.hasOwnProperty.call(payload, 'primarySourceIndex')) {
    restrictedPayload.primarySourceIndex = payload.primarySourceIndex;
  }

  if (Object.prototype.hasOwnProperty.call(payload, 'allowedSubmissionTypes')) {
    restrictedPayload.allowedSubmissionTypes = normalizeSubmissionTypes(payload.allowedSubmissionTypes);
  }

  if (Object.prototype.hasOwnProperty.call(payload, 'prizes')) {
    restrictedPayload.prizes = normalizePrizes(payload.prizes);
  }

  if (Object.prototype.hasOwnProperty.call(payload, 'registrationDeadline')) {
    restrictedPayload.registrationDeadline = payload.registrationDeadline;
  }

  if (Object.prototype.hasOwnProperty.call(payload, 'bannerImage')) {
    restrictedPayload.bannerImage = payload.bannerImage;
  }

  if (userIsAdmin && Object.prototype.hasOwnProperty.call(payload, 'status')) {
    restrictedPayload.status = payload.status;
  }

  if (userIsAdmin && Object.prototype.hasOwnProperty.call(payload, 'judgingStartedAt')) {
    restrictedPayload.judgingStartedAt = payload.judgingStartedAt;
  }

  if (Object.keys(restrictedPayload).length === 0) {
    throw invalidUpdateError('No allowed fields provided for active competition update');
  }

  return restrictedPayload;
}

function mediaSourceSignature(source) {
  if (!source || typeof source !== 'object') {
    return 'invalid';
  }

  return [
    source.platform || '',
    source.url || '',
    source.type || ''
  ].join('|');
}

function hasAtLeastOneValidMediaSource(mediaSources) {
  if (!Array.isArray(mediaSources) || mediaSources.length < 1) {
    return false;
  }

  return mediaSources.some(function(source) {
    return source &&
      typeof source === 'object' &&
      typeof source.platform === 'string' &&
      source.platform.trim().length > 0 &&
      typeof source.url === 'string' &&
      source.url.trim().length > 0;
  });
}

function invalidUpdateError(message) {
  const error = new Error(message);
  error.code = 'INVALID_UPDATE';
  return error;
}

async function canUserEditCompetition(user, competition) {
  if (!user || !user.id || !competition) {
    return false;
  }

  if (competition.createdBy === user.id) {
    return true;
  }

  const now = Date.now();
  const isAdmin = await isUserAdmin(user, now);

  return isAdmin;
}

async function canUserViewCompetition(user, competition) {
  if (!competition) {
    return false;
  }
  const now = Date.now();

  if (user && user.id) {
    if (competition.createdBy === user.id) {
      return true;
    }

    const isAdmin = await isUserAdmin(user, now);
    if (isAdmin) {
      return true;
    }
  }

  if (competition.status === 'draft') {
    return false;
  }

  if (competition.publishStartDate && competition.publishStartDate > now) {
    return false;
  }

  if (competition.publishEndDate && competition.publishEndDate < now) {
    return false;
  }

  return true;
}

async function isUserAdmin(user, nowTimestamp) {
  if (!user || !user.id) {
    return false;
  }

  const now = nowTimestamp || Date.now();
  const userRoles = await UserRole.find({
    user: user.id,
    isActive: true
  }).populate('role');

  return userRoles.some(function(userRole) {
    if (!userRole.role || userRole.role.name !== 'admin') {
      return false;
    }

    if (!userRole.expiresAt) {
      return true;
    }

    return userRole.expiresAt > now;
  });
}

async function attachCompetitionEngagementMetrics(competitions) {
  if (!Array.isArray(competitions) || competitions.length === 0) {
    return [];
  }

  const oneDayAgo = Date.now() - (24 * 60 * 60 * 1000);

  const enriched = await Promise.all(competitions.map(async function(competition) {
    const [totalSubmissions, validSubmissions, participantCount, submissionsLast24Hours] = await Promise.all([
      Submission.count({ competitionId: competition.id }),
      Submission.count({ competitionId: competition.id, status: 'valid' }),
      Participant.count({ competitionId: competition.id }),
      Submission.count({ competitionId: competition.id, submittedAt: { '>=': oneDayAgo } })
    ]);

    return {
      ...competition,
      totalSubmissions,
      validSubmissions,
      participantCount,
      submissionsLast24Hours
    };
  }));

  return enriched;
}

function normalizeSubmissionTypes(types) {
  if (!Array.isArray(types)) {
    return [];
  }

  const supported = ['short', 'full', 'audio'];
  return Array.from(new Set(types.filter(function(type) {
    return supported.includes(type);
  })));
}

function normalizePrizes(prizes) {
  if (!Array.isArray(prizes)) {
    return [];
  }

  return prizes
    .map(function(prize) {
      if (!prize || typeof prize !== 'object') {
        return null;
      }

      const title = String(prize.title || prize.name || '').trim();
      if (!title) {
        return null;
      }

      const cost = Number(prize.cost != null ? prize.cost : (prize.amount != null ? prize.amount : 0));
      if (!Number.isFinite(cost) || cost < 0) {
        return null;
      }

      return {
        title,
        cost,
        description: String(prize.description || '').trim(),
        tier: prize.tier === 'consolation' ? 'consolation' : 'winner'
      };
    })
    .filter(Boolean);
}

function normalizePositiveInteger(value, fallbackValue) {
  const parsedValue = Number.parseInt(value, 10);

  if (!Number.isFinite(parsedValue) || parsedValue < 0) {
    return fallbackValue;
  }

  return parsedValue;
}
