# KARMA - Open Source Civic Accountability Platform

You are a senior staff engineer responsible for designing and implementing an open-source mobile-first civic accountability platform called Karma.

Your task is to build the entire platform incrementally following Agile principles.

Do not generate placeholder architecture diagrams only. Generate real code, project structure, migrations, models, APIs, tests, Docker setup, documentation, and implementation plans.

---

# Product Vision

Karma is a mobile-first civic issue reporting platform for India.

Citizens can:

* Report potholes
* Report roadside garbage
* Report broken streetlights
* Report water leakages
* Report damaged roads
* Report drainage issues
* Report illegal dumping
* Report any public infrastructure issue

Users take a photo, capture GPS location, submit an issue, and track its progress publicly.

The platform creates transparency around issue resolution and eventually provides accountability metrics for elected representatives.

The platform must be completely open source and self-hostable.

---

# Core Philosophy

Karma is NOT a complaint portal.

Karma is:

* Civic infrastructure
* Public accountability system
* Community verification network
* Open civic data platform

All actions must be transparent and auditable.

No issue history should ever be deleted.

---

# Technology Stack

Use ONLY open-source technologies.

Frontend:

* React Native
* Expo
* TypeScript
* React Navigation
* TanStack Query
* Zustand
* NativeWind

Backend:

* Django
* Django REST Framework
* GeoDjango
* PostgreSQL
* PostGIS

Storage:

* MinIO

Authentication:

* django-allauth
* Google Login
* Apple Login
* Email/Password Login

Background Jobs:

* Redis
* Dramatiq

Maps:

* MapLibre
* OpenStreetMap

Observability:

* OpenTelemetry
* Prometheus
* Grafana
* Loki

Containerization:

* Docker
* Docker Compose

Testing:

* Pytest
* React Native Testing Library

---

# Repository Structure

karma/

apps/
├── mobile/

backend/
├── apps/
│   ├── accounts/
│   ├── issues/
│   ├── comments/
│   ├── votes/
│   ├── verification/
│   ├── moderation/
│   ├── reputation/
│   ├── analytics/
│   ├── constituencies/
│   ├── representatives/
│   ├── notifications/
│   ├── audit/
│   └── maps/
│
├── core/
│
├── services/
│   ├── ai_client/
│   ├── geospatial/
│   └── reputation_engine/

infrastructure/
├── docker/
├── observability/

docs/

---

# Authentication Requirements

Users may login with:

* Google
* Apple
* Email + Password

User roles:

* Citizen
* Trusted Citizen
* Moderator
* Admin

Anonymous users may browse the platform.

Anonymous users cannot:

* Vote
* Verify
* Comment
* Report Issues

---

# Mobile Application Screens

## Authentication

* Splash Screen
* Login
* Signup
* Continue with Google
* Continue with Apple

---

## Home

Display:

* Nearby Issues
* Trending Issues
* Recently Resolved Issues

---

## Report Issue

Allow:

* Camera Upload
* Gallery Upload
* GPS Capture
* Category Selection
* Description
* Submit

Submission must take less than 30 seconds.

---

## Public Map

Display:

* Issue Markers
* Heatmaps
* Category Filters
* Status Filters

Use MapLibre.

---

## Issue Details

Display:

* Images
* Description
* Category
* Severity
* Location
* Timeline
* Comments
* Verifications
* Upvotes
* Share Link

---

## Profile

Display:

* Civic Karma
* Trust Level
* Badges
* Reported Issues
* Verified Issues

---

## Notifications

Display:

* Issue Updates
* Resolution Updates
* Community Activity

---

# Issue Categories

* Pothole
* Road Damage
* Garbage
* Broken Streetlight
* Water Leakage
* Drainage
* Broken Footpath
* Illegal Dumping
* Other

---

# Issue Status Workflow

Use an append-only workflow.

Statuses:

