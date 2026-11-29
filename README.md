# VAANI

**The Voice of Intelligent Industry.** VAANI is a hackathon MVP that helps small workshops explore simulated machine health, understand maintenance advisories and create a maintenance request through a conversational dashboard.

## Problem and intended users

Small manufacturing teams may need a quick way to see changing machine readings and turn a concern into a documented inspection request. VAANI demonstrates that workflow for workshop supervisors and maintenance technicians. All assets, readings, contacts and notifications are demonstration data. Its rule-based health status is not validated failure prediction or remaining useful life.

## Features

- Four simulated assets with live temperature, vibration, current and voltage readings.
- MOTOR_014 degradation, advisory and reset demonstration.
- Automatic, sensor-derived NORMAL, ADVISORY, WARNING and CRITICAL transitions. A condition must persist across telemetry samples before an incident is opened; higher severity transitions are recorded as escalations and repeated samples do not create repeated alerts.
- Proactive in-app alert toast, unread count, recent alert activity, browser notifications while the app is open, and attempted English/Hindi voice announcements subject to browser playback support. Browser notification permission is requested only when a worker enables it in Settings. Automatic voice announcements are enabled by default and can be disabled or tested in Settings.
- Context-aware English/Hindi assistant responses, including inspection confirmation.
- Maintenance tickets, audit activity and persistent storage in the selected backend.
- Responsive dashboard with machine history chart.
- Wispr Flow-compatible text entry: dictate into the command field with Wispr Flow, review, then submit. Wispr performs dictation; VAANI interprets the text and handles machine actions. VAANI does not detect Wispr or call a Wispr API.
- Optional browser microphone recognition and speech synthesis. Availability depends on the browser and installed voices.

## Supported languages

English and Hindi are supported in automatic and manual response modes. Detection uses script and common word cues; short ambiguous replies can keep the previous response language. The assistant uses authored templates and deterministic intent rules, not unrestricted multilingual understanding or automatic translation. Kannada is planned and is not an active supported language.

## Run with Docker Compose

Requirements: Docker Desktop or Docker Engine with the Compose plugin.

From the project directory:

```sh
docker compose up
```

Open **http://localhost:8080**. On a clean checkout, Compose builds both images as part of this command. No `.env` file or API key is needed. The stack builds the production React assets, serves them with Nginx, and proxies `/api/` to the Node API. Only port 8080 is published; the API is reachable inside the Compose network. To rebuild after changing source files, run `docker compose up --build`. Stop with `Ctrl+C` or run:

```sh
docker compose down
```

Maintenance tickets and demo state are written to `/data/demo-data.json` in the named `vaani-data` volume. They persist across API restarts and container recreation. `docker compose down -v` deletes that Docker volume and its records; use it only when you intend to remove Docker demo data. Local development data in `server/demo-data.json` is separate and is not copied into the container image.

## Deploy one Docker service on Render Free

Render deployment is separate from the local Compose stack. Create a **Free Web Service** from the GitHub repository, choose the Docker runtime, set the Dockerfile path to `Dockerfile.render`, and use `/api/health` as the health check path. Render supplies `PORT` (default 10000); the Node service binds to `0.0.0.0`. Set `DATA_DIR=/tmp/vaani-data` (also the image default). No `.env` file or API key is required. Leave `AZURE_SPEECH_KEY` and `AZURE_SPEECH_REGION` unset unless using the optional Azure Speech integration; the Settings screen reports **Key not set** when it is unavailable, and browser speech remains available when supported. Render currently advertises its free Docker hosting without a credit card; check the account signup flow for current terms.

The Render image builds the existing Vite frontend and serves it from the existing Node API. It does not replace or alter the two-container Docker Compose deployment.

