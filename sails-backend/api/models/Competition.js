/**
 * Competition.js
 *
 * @description :: Model for storing competition data
 * @docs        :: https://sailsjs.com/docs/concepts/models-and-orm/models
 */

module.exports = {

  attributes: {

    // Competition name
    name: {
      type: 'string',
      required: true,
      maxLength: 200
    },

    // Competition description
    description: {
      type: 'string',
      required: true,
      columnType: 'text'
    },

    // Start date (timestamp)
    startDate: {
      type: 'number',
      required: true
    },

    // End date (timestamp)
    endDate: {
      type: 'number',
      required: true
    },

    // Optional publish window start (timestamp)
    publishStartDate: {
      type: 'number',
      allowNull: true
    },

    // Optional publish window end (timestamp)
    publishEndDate: {
      type: 'number',
      allowNull: true
    },

    // Competition status
    status: {
      type: 'string',
      isIn: ['draft', 'active', 'judging', 'completed', 'cancelled'],
      defaultsTo: 'draft'
    },

    // When judging phase starts
    judgingStartedAt: {
      type: 'number',
      allowNull: true
    },

    // When results were declared
    resultsDeclaredAt: {
      type: 'number',
      allowNull: true
    },

    // Competition rules
    rules: {
      type: 'json',
      columnType: 'array',
      defaultsTo: []
    },

    // Prize information
    prizes: {
      type: 'json',
      columnType: 'array',
      defaultsTo: []
    },

    // Maximum participants (null = unlimited)
    maxParticipants: {
      type: 'number',
      allowNull: true
    },

    // Registration deadline (timestamp)
    registrationDeadline: {
      type: 'number',
      allowNull: true
    },

    // Competition category
    category: {
      type: 'string',
      isIn: ['video', 'channel', 'engagement', 'custom'],
      defaultsTo: 'video'
    },

    // Banner/thumbnail URL
    bannerImage: {
      type: 'string',
      allowNull: true
    },

    // Created by (admin user ID)
    createdBy: {
      type: 'string',
      required: true
    },

    // Media sources across supported platforms
    mediaSources: {
      type: 'json',
      columnType: 'array',
      required: true,
      custom: function(value) {
        if (!Array.isArray(value) || value.length < 1) {
          return false;
        }

        const supportedPlatforms = ['youtube', 'instagram', 'tiktok', 'twitter'];

        return value.every(function(source) {
          return source &&
            typeof source === 'object' &&
            typeof source.platform === 'string' &&
            supportedPlatforms.includes(source.platform) &&
            typeof source.url === 'string' &&
            source.url.trim().length > 0;
        });
      }
    },

    // Explicit submission types accepted for this competition.
    allowedSubmissionTypes: {
      type: 'json',
      columnType: 'array',
      defaultsTo: ['full'],
      custom: function(value) {
        if (!Array.isArray(value) || value.length < 1) {
          return false;
        }

        return value.every(function(type) {
          return type === 'short' || type === 'full' || type === 'audio';
        });
      }
    },

    // Which media source should be displayed first in UI
    primarySourceIndex: {
      type: 'number',
      defaultsTo: 0
    },

    // Legacy YouTube video link (kept for backward compatibility)
    youtubeLink: {
      type: 'string',
      allowNull: true,
      custom: function(value) {
        if (value === null || value === undefined || value === '') {
          return true;
        }

        // Validate YouTube URL format
        const youtubeRegex = /^(https?:\/\/)?(www\.)?(youtube\.com\/watch\?v=|youtu\.be\/)[a-zA-Z0-9_-]{11}.*$/;
        return youtubeRegex.test(value);
      }
    },

    // Legacy extracted YouTube video ID
    youtubeVideoId: {
      type: 'string',
      allowNull: true,
      maxLength: 20
    },

    // Required hashtag for submissions
    requiredHashtag: {
      type: 'string',
      required: true,
      maxLength: 100
    },

    // Number of videos to shortlist
    shortlistSize: {
      type: 'number',
      defaultsTo: 20,
      min: 1
    },

    // Platform for competition
    platform: {
      type: 'string',
      isIn: ['youtube', 'instagram', 'tiktok', 'twitter'],
      defaultsTo: 'youtube'
    },

    // Controls submission visibility behavior during active phase
    visibilityMode: {
      type: 'string',
      isIn: ['limited', 'hidden', 'public'],
      defaultsTo: 'limited'
    }

  },

  // Custom validation messages
  customToJSON: function() {
    return this;
  },

  // Lifecycle callbacks
  beforeCreate: async function(values, proceed) {
    try {
      ensureMediaSources(values);
      normalizeAllowedSubmissionTypes(values);
      normalizePrizes(values);
    } catch (err) {
      return proceed(err);
    }

    return proceed();
  },

  beforeUpdate: async function(values, proceed) {
    try {
      if (values.mediaSources || values.youtubeLink) {
        ensureMediaSources(values);
      }

      if (Object.prototype.hasOwnProperty.call(values, 'allowedSubmissionTypes')) {
        normalizeAllowedSubmissionTypes(values);
      }

      if (Object.prototype.hasOwnProperty.call(values, 'prizes')) {
        normalizePrizes(values);
      }
    } catch (err) {
      return proceed(err);
    }

    return proceed();
  }

};