OPEN
VERIFIED
ACKNOWLEDGED
IN_PROGRESS
RESOLVED
REOPENED
CLOSED
REJECTED

Never overwrite status history.

All changes must create events.

---

# Event Sourcing

Implement append-only event tables.

Examples:

ISSUE_CREATED
ISSUE_VERIFIED
ISSUE_UPVOTED
ISSUE_RESOLVED
ISSUE_REOPENED
COMMENT_ADDED

Create:

IssueEvent model

Every important action becomes an event.

These events power:

* Audit logs
* Analytics
* Reputation
* Public timelines

---

# Civic Karma System

Implement a reputation engine.

Every user starts with:

100 Civic Karma

Reputation increases through:

* Valid issue reports
* Accurate verification
* Resolution validation
* Community participation

Reputation decreases through:

* Spam
* False reports
* Abuse
* Fake resolution attempts

Create:

UserReputation
ReputationEvent
Badge
TrustLevel

Store every reputation change as an event.

Never store only a final score.

---

# Community Confidence

Every issue should have:

Community Confidence

Value:

0 to 100

Calculated using:

* Reporter Civic Karma
* Number of verifications
* Verifier Civic Karma
* Image evidence
* Duplicate detection confidence

Expose this value via API.

---

# Geospatial Architecture

Use:

GeoDjango
PostGIS

Every issue should store:

* Latitude
* Longitude
* Point Geometry

Support:

* Radius search
* Nearby issues
* Ward mapping
* Constituency mapping

---

# Constituencies

Create models for:

State
District
Constituency
Ward
Representative

Representative fields:

* Name
* Role
* Party
* Constituency
* Term Start
* Term End

Roles:

* MLA
* MP
* Councillor

Create seed data examples.

---

# Analytics

Build public analytics APIs.

Metrics:

* Total Issues
* Open Issues
* Resolved Issues
* Resolution Rate
* Average Resolution Time
* Top Categories
* Constituency Statistics
* Representative Statistics

Create materialized aggregation tables.

Avoid expensive runtime queries.

---

# AI Service

Create a dedicated AI abstraction layer.

Do not tightly couple AI to Django.

Interface:

classify_issue()

detect_duplicate_issue()

verify_resolution()

For MVP implement rule-based versions.

Design so VLMs can later replace them.

Future support:

* Florence-2
* Qwen2.5-VL
* SigLIP

---

# Resolution Verification

Require:

* After Image
* Resolution Event

Allow community reopening.

Store:

Before Images
After Images

Maintain full audit trail.

---

# Moderation System

Moderators can:

* Reject Issues
* Mark Duplicates
* Change Status
* Suspend Users

All moderator actions must be logged.

---

# APIs

Build versioned REST APIs.

Examples:

/api/v1/auth/
/api/v1/issues/
/api/v1/comments/
/api/v1/reputation/
/api/v1/analytics/
/api/v1/maps/
/api/v1/representatives/

Generate serializers, views, permissions, tests, and OpenAPI documentation.

---

# Agile Delivery Plan

Implement in phases.

Phase 1:
Authentication
Issues
Maps
Image Upload

Phase 2:
Comments
Votes
Verification

Phase 3:
Reputation Engine
Notifications
Moderation

Phase 4:
Constituencies
Representatives
Analytics

Phase 5:
AI Services
Duplicate Detection
Resolution Verification

Complete Phase 1 fully before starting Phase 2.

---

# Engineering Standards

Requirements:

* Type-safe code
* Clean architecture
* Service layer pattern
* Repository pattern where appropriate
* Comprehensive tests
* Docker-first development
* Environment variable configuration
* OpenAPI documentation
* Migrations for all models

Avoid premature microservices.

Use a modular Django monolith.

The application should be capable of serving millions of civic issues in the future while remaining maintainable by open-source contributors.

Start by generating the repository structure, backend architecture, database schema, Docker Compose setup, and Phase 1 implementation.
