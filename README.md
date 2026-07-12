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

- Karma mobile follows Expo's documented setup and should be run with a Node.js LTS release.
- From `apps/mobile`, use your active LTS Node version before `npm start`.
- If you are using Expo Go on a physical device, `localhost` will not reach the backend on your Mac.
- Set `apps/mobile/.env.local` to your Mac's LAN IP, for example `http://192.168.1.3:8000/api/v1`, then restart Expo with cache clear.

API abuse controls:

- Authentication, issue creation, comments, votes, verification, resolution, reopen, and moderation endpoints are rate-limited with DRF scoped throttles.
- Override the default limits through `THROTTLE_*` environment variables in your local or production env file.

Production deployment:

- Use [.env.production.example](/Users/piyushsingh/Documents/Github/Karma/.env.production.example) as the starting point for non-debug deployments.
- Reverse-proxy and HTTPS guidance lives in [docs/deployment.md](/Users/piyushsingh/Documents/Github/Karma/docs/deployment.md).
- Compose-based operator workflows, backups, and restore procedures live in [docs/operations.md](/Users/piyushsingh/Documents/Github/Karma/docs/operations.md).
- VPS and HTTPS entry options live in [docs/vps-deployment.md](/Users/piyushsingh/Documents/Github/Karma/docs/vps-deployment.md).
- Google sign-up and sign-in setup lives in [docs/google-auth.md](/Users/piyushsingh/Documents/Github/Karma/docs/google-auth.md).
- Facebook sign-up and sign-in setup lives in [docs/facebook-auth.md](/Users/piyushsingh/Documents/Github/Karma/docs/facebook-auth.md).

Infrastructure:

- MinIO console: `http://localhost:9001`
- Prometheus: `http://localhost:9090`
- Grafana: `http://localhost:3001`
- Loki: `http://localhost:3100`
- Health endpoint: `http://localhost:8000/api/health/`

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

- Social login requires real provider credentials and callback configuration. Google is confirmed working on iOS; see the provider docs before changing callback schemes.
- `IssueEvent` is append-only and acts as the authoritative public timeline for state transitions.
- The mobile map screen uses the real MapLibre implementation in a native dev build. Expo Go falls back to a non-native message because MapLibre is not supported there.
