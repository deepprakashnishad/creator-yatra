/**
 * Participant.js
 *
 * @description :: Lightweight model for tracking user participation in competitions
 * @docs        :: https://sailsjs.com/docs/concepts/models-and-orm/models
 */

module.exports = {

  attributes: {

    // Reference to competition
    competitionId: {
      model: 'Competition',
      required: true,
      columnName: 'competitionId'
    },

    // Reference to user
    userId: {
      model: 'User',
      required: true,
      columnName: 'userId'
    },

    // Participant status
    status: {
      type: 'string',
      isIn: ['registered', 'active', 'disqualified', 'withdrawn'],
      defaultsTo: 'registered'
    },

    // Registration timestamp
    registeredAt: {
      type: 'number',
      autoCreatedAt: true
    }

  },

  // Lifecycle callbacks

  /**
   * Enforce unique participation per user per competition
   * Prevents duplicate registrations
   */
  beforeCreate: async function(values, proceed) {
    try {
      // Check if user is already registered for this competition
      const existingParticipant = await Participant.findOne({
        competitionId: values.competitionId,
        userId: values.userId
      });

      if (existingParticipant) {
        return proceed(new Error('User is already registered for this competition'));
      }

      return proceed();
    } catch (error) {
      return proceed(error);
    }
  }

};
