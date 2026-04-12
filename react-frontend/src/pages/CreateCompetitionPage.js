import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import competitionService from '../services/competitionService';
import { useAuth } from '../context/AuthContext';
import MediaSourceInputRow from '../components/MediaSourceInputRow';
import './CreateCompetitionPage.css';

const DEFAULT_COMPETITION_DESCRIPTION = `Grow your channel, reach new audiences, and boost your video performance by participating in this creator challenge.

This competition is designed to help you:

- Increase engagement on your videos
- Reach new viewers through shared momentum
- Experiment with content and improve performance
- Compete fairly, regardless of your current subscriber count

Whether you are a new creator or an established one, this challenge gives you a real opportunity to grow.

Join this exciting creator challenge and showcase your creativity by building engaging content using the provided media sources.

In this competition, you are required to create a video using any of the given sound or video references (such as full song, short clips, or audio). You can choose the format and style that best fits your creativity - storytelling, devotional expression, reels, or any engaging concept.

How to Participate:
- Select any of the provided media sources
- Create your own video using the selected sound
- Add the required hashtag in your video description
- Upload your video on the supported platform
- Submit your video link on this platform

Tips for Better Performance:
- Focus on creativity and emotional connection
- Try different variations (multiple submissions allowed)
- Engage your audience to increase likes, comments, and shares
- Maintain good video and audio quality

Fair Evaluation System (Important)

Winners are not decided purely based on views, likes, or comments.

Our system evaluates submissions using a balanced approach that considers:

- Engagement (likes, comments, interaction)
- Performance relative to your channel size (subscriber count)
- Growth and traction of your video
- Creativity and originality

This means:

- New and small creators have a real chance to win
- High-quality content can outperform large channels
- Bigger creators may have some advantage, but not dominance

Our goal is to ensure a fair and level playing field where talent and creativity matter more than just audience size.

Evaluation Process:
- Top-performing entries will be shortlisted using system-based scoring
- Final winners will be selected through a combination of algorithmic scoring and manual judging

Important Notes:
- You can submit multiple videos, but only your best-performing submission will be considered for final evaluation
- Ensure your video includes the required hashtag and follows all rules
- Invalid or incomplete submissions may be disqualified`;

