# Permission System Documentation

## Overview

The Creator Yatra platform implements a comprehensive Role-Based Access Control (RBAC) system with support for:
- **Multiple roles per user**
- **Fine-grained permissions**
- **Scoped role assignments** (role can be limited to specific resources)
- **Dynamic permission checking**

## Architecture

### Models

#### 1. User
Core user model with basic information.
```javascript
{
  id: "uuid",
  name: "John Doe",
  email: "john@example.com",
  profileImage: "url",
  roles: [UserRole] // Many-to-many through UserRole
}
```

#### 2. Role
Predefined roles in the system.
```javascript
{
  id: "uuid",
  name: "creator", // admin, creator, participant
  displayName: "Creator",
  description: "Content creator with YouTube channel",
  isActive: true,
  users: [UserRole], // Many-to-many through UserRole
  permissions: [RolePermission] // Many-to-many through RolePermission
}
```

#### 3. Permission
Individual permissions that can be assigned to roles.
```javascript
{
  id: "uuid",
  name: "CREATE_COMPETITION",
  displayName: "Create Competition",
  description: "Create new competitions",
  category: "competition", // competition, video, user, admin, system
  isActive: true,
  roles: [RolePermission] // Many-to-many through RolePermission
}
```

#### 4. UserRole (Mapping)
Maps users to roles with optional scope.
```javascript
{
  id: "uuid",
  user: "user-id",
  role: "role-id",
  scope: { competitionId: "123" }, // Optional JSON scope
  assignedAt: 1234567890,
  assignedBy: "admin-user-id",
  expiresAt: null, // Optional expiration
  isActive: true
}
```

#### 5. RolePermission (Mapping)
Maps roles to permissions.
```javascript
{
  id: "uuid",
  role: "role-id",
  permission: "permission-id",
  grantedAt: 1234567890,
  isActive: true
}
```

## Default Permissions

### Competition Category
- `CREATE_COMPETITION` - Create new competitions
- `EDIT_COMPETITION` - Edit existing competitions
- `DELETE_COMPETITION` - Delete competitions
- `VIEW_COMPETITIONS` - View all competitions
- `MANAGE_COMPETITION` - Full management of competitions

### Video Category
- `SUBMIT_VIDEO` - Submit videos to competitions
- `VIEW_SUBMISSIONS` - View video submissions
- `JUDGE_VIDEO` - Judge and score videos
- `DELETE_SUBMISSION` - Delete video submissions

### User Category
- `MANAGE_USERS` - Manage user accounts
- `ASSIGN_ROLES` - Assign roles to users
- `VIEW_USERS` - View user information

### Admin Category
- `MANAGE_PERMISSIONS` - Manage system permissions
- `VIEW_ANALYTICS` - View system analytics
- `SYSTEM_CONFIG` - Configure system settings

## Default Role-Permission Mappings

### Participant Role
- `SUBMIT_VIDEO`
- `VIEW_COMPETITIONS`

### Creator Role
- `CREATE_COMPETITION`
- `VIEW_SUBMISSIONS` (scoped to own competitions)
- `SUBMIT_VIDEO`
- `VIEW_COMPETITIONS`
- `EDIT_COMPETITION` (scoped to own competitions)

### Admin Role
- **All permissions** (full system access)

## Permission Service

### `checkPermission(userId, permissionName, resourceScope)`

Check if a user has a specific permission.

```javascript
// Basic permission check
const canCreate = await PermissionService.checkPermission(
  userId, 
  'CREATE_COMPETITION'
);

// Permission check with scope
const canEdit = await PermissionService.checkPermission(
  userId, 
  'EDIT_COMPETITION',
  { competitionId: '123' }
);
```

**Parameters:**
- `userId` (string) - User ID to check
- `permissionName` (string) - Name of the permission
- `resourceScope` (Object, optional) - Scope to validate against user's role scope

**Returns:** `Promise<boolean>`

**How it works:**
1. Fetches all active roles for the user
2. Filters out expired roles
3. If scope is provided, validates it against role scope
4. Checks if any role has the required permission
5. Admin role has all permissions by default

### `checkAnyPermission(userId, permissionNames, resourceScope)`

