# Creator Yatra

Full-stack YouTube Creator Competition Platform with React frontend and SailsJS backend.

## 🚀 Project Overview

Creator Yatra is a platform for managing YouTube creator competitions, featuring:
- User authentication and authorization
- Competition management
- YouTube video integration
- Scoring and leaderboard system
- Real-time dashboard

## 📁 Project Structure

```
creator-yatra/
├── react-frontend/          # React application
│   ├── src/
│   │   ├── components/      # Reusable UI components
│   │   ├── pages/           # Page components (Login, Dashboard)
│   │   ├── services/        # API services (Axios)
│   │   ├── context/         # React Context (Auth state)
│   │   ├── App.js           # Main app with routing
│   │   └── index.js         # Entry point
│   ├── public/              # Static files
│   ├── package.json         # Frontend dependencies
│   └── README.md            # Frontend documentation
│
└── sails-backend/           # SailsJS API server
    ├── api/
    │   ├── controllers/     # Request handlers
    │   ├── models/          # Database models
    │   ├── services/        # Business logic
    │   └── policies/        # Authentication middleware
    ├── config/              # Application configuration
    ├── app.js               # Server entry point
    ├── package.json         # Backend dependencies
    └── README.md            # Backend documentation
```

## 🛠️ Technology Stack

### Frontend
- **React 18** - UI library with hooks
- **React Router 6** - Client-side routing
- **Axios** - HTTP client
- **Context API** - State management

### Backend
- **SailsJS 1.5** - MVC framework
- **MongoDB** - Database with sails-mongo adapter
- **JWT** - Authentication
- **Bcrypt** - Password hashing
- **dotenv** - Environment configuration

## 🏃‍♂️ Quick Start

### Prerequisites
- Node.js >= 14.0.0
- MongoDB (installed and running)
- npm or yarn

### Option 1: Automated Setup (Recommended)

**Backend:**
```powershell
cd sails-backend
.\setup.ps1
```

**Frontend:**
```powershell
cd react-frontend
.\setup.ps1
```

### Option 2: Manual Setup

**1. Setup Backend**
```powershell
cd sails-backend
npm install
npm install jsonwebtoken bcrypt

# Start MongoDB (if not running)
mongod --dbpath C:\data\db

# Start backend server
npm start
# Server runs on http://localhost:1337
```

**2. Setup Frontend**
```powershell
cd react-frontend
npm install

# Start frontend server
npm start
# App opens at http://localhost:3000
```

## 📡 API Endpoints

### Health Check
- `GET /api/health` - Server health status

### Authentication (To be implemented)
- `POST /api/auth/login` - User login
- `POST /api/auth/register` - User registration
- `POST /api/auth/logout` - User logout
- `GET /api/auth/me` - Get current user

### Blueprint Routes (Auto-generated)
- `GET /api/users` - List users
- `POST /api/users` - Create user
- `GET /api/users/:id` - Get user
- `PUT /api/users/:id` - Update user
- `DELETE /api/users/:id` - Delete user

*Same pattern for competitions and participants*

## 🔐 Authentication Flow

1. User enters email/password on login page
2. Frontend sends credentials to `/api/auth/login`
3. Backend validates and returns JWT token
4. Frontend stores token in localStorage
5. Axios interceptor adds token to all requests
6. Protected routes check authentication status
7. Dashboard displays user info and app data

## 🎨 Frontend Features

✅ Functional components with hooks  
✅ React Router for navigation  
✅ Axios instance with environment config  
✅ Auth context for global state  
✅ Protected route component  
✅ Login page with validation  
✅ Dashboard with server health check  
✅ Responsive design  

## 🔧 Backend Features

✅ API-only mode (no views)  
✅ MongoDB integration  
✅ CORS enabled for React frontend  
✅ Environment-based configuration  
✅ Modular service structure:
  - AuthService (JWT & passwords)
  - YouTubeService (API integration)
  - CompetitionService (management)
  - ScoringService (leaderboards)  
✅ Health check endpoint  
✅ Blueprint REST API  

## 📂 Service Modules

### Backend Services (`sails-backend/api/services/`)

