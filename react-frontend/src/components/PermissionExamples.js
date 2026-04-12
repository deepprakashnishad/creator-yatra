/**
 * Permission Examples Component
 * 
 * This component demonstrates various ways to use the permission system
 * in the frontend. You can import and use it as a reference or in a 
 * documentation/demo page.
 */

import React from 'react';
import { useAuth } from '../context/AuthContext';
import PermissionGuard from '../components/PermissionGuard';

const PermissionExamples = () => {
  const { 
    user, 
    roles, 
    permissions, 
    hasPermission, 
    hasAnyPermission,
    hasAllPermissions,
    hasRole,
    isAdmin 
  } = useAuth();

  return (
    <div className="permission-examples">
      <h1>Permission System Examples</h1>

      {/* Example 1: Display Current User Info */}
      <section className="example-section">
        <h2>Current User Information</h2>
        <div className="info-box">
          <p><strong>Name:</strong> {user?.name}</p>
          <p><strong>Email:</strong> {user?.email}</p>
          <p><strong>Roles:</strong> {roles.map(r => r.displayName).join(', ')}</p>
          <p><strong>Permissions:</strong> {permissions.length}</p>
          <p><strong>Is Admin:</strong> {isAdmin() ? 'Yes' : 'No'}</p>
        </div>
      </section>

      {/* Example 2: Single Permission Check */}
      <section className="example-section">
        <h2>Example 2: Single Permission</h2>
        <p>Only users with CREATE_COMPETITION permission see this button:</p>
        
        <PermissionGuard permission="CREATE_COMPETITION">
          <button className="btn-primary">Create Competition</button>
        </PermissionGuard>
        
        <p className="result">
          You {hasPermission('CREATE_COMPETITION') ? 'CAN' : 'CANNOT'} create competitions
        </p>
      </section>

      {/* Example 3: Multiple Permissions (Any) */}
      <section className="example-section">
        <h2>Example 3: Multiple Permissions (Any)</h2>
        <p>Visible if user has EDIT_COMPETITION OR DELETE_COMPETITION:</p>
        
        <PermissionGuard permissions={['EDIT_COMPETITION', 'DELETE_COMPETITION']}>
          <button className="btn-secondary">Manage Competition</button>
        </PermissionGuard>
        
        <p className="result">
          You {hasAnyPermission(['EDIT_COMPETITION', 'DELETE_COMPETITION']) ? 'CAN' : 'CANNOT'} manage competitions
        </p>
      </section>

      {/* Example 4: Multiple Permissions (All) */}
      <section className="example-section">
        <h2>Example 4: Multiple Permissions (All Required)</h2>
        <p>Visible only if user has BOTH JUDGE_VIDEO AND DELETE_SUBMISSION:</p>
        
        <PermissionGuard 
          permissions={['JUDGE_VIDEO', 'DELETE_SUBMISSION']} 
          requireAll={true}
        >
          <button className="btn-danger">Advanced Moderation</button>
        </PermissionGuard>
        
        <p className="result">
          You {hasAllPermissions(['JUDGE_VIDEO', 'DELETE_SUBMISSION']) ? 'HAVE' : 'DO NOT HAVE'} full moderation access
        </p>
      </section>

      {/* Example 5: Role-Based Rendering */}
      <section className="example-section">
        <h2>Example 5: Role-Based Access</h2>
        <p>Only admins see this section:</p>
        
        <PermissionGuard role="admin">
          <div className="admin-panel">
            <h3>Admin Panel</h3>
            <p>Welcome to the admin dashboard!</p>
            <button>System Settings</button>
          </div>
        </PermissionGuard>
        
        <p className="result">
          You {hasRole('admin') ? 'HAVE' : 'DO NOT HAVE'} admin access
        </p>
      </section>

      {/* Example 6: Permission with Fallback */}
      <section className="example-section">
        <h2>Example 6: Fallback UI</h2>
        <p>Shows different UI based on permission:</p>
        
        <PermissionGuard 
          permission="CREATE_COMPETITION"
          fallback={
            <div className="fallback-message">
              ⚠️ You need creator privileges to create competitions.
              <a href="/upgrade">Upgrade Now</a>
            </div>
          }
        >
          <button className="btn-primary">Create Competition</button>
        </PermissionGuard>
      </section>

      {/* Example 7: Inline Permission Checks */}
      <section className="example-section">
        <h2>Example 7: Inline Conditional Logic</h2>
        <p>Using hasPermission() in conditional rendering:</p>
        
        <div>
          {hasPermission('SUBMIT_VIDEO') && (
            <div className="info-box success">
              ✅ You can submit videos to competitions
            </div>
          )}
          
          {!hasPermission('SUBMIT_VIDEO') && (
            <div className="info-box error">
              ❌ You cannot submit videos
            </div>
          )}
        </div>
      </section>

      {/* Example 8: Dynamic Button Text */}
      <section className="example-section">
        <h2>Example 8: Conditional Button Text</h2>
        <p>Button text changes based on role:</p>
        
        {hasPermission('EDIT_COMPETITION') && (
          <button className="btn-secondary">
            {isAdmin() ? '🔧 Admin Edit' : '✏️ Edit Competition'}
          </button>
        )}
      </section>

      {/* Example 9: Permission List */}
      <section className="example-section">
        <h2>Example 9: Your Permissions</h2>
        <p>All permissions you currently have:</p>
        
        <div className="permission-list">
          {permissions.length > 0 ? (
            <ul>
              {permissions.map((perm, index) => (
                <li key={index}>
                  <span className="permission-badge">
                    {perm.displayName || perm.name}
                  </span>
                  {perm.scope && (
                    <span className="scope-info">
                      (Scoped: {JSON.stringify(perm.scope)})
                    </span>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="no-permissions">No permissions assigned</p>
          )}
        </div>
      </section>

      {/* Example 10: Nested Permission Checks */}
      <section className="example-section">
        <h2>Example 10: Nested Permissions</h2>
        <p>Multiple levels of permission checking:</p>
        
        <PermissionGuard permission="VIEW_SUBMISSIONS">
          <div className="submissions-panel">
            <h3>Video Submissions</h3>
            <p>You can view submissions</p>
            
            <PermissionGuard permission="JUDGE_VIDEO">
              <button className="btn-primary">Judge Submissions</button>
            </PermissionGuard>
            
            <PermissionGuard permission="DELETE_SUBMISSION">
              <button className="btn-danger">Delete Submission</button>
            </PermissionGuard>
          </div>
        </PermissionGuard>
      </section>

      {/* Example 11: Permission-Based Sections */}
      <section className="example-section">
        <h2>Example 11: Feature Sections by Permission</h2>
        <div className="feature-grid">
          
          <PermissionGuard permission="CREATE_COMPETITION">
            <div className="feature-card">
              <h4>Create</h4>
              <p>Start new competitions</p>
            </div>
          </PermissionGuard>
          
          <PermissionGuard permission="MANAGE_USERS">
            <div className="feature-card">
              <h4>User Management</h4>
              <p>Manage user accounts</p>
            </div>
          </PermissionGuard>
          
          <PermissionGuard permission="VIEW_ANALYTICS">
            <div className="feature-card">
              <h4>Analytics</h4>
              <p>View insights and reports</p>
            </div>
          </PermissionGuard>
          
          <PermissionGuard permission="SYSTEM_CONFIG">
            <div className="feature-card">
              <h4>System Config</h4>
              <p>Configure system settings</p>
            </div>
          </PermissionGuard>
        </div>
      </section>

      {/* Example 12: Permission Matrix */}
      <section className="example-section">
        <h2>Example 12: Permission Matrix</h2>
        <table className="permission-matrix">
          <thead>
            <tr>
              <th>Permission</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {[
              'CREATE_COMPETITION',
              'EDIT_COMPETITION',
              'DELETE_COMPETITION',
              'VIEW_COMPETITIONS',
              'SUBMIT_VIDEO',
              'VIEW_SUBMISSIONS',
              'JUDGE_VIDEO',
              'DELETE_SUBMISSION',
              'MANAGE_USERS',
              'ASSIGN_ROLES',
              'VIEW_ANALYTICS',
              'SYSTEM_CONFIG'
            ].map(perm => (
              <tr key={perm}>
                <td>{perm.replace(/_/g, ' ')}</td>
                <td>
                  {hasPermission(perm) ? (
                    <span className="status-granted">✅ Granted</span>
                  ) : (
                    <span className="status-denied">❌ Denied</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* Styling */}
      <style jsx>{`
        .permission-examples {
          max-width: 1000px;
          margin: 0 auto;
          padding: 20px;
        }

        .example-section {
          margin-bottom: 40px;
          padding: 20px;
          background: white;
          border-radius: 8px;
          box-shadow: 0 2px 4px rgba(0,0,0,0.1);
        }

        .example-section h2 {
          color: #667eea;
          margin-top: 0;
          margin-bottom: 15px;
        }

        .info-box {
          background: #f5f7fa;
          padding: 15px;
          border-radius: 6px;
          margin: 10px 0;
        }

        .info-box.success {
          background: #d4edda;
          color: #155724;
          border-left: 4px solid #28a745;
        }

        .info-box.error {
          background: #f8d7da;
          color: #721c24;
          border-left: 4px solid #dc3545;
        }

        .result {
          margin-top: 10px;
          padding: 10px;
          background: #e8ecf3;
          border-radius: 4px;
          font-weight: 500;
        }

        .fallback-message {
          padding: 15px;
          background: #fff3cd;
          border: 1px solid #ffc107;
          border-radius: 6px;
          color: #856404;
        }

        .fallback-message a {
          color: #667eea;
          font-weight: 600;
          margin-left: 10px;
        }

        .permission-list ul {
          list-style: none;
          padding: 0;
        }

        .permission-list li {
          padding: 8px;
          margin: 5px 0;
          background: #f5f7fa;
          border-radius: 4px;
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .permission-badge {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          padding: 4px 12px;
          border-radius: 12px;
          font-size: 12px;
          font-weight: 600;
        }

        .scope-info {
          font-size: 12px;
          color: #666;
          font-style: italic;
        }

        .feature-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 15px;
          margin-top: 15px;
        }

        .feature-card {
          background: linear-gradient(135deg, #667eea10 0%, #764ba210 100%);
          padding: 20px;
          border-radius: 8px;
          border: 2px solid #667eea;
          text-align: center;
        }

        .feature-card h4 {
          margin: 0 0 10px 0;
          color: #667eea;
        }

        .permission-matrix {
          width: 100%;
          border-collapse: collapse;
          margin-top: 15px;
        }

        .permission-matrix th,
        .permission-matrix td {
          padding: 12px;
          text-align: left;
          border-bottom: 1px solid #e1e4e8;
        }

        .permission-matrix th {
          background: #667eea;
          color: white;
          font-weight: 600;
        }

        .status-granted {
          color: #28a745;
          font-weight: 600;
        }

        .status-denied {
          color: #dc3545;
          font-weight: 600;
        }

        .btn-primary, .btn-secondary, .btn-danger {
          padding: 10px 20px;
          border: none;
          border-radius: 6px;
          font-size: 14px;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.2s;
        }

        .btn-primary {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
        }

        .btn-secondary {
          background: #6c757d;
          color: white;
        }

        .btn-danger {
          background: #dc3545;
          color: white;
        }

        .admin-panel {
          background: linear-gradient(135deg, #667eea10 0%, #764ba210 100%);
          padding: 20px;
          border-radius: 8px;
          border: 2px solid #667eea;
        }

        .admin-panel h3 {
          color: #667eea;
          margin-top: 0;
        }
      `}</style>
    </div>
  );
};

export default PermissionExamples;
