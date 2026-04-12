/**
 * Dashboard Page
 * 
 * Main dashboard view with permission-based UI
 */

import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import PermissionGuard from '../components/PermissionGuard';
import healthService from '../services/healthService';
import './DashboardPage.css';

const DashboardPage = () => {
  const { user, roles, permissions, logout, hasRole } = useAuth();
  const navigate = useNavigate();
  const [serverHealth, setServerHealth] = useState(null);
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

  return (
    <div className="dashboard-page">
      <nav className="dashboard-nav">
        <div className="nav-brand">
          <h2>Creator Yatra</h2>
        </div>
        <div className="nav-user">
          {user?.profileImage && (
            <img 
              src={user.profileImage} 
              alt="Profile" 
              className="user-avatar"
            />
          )}
          <span>Welcome, {user?.name || user?.email || 'User'}</span>
          <button onClick={handleLogout} className="logout-button">
            Logout
          </button>
        </div>
      </nav>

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