Check if user has ANY of the specified permissions.

```javascript
const hasAccess = await PermissionService.checkAnyPermission(
  userId,
  ['CREATE_COMPETITION', 'EDIT_COMPETITION']
);
```

### `checkAllPermissions(userId, permissionNames, resourceScope)`

Check if user has ALL of the specified permissions.

```javascript
const hasFullAccess = await PermissionService.checkAllPermissions(
  userId,
  ['CREATE_COMPETITION', 'DELETE_COMPETITION']
);
```

### `getUserPermissions(userId)`

Get all permissions for a user across all their roles.

```javascript
const permissions = await PermissionService.getUserPermissions(userId);
// Returns: Array of permission objects with scope
```

## API Endpoints

### Role Management

#### Assign Role to User
```http
POST /api/roles/assign
Content-Type: application/json

{
  "userId": "user-id",
  "roleName": "creator",
  "scope": { "competitionId": "123" },
  "expiresAt": 1704067200000
}
```

#### Remove Role from User
```http
DELETE /api/roles/remove
Content-Type: application/json

{
  "userId": "user-id",
  "roleName": "creator",
  "scope": { "competitionId": "123" }
}
```

#### Get User's Roles
```http
GET /api/users/:userId/roles
```

Response:
```json
{
  "userId": "user-id",
  "roles": [
    {
      "id": "role-assignment-id",
      "roleName": "creator",
      "displayName": "Creator",
      "scope": { "competitionId": "123" },
      "assignedAt": 1234567890,
      "expiresAt": null
    }
  ]
}
```

#### Check if User Has Role
```http
GET /api/users/:userId/roles/check?roleName=creator&scope={"competitionId":"123"}
```

### Permission Management

#### List All Permissions
```http
GET /api/permissions
GET /api/permissions?category=competition
```

#### Get Role Permissions
```http
GET /api/roles/:roleId/permissions
```

#### Get User Permissions
```http
GET /api/users/:userId/permissions
```

#### Check User Permission
```http
POST /api/permissions/check
Content-Type: application/json

{
  "userId": "user-id",
  "permission": "CREATE_COMPETITION",
  "scope": { "competitionId": "123" }
}
```

Response:
```json
{
  "hasPermission": true,
  "userId": "user-id",
  "permission": "CREATE_COMPETITION",
  "scope": { "competitionId": "123" }
}
```

## Using the Permission Policy

Protect routes with the `requirePermission` policy:

```javascript
// In config/routes.js or controller configuration
'POST /api/competitions': {
  controller: 'CompetitionController',
  action: 'create',
  policy: 'requirePermission',
  permission: 'CREATE_COMPETITION'
}
```

The policy will:
1. Check if user is authenticated
2. Extract permission from route config
3. Extract scope from request body/query
4. Call `PermissionService.checkPermission()`
5. Return 403 if permission denied

## Usage Examples

### Example 1: Basic Permission Check in Controller

```javascript
// In CompetitionController.js
create: async function(req, res) {
  const userId = req.user.id;
  
  // Check permission
  const canCreate = await PermissionService.checkPermission(
    userId,
    'CREATE_COMPETITION'
  );
  
  if (!canCreate) {
    return res.forbidden({
      error: 'You do not have permission to create competitions'
    });
  }
  
  // Create competition...
}
```

### Example 2: Scoped Permission Check

```javascript
// In CompetitionController.js
edit: async function(req, res) {
  const userId = req.user.id;
  const competitionId = req.params.id;
  
  // Check if user can edit this specific competition
  const canEdit = await PermissionService.checkPermission(
    userId,
    'EDIT_COMPETITION',
    { competitionId: competitionId }
  );
  
  if (!canEdit) {
    return res.forbidden({
      error: 'You do not have permission to edit this competition'
    });
  }
  
  // Edit competition...
}
```

### Example 3: Assign Scoped Role

```javascript
// Make a user a creator for a specific competition
await RoleController.assign({
  body: {
    userId: 'user-123',
    roleName: 'creator',
    scope: { competitionId: 'comp-456' }
  }
});

// Now user-123 has creator permissions only for comp-456
// They can edit comp-456 but not other competitions
```

### Example 4: Check Multiple Permissions

