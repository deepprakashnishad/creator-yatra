# Creator Yatra Backend API

SailsJS backend API server for Creator Yatra platform with MongoDB integration.

## Features

- ✅ API-only mode (no server-rendered views)
- ✅ MongoDB integration with sails-mongo
- ✅ CORS enabled for React frontend
- ✅ Environment-based configuration (.env support)
- ✅ Modular service structure (Auth, YouTube, Competition, Scoring)
- ✅ Health check endpoint
- ✅ JWT authentication (ready to implement)
- ✅ Blueprint API for rapid development

## Getting Started

### Prerequisites

- Node.js >= 14.0.0
- MongoDB (running locally or remote instance)
- npm or yarn

### Installation

1. Install dependencies:
```bash
npm install
```

2. Create environment file:
```bash
cp .env.example .env
```

3. Update `.env` with your configuration:
```
NODE_ENV=development
PORT=1337
MONGODB_URI=mongodb://localhost:27017/creator-yatra
```

4. Start MongoDB (if running locally):
```bash
# On Windows
mongod

# On Linux/Mac
sudo systemctl start mongodb
```

5. Start the server:
```bash
# Development mode with auto-reload
npm run dev

# Production mode
npm start
```

The API will be available at `http://localhost:1337`

## API Endpoints

### Health Check
```
GET /api/health
```
Returns server health status, database connection, and system information.

### Blueprint Routes
Sails automatically generates RESTful routes for all models:
- `GET /api/:model` - List all records
- `GET /api/:model/:id` - Get specific record
- `POST /api/:model` - Create new record
- `PUT /api/:model/:id` - Update record
- `DELETE /api/:model/:id` - Delete record

## Project Structure

```
sails-backend/
├── api/
│   ├── controllers/      # HTTP request handlers
│   │   └── HealthController.js
│   ├── models/           # Database models
│   ├── policies/         # Authentication & authorization
│   └── services/         # Business logic services
│       ├── AuthService.js
│       ├── YouTubeService.js
│       ├── CompetitionService.js
│       └── ScoringService.js
├── config/               # Application configuration
│   ├── datastores.js     # MongoDB configuration
│   ├── models.js         # Model defaults
│   ├── routes.js         # Custom routes
│   ├── security.js       # CORS & security settings
│   ├── blueprints.js     # REST API configuration
│   ├── custom.js         # Environment variables
│   └── env/              # Environment-specific configs
│       ├── development.js
│       └── production.js
├── .env                  # Environment variables (create from .env.example)
├── .env.example          # Example environment file
├── app.js                # Application entry point
└── package.json          # Dependencies and scripts
```

## Services

### AuthService
Handles authentication and JWT token management:
- `generateToken(user)` - Generate JWT token
- `verifyToken(token)` - Verify JWT token
- `hashPassword(password)` - Hash passwords
- `comparePassword(password, hash)` - Compare passwords

### YouTubeService
YouTube Data API integration:
- `getVideoDetails(videoId)` - Fetch video information
- `getChannelDetails(channelId)` - Fetch channel information
- `searchVideos(query, maxResults)` - Search for videos

### CompetitionService
Competition management:
- `createCompetition(data)` - Create new competition
- `getActiveCompetitions()` - Get active competitions
- `getCompetitionById(id)` - Get competition details
- `registerParticipant(competitionId, userId)` - Register participant

### ScoringService
Participant scoring and leaderboards:
- `calculateScore(participantId, metrics)` - Calculate scores
- `getLeaderboard(competitionId, limit)` - Get leaderboard
- `updateScore(participantId, score)` - Update scores
- `getParticipantRank(competitionId, participantId)` - Get rank

## Configuration

### MongoDB Connection
Edit `config/datastores.js` or set `MONGODB_URI` in `.env`:
```javascript
MONGODB_URI=mongodb://username:password@host:port/database
```

### CORS Settings
Edit `config/security.js` to configure allowed origins:
```javascript
cors: {
  origin: '*', // Change to specific domain in production
  credentials: true
}
```

### Environment Variables
Key environment variables in `.env`:
- `NODE_ENV` - Environment (development/production)
- `PORT` - Server port (default: 1337)
- `MONGODB_URI` - MongoDB connection string
- `JWT_SECRET` - Secret for JWT token signing
- `FRONTEND_URL` - Frontend application URL

## Development

### Running in Development Mode
```bash
npm run dev
```
Uses nodemon for automatic server restart on file changes.

### Running in Production
```bash
NODE_ENV=production npm start
```

### Debugging
```bash
npm run debug
```
Starts server with Node.js inspector for debugging.

## API Testing

Use curl, Postman, or any HTTP client to test the API:

```bash
# Test health endpoint
curl http://localhost:1337/api/health

# Example response:
{
  "status": "healthy",
  "timestamp": "2026-04-11T...",
  "environment": "development",
  "version": "1.0.0",
  "uptime": { ... },
  "services": {
    "database": {
      "status": "connected",
      "message": "MongoDB is responding",
      "type": "MongoDB"
    }
  },
  "system": { ... }
}
```

## Next Steps

1. **Create Models**: Add database models in `api/models/`
2. **Implement Authentication**: Build on AuthService for user auth
3. **Add YouTube Integration**: Implement YouTube API calls
4. **Build Competition Logic**: Create competition workflows
5. **Implement Scoring Algorithm**: Define scoring rules
6. **Add Validation**: Create policies for request validation
7. **Write Tests**: Add unit and integration tests

## Documentation

- [Sails.js Documentation](https://sailsjs.com/documentation)
- [sails-mongo Adapter](https://github.com/balderdashy/sails-mongo)
- [MongoDB Documentation](https://docs.mongodb.com/)

## License

MIT
