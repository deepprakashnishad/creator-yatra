/**
 * SubmissionValidationService
 * 
 * Service for validating video submissions against competition requirements
 */

module.exports = {

  /**
   * Validate a video submission
   * @param {String} videoUrl - YouTube video URL
   * @param {String} requiredHashtag - Required hashtag for competition
   * @param {Object} options - Additional validation options
   * @returns {Object} Validation result with status and errors
   */
  validateSubmission: async function(videoUrl, requiredHashtag, options = {}) {
    const errors = [];
    let videoDetails = null;

    try {
      // Step 1: Validate URL format
      if (!videoUrl || typeof videoUrl !== 'string') {
        errors.push('Video URL is required');
        return {
          status: 'invalid',
          errors,
          videoDetails: null
        };
      }

      const isValidUrl = YouTubeService.isValidYoutubeUrl(videoUrl);
      if (!isValidUrl) {
        errors.push({
          code: 'INVALID_URL',
          message: 'Invalid YouTube link',
          details: 'Please use a valid YouTube video link (e.g., youtube.com/watch?v=... or youtu.be/...)'
        });
        return {
          status: 'invalid',
          errors,
          videoDetails: null
        };
      }

      // Step 2: Extract video ID
      const videoId = YouTubeService.extractVideoId(videoUrl);
      if (!videoId) {
        errors.push({
          code: 'INVALID_URL',
          message: 'Invalid YouTube link',
          details: 'Could not find video ID in the URL. Make sure you copied the full link.'
        });
        return {
          status: 'invalid',
          errors,
          videoDetails: null
        };
      }

      // Step 3: Fetch video details from YouTube
      videoDetails = await YouTubeService.getVideoDetails(videoId);

      if (!videoDetails.success) {
        errors.push({
          code: 'VIDEO_NOT_FOUND',
          message: 'Video not found',
          details: videoDetails.error || 'This video does not exist or has been deleted. Please check the link and try again.'
        });
        return {
          status: 'invalid',
          errors,
          videoDetails: null
        };
      }

      // Step 4: Check if video exists and is public
      if (videoDetails.privacyStatus !== 'public') {
        errors.push({
          code: 'VIDEO_NOT_PUBLIC',
          message: 'Video is private',
          details: `Your video is currently ${videoDetails.privacyStatus}. Please change it to "Public" in YouTube settings and resubmit.`
        });
      }

      // Step 5: Check if video is embeddable (optional check)
      if (options.requireEmbeddable && !videoDetails.embeddable) {
        errors.push({
          code: 'NOT_EMBEDDABLE',
          message: 'Video cannot be embedded',
          details: 'Please enable "Allow embedding" in your YouTube video settings.'
        });
      }

      // Step 6: Validate required hashtag in description
      if (requiredHashtag) {
        const hashtag = requiredHashtag.trim();
        const description = videoDetails.description || '';
        const title = videoDetails.title || '';

        // Check in both title and description
        const hashtagPattern = new RegExp(hashtag.replace(/^#/, '#?'), 'i');
        const foundInDescription = hashtagPattern.test(description);
        const foundInTitle = hashtagPattern.test(title);

        if (!foundInDescription && !foundInTitle) {
          errors.push({
            code: 'MISSING_HASHTAG',
            message: 'Missing required hashtag',
            details: `Please add ${hashtag} to your video title or description and resubmit.`
          });
        }
      }

      // Step 7: Additional validation checks
      
      // Check if video is too short (optional)
      if (options.minDuration) {
        const duration = this._parseDuration(videoDetails.duration);
        if (duration < options.minDuration) {
          errors.push({
            code: 'VIDEO_TOO_SHORT',
            message: 'Video is too short',
            details: `Your video must be at least ${options.minDuration} seconds long.`
          });
        }
      }

      // Check if video is too long (optional)
      if (options.maxDuration) {
        const duration = this._parseDuration(videoDetails.duration);
        if (duration > options.maxDuration) {
          errors.push({
            code: 'VIDEO_TOO_LONG',
            message: 'Video is too long',
            details: `Your video must not exceed ${options.maxDuration} seconds.`
          });
        }
      }

      // Check if video is made for kids (might restrict features)
      if (options.disallowMadeForKids && videoDetails.madeForKids) {
        errors.push({
          code: 'MADE_FOR_KIDS',
          message: 'Videos made for kids not allowed',
          details: 'Please change your video audience setting to "Not made for kids" in YouTube Studio.'
        });
      }

      // Return validation result
      const status = errors.length === 0 ? 'valid' : 'invalid';

      return {
        status,
        errors,
        videoDetails: {
          videoId: videoDetails.videoId,
          title: videoDetails.title,
          description: videoDetails.description,
          channelId: videoDetails.channelId,
          channelTitle: videoDetails.channelTitle,
          viewCount: videoDetails.viewCount,
          likeCount: videoDetails.likeCount,
          commentCount: videoDetails.commentCount,
          privacyStatus: videoDetails.privacyStatus,
          embeddable: videoDetails.embeddable,
          duration: videoDetails.duration,
          publishedAt: videoDetails.publishedAt,
          thumbnails: videoDetails.thumbnails
        }
      };

    } catch (error) {
      sails.log.error('Error validating submission:', error);
      errors.push({
        code: 'VALIDATION_ERROR',
        message: 'Unable to validate video',
        details: 'An unexpected error occurred. Please try again in a few moments.'
      });
      
      return {
        status: 'invalid',
        errors,
        videoDetails: null
      };
    }
  },

  /**
   * Validate and create submission
   * @param {Object} data - Submission data
   * @returns {Object} Created submission with validation results
   */
  validateAndCreateSubmission: async function(data) {
    const {
      competitionId,
      userId,
      participantId,
      videoUrl,
      submissionType,
      isOwnerClaimed,
      parsedVideo
    } = data;

    try {
      // Get competition details for validation checks.
      const competition = await Competition.findOne({ id: competitionId });
      if (!competition) {
        throw new Error('Competition not found');
      }

      const normalizedVideo = parsedVideo || {};
      if (!normalizedVideo.videoId || !normalizedVideo.channelId) {
        throw new Error('Unable to extract required video/channel information from URL');
      }

      const allowedSubmissionTypes = getAllowedSubmissionTypes(competition);
      if (!submissionType || !allowedSubmissionTypes.includes(submissionType)) {
        throw new Error(`submissionType '${submissionType || ''}' is not allowed for this competition`);
      }

      // Validate the submission
      const validation = await this.validateSubmission(
        videoUrl,
        competition.requiredHashtag,
        {
          requireEmbeddable: true,
          minDuration: competition.minDuration || null,
          maxDuration: competition.maxDuration || null
        }
      );

      const fraudFlags = await FraudDetectionService.analyzeSubmission({
        competitionId,
        userId,
        videoId: normalizedVideo.videoId,
        channelId: normalizedVideo.channelId,
        videoTitle: normalizedVideo.title,
        videoDescription: normalizedVideo.description,
        videoPublishedAt: normalizedVideo.publishedAt,
        isOwnerClaimed: Boolean(isOwnerClaimed)
      }, userId);

      const hasFraudFlags = Array.isArray(fraudFlags) && fraudFlags.length > 0;

      // Fetch channel subscriber count if video details are available
      let subscriberCount = 0;
      if (validation.videoDetails && validation.videoDetails.channelId) {
        try {
          const channelDetails = await YouTubeService.getChannelDetails(validation.videoDetails.channelId);
          if (channelDetails.success) {
            subscriberCount = channelDetails.subscriberCount || 0;
          }
        } catch (error) {
          sails.log.warn('Failed to fetch channel details:', error.message);
        }
      }

      // Prepare stats with all required fields
      const stats = validation.videoDetails ? {
        views: validation.videoDetails.viewCount || 0,
        likes: validation.videoDetails.likeCount || 0,
        comments: validation.videoDetails.commentCount || 0,
        subscriberCount: subscriberCount,
        publishedAt: validation.videoDetails.publishedAt ? 
          new Date(validation.videoDetails.publishedAt).getTime() : Date.now()
      } : {};

      // Generate sequential submission number before create.
      // This avoids dependency on lifecycle hook ordering for required fields.
      let submissionCount = 0;
      if (participantId) {
        submissionCount = await Submission.count({ participantId });
      } else {
        submissionCount = await Submission.count({ competitionId, userId });
      }
      const submissionNumber = (parseInt(submissionCount, 10) || 0) + 1;

      // Create submission record
      const submission = await Submission.create({
        competitionId,
        userId,
        participantId,
        submissionNumber,
        videoUrl,
        videoId: normalizedVideo.videoId,
        channelId: normalizedVideo.channelId,
        channelTitle: normalizedVideo.channelTitle || null,
        isOwnerClaimed: Boolean(isOwnerClaimed),
        fraudFlags,
        isSuspicious: hasFraudFlags,
        submissionType,
        platform: normalizedVideo.platform || 'youtube',
        status: validation.status,
        validationErrors: validation.errors,
        stats: stats
      }).fetch();

      // Soft ownership mapping: set primaryChannelId on first valid submission only.
      if (validation.status === 'valid') {
        const user = await User.findOne({ id: userId }).select(['id', 'primaryChannelId']);
        if (user && !user.primaryChannelId) {
          await User.updateOne({ id: userId }).set({
            primaryChannelId: normalizedVideo.channelId
          });
        }
      }

      // If submission is valid, calculate score
      if (validation.status === 'valid' && validation.videoDetails) {
        try {
          await SubmissionScoringService.calculateScore(submission);
          sails.log.info(`Score calculated for submission ${submission.id}`);
        } catch (error) {
          sails.log.error('Failed to calculate score for submission:', error.message);
        }
      }

      return {
        success: true,
        submission,
        validation
      };

    } catch (error) {
      sails.log.error('Error creating submission:', error);
      throw error;
    }
  },

  /**
   * Re-validate existing submission
   * @param {String} submissionId - Submission ID
   * @returns {Object} Updated submission with new validation results
   */
  revalidateSubmission: async function(submissionId) {
    try {
      const submission = await Submission.findOne({ id: submissionId })
        .populate('competitionId');

      if (!submission) {
        throw new Error('Submission not found');
      }

      const competition = submission.competitionId;
      if (!competition) {
        throw new Error('Competition not found');
      }

      // Re-validate
      const validation = await this.validateSubmission(
        submission.videoUrl,
        competition.requiredHashtag,
        {
          requireEmbeddable: true
        }
      );

      // Update submission with new validation results
      const updated = await Submission.updateOne({ id: submissionId }).set({
        status: validation.status,
        validationErrors: validation.errors,
        stats: validation.videoDetails ? {
          views: validation.videoDetails.viewCount,
          likes: validation.videoDetails.likeCount,
          comments: validation.videoDetails.commentCount
        } : submission.stats
      });

      return {
        success: true,
        submission: updated,
        validation
      };

    } catch (error) {
      sails.log.error('Error revalidating submission:', error);
      throw error;
    }
  },

  /**
   * Update submission stats from YouTube
   * @param {String} submissionId - Submission ID
   * @returns {Object} Updated submission
   */
  updateSubmissionStats: async function(submissionId) {
    try {
      const submission = await Submission.findOne({ id: submissionId });
      if (!submission) {
        throw new Error('Submission not found');
      }

      const videoId = YouTubeService.extractVideoId(submission.videoUrl);
      if (!videoId) {
        throw new Error('Invalid video URL');
      }

      const videoDetails = await YouTubeService.getVideoDetails(videoId);
      if (!videoDetails.success) {
        throw new Error('Failed to fetch video details');
      }

      // Fetch channel subscriber count
      let subscriberCount = submission.stats?.subscriberCount || 0;
      if (videoDetails.channelId) {
        try {
          const channelDetails = await YouTubeService.getChannelDetails(videoDetails.channelId);
          if (channelDetails.success) {
            subscriberCount = channelDetails.subscriberCount || 0;
          }
        } catch (error) {
          sails.log.warn('Failed to fetch channel details:', error.message);
        }
      }

      // Update stats with all fields
      const updatedStats = {
        views: videoDetails.viewCount || 0,
        likes: videoDetails.likeCount || 0,
        comments: videoDetails.commentCount || 0,
        subscriberCount: subscriberCount,
        publishedAt: submission.stats?.publishedAt || 
          (videoDetails.publishedAt ? new Date(videoDetails.publishedAt).getTime() : Date.now())
      };

      const updated = await Submission.updateOne({ id: submissionId }).set({
        stats: updatedStats
      });

      // Recalculate score if submission is valid
      if (updated.status === 'valid') {
        try {
          await SubmissionScoringService.calculateScore(updated);
          sails.log.info(`Score recalculated for submission ${submissionId}`);
        } catch (error) {
          sails.log.error('Failed to recalculate score:', error.message);
        }
      }

      return {
        success: true,
        submission: updated
      };

    } catch (error) {
      sails.log.error('Error updating submission stats:', error);
      throw error;
    }
  },

  /**
   * Parse ISO 8601 duration to seconds
   * @param {String} duration - YouTube duration format (PT1H2M10S)
   * @returns {Number} Duration in seconds
   * @private
   */
  _parseDuration: function(duration) {
    if (!duration) return 0;

    const match = duration.match(/PT(\d+H)?(\d+M)?(\d+S)?/);
    if (!match) return 0;

    const hours = (match[1] ? parseInt(match[1]) : 0);
    const minutes = (match[2] ? parseInt(match[2]) : 0);
    const seconds = (match[3] ? parseInt(match[3]) : 0);

    return hours * 3600 + minutes * 60 + seconds;
  }

};

function getAllowedSubmissionTypes(competition) {
  const fallbackTypes = ['full'];

  if (!competition) {
    return fallbackTypes;
  }

  if (Array.isArray(competition.allowedSubmissionTypes) && competition.allowedSubmissionTypes.length > 0) {
    const explicitTypes = competition.allowedSubmissionTypes.filter(function(type) {
      return type === 'short' || type === 'full' || type === 'audio';
    });

    if (explicitTypes.length > 0) {
      return Array.from(new Set(explicitTypes));
    }
  }

  if (!Array.isArray(competition.mediaSources) || competition.mediaSources.length === 0) {
    return fallbackTypes;
  }

  const types = competition.mediaSources
    .map(function(source) {
      return source && source.type ? source.type : null;
    })
    .filter(function(type) {
      return type === 'short' || type === 'full' || type === 'audio';
    });

  if (types.length === 0) {
    return fallbackTypes;
  }

  return Array.from(new Set(types));
}