```javascript
// Check if user can manage a competition
const canManage = await PermissionService.checkAllPermissions(
  userId,
  ['EDIT_COMPETITION', 'DELETE_COMPETITION', 'VIEW_SUBMISSIONS'],
  { competitionId: competitionId }
);
```

## Scope Validation

Scopes allow fine-grained access control. When checking permissions with a scope:

1. **User's role scope** (from UserRole): `{ competitionId: "123" }`
2. **Resource scope** (from request): `{ competitionId: "123" }`

The permission is granted only if:
- All keys in resource scope exist in role scope
- All values match

**Examples:**

| Role Scope | Resource Scope | Result |
|------------|----------------|--------|
| `null` | `{ competitionId: "123" }` | ✓ Pass (global role) |
| `{ competitionId: "123" }` | `{ competitionId: "123" }` | ✓ Pass (exact match) |
| `{ competitionId: "123" }` | `{ competitionId: "456" }` | ✗ Fail (different competition) |
| `{ competitionId: "123" }` | `null` | ✓ Pass (no scope validation needed) |

## Admin Override

Users with the `admin` role have **all permissions** automatically, regardless of RolePermission mappings. This is implemented in:

```javascript
// In PermissionService.checkPermission()
if (userRole.role.name === 'admin') {
  return true; // Admin has all permissions
}
```

## Best Practices

### 1. Use Scoped Roles
When assigning creator or admin roles for specific resources:
```javascript
await UserRole.create({
  user: userId,
  role: creatorRoleId,
  scope: { competitionId: competitionId }
});
```

### 2. Check Permissions in Controllers
Always verify permissions before performing sensitive actions:
```javascript
const hasPermission = await PermissionService.checkPermission(
  req.user.id,
  'DELETE_COMPETITION',
  { competitionId: req.params.id }
);
```

### 3. Use Policies for Standard Routes
For standard CRUD operations, use the policy:
```javascript
'DELETE /api/competitions/:id': {
  controller: 'CompetitionController',
  action: 'destroy',
  policy: 'requirePermission',
  permission: 'DELETE_COMPETITION'
}
```

### 4. Handle Multiple Roles
Users can have multiple roles. Design your logic to handle this:
```javascript
// User might be participant globally + creator for specific competition
// Check most specific permission first
```

### 5. Set Expiration for Temporary Roles
For time-limited access:
```javascript
await RoleController.assign({
  userId: userId,
  roleName: 'creator',
  expiresAt: Date.now() + (30 * 24 * 60 * 60 * 1000) // 30 days
});
```

## Testing Permission System

### Test 1: Basic Permission Check
```bash
# Create a user
# Assign participant role
# Check if they can submit videos
curl -X POST http://localhost:1337/api/permissions/check \
  -H "Content-Type: application/json" \
  -d '{"userId":"user-id","permission":"SUBMIT_VIDEO"}'
```

### Test 2: Scoped Permission
```bash
# Assign creator role for competition-123
# Check if they can edit competition-123
curl -X POST http://localhost:1337/api/permissions/check \
  -H "Content-Type: application/json" \
  -d '{
    "userId":"user-id",
    "permission":"EDIT_COMPETITION",
    "scope":{"competitionId":"123"}
  }'
```

### Test 3: Get User Permissions
```bash
curl http://localhost:1337/api/users/user-id/permissions
```

## Database Schema

The permission system uses 5 tables:

```
users
├── roles (via user_roles)
    ├── permissions (via role_permissions)

user_roles
├── user (FK → users.id)
├── role (FK → roles.id)
└── scope (JSON)

role_permissions
├── role (FK → roles.id)
└── permission (FK → permissions.id)
```

## Summary

✅ **Implemented:**
- Permission model with categories
- RolePermission mapping model
- Multi-role support with scopes
- PermissionService with helper functions
- Permission checking with scope validation
- API endpoints for role/permission management
- Policy for route protection
- Automatic seeding of default permissions and mappings

✅ **Features:**
- Users can have multiple roles
- Roles can be scoped to specific resources
- Fine-grained permission control
- Admin has all permissions
- Role expiration support
- Permission checking with scope validation

✅ **Ready to use in your application!**
