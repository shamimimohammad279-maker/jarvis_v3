# Architecture notes

- `src/ui.tsx`: application shell and current screens.
- `src/style.css`: visual system and responsive layout.
- `src/main.tsx`: bootstrap and service-worker registration.
- `server/index.js`: rate-limited API proxy and provider response adapter.
- `public/manifest.webmanifest`: install metadata.
- `public/sw.js`: offline shell cache; API calls remain network-only.

Data flow: Browser UI → same-origin `/api/chat` → Node server → custom provider endpoint. Provider credentials are read from server environment variables only. Tasks and the current conversation are stored in IndexedDB on the current device.
