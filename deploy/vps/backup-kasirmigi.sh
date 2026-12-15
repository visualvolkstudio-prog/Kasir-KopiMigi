#!/bin/bash
set -e

BACKUP_DIR="/home/gilfram/backups"
mkdir -p "$BACKUP_DIR"

FILE="$BACKUP_DIR/kasirmigi-$(date +%Y%m%d-%H%M%S).sql.gz"
sudo -u postgres pg_dump kasirmigi | gzip > "$FILE"
chown gilfram:gilfram "$FILE"
chmod 600 "$FILE"

# Hapus backup lokal yang lebih dari 30 hari
find "$BACKUP_DIR" -name 'kasirmigi-*.sql.gz' -mtime +30 -delete

# Jika remote rclone "gdrive" sudah terpasang, otomatis upload ke Google Drive
if command -v rclone >/dev/null 2>&1 && rclone listremotes | grep -q '^gdrive:$'; then
  rclone copy "$FILE" gdrive:KasirKopiMigi-Backup/
fi
