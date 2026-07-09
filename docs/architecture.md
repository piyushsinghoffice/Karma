# Karma Architecture

Karma is implemented as a modular Django monolith with an Expo mobile client. The backend is split by domain so later phases can add AI-assisted workflows, notifications, analytics, and civic directory data without breaking earlier boundaries.

## Implemented scope

- Authentication via `dj-rest-auth` and `django-allauth`
- Issue reporting with append-only `IssueEvent` history
- Phase 2 community participation APIs for comments, upvotes, and verification
- Phase 3 moderation and reputation event APIs
- Phase 4 constituencies, representatives, analytics, notifications, and resolution verification
- Geo-enabled issue storage using PostGIS and GeoDjango
- Public map/feed APIs
- Mobile insights and accountability dashboards backed by analytics APIs
- MinIO-backed image storage
- Docker-first local development

## Backend domains

- `apps.accounts`: custom user model and auth profile APIs
- `apps.comments`: append-only public discussion on issues
- `apps.constituencies`: states, districts, constituencies, and wards
- `apps.analytics`: precomputed public metrics and refresh commands
- `apps.issues`: issue aggregate, images, and event stream
- `apps.maps`: public map endpoints and viewport filtering
- `apps.moderation`: moderator actions on issues and users
- `apps.notifications`: persisted user notifications and read tracking
- `apps.reputation`: append-only karma history, badges, and trust levels
- `apps.representatives`: elected representative directory
- `apps.verification`: community confirmation and rejection records
- `apps.votes`: issue upvotes and engagement counts
- `services.ai_client`: rule-based classification and duplicate detection seam
- `services.geospatial`: point construction and spatial helpers
- `services.reputation_engine`: karma, trust-level, and badge awarding rules

## API surface

- `POST /api/v1/auth/registration/`
- `POST /api/v1/auth/login/`
- `POST /api/v1/auth/logout/`
- `GET /api/v1/auth/me/`
- `GET /api/v1/auth/providers/`
- `GET /api/v1/issues/`
- `POST /api/v1/issues/`
- `GET /api/v1/issues/{id}/`
- `POST /api/v1/issues/{id}/status/`
- `GET /api/v1/comments/?issue={id}`
- `POST /api/v1/comments/`
- `GET /api/v1/votes/?issue={id}`
- `POST /api/v1/votes/`
- `GET /api/v1/verification/?issue={id}`
- `POST /api/v1/verification/`
- `GET /api/v1/reputation/{user_id}/`
- `POST /api/v1/moderation/issues/{issue_id}/`
- `POST /api/v1/moderation/users/{user_id}/`
- `GET /api/v1/states/`
- `GET /api/v1/districts/`
- `GET /api/v1/constituencies/`
- `GET /api/v1/wards/`
- `GET /api/v1/representatives/`
- `GET /api/v1/analytics/overview/`
- `GET /api/v1/analytics/constituencies/`
- `GET /api/v1/analytics/representatives/`
- `GET /api/v1/notifications/`
- `POST /api/v1/notifications/{id}/read/`
- `POST /api/v1/issues/{id}/resolve/`
- `POST /api/v1/issues/{id}/reopen/`
- `GET /api/v1/maps/issues/`
- `GET /api/schema/`
- `GET /api/docs/`

## Event sourcing rule

Issue state is materialized on `Issue.status` for query efficiency, but every material change is appended to `IssueEvent`. No status transition should happen without a matching event row.

## Phase 2 workflow rules

- Comments are append-only and publicly readable.
- Upvotes are one-per-user per issue and create `issue_upvoted` events.
- Verifications are one-per-user per issue and create either `issue_verified` or `issue_verification_rejected` events.
- Two confirm verifications move an issue from `open` to `verified` and append an `issue_status_changed` event sourced from community verification.

## Phase 3 workflow rules

- Reputation changes are append-only `ReputationEvent` records; `User.civic_karma` is the query projection.
- Moderators and admins can reject issues, mark duplicates, suspend users, and restore users.
- Moderator actions create `ModerationAction` rows and, when relevant, append corresponding `IssueEvent` and `ReputationEvent` rows.
- Default trust levels are seeded by migration and role promotion for non-staff users is derived from civic karma thresholds.

## Phase 4 workflow rules

- Issues are automatically mapped to wards, constituencies, districts, and states when a matching boundary exists.
- Public analytics are served from refreshable aggregate tables instead of expensive runtime queries.
- Resolution requires after-image evidence and creates `IssueResolution` plus `issue_resolved` events.
- Community reopening creates `issue_reopened` events with explicit reasons.
- Notifications are persisted per user and fan out from status changes, comments, verifications, and moderation actions.

## Mobile runtime notes

- The Expo client supports email sign-in/sign-up, issue creation with gallery or camera capture, issue detail actions, notifications, profile, analytics insights, and a public map screen.
- The public map uses MapLibre when the native module is available in an Android or iOS dev build.
- Expo Go cannot load the MapLibre native module, so the app renders an explicit fallback message on that screen instead of crashing.
