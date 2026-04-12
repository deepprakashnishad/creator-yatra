/**
 * Main Seeder Runner
 * 
 * Orchestrates all database seeders
 * Run with: node seeders/index.js
 * Or import and use in bootstrap.js
 */

const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

const seeders = {
  permission: require('./permission.seeder'),
  role: require('./role.seeder'),
  rolePermission: require('./role-permission.seeder'),
  userBasic: require('./user-basic.seeder'),
  user: require('./user.seeder'),
  competition: require('./competition.seeder'),
  submission: require('./submission.seeder'),
};

module.exports = {

  /**
   * Run all seeders in the correct order
   * @param {Object} options - Seeding options
   * @param {boolean} options.force - Force re-seed even if data exists
   * @param {Array<string>} options.only - Run only specific seeders
   * @returns {Promise<Object>} Seeding results
   */
  runAll: async function(options = {}) {
    const { force = false, only = null } = options;
    
    sails.log.info('');
    sails.log.info('═══════════════════════════════════════════════════');
    sails.log.info('🌱  DATABASE SEEDING STARTED');
    sails.log.info('═══════════════════════════════════════════════════');
    sails.log.info('');

    const startTime = Date.now();
    const results = {};
    
    // Define seeder execution order (important for dependencies)
    const seederOrder = [
      'permission',
      'role',
      'rolePermission',
      'user',
      'competition',
      'submission',
    ];

    try {
      // Run seeders in order
      for (const seederName of seederOrder) {
        // Skip if only specific seeders requested
        if (only && !only.includes(seederName)) {
          sails.log.info(`⏭️  Skipping: ${seederName}`);
          continue;
        }

        const seeder = seeders[seederName];
        
        if (!seeder) {
          sails.log.warn(`⚠️  Seeder not found: ${seederName}`);
          continue;
        }

        try {
          const result = await seeder.seed(force);
          results[seederName] = result;
        } catch (err) {
          sails.log.error(`❌ Failed to seed ${seederName}:`, err.message);
          results[seederName] = {
            success: false,
            error: err.message
          };
        }

        // Add small delay between seeders
        await new Promise(resolve => setTimeout(resolve, 100));
      }

      const duration = Date.now() - startTime;
      
      sails.log.info('');
      sails.log.info('═══════════════════════════════════════════════════');
      sails.log.info(`✅ DATABASE SEEDING COMPLETED (${duration}ms)`);
      sails.log.info('═══════════════════════════════════════════════════');
      sails.log.info('');

      // Print summary
      this.printSummary(results);

      return {
        success: true,
        duration,
        results
      };

    } catch (err) {
      sails.log.error('');
      sails.log.error('═══════════════════════════════════════════════════');
      sails.log.error('❌ DATABASE SEEDING FAILED');
      sails.log.error('═══════════════════════════════════════════════════');
      sails.log.error('Error:', err);
      
      return {
        success: false,
        error: err.message,
        results
      };
    }
  },

  /**
   * Run a specific seeder
   * @param {string} seederName - Name of the seeder to run
   * @param {boolean} force - Force re-seed
   * @returns {Promise<Object>} Seeding result
   */
  runSeeder: async function(seederName, force = false) {
    sails.log.info(`🌱 Running seeder: ${seederName}`);
    
    const seeder = seeders[seederName];
    
    if (!seeder) {
      throw new Error(`Seeder not found: ${seederName}`);
    }

    return await seeder.seed(force);
  },

  /**
   * Clear all seeded data (use with extreme caution!)
   * @param {Object} options - Clear options
   * @param {Array<string>} options.only - Clear only specific seeders
   * @returns {Promise<Object>} Clear results
   */
  clearAll: async function(options = {}) {
    const { only = null } = options;
    
    sails.log.warn('');
    sails.log.warn('═══════════════════════════════════════════════════');
    sails.log.warn('🗑️  DATABASE CLEARING STARTED');
    sails.log.warn('═══════════════════════════════════════════════════');
    sails.log.warn('');

    const results = {};
    
    // Clear in reverse order to handle dependencies
    const clearOrder = [
      'submission',
      'competition',
      'user',
      'rolePermission',
      'role',
      'permission'
    ];

    for (const seederName of clearOrder) {
      if (only && !only.includes(seederName)) {
        continue;
      }

      const seeder = seeders[seederName];
      
      if (!seeder || !seeder.clear) {
        sails.log.warn(`⚠️  No clear method for: ${seederName}`);
        continue;
      }

      try {
        const result = await seeder.clear();
        results[seederName] = result;
      } catch (err) {
        sails.log.error(`❌ Failed to clear ${seederName}:`, err.message);
        results[seederName] = {
          success: false,
          error: err.message
        };
      }
    }

    sails.log.warn('');
    sails.log.warn('═══════════════════════════════════════════════════');
    sails.log.warn('✅ DATABASE CLEARING COMPLETED');
    sails.log.warn('═══════════════════════════════════════════════════');
    sails.log.warn('');

    return {
      success: true,
      results
    };
  },

  /**
   * Print seeding summary
   * @param {Object} results - Seeding results
   */
  printSummary: function(results) {
    sails.log.info('📊 SEEDING SUMMARY:');
    sails.log.info('');
    
    const table = [];
    let totalCreated = 0;
    let totalUpdated = 0;
    let totalExisting = 0;

    for (const [seederName, result] of Object.entries(results)) {
      if (result.success) {
        table.push({
          Seeder: seederName,
          Status: '✅ Success',
          Created: result.created || 0,
          Updated: result.updated || 0,
          Existing: result.existing || 0,
          Total: result.total || 0
        });
        
        totalCreated += result.created || 0;
        totalUpdated += result.updated || 0;
        totalExisting += result.existing || 0;
      } else {
        table.push({
          Seeder: seederName,
          Status: '❌ Failed',
          Created: '-',
          Updated: '-',
          Existing: '-',
          Total: '-'
        });
      }
    }

    console.table(table);
    
    sails.log.info('');
    sails.log.info(`📈 Total: ${totalCreated} created, ${totalUpdated} updated, ${totalExisting} unchanged`);
    sails.log.info('');
  }

};