**Free-plan limitation:** Render spins down a Free Web Service after 15 minutes without inbound traffic; waking it can take about a minute. Its filesystem is ephemeral. VAANI writes JSON data under `/tmp/vaani-data` on Render, so tickets and demo state may reset after a restart, redeploy or spin-down. This deployment does not provide persistent ticket storage; do not rely on it for records that must survive restarts. The local Compose `vaani-data` named volume remains persistent on the Docker host. See [Render Free instance limitations](https://render.com/docs/free).

### Windows clean-machine setup

Install Git and Docker Desktop with the Compose plugin. In PowerShell, clone the published repository, enter its folder, and start the stack:

```powershell
git clone YOUR_PUBLIC_REPOSITORY_URL VAANI
Set-Location VAANI
docker compose up
```

Then open **http://localhost:8080**. No Node.js, Python, npm install, or `.env` copy is needed on the host. Keep the named `vaani-data` volume to retain tickets and demo state.

### Environment variables

Compose has safe defaults and starts without `.env`. `.env.example` lists the supported settings:

| Variable | Used by | Default / purpose |
| --- | --- | --- |
| `NODE_ENV` | Node container | `production`; runtime mode. |
| `PORT` | Node API | `8000`; internal API listener. |
| `DATA_DIR` | Node API | `/data` in Docker; JSON persistence directory. |
| `AZURE_SPEECH_KEY` | Optional Node speech service | Empty by default. UI reports **Key not set**; browser speech remains available when supported. |
| `AZURE_SPEECH_REGION` | Optional Node speech service | Empty by default; Azure resource region. |
| `DATABASE_PATH` | Optional FastAPI alternative | `./vaani.db`; SQLite database path. Not used by the default Node Compose service. |

Azure Speech variables can be set in a local `.env` for Compose. The core dashboard, assistant, machine demo, browser speech and ticket flow do not require them.

## Demo flow

1. On Overview, select **Run machine health demo** and leave the command field empty. MOTOR_014 readings rise over successive samples. After an advisory persists, VAANI displays an alert and attempts a voice announcement; audible playback depends on browser support and permission. Further deterioration creates a severity escalation. Use **Start an inspection**, review the source alert and readings, confirm the request, and find the ticket in Maintenance. Select **Reset machine demo** to restore normal readings.
2. Ask "How is Motor 014 doing?" and then try the follow-up "Check the vibration also."
3. In Settings, switch between Auto detect, English and Hindi. For Wispr Flow, focus the command field, activate your configured shortcut, review the dictation and send it. Browser microphone input remains an optional separate fallback.

## Architecture

```text
Browser :8080 → Nginx frontend → Node API → named Docker volume (/data)
```

- `src/`: React, TypeScript, responsive light UI, API client and speech adapter. Requests use same-origin `/api/...` paths. The frontend uses polling with the Node API and connects to `/ws/telemetry` only when a backend reports WebSocket transport.
- `server/index.js`: default Docker backend and local Node demo API. It serves `/api/health`, assets, alerts, tickets, audit, assistant interpretation and confirmation, demo controls, and optional `/api/tts`. When `dist/index.html` is present it also serves the built frontend and SPA fallback for the single-service Render image. Telemetry uses polling; the Node API has no WebSocket route. JSON persistence defaults to `server/demo-data.json` locally and uses `DATA_DIR` when configured.
- `shared/alerting.js`: shared sensor severity rules, two-sample incident/escalation and recovery debounce, session alert deduplication helpers, and English/Hindi announcement templates.
- `Dockerfile`: multi-stage Vite build and Nginx production image. `deploy/nginx.conf` serves the SPA and proxies API requests to the Compose `api` service.
- `server/Dockerfile`: Node 22 Alpine API image, running as the non-root `node` user.
- `Dockerfile.render`: separate multi-stage image that builds the frontend and runs it with the Node API as one non-root web service. It stores demo JSON in Render's ephemeral `/tmp/vaani-data` by default.
- `backend/main.py`: retained FastAPI alternative with Pydantic request validation, SQLite tickets/audit and `/ws/telemetry`. The UI uses WebSockets only when this backend reports `transport: websocket`. FastAPI is not part of the default Docker Compose deployment and is not the backend tested for that deployment.
- `shared/assistant-messages.json`: authored response templates.

## Local development on Windows

Install Node.js 22 or newer. In PowerShell, install locked dependencies once, then open two terminals in the project directory.

```powershell
npm.cmd ci
```

Terminal 1, start the Node API:

```powershell
npm.cmd run api
```

Terminal 2, start Vite:

```powershell
npm.cmd run dev
```

Open **http://localhost:5173**. Vite proxies `/api` to `http://localhost:8000`. The Node API writes local JSON state to `server/demo-data.json`; changing `DATA_DIR` redirects it to another directory.

### Optional FastAPI backend

FastAPI is retained as an alternative implementation. It is separate from the default Node-backed Compose setup. With Python 3.12 and `requirements.txt` installed, run:

```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
$env:DATABASE_PATH = ".\vaani.db"
.\.venv\Scripts\python.exe -m uvicorn backend.main:app --reload --port 8000
```

Run the frontend with `npm.cmd run dev` in another terminal. FastAPI uses SQLite and WebSockets. It is not the default Docker backend; do not assume parity with Node without running its own backend tests.

## Browser and speech notes

Use a current Chromium, Edge or Firefox browser for the dashboard. Browser microphone recognition and speech synthesis vary by browser, platform, permissions and installed voices. VAANI selects a matching language voice and keeps the alert text visible if speech is unavailable; it does not substitute an English voice for Hindi. Browser notifications require permission and the app to remain open. Notifications after the browser or app closes require background push infrastructure and are not included. Text entry always remains available. The optional Node Azure Speech integration requires `AZURE_SPEECH_KEY` and `AZURE_SPEECH_REGION`; neither variable is required by the core app or Compose. The default Docker stack does not configure Azure Speech.

## Public hosting notes

The Compose deployment publishes container port 80 on host port 8080 and keeps API port 8000 private to the Compose network. Retain the named `vaani-data` volume for tickets. Containers use `unless-stopped` restart policies and API/frontend health checks. A public URL requires a participant-managed host, firewall/network access, DNS and preferably TLS termination in front of this stack; localhost alone is not public. Deploy the same checked-out commit that is published to GitHub. No hosting provider or public endpoint is configured by this project.

Typical host deployment commands are `docker compose up -d --build`, `docker compose ps`, and `docker compose logs -f`. Update from the published commit, then rebuild with `docker compose up -d --build`. Use `docker compose down` to stop services while preserving the named data volume; do not use `down -v` if records must remain.

## Troubleshooting

- If the page cannot reach the API, wait for the API health check, then inspect `docker compose logs api frontend`.
- If port 8080 is already occupied, change the host side of the Compose mapping, for example `8081:80`, then open that port.
- If Docker reports a build error, confirm Docker is running and rebuild with `docker compose build --no-cache`.
- If a saved Docker ticket appears missing, confirm you restarted/recreated containers without `docker compose down -v` and that the `vaani-data` volume still exists.
- If speech is unavailable, allow microphone permission and check browser voice support. Use the text command field as the fallback.

## Checks

```powershell
npm.cmd test
npm.cmd run build
```

For the optional FastAPI implementation, install `requirements.txt` and run `python -m pytest backend`. Docker Compose configuration and runtime checks require Docker to be installed and running.
