# Creator Yatra Frontend - Quick Start Guide

## Setup Instructions

### Step 1: Install Dependencies
```powershell
cd react-frontend
npm install
```

### Step 2: Environment Configuration
The `.env` file has been created with default settings:
- `REACT_APP_API_BASE_URL=http://localhost:1337/api` - Backend API endpoint

Make sure your backend server is running on port 1337 before starting the frontend.

### Step 3: Start the Development Server
```powershell
npm start
```

The app will automatically open at `http://localhost:3000`

### Step 4: Test the Application

#### Option 1: With Backend Running
If your backend is running, you can test the full integration:
1. Navigate to `http://localhost:3000`
2. You'll be redirected to the login page
3. Server health status will be displayed on the dashboard

#### Option 2: Without Backend (Frontend Only)
You can still view the UI:
1. The login form will be visible
2. Login will fail (expected - backend needed for auth)
3. Dashboard will show "Loading server status..." for health info

## Project Structure

```
react-frontend/
├── public/
│   └── index.html                    # HTML template
├── src/
│   ├── components/                   # Reusable components
│   │   └── ProtectedRoute.js         # Auth route wrapper
│   ├── context/                      # React Context providers
│   │   └── AuthContext.js            # Auth state management
│   ├── pages/                        # Page components
│   │   ├── LoginPage.js              # Login page
│   │   ├── LoginPage.css             # Login styles
│   │   ├── DashboardPage.js          # Dashboard page
│   │   └── DashboardPage.css         # Dashboard styles
│   ├── services/                     # API services
│   │   ├── api.js                    # Axios instance
│   │   ├── authService.js            # Auth API calls
│   │   └── healthService.js          # Health check API
│   ├── App.js                        # Main app with routing
│   ├── App.css                       # Global app styles
│   ├── index.js                      # Entry point
│   └── index.css                     # Base styles
├── .env                              # Environment variables
├── .env.example                      # Example env file
└── package.json                      # Dependencies
```

## Features Implemented

✅ **Functional Components with Hooks** - All components use modern React hooks  
✅ **Folder Structure** - Organized into pages, components, services, context  
✅ **Axios Instance** - Configured with base URL from environment  
✅ **React Router** - Navigation between Login and Dashboard  
✅ **Authentication Context** - Global auth state management  
✅ **Protected Routes** - Dashboard requires authentication  
✅ **Login Page** - Complete with form validation and error handling  
✅ **Dashboard Page** - Shows server health and user info  

## Available Routes

- `/` - Redirects to `/login`
- `/login` - Login page (public)
- `/dashboard` - Dashboard page (protected, requires auth)

## Using the Auth Context

The `useAuth()` hook provides access to authentication state and methods:

```javascript
import { useAuth } from '../context/AuthContext';

const MyComponent = () => {
  const { user, isAuthenticated, login, logout } = useAuth();

  // Use auth state and methods
  if (isAuthenticated) {
    return <div>Welcome, {user.fullName}</div>;
  }
  
  return <div>Please log in</div>;
};
```

## API Services

### AuthService
```javascript
import authService from '../services/authService';

// Login
await authService.login(email, password);

// Register
await authService.register(userData);

// Logout
await authService.logout();

// Check auth status
const isAuth = authService.isAuthenticated();
```

### HealthService
```javascript
import healthService from '../services/healthService';

// Check server health
const health = await healthService.checkHealth();
```

## Making API Calls

All API calls use the configured Axios instance:

```javascript
import api from '../services/api';

// GET request
const response = await api.get('/competitions');

// POST request
const response = await api.post('/competitions', data);

// PUT request
const response = await api.put('/competitions/123', data);

// DELETE request
const response = await api.delete('/competitions/123');
```

The Axios instance automatically:
- Adds the base URL from environment
- Includes auth token in headers
- Handles 401 errors (redirects to login)
- Provides centralized error handling

## Development Workflow

1. Start backend server: `cd ../sails-backend && npm start`
2. Start frontend server: `cd react-frontend && npm start`
3. Open browser to `http://localhost:3000`
4. Make changes to components
5. Hot reload automatically updates the page

## Styling

Each page component has its own CSS file:
- [LoginPage.css](src/pages/LoginPage.css) - Login page styles
- [DashboardPage.css](src/pages/DashboardPage.css) - Dashboard page styles
- [App.css](src/App.css) - Global app styles and utilities

## Next Steps

1. **Install dependencies**: `npm install`
2. **Start the app**: `npm start`
3. **Test the login page** (will need backend for actual authentication)
4. **Build additional features**:
   - Competition listing
   - Video submission
   - Leaderboard
   - User profile
   - YouTube integration

## Troubleshooting

### Port Already in Use
If port 3000 is in use, the app will prompt to use another port. Type `Y` to continue.

### API Connection Issues
- Ensure backend is running on `http://localhost:1337`
- Check `.env` has correct `REACT_APP_API_BASE_URL`
- Verify CORS is enabled in backend

### Module Not Found Errors
Run `npm install` to ensure all dependencies are installed.

### Hot Reload Not Working
1. Stop the server (`Ctrl+C`)
2. Delete `node_modules` and `package-lock.json`
3. Run `npm install` again
4. Start the server with `npm start`

## Build for Production

```powershell
npm run build
```

Creates optimized production build in the `build/` folder.

## Environment Variables for Production

Create a `.env.production` file:
```
REACT_APP_API_BASE_URL=https://api.youromain.com/api
REACT_APP_NAME=Creator Yatra
```

## Testing

Run tests:
```powershell
npm test
```

## Support

For React documentation: https://react.dev/
For React Router: https://reactrouter.com/
For Axios: https://axios-http.com/
