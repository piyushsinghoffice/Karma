#!/usr/bin/env bash
set -euo pipefail

if [[ $# -ne 1 ]]; then
  echo "Usage: $0 <backup-directory>"
  exit 1
fi

BACKUP_DIR="$1"
DB_CONTAINER="${DB_CONTAINER:-karma-db-1}"
MINIO_CONTAINER="${MINIO_CONTAINER:-karma-minio-1}"
POSTGRES_DB="${POSTGRES_DB:-karma}"
POSTGRES_USER="${POSTGRES_USER:-karma}"

if [[ ! -f "${BACKUP_DIR}/postgres.sql" ]]; then
  echo "Missing ${BACKUP_DIR}/postgres.sql"
  exit 1
fi

if [[ ! -f "${BACKUP_DIR}/minio-data.tar" ]]; then
  echo "Missing ${BACKUP_DIR}/minio-data.tar"
  exit 1
fi

echo "Restoring PostgreSQL backup"
cat "${BACKUP_DIR}/postgres.sql" | docker exec -i "${DB_CONTAINER}" psql -U "${POSTGRES_USER}" -d "${POSTGRES_DB}"

echo "Restoring MinIO data archive"
cat "${BACKUP_DIR}/minio-data.tar" | docker exec -i "${MINIO_CONTAINER}" sh -c "rm -rf /data/* && tar -C /data -xf -"

echo "Restore complete from ${BACKUP_DIR}"
