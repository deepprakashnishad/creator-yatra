/**
 * AuthController
 *
 * @description :: Server-side actions for handling authentication
 * @help        :: See https://sailsjs.com/docs/concepts/actions
 */

const passport = require('passport');

const PASSWORD_RESET_TOKEN_TTL_MS = 60 * 60 * 1000;

module.exports = {

  /**
   * Initiate Google OAuth flow
   * GET /api/auth/google
   */
  google: function(req, res) {
    passport.authenticate('google', {
      scope: ['profile', 'email'],
      session: false
    })(req, res);
  },

  /**
   * Google OAuth callback handler
   * GET /api/auth/google/callback
   * 
   * After successful authentication with Google, this endpoint:
   * 1. Receives user data from Passport
   * 2. Creates or updates user in database
   * 3. Generates JWT token
   * 4. Redirects to frontend with token
   */
  googleCallback: function(req, res) {
    passport.authenticate('google', {
      session: false,
      failureRedirect: process.env.FRONTEND_URL + '/login?error=auth_failed'
    }, async (err, user, info) => {
      try {
        // Handle authentication errors
        if (err) {
          sails.log.error('Google OAuth error:', err);
          return res.redirect(process.env.FRONTEND_URL + '/login?error=server_error');
        }

        // Handle authentication failure
        if (!user) {
          sails.log.warn('Google OAuth failed - no user returned');
          return res.redirect(process.env.FRONTEND_URL + '/login?error=auth_failed');
        }

        // Ensure we have a persisted user record with a valid id before token generation
        let persistedUser = user;
        if (!persistedUser?.id && persistedUser?.email) {
          persistedUser = await sails.models.user.findOne({ email: persistedUser.email });
        }

        if (!persistedUser || !persistedUser.id) {
          sails.log.error('Google OAuth callback did not resolve a persisted user id');
          return res.redirect(process.env.FRONTEND_URL + '/login?error=server_error');
        }

        // Generate JWT token
        const token = AuthService.generateToken(persistedUser);

        // Log successful login
        sails.log.info(`User ${persistedUser.email} logged in via Google OAuth`);

        // Redirect to frontend with token
        // Frontend should extract token from URL and store in localStorage
        const redirectUrl = process.env.FRONTEND_URL + '/auth/callback?token=' + encodeURIComponent(token);
        return res.redirect(redirectUrl);

      } catch (error) {
        sails.log.error('Error in Google callback:', error);
        return res.redirect(process.env.FRONTEND_URL + '/login?error=server_error');
      }
    })(req, res);
  },

  /**
   * Traditional email/password login
   * POST /api/auth/login
   * 
   * Body: { email, password }
   */
  login: async function(req, res) {
    try {
      const { email, password } = req.body;

      // Validate input
      if (!email || !password) {
        return res.badRequest({
          error: 'Email and password are required'
        });
      }

      // Find user by email
      const user = await sails.models.user.findOne({ email });

      if (!user) {
        return res.unauthorized({
          error: 'Invalid email or password'
        });
      }

      // Check if user is OAuth-only (no password set)
      if (user.password === 'OAUTH_USER') {
        return res.badRequest({
          error: 'This account uses Google login. Please login with Google.'
        });
      }

      // Compare password
      const isPasswordValid = await AuthService.comparePassword(password, user.password);

      if (!isPasswordValid) {
        return res.unauthorized({
          error: 'Invalid email or password'
        });
      }

      // Update last login
      await sails.models.user.updateOne({ id: user.id })
        .set({ lastLoginAt: Date.now() });

      // Generate JWT token
      const token = AuthService.generateToken(user);

      return res.ok({
        token,
        user: user.toJSON()
      });

    } catch (error) {
      sails.log.error('Login error:', error);
      return res.serverError({
        error: 'An error occurred during login'
      });
    }
  },

  /**
   * User registration
   * POST /api/auth/register
   * 
   * Body: { email, password, fullName }
   */
  register: async function(req, res) {
    try {
      const { email, password, name } = req.body;

      // Validate input
      if (!email || !password || !name) {
        return res.badRequest({
          error: 'Email, password, and name are required'
        });
      }

      // Check if user already exists
      const existingUser = await sails.models.user.findOne({ email });

      if (existingUser) {
        return res.badRequest({
          error: 'User with this email already exists'
        });
      }

      // Create user
      const user = await sails.models.user.create({
        email,
        password,
        name
      }).fetch();

      // Assign default 'participant' role
      const participantRole = await sails.models.role.findOne({ name: 'participant' });
      if (participantRole) {
        await sails.models.userrole.create({
          user: user.id,
          role: participantRole.id,
          scope: null
        });
      }

      // Generate JWT token
      const token = AuthService.generateToken(user);

      return res.ok({
        token,
        user: user.toJSON()
      });

    } catch (error) {
      sails.log.error('Registration error:', error);

      if (error.code === 'E_INVALID_NEW_RECORD') {
        const validationMessage = formatRegistrationValidationMessage(error.details);
        return res.badRequest({
          message: validationMessage,
          error: validationMessage,
          details: error.details
        });
      }

      if (error.code === 'E_UNIQUE') {
        return res.badRequest({
          message: 'An account with this email already exists. Please use a different email or sign in.',
          error: 'An account with this email already exists. Please use a different email or sign in.'
        });
      }

      return res.serverError({
        message: 'An unexpected error occurred during registration. Please try again.',
        error: 'An unexpected error occurred during registration. Please try again.'
      });
    }
  },

  /**
   * Request password reset
   * POST /api/auth/forgot-password
   *
   * Body: { email }
   */
  forgotPassword: async function(req, res) {
    try {
      const { email } = req.body;

      if (!email) {
        return res.badRequest({
          error: 'Email is required'
        });
      }

      const user = await sails.models.user.findOne({ email });
      const genericResponse = {
        success: true,
        message: 'If an account exists for that email, a password reset link has been generated.'
      };

      if (!user) {
        return res.ok(genericResponse);
      }

      const rawToken = AuthService.generatePasswordResetToken();
      const hashedToken = AuthService.hashResetToken(rawToken);
      const expiresAt = Date.now() + PASSWORD_RESET_TOKEN_TTL_MS;
      const frontendBaseUrl = sails.config.custom.frontendUrl || process.env.FRONTEND_URL || 'http://localhost:3000';
      const resetUrl = `${frontendBaseUrl}/reset-password?token=${encodeURIComponent(rawToken)}`;

      await sails.models.user.updateOne({ id: user.id }).set({
        resetPasswordToken: hashedToken,
        resetPasswordExpiresAt: expiresAt
      });

      sails.log.info(`Password reset requested for ${email}. Reset URL: ${resetUrl}`);

      return res.ok({
        ...genericResponse,
        resetToken: rawToken,
        resetUrl,
        expiresAt
      });
    } catch (error) {
      sails.log.error('Forgot password error:', error);
      return res.serverError({
        error: 'An error occurred while creating the reset link.'
      });
    }
  },

  /**
   * Reset password using token
   * POST /api/auth/reset-password
   *
   * Body: { token, password }
   */
  resetPassword: async function(req, res) {
    try {
      const { token, password } = req.body;

      if (!token || !password) {
        return res.badRequest({
          error: 'Token and new password are required'
        });
      }

      if (String(password).length < 6) {
        return res.badRequest({
          error: 'Password must be at least 6 characters long.'
        });
      }

      const hashedToken = AuthService.hashResetToken(token);
      const user = await sails.models.user.findOne({
        resetPasswordToken: hashedToken,
        resetPasswordExpiresAt: { '>=': Date.now() }
      });

      if (!user) {
        return res.badRequest({
          error: 'This password reset link is invalid or has expired.'
        });
      }

      const hashedPassword = await AuthService.hashPassword(password);

      await sails.models.user.updateOne({ id: user.id }).set({
        password: hashedPassword,
        resetPasswordToken: null,
        resetPasswordExpiresAt: null
      });

      return res.ok({
        success: true,
        message: 'Password reset successful. You can now sign in with your new password.'
      });
    } catch (error) {
      sails.log.error('Reset password error:', error);
      return res.serverError({
        error: 'An error occurred while resetting the password.'
      });
    }
  },

  /**
   * Change password for authenticated user
   * POST /api/auth/change-password
   *
   * Body: { oldPassword, newPassword }
   */
  changePassword: async function(req, res) {
    try {
      const { oldPassword, newPassword } = req.body;

      if (!req.user?.id) {
        return res.unauthorized({
          error: 'Authentication required'
        });
      }

      if (!oldPassword || !newPassword) {
        return res.badRequest({
          error: 'Current password and new password are required.'
        });
      }

      if (String(newPassword).length < 6) {
        return res.badRequest({
          error: 'New password must be at least 6 characters long.'
        });
      }

      if (oldPassword === newPassword) {
        return res.badRequest({
          error: 'New password must be different from your current password.'
        });
      }

      const user = await sails.models.user.findOne({ id: req.user.id });

      if (!user) {
        return res.notFound({
          error: 'User not found'
        });
      }

      if (!user.password || user.password === 'OAUTH_USER') {
        return res.badRequest({
          error: 'This account uses Google sign-in and does not support password change with current password.'
        });
      }

      const isPasswordValid = await AuthService.comparePassword(oldPassword, user.password);
      if (!isPasswordValid) {
        return res.badRequest({
          error: 'Current password is incorrect.'
        });
      }

      const hashedPassword = await AuthService.hashPassword(newPassword);

      await sails.models.user.updateOne({ id: user.id }).set({
        password: hashedPassword,
        resetPasswordToken: null,
        resetPasswordExpiresAt: null
      });

      return res.ok({
        success: true,
        message: 'Password updated successfully.'
      });
    } catch (error) {
      sails.log.error('Change password error:', error);
      return res.serverError({
        error: 'An error occurred while changing password.'
      });
    }
  },

  /**
   * Logout endpoint
   * POST /api/auth/logout
   *
   * JWT auth is stateless, so server-side logout simply acknowledges the request.
   * Client clears local token/session data.
   */
  logout: async function(req, res) {
    try {
      return res.ok({
        success: true,
        message: 'Logged out successfully'
      });
    } catch (error) {
      sails.log.error('Logout error:', error);
      return res.serverError({
        success: false,
        message: 'Failed to logout'
      });
    }
  },

  /**
   * Get current user profile
   * GET /api/auth/me
   * 
   * Requires: Authorization header with JWT token
   */
  me: async function(req, res) {
    try {
      // Get token from Authorization header
      const authHeader = req.headers.authorization;

      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.unauthorized({
          error: 'No authorization token provided'
        });
      }

      const token = authHeader.substring(7);

      // Verify token
      const decoded = await AuthService.verifyToken(token);

      if (!decoded?.id) {
        return res.unauthorized({
          error: 'Invalid token payload'
        });
      }

      // Get user
      const user = await sails.models.user.findOne({ id: decoded.id });

      if (!user) {
        return res.notFound({
          error: 'User not found'
        });
      }

      return res.ok({
        user: user.toJSON()
      });

    } catch (error) {
      sails.log.error('Me endpoint error:', error);
      return res.unauthorized({
        error: 'Invalid or expired token'
      });
    }
  }

};

function formatRegistrationValidationMessage(details) {
  const text = typeof details === 'string' ? details : '';
  const normalized = text.toLowerCase();

  if (normalized.includes('password') && normalized.includes('minimum length')) {
    return 'Password must be at least 6 characters long.';
  }

  if (normalized.includes('email') && normalized.includes('valid')) {
    return 'Please enter a valid email address.';
  }

  if (normalized.includes('name') && normalized.includes('required')) {
    return 'Name is required.';
  }

  if (normalized.includes('email') && normalized.includes('required')) {
    return 'Email is required.';
  }

  if (normalized.includes('password') && normalized.includes('required')) {
    return 'Password is required.';
  }

  return 'Please check your input and try again.';
}
