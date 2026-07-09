# Karma

Open-source mobile-first civic accountability platform for India.

## What is implemented

This repository now contains a working MVP across the planned phases:

- Django + DRF backend with GeoDjango, PostGIS, MinIO media storage, Redis, and Dramatiq
- Email/password auth plus provider-aware Google, Facebook, and Apple social auth configuration seams
- Issue reporting with GPS capture, before images, after images, duplicate detection, and append-only event history
- Community features for comments, upvotes, verification, reopen, and public timelines
- Moderation, user suspension, civic karma, trust levels, badges, and notifications
- Constituencies, wards, districts, representatives, public analytics, and refreshable aggregate tables
- Expo React Native client with auth, reporting, issue detail actions, notifications, profile, insights, and MapLibre-ready map rendering
- Docker Compose stack with PostGIS, Redis, MinIO, Prometheus, Grafana, Loki, backend, worker, and mobile services

## Quick start

```bash
cp .env.example .env
docker compose up --build
```

Backend:

- API: `http://localhost:8000/api/v1/`
- OpenAPI schema: `http://localhost:8000/api/schema/`
- Swagger UI: `http://localhost:8000/api/docs/`

Mobile development note:

- If you are using Expo Go on a physical device, `localhost` will not reach the backend on your Mac.
- Set `apps/mobile/.env.local` to your Mac's LAN IP, for example `http://192.168.1.3:8000/api/v1`, then restart Expo with cache clear.

API abuse controls:

- Authentication, issue creation, comments, votes, verification, resolution, reopen, and moderation endpoints are rate-limited with DRF scoped throttles.
- Override the default limits through `THROTTLE_*` environment variables in your local or production env file.

Infrastructure:

- MinIO console: `http://localhost:9001`
- Prometheus: `http://localhost:9090`
- Grafana: `http://localhost:3001`
- Loki: `http://localhost:3100`

## Development seed data

To load realistic development-only issues, images, locations, comments, notifications, and logins:

```bash
docker exec karma-backend-1 python manage.py seed_development_data --tag local --clear
docker exec karma-backend-1 python manage.py refresh_analytics
```

Seeded logins:

- `dev-citizen+local@dev.karma.local` / `devpass123`
- `dev-trusted+local@dev.karma.local` / `devpass123`
- `dev-moderator+local@dev.karma.local` / `devpass123`

To remove the dataset cleanly:

```bash
docker exec karma-backend-1 python manage.py clear_development_data --tag local
```

## Repository layout

```text
apps/
  mobile/
backend/
  apps/
    accounts/
    issues/
    maps/
    comments/
    votes/
    verification/
    moderation/
    reputation/
    analytics/
    constituencies/
    representatives/
    notifications/
    audit/
  core/
  services/
    ai_client/
    geospatial/
    reputation_engine/
infrastructure/
  docker/
  observability/
docs/
```

## Notes

- Social login still requires real provider credentials and callback configuration before it can be exercised end to end.
- `IssueEvent` is append-only and acts as the authoritative public timeline for state transitions.
- The mobile map screen uses the real MapLibre implementation in a native dev build. Expo Go falls back to a non-native message because MapLibre is not supported there.
