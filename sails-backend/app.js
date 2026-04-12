/**
 * app.js
 *
 * Entry point for the Sails application.
 */

// Load environment variables
require('dotenv').config();

// Ensure we're in the project directory
process.chdir(__dirname);

// Attempt to import `sails` dependency
var sails;
try {
  sails = require('sails');
} catch (err) {
  console.error('To run an app using `node app.js`, you need to have Sails installed.');
  console.error('Run `npm install sails` to install Sails.');
  return;
}

// Start server
sails.lift({
  // Custom configuration for production
  hooks: {
    grunt: false, // Disable Grunt (not needed for API-only)
    views: false  // Disable views (API-only mode)
  }
}, function(err) {
  if (err) {
    console.error('Error occurred while lifting Sails app:', err);
    return process.exit(1);
  }

  // Initialize Passport after Sails is lifted
  const passportConfig = require('./config/passport');
  const passport = passportConfig.passport.initialize();
  
  console.log('Server lifted successfully!');
  console.log(`Environment: ${sails.config.environment}`);
  console.log(`Port: ${sails.config.port}`);
  console.log('Passport initialized with OAuth strategies');
});
