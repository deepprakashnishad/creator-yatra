/**
 * Competition List Page
 * 
 * Displays all available competitions
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import PermissionGuard from '../components/PermissionGuard';
import competitionService from '../services/competitionService';
import './CompetitionListPage.css';

const PAGE_SIZE = 9;

const CompetitionListPage = () => {
  const navigate = useNavigate();
  const { user, isAdmin, logout } = useAuth();
  const [competitions, setCompetitions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState('all'); // all, active, completed
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [paginationError, setPaginationError] = useState(null);
  const observerRef = useRef(null);
  const nextOffsetRef = useRef(0);
  const hasMoreRef = useRef(true);
  const loadingRef = useRef(true);
  const loadingMoreRef = useRef(false);

  useEffect(() => {
    hasMoreRef.current = hasMore;
  }, [hasMore]);

  useEffect(() => {
    loadingRef.current = loading;
  }, [loading]);

  useEffect(() => {
    loadingMoreRef.current = loadingMore;
  }, [loadingMore]);

  const loadCompetitions = useCallback(async (options = {}) => {
    const { reset = false } = options;

    try {
      const nextOffset = reset ? 0 : nextOffsetRef.current;

      if (reset) {
        loadingRef.current = true;
        setLoading(true);
        setError(null);
        setPaginationError(null);
        setHasMore(true);
        hasMoreRef.current = true;
      } else {
        if (loadingMoreRef.current || loadingRef.current || !hasMoreRef.current) {
          return;
        }

        loadingMoreRef.current = true;
        setLoadingMore(true);
        setPaginationError(null);
      }
      
      const filters = {};
      if (filter !== 'all') {
        filters.status = filter;
      }

      filters.limit = PAGE_SIZE;
      filters.offset = nextOffset;
      
      const data = await competitionService.getAll(filters);
      const nextCompetitions = Array.isArray(data.competitions) ? data.competitions : Array.isArray(data) ? data : [];

      setCompetitions((currentCompetitions) => {
        if (reset) {
          return nextCompetitions;
        }

        const seenCompetitionIds = new Set(currentCompetitions.map((competition) => competition.id));
        const uniqueNewCompetitions = nextCompetitions.filter((competition) => !seenCompetitionIds.has(competition.id));
        return [...currentCompetitions, ...uniqueNewCompetitions];
      });

      nextOffsetRef.current = nextOffset + nextCompetitions.length;

      if (typeof data.hasMore === 'boolean') {
        setHasMore(data.hasMore);
        hasMoreRef.current = data.hasMore;
      } else {
        const nextHasMore = nextCompetitions.length === PAGE_SIZE;
        setHasMore(nextHasMore);
        hasMoreRef.current = nextHasMore;
      }
    } catch (err) {
      console.error('Failed to load competitions:', err);
      if (reset) {
        setError('Failed to load competitions. Please try again.');
      } else {
        setPaginationError('Unable to load more competitions right now.');
      }
    } finally {
      if (reset) {
        loadingRef.current = false;
        setLoading(false);
      } else {
        loadingMoreRef.current = false;
        setLoadingMore(false);
      }
    }
  }, [filter]);

  useEffect(() => {
    nextOffsetRef.current = 0;
    hasMoreRef.current = true;
    loadingMoreRef.current = false;
    setCompetitions([]);
    setHasMore(true);
    setPaginationError(null);
    loadCompetitions({ reset: true });
  }, [filter, loadCompetitions]);

  const lastCompetitionElementRef = useCallback((node) => {
    if (loadingRef.current || loadingMoreRef.current) {
      return;
    }

    if (observerRef.current) {
      observerRef.current.disconnect();
    }

    observerRef.current = new IntersectionObserver((entries) => {
      if (entries[0]?.isIntersecting && hasMoreRef.current && !error) {
        loadCompetitions({ reset: false });
      }
    }, {
      rootMargin: '200px'
    });

    if (node) {
      observerRef.current.observe(node);
    }
  }, [error, loadCompetitions]);

  useEffect(() => {
    return () => {
      if (observerRef.current) {
        observerRef.current.disconnect();
      }
    };
  }, []);

  const handleCompetitionClick = (competitionId) => {
    navigate(`/competitions/${competitionId}`);
  };

  const handleCreateCompetition = () => {
    navigate('/competitions/new');
  };

  const handleEditCompetition = (event, competitionId) => {
    event.stopPropagation();
    navigate(`/competitions/${competitionId}/edit`);
  };

  const handleViewSubmissions = (event, competitionId) => {
    event.stopPropagation();
    navigate(`/competitions/${competitionId}/submissions`);
  };

  const handleParticipateNow = (event, competitionId) => {
    event.stopPropagation();
    navigate(`/competitions/${competitionId}?openSubmit=1`);
  };

  const handleViewMediaSources = (event, competitionId) => {
    event.stopPropagation();
    navigate(`/reels/${competitionId}`);
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const getStatusBadgeClass = (status) => {
    const statusMap = {
      draft: 'status-draft',
      active: 'status-active',
      judging: 'status-judging',
      completed: 'status-completed',
      cancelled: 'status-cancelled'
    };
    return statusMap[status] || 'status-draft';
  };

  const formatDate = (timestamp) => {
    return new Date(timestamp).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  return (
    <div className="competition-list-page">
      {/* Navigation */}
      <nav className="competition-nav">
        <div className="nav-brand">
          <h2>Creator Yatra</h2>
        </div>
        <div className="nav-links">
          <button onClick={() => navigate('/dashboard')} className="nav-link">
            Dashboard
          </button>
          <button onClick={() => navigate('/competitions')} className="nav-link active">
            Competitions
          </button>
        </div>
        <div className="nav-user">
          <span>Welcome, {user?.name || user?.email}</span>
          <button onClick={handleLogout} className="logout-button">
            Logout
          </button>
        </div>
      </nav>

      {/* Page Content */}
      <div className="competition-content">
        {/* Header */}
        <div className="competition-header">
          <div>
            <h1>Competitions</h1>
            <p>Participate in exciting video challenges and win prizes</p>
          </div>
          
          <PermissionGuard permission="CREATE_COMPETITION">
            <button onClick={handleCreateCompetition} className="create-button">
              + Create Competition
            </button>
          </PermissionGuard>
        </div>

        {/* Filters */}
        <div className="filter-bar">
          <button
            className={`filter-button ${filter === 'all' ? 'active' : ''}`}
            onClick={() => setFilter('all')}
          >
            All
          </button>
          <button
            className={`filter-button ${filter === 'active' ? 'active' : ''}`}
            onClick={() => setFilter('active')}
          >
            Active
          </button>
          <button
            className={`filter-button ${filter === 'completed' ? 'active' : ''}`}
            onClick={() => setFilter('completed')}
          >
            Completed
          </button>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="loading-state">
            <div className="spinner"></div>
            <p>Loading competitions...</p>
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="error-state">
            <p>{error}</p>
            <button onClick={loadCompetitions} className="retry-button">
              Retry
            </button>
          </div>
        )}

        {/* Competition Grid */}
        {!loading && !error && (
          <>
            {competitions.length === 0 ? (
              <div className="empty-state">
                <h3>No competitions found</h3>
                <p>Check back later for new competitions!</p>
              </div>
            ) : (
              <div className="competition-grid">
                {competitions.map((competition, index) => {
                  const isLastCompetition = index === competitions.length - 1;

                  return (
                  <div
                    key={competition.id}
                    ref={isLastCompetition ? lastCompetitionElementRef : null}
                    className={`competition-card theme-${getCardTheme(competition)}`}
                    onClick={() => handleCompetitionClick(competition.id)}
                  >
                    {/* Banner Image */}
                    {competition.bannerImage ? (
                      <div className="card-image">
                        <img src={competition.bannerImage} alt={competition.name} />
                      </div>
                    ) : (
                      <div className="card-image placeholder">
                        <div className="placeholder-content">
                          <span className="placeholder-icon">{getCategoryIcon(competition.category)}</span>
                          <div>
                            <strong>{formatCategoryLabel(competition.category)}</strong>
                            <p>Create videos, grow your reach</p>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Card Content */}
                    <div className="card-content">
                      <div className="card-header">
                        <h3>{competition.name}</h3>
                        <span className={`status-badge ${getStatusBadgeClass(competition.status)}`}>
                          {competition.status}
                        </span>
                      </div>

                      {Number(competition.totalSubmissions || 0) < 20 && (
                        <div className="momentum-tag">🚀 Early Stage • High Opportunity</div>
                      )}

                      <p className="card-hook">Create videos using this sound and grow your reach 🚀</p>

                      <div className="benefits-list">
                        <div className="benefit-item">🏆 Top {competition.shortlistSize || 20} will be shortlisted</div>
                        <div className="benefit-item">🎯 Multiple submissions allowed</div>
                        <div className="benefit-item">🔥 Fair chance for new creators</div>
                      </div>

                      {/* Competition Info */}
                      <div className="card-info">
                        <div className="info-item">
                          <span className="icon">📅</span>
                          <span>
                            {formatDate(competition.startDate)} - {formatDate(competition.endDate)}
                          </span>
                        </div>

                        <div className="info-item">
                          <span className="icon">⏳</span>
                          <span>{getParticipationUrgency(competition.endDate)}</span>
                        </div>
                        
                        {competition.requiredHashtag && (
                          <div className="info-item">
                            <span className="icon">#</span>
                            <span>Use hashtag: {formatHashtag(competition.requiredHashtag)}</span>
                          </div>
                        )}

                        {competition.prizes && competition.prizes.length > 0 && (
                          <div className="info-item">
                            <span className="icon">🏆</span>
                            <span>{competition.prizes.length} Prizes</span>
                          </div>
                        )}
                      </div>

                      {/* Platform Badge */}
                      {competition.platform && (
                        <div className="platform-badge">
                          {competition.platform === 'youtube' && '▶️ YouTube'}
                          {competition.platform === 'instagram' && '📷 Instagram'}
                          {competition.platform === 'tiktok' && '🎵 TikTok'}
                          {competition.platform === 'twitter' && '🐦 Twitter'}
                        </div>
                      )}

                      {(competition.status === 'draft' || competition.status === 'active') && canEditCompetition(competition, user, isAdmin) && (
                        <button
                          type="button"
                          className="action-button"
                          style={{ marginTop: 10 }}
                          onClick={(event) => handleEditCompetition(event, competition.id)}
                        >
                          {competition.status === 'active' ? 'Edit Active Competition' : 'Edit Draft'}
                        </button>
                      )}

                      <button
                        type="button"
                        className="action-button primary-action"
                        style={{ marginTop: 10 }}
                        onClick={(event) => handleParticipateNow(event, competition.id)}
                      >
                        🚀 Participate Now
                      </button>

                      <button
                        type="button"
                        className="action-button"
                        style={{ marginTop: 8 }}
                        onClick={(event) => handleViewMediaSources(event, competition.id)}
                      >
                        View Media Sources
                      </button>

                      <button
                        type="button"
                        className="action-button"
                        style={{ marginTop: 8 }}
                        onClick={(event) => handleViewSubmissions(event, competition.id)}
                      >
                        View All Submissions
                      </button>
                    </div>
                  </div>
                  );
                })}
              </div>
            )}

            {paginationError && (
              <div className="pagination-feedback error">
                <p>{paginationError}</p>
                <button onClick={() => loadCompetitions({ reset: false })} className="retry-button">
                  Retry Loading More
                </button>
              </div>
            )}

            {loadingMore && (
              <div className="pagination-feedback">
                <div className="spinner small"></div>
                <p>Loading more competitions...</p>
              </div>
            )}

            {!loadingMore && competitions.length > 0 && !hasMore && (
              <div className="pagination-feedback complete">
                <p>You've reached the end of the competition list.</p>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

function canEditCompetition(competition, user, isAdmin) {
  if (!competition || !user) {
    return false;
  }

  if (competition.createdBy === user.id) {
    return true;
  }

  return typeof isAdmin === 'function' ? isAdmin() : false;
}

function getCardTheme(competition) {
  if (!competition || !competition.category) {
    return 'video';
  }

  if (competition.category === 'engagement') {
    return 'engagement';
  }

  if (competition.category === 'channel') {
    return 'channel';
  }

  if (competition.category === 'custom') {
    return 'custom';
  }

  return 'video';
}

function getCategoryIcon(category) {
  if (category === 'engagement') {
    return '🔥';
  }

  if (category === 'channel') {
    return '📺';
  }

  if (category === 'custom') {
    return '✨';
  }

  return '🎬';
}

function formatCategoryLabel(category) {
  if (!category) {
    return 'Video Challenge';
  }

  return category.charAt(0).toUpperCase() + category.slice(1) + ' Challenge';
}

function getParticipationUrgency(endDate) {
  const end = Number(endDate || 0);
  if (!end) {
    return 'Dates to be announced';
  }

  const now = Date.now();
  const diff = end - now;
  if (diff <= 0) {
    return 'Competition closed';
  }

  const days = Math.ceil(diff / (24 * 60 * 60 * 1000));
  if (days <= 1) {
    return 'Ends within 24 hours';
  }

  return `${days} days left to submit`;
}

function formatHashtag(hashtag) {
  if (!hashtag) {
    return '#challenge';
  }

  return hashtag.startsWith('#') ? hashtag : `#${hashtag}`;
}

export default CompetitionListPage;
