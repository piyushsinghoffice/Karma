# VPS Deployment

## Option A: Caddy + Docker Compose

Use Caddy when you want automatic HTTPS with minimal operational work.

Relevant file:

- [infrastructure/proxy/Caddyfile](/Users/piyushsingh/Documents/Github/Karma/infrastructure/proxy/Caddyfile)

Expected environment:

- `KARMA_DOMAIN=karma.example.com`

Recommended flow:

1. point your domain DNS to the VPS
2. start the application stack with the production compose file
3. run Caddy on the same host or in front of the compose stack
4. forward `/api/*` and `/admin/*` to the Django backend

## Option B: Nginx + External TLS

Use Nginx if TLS is terminated elsewhere or if you want manual certificate control.

Relevant file:

- [infrastructure/proxy/nginx.conf](/Users/piyushsingh/Documents/Github/Karma/infrastructure/proxy/nginx.conf)

## Operational Recommendation

For a single VPS:

1. use Caddy for automatic HTTPS
2. run Karma with [docker-compose.production.yml](/Users/piyushsingh/Documents/Github/Karma/docker-compose.production.yml)
3. keep database and MinIO volumes on persistent disks
4. schedule [infrastructure/scripts/backup.sh](/Users/piyushsingh/Documents/Github/Karma/infrastructure/scripts/backup.sh)