/**
 * Extract YouTube video ID from various YouTube URL formats
 * Supports:
 * - https://www.youtube.com/watch?v=VIDEO_ID
 * - https://youtu.be/VIDEO_ID
 * - https://www.youtube.com/watch?v=VIDEO_ID&other=params
 */
function extractYoutubeVideoId(url) {
  if (!url) return null;

  try {
    // Pattern 1: youtube.com/watch?v=VIDEO_ID
    let match = url.match(/[?&]v=([a-zA-Z0-9_-]{11})/);
    if (match) return match[1];

    // Pattern 2: youtu.be/VIDEO_ID
    match = url.match(/youtu\.be\/([a-zA-Z0-9_-]{11})/);
    if (match) return match[1];

    // Pattern 3: youtube.com/embed/VIDEO_ID
    match = url.match(/youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/);
    if (match) return match[1];

    return null;
  } catch (err) {
    return null;
  }
}

/**
 * Normalize and validate mediaSources and keep legacy YouTube fields in sync.
 */
function ensureMediaSources(values) {
  const supportedPlatforms = ['youtube', 'instagram', 'tiktok', 'twitter'];

  // Prefer mediaSources going forward. Legacy youtubeLink can still seed mediaSources.
  if (!Array.isArray(values.mediaSources) || values.mediaSources.length === 0) {
    if (values.youtubeLink) {
      const extractedId = extractYoutubeVideoId(values.youtubeLink);
      values.mediaSources = [
        {
          platform: 'youtube',
          url: values.youtubeLink,
          videoId: extractedId,
          type: 'full'
        }
      ];

      if (extractedId) {
        values.youtubeVideoId = extractedId;
      }
    } else {
      throw new Error('mediaSources is required and must contain at least one item');
    }
  }

  values.mediaSources = values.mediaSources.map(function(source, index) {
    if (!source || typeof source !== 'object') {
      throw new Error('Each media source must be a valid object');
    }

    if (!source.platform || !supportedPlatforms.includes(source.platform)) {
      throw new Error('Each media source must have a supported platform');
    }

    if (!source.url || typeof source.url !== 'string' || source.url.trim().length === 0) {
      throw new Error('Each media source must include a valid url');
    }

    const normalizedType = source.type || 'full';
    if (!(normalizedType === 'short' || normalizedType === 'full' || normalizedType === 'audio')) {
      throw new Error('Each media source type must be one of: short, full, audio');
    }

    let videoId = source.videoId || null;
    if (source.platform === 'youtube') {
      videoId = extractYoutubeVideoId(source.url);
      if (!videoId) {
        throw new Error('Invalid YouTube URL in mediaSources at index ' + index);
      }

      // Keep legacy fields optionally updated for compatibility.
      if (!values.youtubeLink) {
        values.youtubeLink = source.url;
      }
      if (!values.youtubeVideoId) {
        values.youtubeVideoId = videoId;
      }
    } else {
      videoId = null;
    }

    return {
      platform: source.platform,
      url: source.url,
      videoId: videoId,
      type: normalizedType
    };
  });

  if (typeof values.primarySourceIndex !== 'number' || values.primarySourceIndex < 0) {
    values.primarySourceIndex = 0;
  }

  if (values.primarySourceIndex >= values.mediaSources.length) {
    values.primarySourceIndex = 0;
  }
}

function normalizeAllowedSubmissionTypes(values) {
  const supportedTypes = ['short', 'full', 'audio'];

  let incoming = [];

  if (Array.isArray(values.allowedSubmissionTypes) && values.allowedSubmissionTypes.length > 0) {
    incoming = values.allowedSubmissionTypes;
  } else if (Array.isArray(values.mediaSources) && values.mediaSources.length > 0) {
    incoming = values.mediaSources.map(function(source) {
      return source && source.type ? source.type : null;
    });
  }

  const normalizedTypes = Array.from(
    new Set(
      incoming.filter(function(type) {
        return supportedTypes.includes(type);
      })
    )
  );

  if (normalizedTypes.length === 0) {
    throw new Error('allowedSubmissionTypes must include at least one of: short, full, audio');
  }

  values.allowedSubmissionTypes = normalizedTypes;
}

function normalizePrizes(values) {
  if (!Array.isArray(values.prizes)) {
    throw new Error('prizes must be an array');
  }

  values.prizes = values.prizes
    .map(function(prize) {
      if (typeof prize === 'string') {
        return {
          title: prize.trim(),
          cost: 0,
          description: '',
          tier: 'winner'
        };
      }

      if (!prize || typeof prize !== 'object') {
        return null;
      }

      const title = String(prize.title || prize.name || '').trim();
      const cost = Number(prize.cost != null ? prize.cost : (prize.amount != null ? prize.amount : 0));
      const description = String(prize.description || '').trim();
      const tier = prize.tier === 'consolation' ? 'consolation' : 'winner';

      if (!title) {
        return null;
      }

      if (!Number.isFinite(cost) || cost < 0) {
        throw new Error('Prize cost must be a non-negative number');
      }

      return {
        title,
        cost,
        description,
        tier
      };
    })
    .filter(Boolean);
}
