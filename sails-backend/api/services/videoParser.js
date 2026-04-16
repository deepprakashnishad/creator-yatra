/**
 * videoParser
 *
 * Extracts normalized video metadata from supported URL formats.
 */

module.exports = {

  /**
   * Extract YouTube details from URL.
   * Returns null when URL is not parseable as YouTube.
   */
  extractYouTubeDetails: async function(url) {
    if (!url || typeof url !== 'string') {
      return null;
    }

    const trimmedUrl = url.trim();
    const videoId = YouTubeService.extractVideoId(trimmedUrl);

    if (!videoId) {
      return null;
    }

    const details = {
      platform: 'youtube',
      videoId,
      channelId: `unknown-channel-${videoId}`,
      channelTitle: 'Unknown Channel',
      publishedAt: null,
      title: '',
      description: ''
    };

    let videoDetails = null;
    try {
      videoDetails = await YouTubeService.getVideoDetails(videoId);
    } catch (error) {
      sails.log.warn('videoParser: unable to fetch YouTube details, using fallback metadata');
    }

    if (!videoDetails || !videoDetails.success) {
      return details;
    }

    return {
      platform: 'youtube',
      videoId,
      channelId: videoDetails.channelId || details.channelId,
      channelTitle: videoDetails.channelTitle || details.channelTitle,
      publishedAt: videoDetails.publishedAt || null,
      title: videoDetails.title || '',
      description: videoDetails.description || ''
    };
  }

};
