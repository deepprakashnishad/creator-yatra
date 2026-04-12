/**
 * Dashboard Page
 * 
 * Main dashboard view with permission-based UI
 */

import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import AppNavbar from '../components/AppNavbar';
import PermissionGuard from '../components/PermissionGuard';
import authService from '../services/authService';
import healthService from '../services/healthService';
import './DashboardPage.css';

const DashboardPage = () => {
  const { user, roles, permissions, logout, hasRole } = useAuth();
  const navigate = useNavigate();
  const [serverHealth, setServerHealth] = useState(null);
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordMessage, setPasswordMessage] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [passwordLoading, setPasswordLoading] = useState(false);
  const userIsAdmin = hasRole('admin');

  useEffect(() => {
    if (!userIsAdmin) {
      return;
    }

    // Check server health on mount
    const checkHealth = async () => {
      try {
        const health = await healthService.checkHealth();
        setServerHealth(health);
      } catch (error) {
        console.error('Failed to fetch server health:', error);
      }
    };

    checkHealth();
  }, [userIsAdmin]);

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/login');
    } catch (error) {
      console.error('Logout failed:', error);
      // Navigate anyway since local state is cleared
      navigate('/login');
    }
  };

  const handleChangePassword = async (event) => {
    event.preventDefault();
    setPasswordError('');
    setPasswordMessage('');

    if (!oldPassword || !newPassword || !confirmPassword) {
      setPasswordError('Please fill in current password, new password, and confirm password.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError('New password and confirm password do not match.');
      return;
    }

    try {
      setPasswordLoading(true);
      const response = await authService.changePassword(oldPassword, newPassword);
      setPasswordMessage(response.message || 'Password updated successfully.');
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setShowChangePassword(false);
    } catch (error) {
      setPasswordError(
        error.response?.data?.error ||
        error.response?.data?.message ||
        'Unable to change password right now.'
      );
    } finally {
      setPasswordLoading(false);
    }
  };

  const navigationItems = [
    { label: 'Dashboard', to: '/dashboard', isActive: true },
    { label: 'Competitions', to: '/competitions', isActive: false }
  ];

  return (
    <div className="dashboard-page">
      <AppNavbar
        user={user}
        onLogout={handleLogout}
        navigationItems={navigationItems}
        brandTo="/dashboard"
      />

      <div className="dashboard-content">
        <div className="dashboard-header">
          <h1>Dashboard</h1>
          <p>Welcome to your Creator Yatra dashboard</p>
        </div>

        <div className="dashboard-grid">
          {/* User Profile Card */}
          <div className="dashboard-card user-card">
            <h3>Your Profile</h3>
            <div className="user-info">
              {user?.profileImage && (
                <img 
                  src={user.profileImage} 
                  alt="Profile" 
                  className="profile-picture"
                />
              )}
              <div className="user-details">
                <div className="info-item">
                  <span className="label">Name:</span>
                  <span className="value">{user?.name || 'Not set'}</span>
                </div>
                <div className="info-item">
                  <span className="label">Email:</span>
                  <span className="value">{user?.email || 'Not set'}</span>
                </div>
                <div className="info-item">
                  <span className="label">Roles:</span>
                  <div className="role-badges">
                    {roles && roles.length > 0 ? (
                      roles.map((role, index) => (
                        <span key={index} className="role-badge">
                          {role.displayName || role.roleName}
                        </span>
                      ))
                    ) : (
                      <span className="value">No roles assigned</span>
                    )}
                  </div>
                </div>
                <div className="info-item">
                  <span className="label">Permissions:</span>
                  <span className="value">{permissions?.length || 0} permissions</span>
                </div>
                {user?.isEmailVerified && (
                  <div className="info-item">
                    <span className="verified-badge">✓ Email Verified</span>
                  </div>
                )}

                <div className="profile-actions-row">
                  <button
                    type="button"
                    className="action-button"
                    onClick={() => {
                      setShowChangePassword((currentValue) => !currentValue);
                      setPasswordError('');
                      setPasswordMessage('');
                    }}
                  >
                    {showChangePassword ? 'Cancel Password Change' : 'Change Password'}
                  </button>
                </div>

                {passwordMessage && (
                  <div className="inline-success-message" role="status">
                    {passwordMessage}
                  </div>
                )}

                {passwordError && (
                  <div className="inline-error-message" role="alert">
                    {passwordError}
                  </div>
                )}

                {showChangePassword && (
                  <form className="change-password-form" onSubmit={handleChangePassword}>
                    <div className="form-field-group">
                      <label htmlFor="oldPassword">Current Password</label>
                      <input
                        type="password"
                        id="oldPassword"
                        value={oldPassword}
                        onChange={(event) => setOldPassword(event.target.value)}
                        autoComplete="current-password"
                        disabled={passwordLoading}
                        required
                      />
                    </div>

                    <div className="form-field-group">
                      <label htmlFor="newPassword">New Password</label>
                      <input
                        type="password"
                        id="newPassword"
                        value={newPassword}
                        onChange={(event) => setNewPassword(event.target.value)}
                        autoComplete="new-password"
                        disabled={passwordLoading}
                        required
                      />
                    </div>

                    <div className="form-field-group">
                      <label htmlFor="confirmPassword">Confirm New Password</label>
                      <input
                        type="password"
                        id="confirmPassword"
                        value={confirmPassword}
                        onChange={(event) => setConfirmPassword(event.target.value)}
                        autoComplete="new-password"
                        disabled={passwordLoading}
                        required
                      />
                    </div>

                    <button type="submit" className="action-button primary" disabled={passwordLoading}>
                      {passwordLoading ? 'Updating Password...' : 'Update Password'}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>

          {/* Server Status Card - Admin only */}
          {userIsAdmin && (
            <div className="dashboard-card">
              <h3>Server Status</h3>
              {serverHealth ? (
                <div className="health-info">
                  <div className="health-item">
                    <span className="label">Status:</span>
                    <span className={`status ${serverHealth.status}`}>
                      {serverHealth.status}
                    </span>
                  </div>
                  <div className="health-item">
                    <span className="label">Environment:</span>
                    <span>{serverHealth.environment}</span>
                  </div>
                  <div className="health-item">
                    <span className="label">Database:</span>
                    <span className={`status ${serverHealth.services?.database?.status}`}>
                      {serverHealth.services?.database?.status || 'unknown'}
                    </span>
                  </div>
                  <div className="health-item">
                    <span className="label">Uptime:</span>
                    <span>{serverHealth.uptime?.formatted || 'N/A'}</span>
                  </div>
                </div>
              ) : (
                <p>Loading server status...</p>
              )}
            </div>
          )}

          {/* Placeholder Cards */}
          <div className="dashboard-card">
            <h3>Competitions</h3>
            <p className="placeholder-text">Participate in exciting video challenges</p>
            
            {/* Core actions should remain visible for authenticated users. */}
            <div className="card-actions">
              <button
                className="action-button primary"
                onClick={() => navigate('/competitions')}
              >
                View All Competitions
              </button>
              
              <PermissionGuard permission="CREATE_COMPETITION">
                <button
                  className="action-button"
                  onClick={() => navigate('/competitions/new')}
                >
                  + Create Competition
                </button>
              </PermissionGuard>
            </div>
          </div>

          <div className="dashboard-card">
            <h3>Your Videos</h3>
            <p className="placeholder-text">Coming soon...</p>
            
            {/* Keep these visible; server-side checks still apply on protected APIs. */}
            <div className="card-actions">
              <button className="action-button primary">
                + Submit Video
              </button>
              
              <button className="action-button">
                View All Submissions
              </button>
            </div>
          </div>

          <div className="dashboard-card">
            <h3>Leaderboard</h3>
            <p className="placeholder-text">Coming soon...</p>
          </div>
          
          {/* Admin Panel - Only visible to admins */}
          <PermissionGuard role="admin">
            <div className="dashboard-card admin-card">
              <h3>Admin Panel</h3>
              <div className="card-actions">
                <PermissionGuard permission="MANAGE_USERS">
                  <button className="action-button">
                    Manage Users
                  </button>
                </PermissionGuard>
                
                <PermissionGuard permission="ASSIGN_ROLES">
                  <button
                    className="action-button"
                    onClick={() => navigate('/admin/roles')}
                  >
                    Assign Roles
                  </button>
                </PermissionGuard>
                
                <PermissionGuard permission="VIEW_ANALYTICS">
                  <button className="action-button">
                    View Analytics
                  </button>
                </PermissionGuard>
                
                <PermissionGuard permission="SYSTEM_CONFIG">
                  <button className="action-button">
                    System Configuration
                  </button>
                </PermissionGuard>
              </div>
            </div>
          </PermissionGuard>
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;
