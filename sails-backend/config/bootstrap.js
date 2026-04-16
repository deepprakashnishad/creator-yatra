/**
 * Bootstrap
 * (sails.config.bootstrap)
 *
 * An asynchronous bootstrap function that runs before Sails lifts.
 */

module.exports.bootstrap = async function() {

  const getMongoDb = () => {
    const datastore = sails.getDatastore();
    if (datastore && datastore.manager && typeof datastore.manager.db === 'function') {
      return datastore.manager.db();
    }
    if (datastore && datastore.driver && datastore.driver.db) {
      return datastore.driver.db;
    }
    return null;
  };

  // Log application startup
  sails.log.info('Starting Creator Yatra API Server...');
  sails.log.info('Environment:', sails.config.environment);
  sails.log.info('Port:', sails.config.port);
  sails.log.info('MongoDB:', sails.config.custom.mongodbUri);

  // Test database connection
  try {
    const db = getMongoDb();
    if (!db) {
      throw new Error('Mongo database handle is not available');
    }
    await db.admin().ping();
    sails.log.info('✓ MongoDB connection successful');
  } catch (err) {
    sails.log.error('✗ MongoDB connection failed:', err.message);
    sails.log.warn('Server will start but database operations will fail');
  }

  // Optional: Run database seeders (uncomment to enable)
  // Note: For manual seeding, use: npm run seed
  // const seedRunner = require('../seeders/bootstrap-runner');
  // await seedRunner.run({
  //   enabled: true,
  //   skipOnProduction: true,
  //   only: null // or specify: ['permission', 'role', 'rolePermission']
  // });

  // Create indexes for Submission model (for performance optimization)
  try {
    const db = getMongoDb();
    if (!db) {
      throw new Error('Mongo database handle is not available');
    }
    const submissionCollection = db.collection('submission');

    // Create indexes for efficient querying
    await submissionCollection.createIndex({ competitionId: 1 });
    await submissionCollection.createIndex({ userId: 1 });
    await submissionCollection.createIndex({ participantId: 1 });
    await submissionCollection.createIndex({ channelId: 1 });
    await submissionCollection.createIndex({ isSuspicious: 1 });
    await submissionCollection.createIndex({ fraudFlags: 1 });
    await submissionCollection.createIndex(
      { competitionId: 1, videoId: 1 },
      {
        unique: true,
        partialFilterExpression: {
          isSuspicious: { $ne: true }
        }
      }
    );
    await submissionCollection.createIndex({ isBestSubmission: 1 });
    await submissionCollection.createIndex({ competitionId: 1, isBestSubmission: 1 });
    await submissionCollection.createIndex({ status: 1, score: -1 });

    sails.log.info('✓ Created indexes for Submission model');
  } catch (err) {
    // Indexes might already exist, which is fine
    if (err.code !== 85 && err.code !== 86) {
      sails.log.warn('⚠ Could not create indexes for Submission:', err.message);
    }
  }

  // Create indexes for Judging model
  try {
    const db = getMongoDb();
    if (!db) {
      throw new Error('Mongo database handle is not available');
    }
    const judgingCollection = db.collection('judging');

    // Create indexes for efficient querying
    await judgingCollection.createIndex({ submissionId: 1, judgeId: 1 }, { unique: true });
    await judgingCollection.createIndex({ competitionId: 1 });
    await judgingCollection.createIndex({ judgeId: 1 });

    sails.log.info('✓ Created indexes for Judging model');
  } catch (err) {
    // Indexes might already exist, which is fine
    if (err.code !== 85 && err.code !== 86) {
      sails.log.warn('⚠ Could not create indexes for Judging:', err.message);
    }
  }

  // Initialize cron jobs
  try {
    const cron = require('node-cron');
    const cronConfig = sails.config.cron;

    if (cronConfig && cronConfig.enabled) {
      sails.log.info('Initializing cron jobs...');

      for (const jobName in cronConfig.jobs) {
        const job = cronConfig.jobs[jobName];

        if (job.enabled) {
          cron.schedule(job.schedule, job.task);
          sails.log.info(`✓ Scheduled cron job: ${jobName} (${job.schedule})`);
        } else {
          sails.log.info(`⊗ Skipped disabled cron job: ${jobName}`);
        }
      }

      sails.log.info('✓ Cron jobs initialized');
    } else {
      sails.log.info('⊗ Cron jobs are disabled');
    }
  } catch (err) {
    sails.log.error('✗ Error initializing cron jobs:', err.message);
  }

  // Initialize services or seed data here if needed
  // Example: await SeedService.initialize();

  sails.log.info('Bootstrap complete!');

};
