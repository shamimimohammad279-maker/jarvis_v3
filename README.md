# JARVIS AI — Online PWA foundation

A mobile-first bilingual (Persian/English) PWA foundation with a custom REST API adapter, local task/conversation storage, browser speech recognition where supported, and a small Node.js server proxy.

## Requirements
- Node.js 20+
- A custom API endpoint that accepts the configured request body (default is OpenAI-compatible chat-completions shape)
- HTTPS in production for service worker, microphone, and secure browser APIs

## Run locally
```bash
npm install
cp .env.example .env
# Edit .env: set JARVIS_PROVIDER_URL, JARVIS_PROVIDER_KEY, JARVIS_MODEL
npm run dev
```
Open `http://localhost:5173`. The API server runs on port 8787. Set `APP_ORIGIN` to your deployed frontend origin in production.

## Custom API mapping
The Settings screen stores endpoint, model, responsePath and extra headers locally. The server credential is intentionally not entered in the browser. The server currently sends:
```json
{"model":"your-model-id","messages":[{"role":"user","content":"Hello"}],"stream":false}
```
The response text is read from `choices.0.message.content` by default. Change the response path in Settings to match your API response JSON. The backend can be extended with per-provider body/response adapters. Do not enable arbitrary client-supplied Authorization headers in a public deployment.

## Deployment
Deploy the Vite `dist/` directory to a static HTTPS host and deploy `server/` as a Node service. Configure the environment variables on the server host, not in frontend build variables. Configure a reverse proxy so `/api/*` routes to the Node service, or update the frontend API base URL when deploying separately.

## Current implementation status
Implemented: responsive shell, bilingual UI, RTL/LTR switch, PWA manifest and service worker shell cache, local IndexedDB conversation/task persistence, custom endpoint/model/response path settings, server-side credential environment variable, health check, chat request/response, browser speech recognition where supported.

Not yet implemented: token streaming, realtime voice/WebRTC, text-to-speech, conversation list/search/multiple threads, file/image upload and vision, long-term memory UI, calendar integration, web search, push notifications/background sync, authentication/multi-user isolation, production secret-management UI, automated test suite, Figma screen library. These are intentionally not shown as active capabilities.

## Security notes
This is a development foundation, not a fully production-hardened multi-user service. Before public release add authentication, per-user authorization and storage isolation, CSRF/origin policy appropriate to deployment, encrypted secret management, audit logging, and stricter provider-header allowlists. Never expose provider keys in frontend code or browser storage.

For custom provider hosts, set `JARVIS_ALLOWED_HOSTS` to a comma-separated list of exact hostnames (for example `gateway.example.net`). This prevents the public proxy from becoming an unrestricted server-side request proxy. The browser may customize JSON request body fields and response JSON path, but cannot override Authorization, Host, Cookie, or Content-Length headers. The server currently applies a Bearer token from `JARVIS_PROVIDER_KEY`.
