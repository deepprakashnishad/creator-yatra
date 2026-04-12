# Quick Start Guide - Creator Yatra Backend

## Setup Instructions

### Step 1: Install Dependencies
```powershell
cd sails-backend
npm install
```

### Step 2: Install MongoDB Dependencies
The project requires these additional packages:
```powershell
npm install jsonwebtoken bcrypt
```

### Step 3: Verify MongoDB is Running
Make sure MongoDB is installed and running on your system:
```powershell
# Check if MongoDB is running
Get-Process mongod -ErrorAction SilentlyContinue

# If not running, start MongoDB
# (Adjust path based on your MongoDB installation)
# mongod --dbpath C:\data\db
```

### Step 4: Environment Configuration
The `.env` file has been created with default settings:
- `PORT=1337` - Server will run on port 1337
- `MONGODB_URI=mongodb://localhost:27017/creator-yatra` - Local MongoDB
- `NODE_ENV=development` - Development mode

**IMPORTANT**: Change `SESSION_SECRET` and `JWT_SECRET` before deploying to production!

### Step 5: Start the Server
```powershell
# Development mode with auto-reload (requires nodemon)
npm run dev

# OR standard start
npm start
```

### Step 6: Test the API
Open your browser or use curl to test the health endpoint:
```
http://localhost:1337/api/health
```

Expected response:
```json
{
  "status": "healthy",
  "timestamp": "2026-04-11T...",
  "environment": "development",
  "version": "1.0.0",
  "services": {
    "database": {
      "status": "connected",
      "message": "MongoDB is responding",
      "type": "MongoDB"
    }
  }
}
```

## Project Structure Created

```
sails-backend/
├── api/
│   ├── controllers/
│   │   └── HealthController.js         ✓ Health check endpoint
│   ├── models/
│   │   ├── User.js                     ✓ User model
│   │   ├── Competition.js              ✓ Competition model
│   │   └── Participant.js              ✓ Participant model
│   ├── policies/
│   │   └── isAuthenticated.js          ✓ JWT authentication policy
│   └── services/
│       ├── AuthService.js              ✓ Authentication service
│       ├── YouTubeService.js           ✓ YouTube integration
│       ├── CompetitionService.js       ✓ Competition management
│       └── ScoringService.js           ✓ Scoring & leaderboard
├── config/
│   ├── blueprints.js                   ✓ REST API config
│   ├── bootstrap.js                    ✓ Startup logic
│   ├── custom.js                       ✓ Environment variables
│   ├── datastores.js                   ✓ MongoDB connection
│   ├── globals.js                      ✓ Global variables
│   ├── http.js                         ✓ HTTP middleware
│   ├── i18n.js                         ✓ Internationalization
│   ├── log.js                          ✓ Logging config
│   ├── models.js                       ✓ Model defaults
│   ├── policies.js                     ✓ Policy mappings
│   ├── port.js                         ✓ Port configuration
│   ├── routes.js                       ✓ Custom routes
│   ├── security.js                     ✓ CORS configuration
│   ├── session.js                      ✓ Session config
│   ├── views.js                        ✓ Views disabled (API-only)
│   └── env/
│       ├── development.js              ✓ Dev environment
│       └── production.js               ✓ Prod environment
├── .env                                 ✓ Environment variables
├── .env.example                         ✓ Example env file
├── .gitignore                           ✓ Git ignore rules
├── .sailsrc                             ✓ Sails config
├── app.js                               ✓ Application entry point
├── Gruntfile.js                         ✓ Grunt config (disabled)
├── package.json                         ✓ Dependencies
└── README.md                            ✓ Documentation
```

## Features Implemented

✅ **API-Only Mode**: Views completely disabled, optimized for REST API  
✅ **MongoDB Integration**: Full sails-mongo adapter configuration  
✅ **CORS Enabled**: Configured for React frontend (all origins allowed)  
✅ **Environment Variables**: Full .env support via dotenv  
✅ **Modular Services**: 4 service modules (Auth, YouTube, Competition, Scoring)  
✅ **Health Check**: GET /api/health endpoint with system diagnostics  
✅ **Models**: User, Competition, and Participant models  
✅ **Authentication**: JWT-based auth service & policy  
✅ **Blueprint API**: Automatic REST endpoints for all models  
✅ **Development/Production**: Environment-specific configurations  

## Available API Endpoints

### Health Check
- **GET** `/api/health` - Server health status

### Blueprint Auto-Generated Routes (when models are active)
- **GET** `/api/users` - List all users
- **POST** `/api/users` - Create user
- **GET** `/api/users/:id` - Get user by ID
- **PUT** `/api/users/:id` - Update user
- **DELETE** `/api/users/:id` - Delete user

Same pattern applies for: `/api/competitions`, `/api/participants`

## Next Steps

1. **Install dependencies**: `npm install`
2. **Add missing packages**: `npm install jsonwebtoken bcrypt`
3. **Test the server**: `npm start`
4. **Test health endpoint**: Visit http://localhost:1337/api/health
5. **Connect React frontend**: Update React app to use http://localhost:1337/api

## Troubleshooting

### MongoDB Connection Issues
If you see "MongoDB connection failed" in logs:
1. Verify MongoDB is installed
2. Check MongoDB is running: `Get-Process mongod`
3. Verify connection string in `.env`
4. Try: `mongod --dbpath C:\data\db` to start MongoDB

### Port Already in Use
If port 1337 is in use:
1. Change `PORT=1337` in `.env` to another port (e.g., `PORT=3001`)
2. Restart the server

### Missing Dependencies
If you see module errors:
```powershell
npm install jsonwebtoken bcrypt
```

## Development Workflow

1. Make changes to code
2. Server auto-reloads (if using `npm run dev`)
3. Test endpoints using Postman/curl/browser
4. Check logs in terminal for debugging

## Production Deployment Checklist

- [ ] Change `SESSION_SECRET` in `.env`
- [ ] Change `JWT_SECRET` in `.env`
- [ ] Update `MONGODB_URI` to production database
- [ ] Set `NODE_ENV=production`
- [ ] Update CORS origin to specific domain
- [ ] Enable HTTPS (set `cookie.secure: true`)
- [ ] Set up proper MongoDB indexes
- [ ] Configure Redis for session storage
- [ ] Set up monitoring and logging
- [ ] Review and test all security policies

## Support

For Sails.js documentation: https://sailsjs.com/documentation
For MongoDB documentation: https://docs.mongodb.com/
