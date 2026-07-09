# Phase 2 Delivery Plan

## Completed in this iteration

1. Added `comments`, `votes`, and `verification` Django apps with migrations.
2. Exposed versioned REST APIs for listing and creating comments, upvotes, and verifications.
3. Extended `IssueEventType` so all Phase 2 actions feed the append-only issue timeline.
4. Added aggregate fields and embedded Phase 2 collections to `GET /api/v1/issues/{id}/`.
5. Implemented automatic `open -> verified` promotion after two confirm verifications.
6. Added backend tests for permissions, idempotency, verification behavior, and issue detail aggregates.
7. Added mobile UI flows for comments, upvotes, and verification submission in the issue detail screen.

## Follow-on work completed after Phase 2

1. Resolution workflows now support after-image evidence and reopen actions.
2. Reputation side effects and badge awarding rules were added for community actions.
3. Notifications now fan out for comments, verifications, moderation, and status changes.
4. Moderators can reject issues, mark duplicates, and suspend users.
