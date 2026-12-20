#!/usr/bin/env bash
# Respaldo diario comprimido de MariaDB con retencion de 30 dias.
# Uso manual: bash /opt/vallecaro/scripts/backup-db.sh
# Cron diario (03:30 UTC):
#   30 3 * * * /bin/bash /opt/vallecaro/scripts/backup-db.sh >> /var/log/vallecaro-backup.log 2>&1
set -euo pipefail

APP_DIR="${APP_DIR:-/opt/vallecaro}"
ENV_FILE="${APP_DIR}/.env.prod"
BACKUP_DIR="${BACKUP_DIR:-${APP_DIR}/backups}"
RETENTION_DAYS="${RETENTION_DAYS:-30}"

if [[ ! -f "${ENV_FILE}" ]]; then
  echo "Error: no existe ${ENV_FILE}" >&2
  exit 1
fi

read_env() {
  local key="$1"
  local fallback="${2:-}"
  local raw
  raw="$(grep -E "^${key}=" "${ENV_FILE}" | tail -n 1 | cut -d'=' -f2- || true)"
  raw="${raw%\"}"
  raw="${raw#\"}"
  raw="${raw%\'}"
  raw="${raw#\'}"
  raw="${raw%$'\r'}"
  if [[ -n "${raw}" ]]; then
    printf '%s' "${raw}"
  else
    printf '%s' "${fallback}"
  fi
}

DB_USER="$(read_env DB_USER real_estate)"
DB_PASSWORD="$(read_env DB_PASSWORD real_estate)"
DB_NAME="$(read_env DB_NAME real_estate)"
BACKUP_GCS_BUCKET="$(read_env BACKUP_GCS_BUCKET "")"

mkdir -p "${BACKUP_DIR}"
chmod 700 "${BACKUP_DIR}"

STAMP="$(date -u +%Y%m%d-%H%M%S)"
OUT_FILE="${BACKUP_DIR}/vallecaro-${STAMP}.sql.gz"

cd "${APP_DIR}"
docker compose -f docker-compose.prod.yml --env-file "${ENV_FILE}" exec -T mariadb \
  mariadb-dump \
    -u"${DB_USER}" \
    -p"${DB_PASSWORD}" \
    --single-transaction \
    --quick \
    --routines \
    "${DB_NAME}" \
  | gzip -9 > "${OUT_FILE}"

chmod 600 "${OUT_FILE}"

# Opcional: subir a un bucket PRIVADO de GCS (nunca al bucket publico de media R2).
if [[ -n "${BACKUP_GCS_BUCKET}" ]] && command -v gcloud >/dev/null 2>&1; then
  gcloud storage cp "${OUT_FILE}" "gs://${BACKUP_GCS_BUCKET}/db/$(basename "${OUT_FILE}")"
fi

# Limpiar respaldos locales antiguos.
find "${BACKUP_DIR}" -type f -name 'vallecaro-*.sql.gz' -mtime "+${RETENTION_DAYS}" -delete

echo "Backup OK: ${OUT_FILE} ($(du -h "${OUT_FILE}" | cut -f1))"
