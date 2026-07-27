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

Copy [.env.production.example](../.env.production.example) to `.env.production` and fill in real values.

Minimum required changes:

- set a strong `DJANGO_SECRET_KEY`
- set `DJANGO_ALLOWED_HOSTS`
- set `DJANGO_CORS_ALLOWED_ORIGINS`
- set `DJANGO_CSRF_TRUSTED_ORIGINS`
- move media storage to `DJANGO_STORAGE_BACKEND=s3`
- set real MinIO or S3 credentials (`MINIO_ROOT_USER`/`MINIO_ROOT_PASSWORD` and matching `MINIO_ACCESS_KEY`/`MINIO_SECRET_KEY`)
- set `MINIO_PUBLIC_URL` to the public host+path the reverse proxy exposes MinIO on (e.g. `karma.example.com/media`) — this must NOT be `MINIO_ENDPOINT`, which only resolves inside the compose network

`docker-compose.production.yml` substitutes `${MINIO_ROOT_USER}`-style variables at parse time, which `env_file:` alone does not provide. Launch it with:

```
docker compose -f docker-compose.production.yml --env-file .env.production up -d
```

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
4. set `MINIO_PUBLIC_URL` and keep the nginx `/media/` location (see `infrastructure/proxy/nginx.conf`) in sync with `MINIO_BUCKET_NAME` — MinIO has no published port in production, so this proxy path is the only way image URLs resolve publicly
5. uploaded issue/resolution images have their EXIF metadata (including any embedded GPS tags) stripped by an async Dramatiq job after upload; set `KARMA_TASKS_INLINE=false` in production so this runs on the `dramatiq` worker instead of the request thread

## Operational Notes

- run migrations before deploying new backend versions
- refresh analytics after bulk imports or seed operations
- keep throttle rates environment-specific
- do not run with `DJANGO_DEBUG=true` in production
