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

## Phase 0 Definition of Done
- Bring up services:
  - Command:
    ```bash
    docker compose up -d
    ```
  - Expected output:
    ```
    [+] Running 6/6
    ```
- Verify containers are up:
  - Command:
    ```bash
    docker compose ps --format "table {{.Service}}\t{{.Status}}"
    ```
  - Expected output:
    ```
    SERVICE   STATUS
    postgres  Up
    redis     Up
    minio     Up
    api       Up
    web       Up
    worker    Up
    ```
- Verify seeded counts:
  - Command:
    ```bash
    docker compose exec -T postgres psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" \
      -c "select (select count(*) from users) as users, (select count(*) from assets) as assets, (select count(*) from creators) as creators;"
    ```
  - Expected output:
    ```
     users | assets | creators
    -------+--------+----------
         2 |      2 |        1
    (1 row)
    ```
- Verify /catalog/home is public:
  - Command:
    ```bash
    curl -sS http://localhost:8080/catalog/home
    ```
  - Expected output:
    ```
    {"featured":[{"title":"Equity Uprise Studio","items":[{"id":"<uuid>","type":"album","title":"Uprise Vol. 1"}]}]}
    ```
- Verify login returns token:
  - Command:
    ```bash
    curl -sS -X POST http://localhost:8080/auth/login \
      -H "content-type: application/json" \
      -d '{"email":"admin@equityuprise.local","password":"Admin123!"}'
    ```
  - Expected output:
    ```
    {"token":"<jwt>","user":{"id":"<uuid>","email":"admin@equityuprise.local","role":"super_admin","tier":"paid"}}
    ```
- Verify smoke test:
  - Command:
    ```bash
    ./scripts/smoke.sh
    ```
  - Expected output:
    ```
    [smoke] PASS
    ```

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
