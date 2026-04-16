/**
 * fraudDetectionService
 *
 * Lightweight suspicious-behavior analysis for submissions.
 * Flags suspicious patterns but does not block submission creation.
 */

module.exports = {

  /**
   * Analyze a submission draft and return fraud flags.
   * @param {Object} submission - submission-like object with competitionId, userId, videoId, channelId
   * @param {String} userId - current submitting user id
   * @returns {Array<string>} list of fraud flags
   */
  analyzeSubmission: async function(submission, userId) {
    const flags = [];

    if (!submission || !submission.competitionId || !submission.videoId || !submission.channelId || !userId) {
      return flags;
    }

    const competition = await Competition.findOne({ id: submission.competitionId });

    // 1) Duplicate video in same competition.
    const duplicateSubmission = await Submission.findOne({
      competitionId: submission.competitionId,
      videoId: submission.videoId
    }).select(['id']);

    if (duplicateSubmission) {
      flags.push('DUPLICATE_VIDEO');
    }

    // Also treat competition media sources as duplicate source material.
    if (competition && isVideoInCompetitionMediaSources(competition, submission.videoId)) {
      flags.push('DUPLICATE_VIDEO');
    }

    // 2) Same user has used multiple channels.
    const userChannels = await Submission.find({
      userId
    }).select(['channelId']);

    const distinctUserChannels = new Set(
      userChannels
        .map(function(item) {
          return item && item.channelId ? item.channelId : null;
        })
        .filter(Boolean)
    );

    if (distinctUserChannels.size > 0 && !distinctUserChannels.has(submission.channelId)) {
      flags.push('MULTIPLE_CHANNELS');
    }

    // 3) Same channel used by different users.
    const sharedChannelSubmission = await Submission.findOne({
      channelId: submission.channelId,
      userId: { '!=': userId }
    }).select(['id']);

    if (sharedChannelSubmission) {
      flags.push('SHARED_CHANNEL');
    }

    // 4) Required hashtag missing from metadata.
    if (competition && competition.requiredHashtag) {
      const requiredHashtag = String(competition.requiredHashtag || '').trim().toLowerCase();
      const title = String(submission.videoTitle || '').toLowerCase();
      const description = String(submission.videoDescription || '').toLowerCase();

      if (requiredHashtag) {
        const hashtagToken = requiredHashtag.startsWith('#')
          ? requiredHashtag
          : `#${requiredHashtag}`;

        if (!title.includes(hashtagToken) && !description.includes(hashtagToken)) {
          flags.push('MISSING_HASHTAG');
        }
      }
    }

    // 5) Video published before competition start date.
    if (competition && competition.startDate && submission.videoPublishedAt) {
      const publishedAtMs = toMillis(submission.videoPublishedAt);
      if (publishedAtMs && publishedAtMs < competition.startDate) {
        flags.push('OLD_VIDEO');
      }
    }

    // 6) Soft ownership mismatch against user's primary channel.
    const user = await User.findOne({ id: userId }).select(['id', 'primaryChannelId']);
    if (user && user.primaryChannelId && user.primaryChannelId !== submission.channelId) {
      flags.push('CHANNEL_MISMATCH');
    }

    // 7) Optional owner claim signal.
    if (submission.isOwnerClaimed === false) {
      flags.push('OWNER_NOT_CONFIRMED');
    }

    return Array.from(new Set(flags));
  }

};

function toMillis(value) {
  if (!value) {
    return null;
  }

  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }

  const parsed = Date.parse(value);
  if (!Number.isFinite(parsed)) {
    return null;
  }

  return parsed;
}

function isVideoInCompetitionMediaSources(competition, incomingVideoId) {
  const mediaSources = Array.isArray(competition.mediaSources)
    ? competition.mediaSources
    : [];

  for (let index = 0; index < mediaSources.length; index += 1) {
    const source = mediaSources[index];
    const sourceUrl = source && source.url ? source.url : '';
    const sourceVideoId = YouTubeService.extractVideoId(sourceUrl);
    if (sourceVideoId && sourceVideoId === incomingVideoId) {
      return true;
    }
  }

  const legacyVideoId = YouTubeService.extractVideoId(competition.youtubeLink || '');
  return Boolean(legacyVideoId && legacyVideoId === incomingVideoId);
}
