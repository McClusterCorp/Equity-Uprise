# Equity Uprise (E=UP)

US-only, web-first, first-party streaming platform. This repo is a Phase 0/1 baseline with:
- API (Fastify + Postgres)
- Web app (Vite + React)
- Worker (placeholder for transcode/packaging)
- Docker Compose for local services

## Quick start (local)
1) Copy envs:
   - `cp .env.example .env`
   - `cp api/.env.example api/.env`
   - `cp web/.env.example web/.env`
2) Start services:
   - `docker compose up --build`
3) Open:
   - Web: `http://localhost:5173`
   - API: `http://localhost:8080/health`

Seeded catalog includes Equity Uprise Studio with one album and one episode.

## Smoke test (Phase 0)
- `./scripts/smoke.sh`

## Notes
- OTP is mocked for local dev and logs to API console.
- Streaming URLs in seed data are public demo HLS links (swap with your own packaged assets).
- Analytics events are stored in `events` table and can be exported by admins.
- Admin login: `admin@equityuprise.local` / `Admin123!`
- Moderator login: `moderator@equityuprise.local` / `Admin123!`

## Structure
- `api/` Fastify API + SQL schema/seed
- `web/` React app
- `worker/` placeholder for FFmpeg packaging worker
- `docs/` product and phase notes
