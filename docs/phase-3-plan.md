# Phase 3 Delivery Plan

## Completed in this iteration

1. Added `reputation` and `moderation` Django apps with migrations and seeded trust levels.
2. Implemented append-only `ReputationEvent` history plus `Badge`, `UserBadge`, and `TrustLevel` models.
3. Wired karma side effects into issue creation, comments, upvotes, verification, and moderation outcomes.
4. Added moderator-only APIs for rejecting issues, marking duplicates, suspending users, and restoring users.
5. Added public reputation profile APIs with recent event history and badges.
6. Added backend tests for moderation permissions and reputation profile behavior.
7. Added automated badge-awarding rules and trust-level projection updates.
8. Added mobile UI for profile reputation views and moderator issue actions.

## Follow-on work completed after Phase 3

1. Resolution verification with after-images and reopen actions was implemented.
2. Notification fanout now covers moderation outcomes and issue lifecycle changes.
3. Public analytics rollups for constituencies and representatives were added.
