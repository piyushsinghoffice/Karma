#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
BACKUP_DIR="${ROOT_DIR}/backups/$(date +%Y%m%d-%H%M%S)"
DB_CONTAINER="${DB_CONTAINER:-karma-db-1}"
MINIO_CONTAINER="${MINIO_CONTAINER:-karma-minio-1}"
POSTGRES_DB="${POSTGRES_DB:-karma}"
POSTGRES_USER="${POSTGRES_USER:-karma}"

mkdir -p "${BACKUP_DIR}"

echo "Creating PostgreSQL backup in ${BACKUP_DIR}"
docker exec "${DB_CONTAINER}" pg_dump -U "${POSTGRES_USER}" -d "${POSTGRES_DB}" > "${BACKUP_DIR}/postgres.sql"

echo "Creating MinIO data archive in ${BACKUP_DIR}"
docker exec "${MINIO_CONTAINER}" tar -C /data -cf - . > "${BACKUP_DIR}/minio-data.tar"

echo "Backup complete: ${BACKUP_DIR}"
