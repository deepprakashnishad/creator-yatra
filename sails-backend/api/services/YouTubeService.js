/**
 * YouTubeService
 * 
 * Service for YouTube Data API integration
 * Handles video data, channel info, and analytics
 */

const axios = require('axios');

module.exports = {

  /**
   * Extract YouTube video ID from various URL formats
   * @param {String} url - YouTube URL
   * @returns {String|null} Video ID or null
   */
  extractVideoId: function(url) {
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

      // Pattern 4: youtube.com/shorts/VIDEO_ID
      match = url.match(/youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})/);
      if (match) return match[1];

      // Pattern 5: youtube.com/v/VIDEO_ID
      match = url.match(/youtube\.com\/v\/([a-zA-Z0-9_-]{11})/);
      if (match) return match[1];

      return null;
    } catch (err) {
      return null;
    }
  },

  /**
   * Validate YouTube URL format
   * @param {String} url - URL to validate
   * @returns {Boolean} True if valid YouTube URL
   */
  isValidYoutubeUrl: function(url) {
    if (!url) return false;
    const youtubeRegex = /^(https?:\/\/)?(www\.)?(youtube\.com\/(watch\?v=|embed\/|shorts\/|v\/)|youtu\.be\/)[a-zA-Z0-9_-]{11}/;
    return youtubeRegex.test(url);
  },

  /**
   * Fetch video details from YouTube API
   * @param {String} videoId - YouTube video ID
   * @returns {Object} Video details with status
   */
  getVideoDetails: async function(videoId) {
    try {
      const apiKey = process.env.YOUTUBE_API_KEY;

      if (!apiKey) {
        sails.log.warn('YouTube API key not configured');
        return {
          success: false,
          error: 'YouTube API not configured',
          videoId
        };
      }

      const url = 'https://www.googleapis.com/youtube/v3/videos';
      const response = await axios.get(url, {
        params: {
          part: 'snippet,statistics,status,contentDetails',
          id: videoId,
          key: apiKey
        },
        timeout: 10000
      });

      if (!response.data.items || response.data.items.length === 0) {
        return {
          success: false,
          error: 'Video not found',
          videoId
        };
      }

      const video = response.data.items[0];
      const snippet = video.snippet || {};
      const statistics = video.statistics || {};
      const status = video.status || {};

      return {
        success: true,
        videoId: video.id,
        title: snippet.title || '',
        description: snippet.description || '',
        channelId: snippet.channelId || '',
        channelTitle: snippet.channelTitle || '',
        publishedAt: snippet.publishedAt || '',
        thumbnails: snippet.thumbnails || {},
        tags: snippet.tags || [],
        categoryId: snippet.categoryId || '',
        // Statistics
        viewCount: parseInt(statistics.viewCount) || 0,
        likeCount: parseInt(statistics.likeCount) || 0,
        commentCount: parseInt(statistics.commentCount) || 0,
        // Status
        privacyStatus: status.privacyStatus || 'unknown',
        embeddable: status.embeddable || false,
        publicStatsViewable: status.publicStatsViewable || false,
        madeForKids: status.madeForKids || false,
        // Duration
        duration: video.contentDetails?.duration || ''
      };
    } catch (error) {
      sails.log.error('Error fetching YouTube video details:', error.message);
      
      if (error.response) {
        // YouTube API returned an error
        return {
          success: false,
          error: error.response.data?.error?.message || 'YouTube API error',
          statusCode: error.response.status,
          videoId
        };
      }

      return {
        success: false,
        error: 'Failed to fetch video details',
        videoId
      };
    }
  },

  /**
   * Fetch channel details
   * @param {String} channelId - YouTube channel ID
   * @returns {Object} Channel details
   */
  getChannelDetails: async function(channelId) {
    try {
      const apiKey = process.env.YOUTUBE_API_KEY;

      if (!apiKey) {
        sails.log.warn('YouTube API key not configured');
        return {
          success: false,
          error: 'YouTube API not configured'
        };
      }

      const url = 'https://www.googleapis.com/youtube/v3/channels';
      const response = await axios.get(url, {
        params: {
          part: 'snippet,statistics',
          id: channelId,
          key: apiKey
        },
        timeout: 10000
      });

      if (!response.data.items || response.data.items.length === 0) {
        return {
          success: false,
          error: 'Channel not found'
        };
      }

      const channel = response.data.items[0];
      const snippet = channel.snippet || {};
      const statistics = channel.statistics || {};

      return {
        success: true,
        channelId: channel.id,
        title: snippet.title || '',
        description: snippet.description || '',
        customUrl: snippet.customUrl || '',
        publishedAt: snippet.publishedAt || '',
        thumbnails: snippet.thumbnails || {},
        subscriberCount: parseInt(statistics.subscriberCount) || 0,
        viewCount: parseInt(statistics.viewCount) || 0,
        videoCount: parseInt(statistics.videoCount) || 0
      };
    } catch (error) {
      sails.log.error('Error fetching YouTube channel details:', error.message);
      return {
        success: false,
        error: 'Failed to fetch channel details'
      };
    }
  },

  /**
   * Search videos by query
   * @param {String} query - Search query
   * @param {Number} maxResults - Maximum results to return
   * @returns {Array} List of videos
   */
  searchVideos: async function(query, maxResults = 10) {
    try {
      const apiKey = process.env.YOUTUBE_API_KEY;

      if (!apiKey) {
        sails.log.warn('YouTube API key not configured');
        return [];
      }

      const url = 'https://www.googleapis.com/youtube/v3/search';
      const response = await axios.get(url, {
        params: {
          part: 'snippet',
          q: query,
          maxResults: maxResults,
          type: 'video',
          key: apiKey
        },
        timeout: 10000
      });

      if (!response.data.items) {
        return [];
      }

      return response.data.items.map(item => ({
        videoId: item.id.videoId,
        title: item.snippet.title,
        description: item.snippet.description,
        channelId: item.snippet.channelId,
        channelTitle: item.snippet.channelTitle,
        publishedAt: item.snippet.publishedAt,
        thumbnails: item.snippet.thumbnails
      }));
    } catch (error) {
      sails.log.error('Error searching YouTube videos:', error.message);
      return [];
    }
  }

};
