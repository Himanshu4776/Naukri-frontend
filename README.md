# Naukri Automation Frontend (React)

React rewrite of the Naukri Job Application Automation UI with WebSocket-driven Q&A, authentication, and activity logging.

## Features

- React + Vite setup
- Auth (login/register) with token storage and `/api/auth/me` verification
- WebSocket Q&A interface with auto-reconnect and activity log
- Routing via `react-router-dom`
- Single CSS file mirroring the original styles

## Getting Started

```bash
cd /Users/himanshukumar/code/NB/frontend
npm install
npm run dev          # starts Vite on http://localhost:5173
```

To point at a different API origin, set `VITE_API_BASE_URL` in a `.env` file (defaults to `http://localhost:8000`).

## Build

```bash
npm run build        # outputs to dist/
npm run preview      # preview production build
```

## App Structure

```
frontend/
├── src/
│   ├── App.jsx              # Routes
│   ├── config.js            # API base URL
│   ├── index.css            # Styles (from original)
│   ├── main.jsx             # React entry
│   ├── pages/
│   │   ├── AuthPage.jsx     # Login/Register
│   │   └── ChatPage.jsx     # WebSocket Q&A UI
│   ├── services/api.js      # REST helpers
│   └── utils/auth.js        # Token helpers
├── index.html               # Vite template
├── package.json
└── vite.config.js
```

## Usage Notes

- Tokens are stored in `localStorage` as `auth_token`.
- WebSocket endpoint auto-derives from current host; when running locally against the backend it falls back to `ws://localhost:8000/ws`.

