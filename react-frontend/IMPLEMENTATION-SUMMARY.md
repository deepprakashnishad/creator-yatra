# Frontend Permission System Implementation Summary

## What Was Implemented

This implementation completes the frontend integration with the backend RBAC (Role-Based Access Control) system.

### 1. Enhanced AuthContext (`src/context/AuthContext.js`)

**New State Variables:**
- `roles` - Array of user roles with scope information
- `permissions` - Array of user permissions with scope information

**New Methods:**
- `hasPermission(permissionName, scope)` - Check if user has a specific permission
- `hasAnyPermission(permissionNames)` - Check if user has any of the specified permissions
- `hasAllPermissions(permissionNames)` - Check if user has all specified permissions
- `hasRole(roleName, scope)` - Check if user has a specific role
- `isAdmin()` - Check if user is an admin
- `refreshPermissions()` - Manually refresh roles and permissions from backend

**Automatic Features:**
- Fetches user roles and permissions on login/register/OAuth
- Caches roles and permissions in localStorage
- Loads cached data on page refresh for faster initial render
- Refreshes data in background after loading from cache

### 2. PermissionGuard Component (`src/components/PermissionGuard.js`)

A reusable component for conditional rendering based on permissions/roles.

**Props:**
- `permission` - Single permission to check
- `permissions` - Array of permissions to check
- `role` - Role to check
- `scope` - Optional scope for permission/role validation
- `requireAll` - For multiple permissions, require all (default: any)
- `fallback` - Optional component to render when not authorized
- `children` - Component to render when authorized

**Usage:**
```jsx
<PermissionGuard permission="CREATE_COMPETITION">
  <button>Create Competition</button>
</PermissionGuard>
```

### 3. Updated DashboardPage (`src/pages/DashboardPage.js`)

**Changes:**
- Fixed user field names (`name` instead of `fullName`, `profileImage` instead of `profilePicture`)
- Display user roles as badges (supports multiple roles)
- Show permission count
- Added permission-based action buttons:
  - Create Competition (requires `CREATE_COMPETITION` permission)
  - View All Competitions (requires `VIEW_COMPETITIONS` permission)
  - Submit Video (requires `SUBMIT_VIDEO` permission)
  - View All Submissions (requires `VIEW_SUBMISSIONS` permission)
- Added admin-only panel with:
  - Manage Users (requires `MANAGE_USERS` permission)
  - Assign Roles (requires `ASSIGN_ROLES` permission)
  - View Analytics (requires `VIEW_ANALYTICS` permission)
  - System Configuration (requires `SYSTEM_CONFIG` permission)

### 4. Enhanced Styles (`src/pages/DashboardPage.css`)

**New Styles:**
- `.role-badges` - Container for multiple role badges
- `.card-actions` - Container for action buttons
- `.action-button` - Base action button style
- `.action-button.primary` - Primary action button with gradient
- `.admin-card` - Special styling for admin panel

### 5. Comprehensive Documentation

**PERMISSION-UI-GUIDE.md** - Complete guide including:
- Overview of the permission system
- AuthContext API reference
- PermissionGuard component documentation
- 5 detailed usage examples
- 8 best practices
- List of all 15 available permissions
- Default role permissions
- Troubleshooting guide

## How It Works

### Flow Diagram

```
User Login/OAuth
    ↓
JWT Token Generated
    ↓
AuthContext.login/loginWithToken
    ↓
Store user in state
    ↓
Fetch roles from /api/users/:id/roles
    ↓
Fetch permissions from /api/users/:id/permissions
    ↓
Store roles & permissions in state + localStorage
    ↓
UI re-renders with permission-based components
    ↓
PermissionGuard checks permissions
    ↓
Show/hide UI elements accordingly
```

### Backend Integration

The frontend calls these backend APIs:

1. **GET /api/users/:id/roles**
   - Controller: `RoleController.getUserRoles()`
   - Returns: Array of roles with scope information
   - Format: `[{ roleName: 'creator', displayName: 'Creator', scope: {...} }]`

2. **GET /api/users/:id/permissions**
   - Controller: `PermissionController.getUserPermissions()`
   - Returns: Flattened array of all user permissions
   - Format: `[{ name: 'CREATE_COMPETITION', displayName: 'Create Competition', scope: {...} }]`

