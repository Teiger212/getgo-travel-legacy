# Twenty CRM — VPS Setup

## Prerequisites

- VPS with 2GB+ free RAM, Docker + Docker Compose installed
- Domain pointed to VPS (e.g., `crm.yourdomain.com`)
- Traefik already running as reverse proxy (or adapt the labels below)

## Option A: One-liner (interactive)

```bash
bash <(curl -sL https://raw.githubusercontent.com/twentyhq/twenty/main/packages/twenty-docker/scripts/install.sh)
```

This walks you through setup interactively. If you prefer manual control, use Option B.

## Option B: Manual setup

### 1. Create directory

```bash
mkdir -p /opt/twenty && cd /opt/twenty
```

### 2. Download compose file + env template

```bash
curl -o docker-compose.yml https://raw.githubusercontent.com/twentyhq/twenty/refs/heads/main/packages/twenty-docker/docker-compose.yml
curl -o .env https://raw.githubusercontent.com/twentyhq/twenty/refs/heads/main/packages/twenty-docker/.env.example
```

### 3. Generate secrets and configure .env

```bash
# Generate secrets
APP_SECRET=$(openssl rand -base64 32)
PG_PASSWORD=$(openssl rand -base64 24 | tr -d '/+=' | head -c 24)

cat > .env << EOF
# Twenty CRM Configuration
TAG=latest

# Server
SERVER_URL=https://crm.yourdomain.com
APP_SECRET=${APP_SECRET}

# Database
PG_DATABASE_USER=postgres
PG_DATABASE_PASSWORD=${PG_PASSWORD}
PG_DATABASE_HOST=db
PG_DATABASE_PORT=5432
PG_DATABASE_NAME=twenty

# Redis
REDIS_URL=redis://redis:6379

# Storage
STORAGE_TYPE=local

# Email (optional — Twenty can send via SMTP)
# EMAIL_FROM_ADDRESS=crm@yourdomain.com
# EMAIL_SYSTEM_ADDRESS=crm@yourdomain.com
# EMAIL_DRIVER=smtp
# EMAIL_SMTP_HOST=smtp.gmail.com
# EMAIL_SMTP_PORT=465
# EMAIL_SMTP_USER=
# EMAIL_SMTP_PASSWORD=
EOF
```

**IMPORTANT:** Edit `SERVER_URL` to match your actual domain before starting.

### 4. Add Traefik labels (if using Traefik)

Add these labels to the `server` service in `docker-compose.yml`:

```yaml
services:
  server:
    labels:
      - "traefik.enable=true"
      - "traefik.http.routers.twenty.rule=Host(`crm.yourdomain.com`)"
      - "traefik.http.routers.twenty.tls.certresolver=letsencrypt"
      - "traefik.http.services.twenty.loadbalancer.server.port=3000"
    networks:
      - default
      - traefik  # your Traefik network name
```

If not using Traefik, expose port 3000 directly:
```yaml
services:
  server:
    ports:
      - "3000:3000"
```

### 5. Start

```bash
docker compose up -d
```

Wait ~60 seconds for migrations to complete, then visit your SERVER_URL.

### 6. Create admin account

Open `https://crm.yourdomain.com` in your browser. You'll see a signup form. Create your admin account.

### 7. Get API token for website integration

1. Log into Twenty CRM
2. Go to Settings → Developers → API Keys
3. Create a new API key (name it "website-integration")
4. Copy the token

### 8. Set env vars on your website

Add to your website's `.env.local`:

```
TWENTY_CRM_URL=https://crm.yourdomain.com
TWENTY_CRM_API_TOKEN=<the-token-from-step-7>
STAFF_AUTH_PASSWORD=<pick-a-password-for-walk-in-form>
```

## Verify it works

```bash
# Health check
curl -s https://crm.yourdomain.com/api | head -20

# Test API token
curl -s -H "Authorization: Bearer YOUR_TOKEN" \
  https://crm.yourdomain.com/api/objects/people | head -50
```

## Backups

Add to crontab (`crontab -e`):

```cron
# Daily Twenty CRM database backup at 3am
0 3 * * * docker exec twenty-db-1 pg_dump -U postgres twenty | gzip > /opt/backups/twenty/twenty-$(date +\%Y\%m\%d).sql.gz

# Keep 30 days of backups
0 4 * * * find /opt/backups/twenty -name "*.sql.gz" -mtime +30 -delete
```

Create backup directory: `mkdir -p /opt/backups/twenty`

## Troubleshooting

| Issue | Fix |
|-------|-----|
| Migrations stuck | `docker compose down && docker compose up -d` (restart) |
| Out of memory | Twenty needs ~1.5GB. Check `docker stats` |
| Can't reach UI | Check SERVER_URL matches your domain, Traefik labels correct |
| API 401 | Token expired or wrong — regenerate in Settings → Developers |

## Next: Configure CRM for GetGo Travel

After Twenty is running, configure:

1. **Custom objects:** Lead, Booking, Booking Checklist (per `docs/ops/lead-stages.md` and `docs/ops/booking-stages.md`)
2. **Custom fields:** Attribution fields on Person/Lead (first_touch_source, first_touch_channel, utm_source, utm_medium, utm_campaign)
3. **Roles:** Admin (full access), Agent (restricted — attribution fields See-only)
4. **Pipeline stages:** Match lead-stages.md and booking-stages.md
5. **Workflows:** Lead created → notification, stale lead reminder (48hrs)

See the full ops platform plan for details.

## Sources

- [Twenty Docker Compose docs](https://docs.twenty.com/developers/self-host/capabilities/docker-compose)
- [Twenty self-hosting overview](https://docs.twenty.com/developers/self-hosting)
