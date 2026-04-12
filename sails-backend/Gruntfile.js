/**
 * Gruntfile
 *
 * This Gruntfile is included for compatibility but is disabled in app.js
 * for API-only mode. Keep it for potential future use with asset compilation.
 */

module.exports = function(grunt) {

  grunt.initConfig({
    pkg: grunt.file.readJSON('package.json')
  });

  // Load tasks (if needed in future)
  // grunt.loadNpmTasks('grunt-contrib-clean');
  // grunt.loadNpmTasks('grunt-contrib-copy');

  // Register default task
  grunt.registerTask('default', []);
  grunt.registerTask('prod', []);

};
