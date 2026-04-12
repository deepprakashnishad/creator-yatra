# Submission Validation Error Codes

This document describes all possible validation errors returned by the submission API, along with actionable messages for frontend display.

## Error Structure

Each validation error object contains:
```json
{
  "code": "ERROR_CODE",
  "message": "Short user-friendly message",
  "details": "Detailed instructions on how to fix the issue"
}
```

## Error Codes Reference

### `INVALID_URL`
**Message:** "Invalid YouTube link"
**Details:** "Please use a valid YouTube video link (e.g., youtube.com/watch?v=... or youtu.be/...)"

**When it occurs:** The provided URL is not a valid YouTube video link format.

**Fix:** User should check they copied the full YouTube video URL correctly.

---

### `VIDEO_NOT_FOUND`
**Message:** "Video not found"
**Details:** "This video does not exist or has been deleted. Please check the link and try again."

**When it occurs:** The video ID exists in the URL but the video cannot be found on YouTube.

**Fix:** User should verify the video URL is correct and the video exists on YouTube.

---

### `VIDEO_NOT_PUBLIC`
**Message:** "Video is private"
**Details:** "Your video is currently {status}. Please change it to \"Public\" in YouTube settings and resubmit."

**When it occurs:** The video exists but privacy status is not "public" (could be "private", "unlisted", etc.).

**Fix:**
1. Go to YouTube Studio
2. Find the video
3. Click Edit → Visibility
4. Change to "Public"
5. Save and resubmit

---

### `MISSING_HASHTAG`
**Message:** "Missing required hashtag"
**Details:** "Please add {hashtag} to your video title or description and resubmit."

**When it occurs:** The required hashtag for the competition is not found in the video title or description.

**Fix:**
1. Go to YouTube Studio
2. Edit the video
3. Add the required hashtag (e.g., #CreatorYatra) to title or description
4. Save and revalidate

---

### `NOT_EMBEDDABLE`
**Message:** "Video cannot be embedded"
**Details:** "Please enable \"Allow embedding\" in your YouTube video settings."

**When it occurs:** Video has embedding disabled.

**Fix:**
1. Go to YouTube Studio
2. Find the video
3. Click Edit → Show More
4. Check "Allow embedding"
5. Save and revalidate

---

### `VIDEO_TOO_SHORT`
**Message:** "Video is too short"
**Details:** "Your video must be at least {minDuration} seconds long."

**When it occurs:** Video duration is less than competition minimum.

**Fix:** Upload a longer video that meets the minimum duration requirement.

---

### `VIDEO_TOO_LONG`
**Message:** "Video is too long"
**Details:** "Your video must not exceed {maxDuration} seconds."

**When it occurs:** Video duration exceeds competition maximum.

**Fix:** Edit the video to be within the allowed duration or upload a shorter version.

---

### `MADE_FOR_KIDS`
**Message:** "Videos made for kids not allowed"
**Details:** "Please change your video audience setting to \"Not made for kids\" in YouTube Studio."

**When it occurs:** Video is marked as made for kids but competition doesn't allow such videos.

**Fix:**
1. Go to YouTube Studio
2. Find the video
3. Click Edit → Audience
4. Select "No, it's not made for kids"
5. Save and revalidate

---

### `VALIDATION_ERROR`
**Message:** "Unable to validate video"
**Details:** "An unexpected error occurred. Please try again in a few moments."

**When it occurs:** An unexpected system error during validation.

**Fix:** Wait a moment and try again. If the problem persists, contact support.

---

## API Response Examples

### Valid Submission
```json
{
  "success": true,
  "message": "Submission created and validated successfully",
  "submission": {
    "id": "abc123",
    "status": "valid",
    "videoUrl": "https://youtube.com/watch?v=...",
    "score": 8.5
  },
  "validation": {
    "status": "valid",
    "errors": []
  }
}
```

### Invalid Submission
```json
{
  "success": false,
  "message": "Submission created but validation failed",
  "submission": {
    "id": "abc123",
    "status": "invalid",
    "videoUrl": "https://youtube.com/watch?v=...",
    "validationErrors": [
      {
        "code": "VIDEO_NOT_PUBLIC",
        "message": "Video is private",
        "details": "Your video is currently private. Please change it to \"Public\" in YouTube settings and resubmit."
      },
      {
        "code": "MISSING_HASHTAG",
        "message": "Missing required hashtag",
        "details": "Please add #CreatorYatra to your video title or description and resubmit."
      }
    ]
  },
  "validation": {
    "status": "invalid",
    "errors": [
      {
        "code": "VIDEO_NOT_PUBLIC",
        "message": "Video is private",
        "details": "Your video is currently private. Please change it to \"Public\" in YouTube settings and resubmit."
      },
      {
        "code": "MISSING_HASHTAG",
        "message": "Missing required hashtag",
        "details": "Please add #CreatorYatra to your video title or description and resubmit."
      }
    ]
  },
  "canResubmit": true,
  "instructions": "Please fix the issues below and submit again"
}
```

## Frontend Implementation Guidelines

### 1. Display Errors Clearly

Show each error with its message and details:
```jsx
{validation.errors.map((error, index) => (
  <div key={index} className="error-item">
    <div className="error-icon">⚠️</div>
    <div className="error-content">
      <h4>{error.message}</h4>
      <p>{error.details}</p>
    </div>
  </div>
))}
```

### 2. Show Fix Instructions

For specific error codes, provide additional UI guidance:
- **VIDEO_NOT_PUBLIC**: Show link to YouTube Studio with instructions
- **MISSING_HASHTAG**: Display the exact hashtag to copy (with copy button)
- **NOT_EMBEDDABLE**: Link to YouTube help article

### 3. Enable Resubmission

When `canResubmit: true`:
```jsx
{canResubmit && (
  <div className="resubmit-section">
    <p>Fixed the issues? Validate your submission again:</p>
    <button onClick={() => revalidateSubmission(submissionId)}>
      Check Again
    </button>
  </div>
)}
```

### 4. Success State

When validation succeeds:
```jsx
{validation.status === 'valid' && (
  <div className="success-message">
    ✅ Your submission is valid and has been entered into the competition!
  </div>
)}
```

## Revalidation Flow

After user fixes issues on YouTube:

1. User clicks "Check Again" or "Revalidate"
2. Frontend calls: `POST /api/submissions/:id/revalidate`
3. Backend re-fetches video details from YouTube API
4. Backend returns updated validation result
5. Frontend shows:
   - Success message if now valid
   - Remaining errors if still invalid
   - Updated score if valid

## API Endpoints Summary

- **POST /api/submissions** - Create submission (with validation)
- **POST /api/submissions/:id/revalidate** - Re-validate after fixes
- **GET /api/submissions/:id** - Get submission details including validation errors
- **GET /api/competitions/:competitionId/my-submissions** - List user's submissions with status

---

## Testing Checklist

Frontend should test these scenarios:

- [ ] Valid submission (all checks pass)
- [ ] Private video error
- [ ] Missing hashtag error
- [ ] Invalid URL error
- [ ] Multiple errors at once
- [ ] Revalidation after fixing issues
- [ ] Success message after revalidation
- [ ] Error persistence (refresh page)