## Testing the Implementation

### 1. Test Role and Permission Loading

```javascript
// Open browser console after login
const { roles, permissions } = useAuth();
console.log('User Roles:', roles);
console.log('User Permissions:', permissions);
```

Expected output for a **creator**:
```javascript
Roles: [
  {
    roleName: 'creator',
    displayName: 'Creator',
    scope: null,
    assignedAt: '2024-01-15T10:30:00.000Z',
    isActive: true
  }
]

Permissions: [
  { name: 'CREATE_COMPETITION', displayName: 'Create Competition' },
  { name: 'EDIT_COMPETITION', displayName: 'Edit Competition' },
  { name: 'VIEW_COMPETITIONS', displayName: 'View Competitions' },
  { name: 'SUBMIT_VIDEO', displayName: 'Submit Video' },
  { name: 'VIEW_SUBMISSIONS', displayName: 'View Submissions' }
]
```

Expected output for a **participant**:
```javascript
Roles: [
  {
    roleName: 'participant',
    displayName: 'Participant',
    scope: null,
    assignedAt: '2024-01-15T10:30:00.000Z',
    isActive: true
  }
]

Permissions: [
  { name: 'VIEW_COMPETITIONS', displayName: 'View Competitions' },
  { name: 'SUBMIT_VIDEO', displayName: 'Submit Video' }
]
```

Expected output for an **admin**:
```javascript
Roles: [
  {
    roleName: 'admin',
    displayName: 'Administrator',
    scope: null,
    assignedAt: '2024-01-15T10:30:00.000Z',
    isActive: true
  }
]

Permissions: [
  // All 15 permissions
  { name: 'CREATE_COMPETITION', displayName: 'Create Competition' },
  { name: 'EDIT_COMPETITION', displayName: 'Edit Competition' },
  { name: 'DELETE_COMPETITION', displayName: 'Delete Competition' },
  { name: 'VIEW_COMPETITIONS', displayName: 'View Competitions' },
  { name: 'MANAGE_COMPETITION', displayName: 'Manage Competition' },
  { name: 'SUBMIT_VIDEO', displayName: 'Submit Video' },
  { name: 'VIEW_SUBMISSIONS', displayName: 'View Submissions' },
  { name: 'JUDGE_VIDEO', displayName: 'Judge Video' },
  { name: 'DELETE_SUBMISSION', displayName: 'Delete Submission' },
  { name: 'MANAGE_USERS', displayName: 'Manage Users' },
  { name: 'ASSIGN_ROLES', displayName: 'Assign Roles' },
  { name: 'VIEW_USERS', displayName: 'View Users' },
  { name: 'MANAGE_PERMISSIONS', displayName: 'Manage Permissions' },
  { name: 'VIEW_ANALYTICS', displayName: 'View Analytics' },
  { name: 'SYSTEM_CONFIG', displayName: 'System Configuration' }
]
```

### 2. Test hasPermission Helper

```javascript
const { hasPermission } = useAuth();

// Test single permission
console.log('Can create competition:', hasPermission('CREATE_COMPETITION'));
console.log('Can delete:', hasPermission('DELETE_COMPETITION'));

// Test with scope
console.log('Can edit competition 123:', 
  hasPermission('EDIT_COMPETITION', { competitionId: '123' })
);
```

### 3. Test Role Helpers

```javascript
const { hasRole, isAdmin } = useAuth();

console.log('Is creator:', hasRole('creator'));
console.log('Is admin:', isAdmin());
console.log('Is participant:', hasRole('participant'));
```

### 4. Visual Testing on Dashboard

After logging in, you should see:

**As a Participant:**
- ✅ Profile card showing "Participant" role
- ✅ "View All Competitions" button
- ✅ "Submit Video" button
- ❌ NO "Create Competition" button (permission denied)
- ❌ NO Admin Panel (role denied)

**As a Creator:**
- ✅ Profile card showing "Creator" role
- ✅ "Create Competition" button
- ✅ "View All Competitions" button
- ✅ "Submit Video" button
- ✅ "View All Submissions" button
- ❌ NO Admin Panel (role denied)