**AuthService.js** - Authentication & Security
- JWT token generation and verification
- Password hashing with bcrypt
- User authentication

**YouTubeService.js** - YouTube Integration
- Fetch video details
- Get channel information
- Search videos

**CompetitionService.js** - Competition Management
- Create and manage competitions
- Register participants
- Track competition status

**ScoringService.js** - Scoring System
- Calculate participant scores
- Generate leaderboards
- Track rankings

### Frontend Services (`react-frontend/src/services/`)

**api.js** - Axios Configuration
- Centralized API client
- Request/response interceptors
- Auto-attach auth tokens

**authService.js** - Auth API Calls
- Login/register/logout
- Get current user
- Check auth status

**healthService.js** - Health Check
- Server status monitoring

## 🌍 Environment Variables

### Backend (`.env`)
```
NODE_ENV=development
PORT=1337
MONGODB_URI=mongodb://localhost:27017/creator-yatra
JWT_SECRET=your-jwt-secret-key
SESSION_SECRET=your-session-secret
```

### Frontend (`.env`)
```
REACT_APP_API_BASE_URL=http://localhost:1337/api
REACT_APP_NAME=Creator Yatra
```

## 🧪 Testing the Setup

### 1. Test Backend Health
```powershell
# In PowerShell
Invoke-WebRequest http://localhost:1337/api/health | Select-Object -Expand Content

# Or in browser
# Navigate to: http://localhost:1337/api/health
```

Expected response:
```json
{
  "status": "healthy",
  "environment": "development",
  "services": {
    "database": {
      "status": "connected"
    }
  }
}
```

### 2. Test Frontend
1. Open `http://localhost:3000`
2. Should see Login page
3. Server health displayed on Dashboard (after implementing auth)

## 📝 Development Workflow

1. Start MongoDB (if not running)
2. Start backend: `cd sails-backend && npm start`
3. Start frontend: `cd react-frontend && npm start`
4. Make changes to code
5. Both servers auto-reload on changes

## 🚧 Next Steps

### Immediate Tasks
- [ ] Implement `/api/auth/login` endpoint in backend
- [ ] Implement `/api/auth/register` endpoint
- [ ] Test login flow end-to-end
- [ ] Add form validation on frontend
- [ ] Create user registration page

### Feature Development
- [ ] Competition CRUD operations
- [ ] YouTube video submission
- [ ] Scoring algorithm implementation
- [ ] Leaderboard component
- [ ] User profile page
- [ ] Admin dashboard

### Production Readiness
- [ ] Add comprehensive error handling
- [ ] Implement rate limiting
- [ ] Add input validation
- [ ] Setup logging
- [ ] Write tests
- [ ] Configure CI/CD
- [ ] Setup production database
- [ ] Configure production CORS

## 📖 Documentation

- [Backend README](sails-backend/README.md) - Backend documentation
- [Backend QUICKSTART](sails-backend/QUICKSTART.md) - Backend setup guide
- [Frontend README](react-frontend/README.md) - Frontend documentation
- [Frontend QUICKSTART](react-frontend/QUICKSTART.md) - Frontend setup guide

## 🐛 Troubleshooting

### Backend won't start
- Check MongoDB is running: `Get-Process mongod`
- Verify `.env` configuration
- Check port 1337 is available

### Frontend won't connect to backend
- Ensure backend is running on port 1337
- Check CORS is enabled in backend config
- Verify `REACT_APP_API_BASE_URL` in frontend `.env`

### MongoDB connection failed
- Start MongoDB: `mongod --dbpath C:\data\db`
- Check MongoDB URI in backend `.env`
- Ensure MongoDB service is running

## 📄 License

MIT

## 👥 Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to branch (`git push origin feature/AmazingFeature`)
5. Open Pull Request

## 🔗 Useful Links

- [SailsJS Documentation](https://sailsjs.com/documentation)
- [React Documentation](https://react.dev/)
- [MongoDB Documentation](https://docs.mongodb.com/)
- [Axios Documentation](https://axios-http.com/)
- [React Router Documentation](https://reactrouter.com/)

---

**Note**: This is a development setup. Additional configuration is required for production deployment.
