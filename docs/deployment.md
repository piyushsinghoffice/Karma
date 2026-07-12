# Deployment Notes

## Production Baseline

Karma is designed to run behind a reverse proxy or load balancer.

Expected production setup:

- HTTPS terminated at a reverse proxy
- Django served behind the proxy
- PostGIS for the primary database
- Redis for background jobs
- MinIO or S3-compatible object storage for media

## Environment

Start from [.env.production.example](/Users/piyushsingh/Documents/Github/Karma/.env.production.example).

Minimum required changes:

- set a strong `DJANGO_SECRET_KEY`
- set `DJANGO_ALLOWED_HOSTS`
- set `DJANGO_CORS_ALLOWED_ORIGINS`
- set `DJANGO_CSRF_TRUSTED_ORIGINS`
- move media storage to `DJANGO_STORAGE_BACKEND=s3`
- set real MinIO or S3 credentials

## Reverse Proxy

Django now supports proxy-aware deployment through environment flags:

- `DJANGO_USE_X_FORWARDED_HOST=true`
- `DJANGO_TRUST_X_FORWARDED_PROTO=true`
- `DJANGO_SECURE_SSL_REDIRECT=true`

If your proxy forwards `X-Forwarded-Proto: https`, Django will correctly treat requests as secure.

## Cookies And Browser Security

Recommended production settings:

- `DJANGO_SESSION_COOKIE_SECURE=true`
- `DJANGO_CSRF_COOKIE_SECURE=true`
- `DJANGO_SECURE_HSTS_SECONDS=31536000`
- `DJANGO_SECURE_HSTS_INCLUDE_SUBDOMAINS=true`
- `DJANGO_SECURE_HSTS_PRELOAD=true`
- `DJANGO_X_FRAME_OPTIONS=DENY`

## Media Strategy

Local filesystem media is acceptable for development only.

For self-hosted production:

1. use `DJANGO_STORAGE_BACKEND=s3`
2. point `MINIO_ENDPOINT` to MinIO or another S3-compatible object store
3. persist the object-storage volume separately from the application container

## Operational Notes

- run migrations before deploying new backend versions
- refresh analytics after bulk imports or seed operations
- keep throttle rates environment-specific
- do not run with `DJANGO_DEBUG=true` in production
