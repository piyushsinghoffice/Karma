# Phase 4 Delivery Plan

## Completed in this iteration

1. Added constituency, ward, district, state, and representative models with public directory APIs.
2. Added issue-to-geography assignment at creation time using geospatial boundary lookup.
3. Implemented refreshable analytics tables and public analytics endpoints for overview, constituencies, and representatives.
4. Added example civic seed data and analytics refresh management commands.
5. Implemented persisted notifications with API delivery and fanout from issue activity.
6. Added resolution evidence models, rule-based resolution verification, resolve/reopen APIs, and tests.
7. Added mobile UI for notifications, moderation actions, resolution submission, and camera/gallery after-image capture.
8. Added public mobile insights for analytics overview, constituencies, and representatives.
9. Added MapLibre-native mobile map rendering for dev builds, with an Expo Go fallback.

## Remaining external dependency work

1. Native OAuth flows for Google, Apple, and Facebook in Expo still require provider credentials and callback wiring for full end-to-end validation.
2. Async media processing is still rule-based and inline unless a separate worker deployment is enabled.
