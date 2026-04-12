# hasPermission Policy Middleware - Usage Guide

## Overview

The `hasPermission` policy is a SailsJS middleware that provides comprehensive permission checking with JWT authentication and scope validation. It's designed to protect routes and ensure users only access resources they're authorized for.

## Features

✅ **JWT Extraction & Validation** - Automatically extracts and verifies JWT tokens
✅ **User Authentication** - Fetches and attaches user to request
✅ **Permission Checking** - Validates if user has required permission
✅ **Scope Validation** - Supports resource-specific permissions (e.g., only creator of competition can edit it)
✅ **Multiple Scope Sources** - Extracts scope from route params, body, query, or auto-detects
✅ **Admin Override** - Admins automatically have all permissions
✅ **Detailed Error Messages** - Clear 403/401 responses

## Basic Usage

### 1. Simple Permission Check

Protect a route with a specific permission:

```javascript
// config/routes.js
module.exports.routes = {
  'POST /api/competitions': {
    controller: 'CompetitionController',
    action: 'create',
    policy: 'hasPermission',
    permission: 'CREATE_COMPETITION'
  }
};
```

**How it works:**
1. Extracts JWT from `Authorization: Bearer <token>` header
2. Verifies token and gets user
3. Checks if user has `CREATE_COMPETITION` permission
4. Returns 403 if denied, otherwise continues to controller

### 2. Scoped Permission Check (Resource-Specific)

Only allow users to edit their own competitions:

```javascript
// config/routes.js
'PUT /api/competitions/:id': {
  controller: 'CompetitionController',
  action: 'update',
  policy: 'hasPermission',
  permission: 'EDIT_COMPETITION',
  scopeParam: 'id',      // Extract from route param :id
  scopeKey: 'competitionId' // Use as competitionId in scope
}
```

**How it works:**
1. Extracts `:id` from route (e.g., `PUT /api/competitions/123`)
2. Creates scope: `{ competitionId: '123' }`
3. Checks if user has `EDIT_COMPETITION` permission for competition 123
4. Only grants access if user has creator role scoped to that competition, or is admin

### 3. Auto-Detect Scope

The policy automatically detects common scope patterns:

```javascript
'DELETE /api/competitions/:competitionId/videos/:videoId': {
  controller: 'VideoController',
  action: 'delete',
  policy: 'hasPermission',
  permission: 'DELETE_SUBMISSION'
  // No scopeParam needed - auto-detects competitionId and videoId
}
```

**Auto-detected params:**
- `:competitionId` → `{ competitionId: '...' }`
- `:creatorId` → `{ creatorId: '...' }`
- `:userId` → `{ userId: '...' }`
- `:videoId` → `{ videoId: '...' }`

## Advanced Examples

### Example 1: Competition Management

```javascript
// Only admins or creators of the competition can edit it
'PUT /api/competitions/:competitionId': {
  controller: 'CompetitionController',
  action: 'update',
  policy: 'hasPermission',
  permission: 'EDIT_COMPETITION',
  scopeParam: 'competitionId'
}
```

**Scenario:**
- User A creates Competition 123 → Gets creator role with scope `{ competitionId: '123' }`
- User A can edit Competition 123 ✓
- User A CANNOT edit Competition 456 ✗
- Admin can edit any competition ✓

### Example 2: Video Submissions

```javascript
// Anyone with SUBMIT_VIDEO permission can submit
'POST /api/competitions/:competitionId/videos': {
  controller: 'VideoController',
  action: 'submit',
  policy: 'hasPermission',
  permission: 'SUBMIT_VIDEO',
  scopeParam: 'competitionId',
  scopeKey: 'competitionId'
}
```

**Scenario:**
- Participant can submit to any open competition ✓
- Creator can submit to their own competitions ✓
- Admin can submit to any competition ✓

### Example 3: View Submissions (Scoped)

```javascript
// Only competition creator or admin can view submissions
'GET /api/competitions/:competitionId/submissions': {
  controller: 'SubmissionController',
  action: 'list',
  policy: 'hasPermission',
  permission: 'VIEW_SUBMISSIONS',
  scopeParam: 'competitionId'
}
```

**Scenario:**
- Creator of Competition 123 can view its submissions ✓
- Creator of Competition 123 CANNOT view Competition 456 submissions ✗
- Admin can view all submissions ✓
- Participant cannot view any submissions ✗

### Example 4: User Management

