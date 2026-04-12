# Frontend Permission-Based UI System

This document explains how to use the permission-based UI system in the React frontend to conditionally render components based on user roles and permissions.

## Table of Contents

1. [Overview](#overview)
2. [AuthContext API](#authcontext-api)
3. [PermissionGuard Component](#permissionguard-component)
4. [Usage Examples](#usage-examples)
5. [Best Practices](#best-practices)

## Overview

The frontend permission system integrates with the backend RBAC (Role-Based Access Control) to provide:

- **Role-based rendering**: Show/hide UI elements based on user roles
- **Permission-based rendering**: Control UI visibility based on specific permissions
- **Scope-aware checks**: Validate permissions with resource-specific scopes
- **Helper functions**: Easy-to-use hooks for permission checks

### Key Features

- ✅ Automatic role and permission fetching on login
- ✅ LocalStorage caching for persistence
- ✅ Permission validation with scope support
- ✅ Reusable PermissionGuard component
- ✅ Multiple permission checking helpers (any, all)
- ✅ Admin role detection

## AuthContext API

The `AuthContext` provides authentication state and permission checking methods.

### State Variables

```javascript
const {
  user,              // User object {id, name, email, profileImage, ...}
  roles,             // Array of user roles with scope
  permissions,       // Array of user permissions with scope
  isAuthenticated,   // Boolean authentication status
  loading,           // Boolean loading state
} = useAuth();
```

### Permission Helper Methods

#### `hasPermission(permissionName, scope)`

Check if user has a specific permission.

```javascript
const { hasPermission } = useAuth();

// Simple permission check
if (hasPermission('CREATE_COMPETITION')) {
  // Show create button
}

// Permission check with scope
if (hasPermission('EDIT_COMPETITION', { competitionId: '123' })) {
  // Show edit button for this competition
}
```

**Parameters:**
- `permissionName` (string): Name of the permission (e.g., 'CREATE_COMPETITION')
- `scope` (object, optional): Resource scope to validate (e.g., `{ competitionId: '123' }`)

**Returns:** `boolean`

#### `hasAnyPermission(permissionNames)`

Check if user has at least one of the specified permissions.

```javascript
const { hasAnyPermission } = useAuth();

if (hasAnyPermission(['EDIT_COMPETITION', 'DELETE_COMPETITION'])) {
  // User can edit OR delete
}
```

**Parameters:**
- `permissionNames` (array): Array of permission names

**Returns:** `boolean`

#### `hasAllPermissions(permissionNames)`

Check if user has all of the specified permissions.

```javascript
const { hasAllPermissions } = useAuth();

if (hasAllPermissions(['EDIT_COMPETITION', 'MANAGE_COMPETITION'])) {
  // User can edit AND manage
}
```

**Parameters:**
- `permissionNames` (array): Array of permission names

**Returns:** `boolean`

### Role Helper Methods

#### `hasRole(roleName, scope)`

Check if user has a specific role.

```javascript
const { hasRole } = useAuth();

if (hasRole('creator')) {
  // Show creator-specific UI
}
```

**Parameters:**
- `roleName` (string): Name of the role (e.g., 'admin', 'creator', 'participant')
- `scope` (object, optional): Resource scope to validate

**Returns:** `boolean`

#### `isAdmin()`

Check if user is an admin.

```javascript
const { isAdmin } = useAuth();

if (isAdmin()) {
  // Show admin panel
}
```

**Returns:** `boolean`

### Other Methods

#### `refreshPermissions()`

Manually refresh user roles and permissions from the backend.

```javascript
const { refreshPermissions } = useAuth();

// After role assignment or permission change
await refreshPermissions();
```

## PermissionGuard Component

The `PermissionGuard` component conditionally renders children based on permissions or roles.

### Props

| Prop | Type | Description |
|------|------|-------------|
| `permission` | string | Single permission to check |
| `permissions` | array | Multiple permissions to check |
| `role` | string | Role to check |
| `scope` | object | Optional scope for validation |
| `requireAll` | boolean | If true with `permissions`, requires all (default: false) |
| `fallback` | component | Optional component to render if unauthorized |
| `children` | component | Component to render if authorized |

### Basic Examples

#### Single Permission

```jsx
<PermissionGuard permission="CREATE_COMPETITION">
  <button>Create Competition</button>
</PermissionGuard>
```

#### Multiple Permissions (Any)

```jsx
<PermissionGuard permissions={["EDIT_COMPETITION", "DELETE_COMPETITION"]}>
  <button>Manage Competition</button>
</PermissionGuard>
```

#### Multiple Permissions (All)

```jsx
<PermissionGuard 
  permissions={["EDIT_COMPETITION", "SUBMIT_VIDEO"]} 
  requireAll={true}
>
  <button>Advanced Actions</button>
</PermissionGuard>
```

#### Role-Based Rendering

```jsx
<PermissionGuard role="admin">
  <AdminPanel />
</PermissionGuard>
```

#### With Fallback

```jsx
<PermissionGuard 
  permission="CREATE_COMPETITION"
  fallback={<div>You need creator privileges</div>}
>
  <button>Create Competition</button>
</PermissionGuard>
```

#### With Scope

```jsx
<PermissionGuard 
  permission="EDIT_COMPETITION" 
  scope={{ competitionId: competition.id }}
>
  <button>Edit This Competition</button>
</PermissionGuard>
```

## Usage Examples

### Example 1: Dashboard with Permission-Based Actions

```jsx
import React from 'react';
import { useAuth } from '../context/AuthContext';
import PermissionGuard from '../components/PermissionGuard';

const Dashboard = () => {
  const { user, roles, permissions } = useAuth();

  return (
    <div>
      <h1>Welcome, {user?.name}</h1>
      
      {/* Show user roles */}
      <div>
        <h3>Your Roles:</h3>
        {roles.map((role, index) => (
          <span key={index} className="role-badge">
            {role.displayName}
          </span>
        ))}
      </div>

      {/* Permission-based buttons */}
      <div className="actions">
        <PermissionGuard permission="CREATE_COMPETITION">
          <button>Create Competition</button>
        </PermissionGuard>

        <PermissionGuard permission="SUBMIT_VIDEO">
          <button>Submit Video</button>
        </PermissionGuard>

        <PermissionGuard permission="VIEW_ANALYTICS">
          <button>View Analytics</button>
        </PermissionGuard>
      </div>

      {/* Admin-only section */}
      <PermissionGuard role="admin">
        <AdminPanel />
      </PermissionGuard>
    </div>
  );
};
```

### Example 2: Competition Card with Scoped Permissions

```jsx
const CompetitionCard = ({ competition }) => {
  const { hasPermission } = useAuth();

  return (
    <div className="competition-card">
      <h3>{competition.name}</h3>
      <p>{competition.description}</p>

      <div className="actions">
        {/* Anyone with VIEW_SUBMISSIONS can view */}
        <PermissionGuard permission="VIEW_SUBMISSIONS">
          <button>View Submissions</button>
        </PermissionGuard>

        {/* Only if user can edit THIS competition */}
        <PermissionGuard 
          permission="EDIT_COMPETITION"
          scope={{ competitionId: competition.id }}
        >
          <button>Edit</button>
        </PermissionGuard>

        {/* Only if user can delete THIS competition */}
        <PermissionGuard 
          permission="DELETE_COMPETITION"
          scope={{ competitionId: competition.id }}
        >
          <button>Delete</button>
        </PermissionGuard>
      </div>
    </div>
  );
};
```

### Example 3: Navigation Menu with Role-Based Items

```jsx
const NavigationMenu = () => {
  return (
    <nav>
      <ul>
        <li><Link to="/dashboard">Dashboard</Link></li>
        
        <PermissionGuard permission="VIEW_COMPETITIONS">
          <li><Link to="/competitions">Competitions</Link></li>
        </PermissionGuard>

        <PermissionGuard permission="VIEW_SUBMISSIONS">
          <li><Link to="/submissions">Submissions</Link></li>
        </PermissionGuard>

        <PermissionGuard role="admin">
          <li><Link to="/admin">Admin Panel</Link></li>
        </PermissionGuard>

        <PermissionGuard permissions={["MANAGE_USERS", "ASSIGN_ROLES"]}>
          <li><Link to="/users">User Management</Link></li>
        </PermissionGuard>
      </ul>
    </nav>
  );
};
```

### Example 4: Conditional Button Text

```jsx
const CompetitionActions = ({ competition }) => {
  const { hasPermission, hasRole } = useAuth();

  return (
    <div>
      {hasPermission('EDIT_COMPETITION') && (
        <button>
          {hasRole('admin') ? 'Admin Edit' : 'Edit'}
        </button>
      )}

      {hasPermission('DELETE_COMPETITION', { competitionId: competition.id }) && (
        <button className="danger">Delete</button>
      )}
    </div>
  );
};
```

### Example 5: Form Fields Based on Permissions

```jsx
const CompetitionForm = () => {
  const { hasPermission, isAdmin } = useAuth();

  return (
    <form>
      <input name="name" placeholder="Competition Name" required />
      <input name="description" placeholder="Description" required />

      {/* Admin-only field */}
      {isAdmin() && (
        <div>
          <label>Featured Competition</label>
          <input type="checkbox" name="featured" />
        </div>
      )}

      {/* Specific permission field */}
      <PermissionGuard permission="SYSTEM_CONFIG">
        <div>
          <label>System Priority</label>
          <select name="priority">
            <option value="low">Low</option>
            <option value="high">High</option>
          </select>
        </div>
      </PermissionGuard>

      <button type="submit">
        {hasPermission('CREATE_COMPETITION') ? 'Create' : 'Request Review'}
      </button>
    </form>
  );
};
```

## Best Practices

### 1. **Use PermissionGuard for Components**

Prefer using the `PermissionGuard` component for cleaner JSX:

```jsx
// ✅ Good
<PermissionGuard permission="CREATE_COMPETITION">
  <CreateButton />
</PermissionGuard>

// ❌ Avoid (harder to read)
{hasPermission('CREATE_COMPETITION') && <CreateButton />}
```

### 2. **Use Helper Functions for Logic**

Use the helper functions (`hasPermission`, `hasRole`) for conditional logic:

```jsx
// ✅ Good
const canEdit = hasPermission('EDIT_COMPETITION', { competitionId });
if (canEdit) {
  // Perform edit logic
}

// ❌ Avoid wrapping logic in components
```

### 3. **Provide Fallback UI**

Always consider providing fallback UI for better UX:

```jsx
<PermissionGuard 
  permission="CREATE_COMPETITION"
  fallback={
    <div className="info-message">
      Upgrade to Creator to create competitions
    </div>
  }
>
  <button>Create Competition</button>
</PermissionGuard>
```

### 4. **Cache Permission Checks**

For expensive operations, cache permission checks:

```jsx
const MyComponent = () => {
  const { hasPermission } = useAuth();
  
  // ✅ Cache the result
  const canCreate = hasPermission('CREATE_COMPETITION');
  const canEdit = hasPermission('EDIT_COMPETITION');
  const canDelete = hasPermission('DELETE_COMPETITION');

  return (
    <div>
      {canCreate && <CreateButton />}
      {canEdit && <EditButton />}
      {canDelete && <DeleteButton />}
    </div>
  );
};
```

### 5. **Use Scopes for Resource-Specific Permissions**

Always use scopes when checking permissions on specific resources:

```jsx
// ✅ Good - checks if user can edit THIS competition
<PermissionGuard 
  permission="EDIT_COMPETITION"
  scope={{ competitionId: competition.id }}
>
  <button>Edit</button>
</PermissionGuard>

// ❌ Avoid - checks if user has generic edit permission
<PermissionGuard permission="EDIT_COMPETITION">
  <button>Edit</button>
</PermissionGuard>
```

### 6. **Refresh After Role/Permission Changes**

Always refresh permissions after changes:

```jsx
const assignRole = async (userId, roleId) => {
  await api.post(`/users/${userId}/roles`, { roleId });
  
  // Refresh if current user
  if (userId === user.id) {
    await refreshPermissions();
  }
};
```

### 7. **Handle Loading State**

Check loading state before rendering permission-based UI:

```jsx
const MyComponent = () => {
  const { loading, hasPermission } = useAuth();

  if (loading) {
    return <LoadingSpinner />;
  }

  return (
    <div>
      {hasPermission('CREATE_COMPETITION') && <CreateButton />}
    </div>
  );
};
```

### 8. **Don't Rely Solely on Frontend Checks**

**Important:** Frontend permission checks are for UX only. Always validate permissions on the backend using the `hasPermission` policy middleware.

```javascript
// Backend route protection (REQUIRED)
'POST /api/competitions': {
  controller: 'CompetitionController',
  action: 'create',
  policy: ['isAuthenticated', 'hasPermission:CREATE_COMPETITION']
}

// Frontend UI control (UX enhancement)
<PermissionGuard permission="CREATE_COMPETITION">
  <button>Create Competition</button>
</PermissionGuard>
```

## Available Permissions

The system includes 15 default permissions:

### Competition Permissions
- `CREATE_COMPETITION` - Create new competitions
- `EDIT_COMPETITION` - Edit existing competitions
- `DELETE_COMPETITION` - Delete competitions
- `VIEW_COMPETITIONS` - View all competitions
- `MANAGE_COMPETITION` - Full competition management

### Video/Submission Permissions
- `SUBMIT_VIDEO` - Submit videos to competitions
- `VIEW_SUBMISSIONS` - View video submissions
- `JUDGE_VIDEO` - Judge and rate videos
- `DELETE_SUBMISSION` - Delete video submissions

### User Management Permissions
- `MANAGE_USERS` - Manage user accounts
- `ASSIGN_ROLES` - Assign roles to users
- `VIEW_USERS` - View user lists

### System Permissions
- `MANAGE_PERMISSIONS` - Manage permission assignments
- `VIEW_ANALYTICS` - View analytics and reports
- `SYSTEM_CONFIG` - System configuration access

## Default Role Permissions

### Admin Role
- Has ALL permissions

### Creator Role
- `CREATE_COMPETITION`
- `EDIT_COMPETITION`
- `VIEW_COMPETITIONS`
- `SUBMIT_VIDEO`
- `VIEW_SUBMISSIONS`

### Participant Role
- `VIEW_COMPETITIONS`
- `SUBMIT_VIDEO`

## Troubleshooting

### Permissions Not Loading

```javascript
// Check if permissions are fetched
console.log('Permissions:', permissions);
console.log('Roles:', roles);

// Manually refresh
await refreshPermissions();
```

### Permission Check Always Fails

```javascript
// Verify permission exists
console.log('Has permission:', hasPermission('CREATE_COMPETITION'));
console.log('All permissions:', permissions);

// Check spelling - permission names are case-sensitive
// ✅ 'CREATE_COMPETITION'
// ❌ 'create_competition'
// ❌ 'Create_Competition'
```

### Scope Validation Issues

```javascript
// Verify scope format
// ✅ Good
hasPermission('EDIT_COMPETITION', { competitionId: '123' })

// ❌ Wrong
hasPermission('EDIT_COMPETITION', { id: '123' })
hasPermission('EDIT_COMPETITION', '123')
```

## See Also

- [HASPERMISSION-POLICY.md](../sails-backend/HASPERMISSION-POLICY.md) - Backend policy middleware
- [PERMISSION-SYSTEM.md](../sails-backend/PERMISSION-SYSTEM.md) - Complete permission system docs
- [AuthContext.js](./src/context/AuthContext.js) - Auth context implementation
- [PermissionGuard.js](./src/components/PermissionGuard.js) - Permission guard component