**As an Admin:**
- ✅ Profile card showing "Administrator" role
- ✅ ALL action buttons visible
- ✅ Admin Panel visible with 4 buttons:
  - Manage Users
  - Assign Roles
  - View Analytics
  - System Configuration

### 5. Test LocalStorage Caching

1. Login as any user
2. Check localStorage:
```javascript
localStorage.getItem('userRoles');
localStorage.getItem('userPermissions');
```

3. Refresh the page
4. The roles and permissions should load immediately from cache
5. Fresh data is fetched in the background

### 6. Test Permission Refresh

```javascript
const { refreshPermissions } = useAuth();

// After role/permission changes
await refreshPermissions();
console.log('Permissions refreshed!');
```

## Common Scenarios

### Scenario 1: User Needs Creator Access

1. User logs in as participant
2. Sees limited options (no "Create Competition" button)
3. Admin assigns creator role via backend
4. User calls `refreshPermissions()` or logs out and back in
5. Now sees "Create Competition" button

### Scenario 2: Scoped Permission (Competition-Specific)

```jsx
// User is creator of competition 123
// Backend assigns: role='creator', scope={ competitionId: '123' }

// This WILL show (user can edit their competition)
<PermissionGuard 
  permission="EDIT_COMPETITION" 
  scope={{ competitionId: '123' }}
>
  <button>Edit</button>
</PermissionGuard>

// This WON'T show (different competition)
<PermissionGuard 
  permission="EDIT_COMPETITION" 
  scope={{ competitionId: '456' }}
>
  <button>Edit</button>
</PermissionGuard>
```

### Scenario 3: Conditional Button Text

```jsx
const ActionButton = () => {
  const { hasPermission, hasRole } = useAuth();

  if (!hasPermission('EDIT_COMPETITION')) {
    return null; // No button if no permission
  }

  return (
    <button>
      {hasRole('admin') ? 'Admin Edit' : 'Edit Competition'}
    </button>
  );
};
```

## Next Steps

### Recommended Enhancements

1. **Protected Routes** - Create route guards:
```jsx
<Route
  path="/admin"
  element={
    <PermissionGuard role="admin" fallback={<Navigate to="/dashboard" />}>
      <AdminPage />
    </PermissionGuard>
  }
/>
```

2. **Permission-Based Navigation** - Update navigation menu to only show accessible links

3. **Loading State UI** - Add skeleton loaders while permissions are loading

4. **Error Boundaries** - Handle permission fetch failures gracefully

5. **Real-Time Updates** - Use WebSockets to update permissions when admin changes them

6. **Permission Tooltips** - Show why a button is disabled:
```jsx
<Tooltip text="Requires creator role">
  <PermissionGuard permission="CREATE_COMPETITION" fallback={
    <button disabled>Create Competition</button>
  }>
    <button>Create Competition</button>
  </PermissionGuard>
</Tooltip>
```

## Files Modified/Created

### Created:
1. `react-frontend/src/components/PermissionGuard.js` - Permission guard component
2. `react-frontend/PERMISSION-UI-GUIDE.md` - Complete usage guide
3. `react-frontend/IMPLEMENTATION-SUMMARY.md` - This file

### Modified:
1. `react-frontend/src/context/AuthContext.js` - Added roles, permissions, and helper methods
2. `react-frontend/src/pages/DashboardPage.js` - Added permission-based UI
3. `react-frontend/src/pages/DashboardPage.css` - Added new styles

## Backend Requirements

Ensure these backend endpoints are working:

1. **GET /api/users/:id/roles** - RoleController.getUserRoles()
2. **GET /api/users/:id/permissions** - PermissionController.getUserPermissions()

Both should be protected with `isAuthenticated` policy.

## Support

For issues or questions:
- Check [PERMISSION-UI-GUIDE.md](./PERMISSION-UI-GUIDE.md) for detailed usage
- Check [HASPERMISSION-POLICY.md](../sails-backend/HASPERMISSION-POLICY.md) for backend policy
- Check [PERMISSION-SYSTEM.md](../sails-backend/PERMISSION-SYSTEM.md) for system overview