// If run directly from command line
if (require.main === module) {
  loadSeederEnvironment();

  // Bootstrap Sails to get access to models
  const sailsApp = require('sails');

  sailsApp.load({
    hooks: {
      grunt: false,
      views: false
    },
    bootstrap: false,
    log: {
      level: 'warn'
    }
  }, async function(err) {
    if (err) {
      console.error('Error loading Sails:', err);
      process.exit(1);
    }

    // Make sails available globally for seeders
    global.sails = sailsApp;

    // Some Sails setups expose models via ORM hook collections instead of sails.models
    if ((!global.sails.models || Object.keys(global.sails.models).length === 0) &&
      global.sails.hooks &&
      global.sails.hooks.orm &&
      global.sails.hooks.orm.collections) {
      global.sails.models = global.sails.hooks.orm.collections;
    }

    if (!global.sails.models || !global.sails.models.permission) {
      console.error('Seeding error: Sails models were not initialized.');
      process.exit(1);
    }

    try {
      // Parse command line arguments
      const args = process.argv.slice(2);
      const command = args[0];
      const seederName = args[1];

      if (process.env.MONGODB_URI) {
        console.warn(`Seeder DB: ${maskMongoUri(process.env.MONGODB_URI)}`);
      } else {
        console.warn('Seeder DB: using fallback from config/datastores.js');
      }

      if (command === 'clear') {
        // Clear all or specific seeder
        await module.exports.clearAll({
          only: seederName ? [seederName] : null
        });
      } else if (command) {
        // Run specific seeder when a single argument is passed.
        await module.exports.runSeeder(command);
      } else {
        // Run all seeders
        await module.exports.runAll();
      }

      sailsApp.lower(function(lowerErr) {
        if (lowerErr) {
          console.error('Error while lowering Sails:', lowerErr);
          process.exit(1);
        }
        process.exit(0);
      });
    } catch (err) {
      console.error('Seeding error:', err);
      sailsApp.lower(function() {
        process.exit(1);
      });
    }
  });
}

function loadSeederEnvironment() {
  const backendRoot = path.resolve(__dirname, '..');
  const explicitEnvFile = process.env.ENV_FILE;
  const candidateEnvFiles = [];

  if (explicitEnvFile) {
    candidateEnvFiles.push(explicitEnvFile);
  }

  if (process.env.NODE_ENV === 'production') {
    candidateEnvFiles.push('.env.prod', '.env.production');
  }

  candidateEnvFiles.push('.env');

  for (const candidate of candidateEnvFiles) {
    const resolvedPath = path.isAbsolute(candidate)
      ? candidate
      : path.join(backendRoot, candidate);

    if (fs.existsSync(resolvedPath)) {
      dotenv.config({ path: resolvedPath });
      return;
    }
  }
}

function maskMongoUri(uri) {
  if (!uri || typeof uri !== 'string') {
    return 'unknown';
  }

  const match = uri.match(/^(mongodb(?:\+srv)?:\/\/)([^@]+@)?([^/?]+)/i);
  if (!match) {
    return 'configured (masked)';
  }

  const protocol = match[1] || 'mongodb://';
  const host = match[3] || 'unknown-host';
  return `${protocol}***@${host}`;
}