```javascript
// Only admins can manage users
'PUT /api/users/:userId': {
  controller: 'UserController',
  action: 'update',
  policy: 'hasPermission',
  permission: 'MANAGE_USERS'
  // No scope - global permission required
}
```

### Example 5: Multiple Policies

Chain policies for complex requirements:

```javascript
// Require authentication AND specific permission
'POST /api/competitions/:id/judge': {
  controller: 'CompetitionController',
  action: 'judge',
  policy: ['isAuthenticated', 'hasPermission'],
  permission: 'JUDGE_VIDEO',
  scopeParam: 'id',
  scopeKey: 'competitionId'
}
```

## Configuration Options

### `permission` (required)
The permission name to check (from Permission model).

```javascript
permission: 'CREATE_COMPETITION'
```

### `scopeParam` (optional)
Extract scope value from route parameter.

```javascript
// Route: /api/competitions/:id
scopeParam: 'id' // Extracts params.id
```

### `scopeKey` (optional)
Name of the scope key to use (default: auto-inferred from route).

```javascript
// Route: /api/competitions/:id
scopeParam: 'id',
scopeKey: 'competitionId' // Creates { competitionId: params.id }
```

Without `scopeKey`, the policy infers:
- `/competitions/:id` → `competitionId`
- `/videos/:id` → `videoId`
- `/users/:id` → `userId`

### Custom Scope in Request

If route config doesn't specify scope, you can pass it in request:

**Query Parameter:**
```
GET /api/submissions?scope={"competitionId":"123"}
```

**Request Body:**
```json
POST /api/submissions
{
  "data": "...",
  "scope": { "competitionId": "123" }
}
```

## Complete Route Examples

```javascript
// config/routes.js
module.exports.routes = {

  // ===============================
  // Competition Routes
  // ===============================

  // Anyone authenticated can view competitions
  'GET /api/competitions': {
    controller: 'CompetitionController',
    action: 'list',
    policy: 'isAuthenticated' // No permission check, just auth
  },

  // Users with CREATE_COMPETITION permission can create
  'POST /api/competitions': {
    controller: 'CompetitionController',
    action: 'create',
    policy: 'hasPermission',
    permission: 'CREATE_COMPETITION'
  },

  // Only creator of competition or admin can update
  'PUT /api/competitions/:competitionId': {
    controller: 'CompetitionController',
    action: 'update',
    policy: 'hasPermission',
    permission: 'EDIT_COMPETITION',
    scopeParam: 'competitionId'
  },

  // Only admin can delete
  'DELETE /api/competitions/:competitionId': {
    controller: 'CompetitionController',
    action: 'delete',
    policy: 'hasPermission',
    permission: 'DELETE_COMPETITION'
    // No scope - only global ADMIN role has this
  },

  // ===============================
  // Video/Submission Routes
  // ===============================

  // Submit video to competition
  'POST /api/competitions/:competitionId/videos': {
    controller: 'VideoController',
    action: 'submit',
    policy: 'hasPermission',
    permission: 'SUBMIT_VIDEO',
    scopeParam: 'competitionId'
  },

  // View submissions (creator or admin only)
  'GET /api/competitions/:competitionId/submissions': {
    controller: 'SubmissionController',
    action: 'list',
    policy: 'hasPermission',
    permission: 'VIEW_SUBMISSIONS',
    scopeParam: 'competitionId'
  },

  // Judge submissions
  'POST /api/competitions/:competitionId/submissions/:videoId/judge': {
    controller: 'SubmissionController',
    action: 'judge',
    policy: 'hasPermission',
    permission: 'JUDGE_VIDEO',
    scopeParam: 'competitionId'
  },

  // ===============================
  // Role & Permission Management
  // ===============================

  // Only admin can assign roles
  'POST /api/roles/assign': {
    controller: 'RoleController',
    action: 'assign',
    policy: 'hasPermission',
    permission: 'ASSIGN_ROLES'
  },

  // Only admin can manage permissions
  'GET /api/permissions': {
    controller: 'PermissionController',
    action: 'list',
    policy: 'hasPermission',
    permission: 'MANAGE_PERMISSIONS'
  }

};
```

## Using in Controllers

The policy attaches the authenticated user to `req.user`:

```javascript
// api/controllers/CompetitionController.js
module.exports = {

  create: async function(req, res) {
    // req.user is available (set by hasPermission policy)
    const competition = await Competition.create({
      title: req.body.title,
      creatorId: req.user.id, // Use authenticated user
      ...req.body
    }).fetch();

    // Assign creator role for this competition
    const creatorRole = await Role.findOne({ name: 'creator' });
    await UserRole.create({
      user: req.user.id,
      role: creatorRole.id,
      scope: { competitionId: competition.id }
    });

    return res.ok({ competition });
  },

  update: async function(req, res) {
    // Policy already checked EDIT_COMPETITION permission
    // with scope { competitionId: req.params.competitionId }
    
    const competition = await Competition.updateOne({
      id: req.params.competitionId
    }).set(req.body);

    return res.ok({ competition });
  }

};
```

## Error Responses

### 401 Unauthorized (No Token)
```json
{
  "error": "No authorization token provided. Please include Bearer token in Authorization header."
}
```

### 401 Unauthorized (Invalid Token)
```json
{
  "error": "Invalid or expired token"
}
```

### 401 Unauthorized (User Not Found)
```json
{
  "error": "User not found or inactive"
}
```

### 403 Forbidden (Permission Denied)
```json
{
  "error": "Permission denied",
  "details": "You do not have the required permission: EDIT_COMPETITION",
  "required": "EDIT_COMPETITION",
  "scope": { "competitionId": "123" }
}
```

## Testing

### Test with cURL

```bash
# Get token first
TOKEN=$(curl -X POST http://localhost:1337/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"password"}' \
  | jq -r '.token')

# Test permission-protected endpoint
curl -X POST http://localhost:1337/api/competitions \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"title":"My Competition"}'

# Test scoped permission
curl -X PUT http://localhost:1337/api/competitions/123 \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"title":"Updated Title"}'
```

### Test with Postman

1. **Login** to get token:
   - POST `http://localhost:1337/api/auth/login`
   - Body: `{ "email": "...", "password": "..." }`
   - Copy the `token` from response

2. **Set Authorization**:
   - Go to Headers tab
   - Add: `Authorization: Bearer <paste-token-here>`

3. **Test Protected Route**:
   - POST `http://localhost:1337/api/competitions`
   - Body: `{ "title": "Test Competition" }`

## Best Practices

### 1. Always Specify Permission
```javascript
// ✓ Good
policy: 'hasPermission',
permission: 'CREATE_COMPETITION'

// ✗ Bad - Will return error
policy: 'hasPermission'
```

### 2. Use Scopes for Resource-Level Permissions
```javascript
// ✓ Good - Scoped to specific competition
'PUT /api/competitions/:id': {
  policy: 'hasPermission',
  permission: 'EDIT_COMPETITION',
  scopeParam: 'id',
  scopeKey: 'competitionId'
}

// ✗ Less secure - Anyone with EDIT_COMPETITION can edit any competition
'PUT /api/competitions/:id': {
  policy: 'hasPermission',
  permission: 'EDIT_COMPETITION'
}
```

### 3. Use isAuthenticated for Non-Permission Routes
```javascript
// ✓ Good - Just need authentication
'GET /api/profile': {
  policy: 'isAuthenticated'
}

// ✗ Overkill
'GET /api/profile': {
  policy: 'hasPermission',
  permission: 'VIEW_PROFILE'
}
```

### 4. Combine Policies When Needed
```javascript
// ✓ Good - Multiple checks
policy: ['isAuthenticated', 'hasPermission']
```

## Troubleshooting

### Policy Not Running
- Check route configuration syntax
- Ensure policy file is in `api/policies/`
- Verify policy name matches filename

### Permission Always Denied
- Check if permission exists: `GET /api/permissions`
- Check user's roles: `GET /api/users/:userId/roles`
- Check role's permissions: `GET /api/roles/:roleId/permissions`
- Verify scope matches exactly

### Token Not Found
- Ensure header is `Authorization: Bearer <token>`
- Check token hasn't expired (JWT_EXPIRES_IN in .env)
- Verify frontend is sending token correctly

## Summary

✅ **Created:** `hasPermission` policy middleware
✅ **Features:** JWT auth, permission checking, scope validation
✅ **Usage:** Add to routes with `policy: 'hasPermission'`
✅ **Scoping:** Automatic scope detection from route params
✅ **Errors:** Clear 401/403 responses
✅ **Admin:** Automatic all-permission access

The `hasPermission` policy provides enterprise-grade access control for your SailsJS API!
