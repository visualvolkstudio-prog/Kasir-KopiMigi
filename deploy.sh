#!/bin/bash
set -e

VPS_USER="gilfram"
VPS_HOST="80.43.0.89"
VPS_SSH_KEY="$HOME/.ssh/kopimigi_new"
VPS_WEB_DIR="/var/www/kasirmigi"
VPS_API_DIR="~/kasirmigi"

echo "🚀 Memulai deploy ke VPS..."

# 1. Pull perubahan terbaru
echo "📥 Pull dari GitHub..."
git pull

# 2. Build frontend
echo "🔨 Build frontend..."
npm run build

# 3. Upload dist ke VPS
echo "📤 Upload frontend ke VPS..."
rsync -avz --delete -e "ssh -i $VPS_SSH_KEY" dist/ $VPS_USER@$VPS_HOST:$VPS_WEB_DIR/

# 4. Upload file API ke VPS
echo "📤 Upload API ke VPS..."
rsync -avz --relative -e "ssh -i $VPS_SSH_KEY" api/supabase.js server.js $VPS_USER@$VPS_HOST:$VPS_API_DIR/

# 5. Restart API server
echo "🔄 Restart API server..."
ssh -i "$VPS_SSH_KEY" $VPS_USER@$VPS_HOST "pm2 delete kasirmigi-api 2>/dev/null || true; set -a && source /home/gilfram/kasirmigi/.env && set +a && PORT=3002 pm2 start /home/gilfram/kasirmigi/server.js --name kasirmigi-api && pm2 save"

echo ""
echo "✅ Deploy selesai! Cek https://kopimigi.my.id"
