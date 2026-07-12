# Operations

## Production Compose

Use [docker-compose.production.yml](/Users/piyushsingh/Documents/Github/Karma/docker-compose.production.yml) for a simple self-hosted production layout.

It includes:

- `nginx` reverse proxy
- `backend` served with Gunicorn
- `dramatiq` worker
- `db` PostGIS
- `redis`
- `minio`

Start it with:

```bash
cp .env.production.example .env.production
docker compose -f docker-compose.production.yml --env-file .env.production up --build -d
```

## Reverse Proxy

Nginx config lives at [infrastructure/proxy/nginx.conf](/Users/piyushsingh/Documents/Github/Karma/infrastructure/proxy/nginx.conf).

Current behavior:

- forwards `/api/` and `/admin/` to Django
- forwards `X-Forwarded-*` headers
- sets `client_max_body_size 20m`

For real HTTPS:

1. terminate TLS at your ingress or load balancer, or extend the Nginx config with TLS certs
2. keep `DJANGO_TRUST_X_FORWARDED_PROTO=true`
3. keep `DJANGO_SECURE_SSL_REDIRECT=true`

## Health Checks

Health endpoint:

- [backend/core/views.py](/Users/piyushsingh/Documents/Github/Karma/backend/core/views.py)
- URL: `/api/health/`

The endpoint reports:

- database connectivity
- Redis connectivity

Production compose healthchecks use:

- `pg_isready` for Postgres
- `redis-cli ping` for Redis
- MinIO live health endpoint
- Django `/api/health/`
- Nginx local HTTP check

## Backups

Scripts:

- [infrastructure/scripts/backup.sh](/Users/piyushsingh/Documents/Github/Karma/infrastructure/scripts/backup.sh)
- [infrastructure/scripts/restore.sh](/Users/piyushsingh/Documents/Github/Karma/infrastructure/scripts/restore.sh)

Backup command:

```bash
bash infrastructure/scripts/backup.sh
```

Restore command:

```bash
bash infrastructure/scripts/restore.sh backups/<timestamp>
```

Default assumptions:

- Postgres container name: `karma-db-1`
- MinIO container name: `karma-minio-1`

Override if needed:

```bash
DB_CONTAINER=my-db MINIO_CONTAINER=my-minio bash infrastructure/scripts/backup.sh
```

## Operational Checklist

- rotate `DJANGO_SECRET_KEY` and provider credentials securely
- keep database and MinIO volumes on persistent storage
- schedule regular backups
- test restore procedures before launch
- keep `DJANGO_DEBUG=false` in production
- set explicit `DJANGO_ALLOWED_HOSTS`, `DJANGO_CORS_ALLOWED_ORIGINS`, and `DJANGO_CSRF_TRUSTED_ORIGINS`
