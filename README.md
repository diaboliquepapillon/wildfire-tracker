# Wildfire Tracker Dashboard

Production-style disaster monitoring app with a geospatial map UI and backend API layer for live wildfire data.

## Project overview

This project is built to reflect a real-world architecture used in operational dashboards:
- `server/` proxies and normalizes external wildfire feeds (NASA EONET by default, NASA FIRMS optional)
- `client/` renders an interactive map with clustering, filters, and risk insights
- data refreshes automatically every 5 minutes for near real-time monitoring

## Data sources

### Default (no API key): NASA EONET
- Endpoint: `https://eonet.gsfc.nasa.gov/api/v3/events`
- Category: `wildfires`
- Useful for quick setup and globally available active event data

### Optional (higher fidelity): NASA FIRMS
- Endpoint shape: `https://firms.modaps.eosdis.nasa.gov/api/country/csv/{API_KEY}/{SOURCE}/{COUNTRY}/{DAYS}`
- Requires `NASA_FIRMS_API_KEY`
- Provides thermal anomaly readings where intensity-based scoring is more meaningful

## Architecture

```text
+------------------+         +---------------------------+        +---------------------------+
| React Frontend   |  HTTP   | Node/Express API Layer    |  HTTP  | External wildfire APIs    |
| (Leaflet map)    +-------->+ /fires, /health           +------->+ EONET / FIRMS            |
| Filters + stats  |         | normalize, cache, filter  |        |                           |
+------------------+         +---------------------------+        +---------------------------+
```

## Key features

- Interactive map with wildfire markers and clustering
- Intensity color coding (low to critical)
- Filters: region, intensity threshold, date range, lookback window
- Time window slider for playback-style recent activity exploration
- Dashboard stats: total fires, critical hotspots, high-risk areas
- Optional heat-style intensity overlay and dark mode toggle
- Critical alerts panel for top high-intensity events
- Backend normalization and pagination for large datasets
- Summary endpoint (`GET /fires/summary`) for lightweight analytics widgets
- API health endpoint for monitoring
- 5-minute auto-refresh for near real-time UX
- Debounced filter requests to reduce request volume

## Project structure

```text
project/
  client/   # React + Vite + Leaflet dashboard
  server/   # Express API proxy + normalization layer
  README.md
```

## How to run locally

### 1) Install dependencies

```bash
cd server && npm install
cd ../client && npm install
```

### 2) Configure environment

Server:
```bash
cd server
cp .env.example .env
```

Client:
```bash
cd ../client
cp .env.example .env
```

### 3) Start backend

```bash
cd server
npm run dev
```

Server runs at `http://localhost:4000`.

### 4) Start frontend

```bash
cd client
npm run dev
```

Client runs at `http://localhost:5173`.

## API keys and provider setup

In `server/.env`:

- `DATA_PROVIDER=eonet` (default, no key required)
- `DATA_PROVIDER=firms` (requires key)
- `NASA_FIRMS_API_KEY=...` (your map key)
- `FIRMS_COUNTRY=USA`
- `FIRMS_SOURCE=viirs_noaa20_nrt`

If you use FIRMS without setting `NASA_FIRMS_API_KEY`, `/fires` will return a clear configuration error.

## Screenshots (what to capture)

Add screenshots to `docs/` and reference them here:

1. **Main dashboard view**: full map + sidebar stats + filter bar
2. **Clustered zoomed-out map**: demonstrate performance with many points
3. **Marker popup details**: region, source, timestamp, intensity
4. **Filtered state**: date/intensity/region filters applied
5. **Error state**: simulated API failure fallback message

## Deployment notes

- Deploy `client/` to Vercel or Netlify
- Deploy `server/` to Render, Railway, Fly.io, or a container platform
- Set `VITE_API_BASE_URL` to your deployed backend URL
- Set secure backend env vars in deployment provider dashboard

### Netlify (frontend)

The repo includes [`netlify.toml`](netlify.toml): build base `client`, publish `client/dist`, Node 22, and SPA redirects for Vite.

1. In [Netlify](https://app.netlify.com): **Add new site** → **Import an existing project** → connect this Git repo.
2. Netlify should auto-detect settings from `netlify.toml` (no need to change build command or publish directory unless you override the base).
3. Under **Site configuration → Environment variables**, add:
   - `VITE_API_BASE_URL` — full origin of your deployed API, e.g. `https://your-api.onrender.com` (no path, no trailing slash).
4. Deploy the API first, then set `CLIENT_ORIGIN` on the server to your Netlify site URL (e.g. `https://your-app.netlify.app`) so CORS allows the browser.
5. Redeploy the Netlify site after changing env vars (Vite bakes `VITE_*` in at build time).

## Common mistakes to avoid

- Calling external wildfire APIs directly from frontend (exposes keys + CORS issues)
- Skipping normalization (provider differences break UI assumptions)
- Rendering thousands of markers without clustering
- Not debouncing filters (too many API calls)
- Treating all timestamps as local time instead of normalizing to ISO
- No health endpoint (harder ops/debugging)

## Future improvements

- Heatmap layer for concentration visualization
- Time slider playback for fire progression
- Region search via geocoding (country/state autocomplete)
- Alerting pipeline for high-intensity events (email/Slack/Webhooks)
- WebSocket/SSE push updates for true live feeds
- Persistent storage for historical trend analytics
