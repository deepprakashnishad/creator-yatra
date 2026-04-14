# Creator Yatra Frontend

React frontend application for the Creator Yatra platform.

## Features

- ✅ Functional components with React Hooks
- ✅ React Router for navigation
- ✅ Axios for API calls
- ✅ Context API for state management
- ✅ Environment-based configuration
- ✅ Modular folder structure
- ✅ **Progressive Web App (PWA) - Installable & Offline Support**
- ✅ **Service Worker for caching**
- ✅ **Mobile-friendly responsive design**

## Getting Started

### Prerequisites

- Node.js >= 14.0.0
- npm or yarn
- Backend API running on http://localhost:1337

### Installation

1. Install dependencies:
```bash
npm install
```

2. Create environment file:
```bash
cp .env.example .env
```

3. Update `.env` with your API URL:
```
REACT_APP_API_BASE_URL=http://localhost:1337/api
```

4. Start the development server:
```bash
npm start
```

The app will open at `http://localhost:3000`

## Access From Other Devices On Same Network

To make the React dev server reachable from another laptop/phone on your Wi-Fi/LAN:

1. Start the app in LAN mode:
```bash
npm run start:lan
```

2. Find your machine IPv4 address (Windows PowerShell):
```powershell
ipconfig
```

3. On another device in the same network, open:
```
http://<YOUR_IPV4_ADDRESS>:3000
```

Example:
```
http://192.168.1.25:3000
```

Notes:
- Keep both devices on the same Wi-Fi/LAN.
- If it does not open, allow Node.js through Windows Firewall (Private network).
- If backend is also needed from other devices, set the frontend API URL to a LAN-accessible backend host.

## Project Structure

```
react-frontend/
├── public/
│   ├── index.html              # HTML template
│   ├── manifest.json           # PWA manifest
│   ├── service-worker.js       # Service worker for offline support
│   ├── browserconfig.xml       # Windows tiles config
│   ├── logo192.png             # PWA icon (192x192) - placeholder
│   └── logo512.png             # PWA icon (512x512) - placeholder
├── src/
│   ├── components/             # Reusable components
│   │   ├── ProtectedRoute.js   # Auth route wrapper
│   │   └── InstallButton.js    # PWA install button
│   ├── pages/                  # Page components
│   │   ├── LoginPage.js        # Login page
│   │   └── DashboardPage.js    # Dashboard page
│   ├── services/               # API service layer
│   │   ├── api.js              # Axios instance
│   │   ├── authService.js      # Auth API calls
│   │   └── healthService.js    # Health check API
│   ├── context/                # React Context providers
│   │   └── AuthContext.js      # Authentication context
│   ├── serviceWorkerRegistration.js  # SW registration utility
│   ├── App.js                  # Main app component with routing
│   ├── App.css                 # Global styles
│   └── index.js                # Entry point
├── .env                        # Environment variables
├── .env.example                # Example environment file
├── PWA-GUIDE.md                # Progressive Web App documentation
└── package.json                # Dependencies
```

## Available Scripts

### `npm start`
Runs the app in development mode at [http://localhost:3000](http://localhost:3000)

### `npm build`
Builds the app for production to the `build` folder

### `npm test`
Launches the test runner

## Environment Variables

- `REACT_APP_API_BASE_URL` - Backend API base URL
- `REACT_APP_NAME` - Application name

## Pages

### Login Page
- Route: `/login`
- Features: User authentication form

### Dashboard Page
- Route: `/dashboard`
- Features: Main dashboard (to be implemented)

## API Integration

All API calls go through the centralized Axios instance in `services/api.js`:
- Base URL configured from environment
- Request/response interceptors for auth tokens
- Centralized error handling

## State Management

Uses React Context API:
- `AuthContext` - Authentication state and user info
- Accessible throughout the app via `useAuth()` hook

## Progressive Web App (PWA)

This app is a **Progressive Web App** and can be installed on any device!

### Features
- 📱 **Installable** - Add to home screen on mobile/desktop
- 🔌 **Offline Support** - Works without internet connection
- ⚡ **Fast Loading** - Cached assets load instantly
- 🚀 **App-like Experience** - Full screen, standalone mode

### Installation
1. Open the app in Chrome, Edge, or Safari
2. Look for the install prompt or install button
3. Click "Install" or "Add to Home Screen"
4. The app will open in its own window

### For Developers
- See [PWA-GUIDE.md](PWA-GUIDE.md) for complete documentation
- Service worker handles caching automatically
- Offline fallbacks configured for network failures
- Install button component included on login page

**Important**: Add your own app icons!
- Replace placeholders in `public/` folder
- See `public/ICONS-README.md` for instructions
- Recommended sizes: 192x192 and 512x512 PNG

## Next Steps

### Immediate Tasks
1. **Add App Icons** - Replace placeholder icons (see `public/ICONS-README.md`)
2. Implement login functionality
3. Test PWA installation on mobile device
4. Add protected routes
5. Create dashboard components

### Feature Development
6. Implement competition features
7. Add YouTube integration
8. Build user profile pages
9. Enable push notifications (PWA)
10. Add background sync

## License

MIT