const CreateCompetitionPage = () => {
  const navigate = useNavigate();
  const { id: competitionId } = useParams();
  const { user, isAdmin } = useAuth();
  const isEditMode = Boolean(competitionId);

  const [form, setForm] = useState({
    name: '',
    description: DEFAULT_COMPETITION_DESCRIPTION,
    startDate: '',
    endDate: '',
    requiredHashtags: [],
    mediaSources: [createDefaultMediaSource()],
    primarySourceIndex: 0,
    category: 'video',
    status: 'draft'
  });
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(false);
  const [error, setError] = useState('');
  const [originalStatus, setOriginalStatus] = useState('draft');
  const [initialStartDate, setInitialStartDate] = useState('');
  const [hashtagInput, setHashtagInput] = useState('');
  const [validationErrors, setValidationErrors] = useState({ form: {}, mediaSources: [] });

  const isActiveCompetition = isEditMode && originalStatus === 'active';
  const isJudgingCompetition = isEditMode && originalStatus === 'judging';
  const canAdminTransitionLifecycle =
    isEditMode &&
    typeof isAdmin === 'function' &&
    isAdmin() &&
    (originalStatus === 'active' || originalStatus === 'judging');
  const todayDate = getCurrentDateOnly();
  const minStartDateTime = getMinStartDateTime({
    isEditMode,
    currentStartDate: form.startDate,
    initialStartDate,
    todayDate
  });
  const minEndDateTime = `${extractDatePart(form.startDate) || todayDate}T00:00`;

  const loadCompetition = useCallback(async () => {
    if (!isEditMode) {
      return;
    }

    try {
      setInitialLoading(true);
      setError('');
      const data = await competitionService.getById(competitionId);
      const competition = data.competition || data;

      if (competition.createdBy !== user?.id && !(typeof isAdmin === 'function' && isAdmin())) {
        navigate(`/competitions/${competitionId}`, { replace: true });
        return;
      }

      setForm({
        name: competition.name || '',
        description: competition.description || '',
        startDate: toDateTimeLocal(competition.startDate),
        endDate: toDateTimeLocal(competition.endDate),
        requiredHashtags: parseHashtags(competition.requiredHashtag),
        mediaSources: getEditableMediaSources(competition),
        primarySourceIndex: getSafePrimaryIndex(competition.primarySourceIndex, getEditableMediaSources(competition).length),
        category: competition.category || 'video',
        status: competition.status || 'draft'
      });
      setInitialStartDate(toDateTimeLocal(competition.startDate));
      setOriginalStatus(competition.status || 'draft');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load competition for editing');
    } finally {
      setInitialLoading(false);
    }
  }, [competitionId, isEditMode, isAdmin, navigate, user?.id]);

  useEffect(() => {
    loadCompetition();
  }, [loadCompetition]);

  const onChange = (e) => {
    if (isActiveCompetition && ['name', 'description', 'startDate', 'status', 'category'].includes(e.target.name)) {
      return;
    }

    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setValidationErrors((prev) => ({ ...prev, form: { ...prev.form, [name]: undefined } }));
  };

  const addHashtag = (rawTag) => {
    const normalizedTag = normalizeHashtag(rawTag);
    if (!normalizedTag) {
      return;
    }

    setForm((prev) => {
      if (prev.requiredHashtags.includes(normalizedTag)) {
        return prev;
      }

      return {
        ...prev,
        requiredHashtags: [...prev.requiredHashtags, normalizedTag]
      };
    });

    setValidationErrors((prev) => ({
      ...prev,
      form: {
        ...prev.form,
        requiredHashtags: undefined
      }
    }));
  };

  const removeHashtag = (indexToRemove) => {
    setForm((prev) => ({
      ...prev,
      requiredHashtags: prev.requiredHashtags.filter((_, index) => index !== indexToRemove)
    }));
  };

  const onHashtagKeyDown = (event) => {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault();
      addHashtag(hashtagInput);
      setHashtagInput('');
      return;
    }

    if (event.key === 'Backspace' && !hashtagInput && form.requiredHashtags.length > 0) {
      event.preventDefault();
      removeHashtag(form.requiredHashtags.length - 1);
    }
  };

  const onHashtagInputChange = (event) => {
    setHashtagInput(event.target.value);
  };

  const onHashtagInputBlur = () => {
    if (!hashtagInput.trim()) {
      return;
    }

    addHashtag(hashtagInput);
    setHashtagInput('');
  };

  const onMediaSourceChange = (index, key, value) => {
    setForm((prev) => {
      const nextSources = [...prev.mediaSources];
      nextSources[index] = {
        ...nextSources[index],
        [key]: value
      };

      return {
        ...prev,
        mediaSources: nextSources
      };
    });

    setValidationErrors((prev) => {
      const nextMediaErrors = [...prev.mediaSources];
      nextMediaErrors[index] = {
        ...(nextMediaErrors[index] || {}),
        [key]: undefined
      };
      return {
        ...prev,
        mediaSources: nextMediaErrors
      };
    });
  };

  const onAddMediaSource = () => {
    setForm((prev) => ({
      ...prev,
      mediaSources: [...prev.mediaSources, createDefaultMediaSource()]
    }));
  };

  const onRemoveMediaSource = (indexToRemove) => {
    if (isActiveCompetition) {
      return;
    }

    setForm((prev) => {
      if (prev.mediaSources.length <= 1) {
        return prev;
      }

      const nextSources = prev.mediaSources.filter((_, index) => index !== indexToRemove);
      let nextPrimaryIndex = prev.primarySourceIndex;

      if (indexToRemove === prev.primarySourceIndex) {
        nextPrimaryIndex = 0;
      } else if (indexToRemove < prev.primarySourceIndex) {
        nextPrimaryIndex = prev.primarySourceIndex - 1;
      }

      return {
        ...prev,
        mediaSources: nextSources,
        primarySourceIndex: nextPrimaryIndex
      };
    });

    setValidationErrors((prev) => ({
      ...prev,
      mediaSources: prev.mediaSources.filter((_, index) => index !== indexToRemove)
    }));
  };

  const onSetPrimary = (index) => {
    setForm((prev) => ({
      ...prev,
      primarySourceIndex: index
    }));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const nextValidationErrors = validateCompetitionForm({
      form,
      todayDate,
      isEditMode,
      initialStartDate
    });
    setValidationErrors(nextValidationErrors);

    if (hasValidationIssues(nextValidationErrors)) {
      setError('Please fix highlighted fields before submitting.');
      return;
    }

    if (!user?.id) {
      setError('User session not found. Please login again.');
      return;
    }

    try {
      setLoading(true);
      const basePayload = {
        name: form.name.trim(),
        description: form.description.trim(),
        startDate: new Date(form.startDate).getTime(),
        endDate: new Date(form.endDate).getTime(),
        requiredHashtag: joinHashtags(form.requiredHashtags),
        mediaSources: form.mediaSources.map((source) => ({
          platform: source.platform,
          url: source.url.trim(),
          type: source.type
        })),
        primarySourceIndex: form.primarySourceIndex,
        category: form.category,
        status: form.status,
        platform: form.mediaSources[form.primarySourceIndex]?.platform || 'youtube',
        createdBy: user.id
      };

      const payload = isEditMode && isActiveCompetition
        ? {
            endDate: basePayload.endDate,
            requiredHashtag: basePayload.requiredHashtag,
            mediaSources: basePayload.mediaSources,
            primarySourceIndex: basePayload.primarySourceIndex
          }
        : basePayload;

      const result = isEditMode
        ? await competitionService.update(competitionId, payload)
        : await competitionService.create(payload);
      const createdCompetition = result?.competition;

      if (createdCompetition?.id) {
        navigate(`/competitions/${createdCompetition.id}`);
        return;
      }

      navigate('/competitions');
    } catch (err) {
      setError(err.response?.data?.message || err.response?.data?.error || 'Failed to create competition');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="competition-list-page create-competition-page">
      <div className="competition-content" style={{ maxWidth: 900, margin: '0 auto' }}>
        <div className="competition-header">
          <div>
            <h1>{isEditMode ? 'Edit Competition' : 'Create Competition'}</h1>
            <p>
              {isEditMode
                ? (isActiveCompetition
                    ? 'Active competitions allow end date, hashtag, and adding media sources.'
                    : 'Update competition details while in draft mode.')
                : 'Set up a new competition for creators.'}
            </p>
          </div>
        </div>

        {initialLoading && <p>Loading competition...</p>}

        <form onSubmit={onSubmit} className="dashboard-card" style={{ padding: 24 }}>
          {error && <p style={{ color: '#b42318', marginBottom: 12 }}>{error}</p>}

          <div className="form-group">
            <label>Name</label>
            <input name="name" value={form.name} onChange={onChange} required disabled={isActiveCompetition} />
          </div>

          <div className="form-group">
            <label>Description</label>
            <textarea name="description" value={form.description} onChange={onChange} rows={4} required disabled={isActiveCompetition} />
          </div>

          <div className="form-group">
            <label>Start Date</label>
            <input
              type="datetime-local"
              name="startDate"
              value={form.startDate}
              onChange={onChange}
              required
              disabled={isActiveCompetition}
              min={minStartDateTime}
            />
            {validationErrors.form.startDate && <small style={{ color: '#b42318' }}>{validationErrors.form.startDate}</small>}
          </div>

          <div className="form-group">
            <label>End Date</label>
            <input
              type="datetime-local"
              name="endDate"
              value={form.endDate}
              onChange={onChange}
              required
              min={minEndDateTime}
            />
            {validationErrors.form.endDate && <small style={{ color: '#b42318' }}>{validationErrors.form.endDate}</small>}
          </div>

          <section style={{ marginTop: 20, marginBottom: 20 }}>
            <h3 style={{ margin: '0 0 8px 0' }}>Media Sources</h3>
            <p style={{ margin: '0 0 14px 0', color: '#475467', fontSize: 14 }}>
              Add videos or audio for creators to use. You can add multiple sources like full song, shorts, or audio.
            </p>

            {form.mediaSources.map((source, index) => (
              <MediaSourceInputRow
                key={`media-source-${index}`}
                data={source}
                index={index}
                onChange={onMediaSourceChange}
                onRemove={onRemoveMediaSource}
                onSetPrimary={onSetPrimary}
                isPrimary={form.primarySourceIndex === index}
                canRemove={form.mediaSources.length > 1 && !isActiveCompetition}
                errors={validationErrors.mediaSources[index]}
              />
            ))}

            <button type="button" className="action-button" onClick={onAddMediaSource} style={{ width: 'auto' }}>
              Add Media Source
            </button>
          </section>

          <div className="form-group">
            <label>Required Hashtags</label>
            <div className="hashtag-chip-control">
              {form.requiredHashtags.map((tag, index) => (
                <span key={`${tag}-${index}`} className="hashtag-chip">
                  {tag}
                  <button
                    type="button"
                    className="remove-chip-button"
                    onClick={() => removeHashtag(index)}
                    disabled={isActiveCompetition && form.requiredHashtags.length === 1}
                    aria-label={`Remove ${tag}`}
                  >
                    x
                  </button>
                </span>
              ))}
              <input
                name="requiredHashtagsInput"
                value={hashtagInput}
                onChange={onHashtagInputChange}
                onKeyDown={onHashtagKeyDown}
                onBlur={onHashtagInputBlur}
                placeholder="#CreatorYatra"
                disabled={false}
              />
            </div>
            <small style={{ color: '#475467' }}>Press Enter or comma to add a hashtag.</small>
            {validationErrors.form.requiredHashtags && <small style={{ color: '#b42318' }}>{validationErrors.form.requiredHashtags}</small>}
          </div>

          <div className="form-group">
            <label>Status</label>
            <select
              name="status"
              value={form.status}
              onChange={onChange}
              disabled={(isActiveCompetition || isJudgingCompetition) && !canAdminTransitionLifecycle}
            >
              <option value="draft">Draft</option>
              <option value="active">Active</option>
              {(originalStatus === 'active' || originalStatus === 'judging' || !isEditMode) && (
                <option value="judging">Judging</option>
              )}
              {(!isEditMode || originalStatus === 'judging' || (!isActiveCompetition && !isJudgingCompetition)) && (
                <option value="completed">Completed</option>
              )}
              <option value="cancelled">Cancelled</option>
            </select>
          </div>

          <div style={{ display: 'flex', gap: 12, marginTop: 16 }}>
            <button
              type="submit"
              className="action-button primary"
              disabled={loading || !isFormSubmittable({ form, todayDate, isEditMode, initialStartDate })}
            >
              {loading ? (isEditMode ? 'Saving...' : 'Creating...') : (isEditMode ? 'Save Changes' : 'Create Competition')}
            </button>
            <button type="button" className="action-button" onClick={() => navigate('/dashboard')}>
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

function createDefaultMediaSource() {
  return {
    platform: 'youtube',
    url: '',
    type: 'full'
  };
}

function isValidYouTubeUrl(url) {
  return /^(https?:\/\/)?(www\.)?(youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/).+/.test(url || '');
}

function validateCompetitionForm({ form, todayDate, isEditMode, initialStartDate }) {
  const errors = {
    form: {},
    mediaSources: []
  };

  const hasChangedStartDate = !isEditMode || extractDatePart(form.startDate) !== extractDatePart(initialStartDate);
  const startDatePart = extractDatePart(form.startDate);
  const endDatePart = extractDatePart(form.endDate);

  if (startDatePart && startDatePart < todayDate && hasChangedStartDate) {
    errors.form.startDate = 'Start date cannot be in the past';
  }

  if (startDatePart && endDatePart && endDatePart < startDatePart) {
    errors.form.endDate = 'End date cannot be before start date';
  }

  if (!Array.isArray(form.requiredHashtags) || form.requiredHashtags.length === 0) {
    errors.form.requiredHashtags = 'At least one hashtag is required';
  }

  if (!Array.isArray(form.mediaSources) || form.mediaSources.length === 0) {
    errors.form.mediaSources = 'At least one media source is required.';
    return errors;
  }

  form.mediaSources.forEach((source, index) => {
    const sourceErrors = {};

    if (!source.platform) {
      sourceErrors.platform = 'Platform is required';
    }

    if (!source.url || !source.url.trim()) {
      sourceErrors.url = 'URL is required';
    } else if (source.platform === 'youtube' && !isValidYouTubeUrl(source.url.trim())) {
      sourceErrors.url = 'Invalid YouTube URL';
    }

    errors.mediaSources[index] = sourceErrors;
  });

  return errors;
}

function hasValidationIssues(errors) {
  const formIssues = Object.values(errors.form || {}).some(Boolean);
  const mediaIssues = (errors.mediaSources || []).some((sourceErrors) => {
    return sourceErrors && Object.values(sourceErrors).some(Boolean);
  });

  return formIssues || mediaIssues;
}

function isFormSubmittable({ form, todayDate, isEditMode, initialStartDate }) {

  if (!form.name || !form.description || !form.startDate || !form.endDate) {
    return false;
  }

  if (!Array.isArray(form.requiredHashtags) || form.requiredHashtags.length === 0) {
    return false;
  }

  const hasChangedStartDate = !isEditMode || extractDatePart(form.startDate) !== extractDatePart(initialStartDate);
  const startDatePart = extractDatePart(form.startDate);
  const endDatePart = extractDatePart(form.endDate);

  if (startDatePart < todayDate && hasChangedStartDate) {
    return false;
  }

  if (endDatePart < startDatePart) {
    return false;
  }

  if (!Array.isArray(form.mediaSources) || form.mediaSources.length === 0) {
    return false;
  }

  return form.mediaSources.every((source) => {
    if (!source.platform || !source.url || !source.url.trim()) {
      return false;
    }

    if (source.platform === 'youtube' && !isValidYouTubeUrl(source.url.trim())) {
      return false;
    }

    return true;
  });
}

function getCurrentDateOnly() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getMinStartDateTime({ isEditMode, currentStartDate, initialStartDate, todayDate }) {
  const todayStart = `${todayDate}T00:00`;

  if (!isEditMode) {
    return todayStart;
  }

  const initialDatePart = extractDatePart(initialStartDate);
  if (initialDatePart && initialDatePart < todayDate) {
    return `${initialDatePart}T00:00`;
  }

  const currentDatePart = extractDatePart(currentStartDate);
  if (currentDatePart && currentDatePart < todayDate) {
    return `${currentDatePart}T00:00`;
  }

  return todayStart;
}

function extractDatePart(dateTimeString) {
  if (!dateTimeString || typeof dateTimeString !== 'string') {
    return '';
  }

  return dateTimeString.slice(0, 10);
}

function normalizeHashtag(rawTag) {
  if (!rawTag || typeof rawTag !== 'string') {
    return '';
  }

  const cleaned = rawTag.trim().replace(/,$/, '').replace(/\s+/g, '');
  if (!cleaned) {
    return '';
  }

  const hashtagBody = cleaned.startsWith('#') ? cleaned.slice(1) : cleaned;
  if (!hashtagBody) {
    return '';
  }

  return `#${hashtagBody}`;
}

function parseHashtags(value) {
  if (!value || typeof value !== 'string') {
    return [];
  }

  const parts = value.split(/[\s,]+/).filter(Boolean);
  const tags = parts
    .map(normalizeHashtag)
    .filter(Boolean);

  return Array.from(new Set(tags));
}

function joinHashtags(hashtags) {
  if (!Array.isArray(hashtags) || hashtags.length === 0) {
    return '';
  }

  return hashtags.join(' ');
}

function getEditableMediaSources(competition) {
  if (Array.isArray(competition.mediaSources) && competition.mediaSources.length > 0) {
    return competition.mediaSources.map(function(source) {
      return {
        platform: source.platform || 'youtube',
        url: source.url || '',
        type: source.type || 'full'
      };
    });
  }

  if (competition.youtubeLink) {
    return [
      {
        platform: 'youtube',
        url: competition.youtubeLink,
        type: 'full'
      }
    ];
  }

  return [createDefaultMediaSource()];
}

function getSafePrimaryIndex(index, length) {
  if (!Number.isInteger(index) || index < 0 || index >= length) {
    return 0;
  }

  return index;
}

function toDateTimeLocal(timestamp) {
  if (!timestamp) {
    return '';
  }

  const date = new Date(timestamp);
  const timezoneOffsetMs = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - timezoneOffsetMs).toISOString().slice(0, 16);
}

export default CreateCompetitionPage;
