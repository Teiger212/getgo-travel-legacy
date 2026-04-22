# VPS Stack — Ops Runbook

Self-hosted operations platform on Hostinger KVM VPS (`187.127.146.51`, `srv1557529`).

## SSH

```bash
ssh root@187.127.146.51
```

## Services

| Service | URL | Path | Purpose |
|---------|-----|------|---------|
| Twenty CRM | https://crm.getgotravel.com.vn | `/opt/twenty` | Pipeline, contacts, booking management |
| Chatwoot | https://chat.getgotravel.com.vn | `/opt/chatwoot` | Unified inbox (email, FB, WhatsApp) |
| n8n | https://n8n.getgotravel.com.vn | `/opt/n8n` | Automation glue between systems |
| Uptime Kuma | https://status.getgotravel.com.vn | `/opt/uptime-kuma` | Service monitoring dashboard (once DNS added) |
| Traefik | — | `/docker/traefik` | Reverse proxy + Let's Encrypt SSL |

## Architecture

```
Internet
   ↓ :80/:443
Traefik (host network, Let's Encrypt)
   ↓ (by Host header)
   ├─→ Twenty (crm.getgotravel.com.vn)
   ├─→ Chatwoot (chat.getgotravel.com.vn)
   ├─→ n8n (n8n.getgotravel.com.vn)
   └─→ Uptime Kuma (status.getgotravel.com.vn)
```

All apps on their own Docker bridge networks. Traefik reaches them via Docker provider label discovery.

## DNS records (Cloudflare, getgotravel.com.vn)

All A records point to `187.127.146.51`:
- `crm` — Twenty CRM
- `chat` — Chatwoot
- `n8n` — n8n
- `status` — Uptime Kuma

## Env files

Every service has its own `.env` in its compose directory:

| File | Contains |
|------|----------|
| `/opt/twenty/.env` | APP_SECRET, PG_DATABASE_URL, SMTP config (Resend key: CRM-scoped) |
| `/opt/chatwoot/.env` | SECRET_KEY_BASE, POSTGRES_PASSWORD, REDIS_PASSWORD, SMTP config (Resend key: Chatwoot-scoped) |
| `/opt/n8n/.env` | N8N_ENCRYPTION_KEY, POSTGRES_PASSWORD |

**Secrets live here only** — not in git, not in config management. Back up the VPS or document secrets externally if this box ever dies.

## Daily operations

### Start/stop/restart a service

```bash
cd /opt/<service>
docker compose up -d        # start or reconcile config
docker compose restart      # restart all
docker compose restart rails  # restart specific service
docker compose down         # stop all
docker compose logs --tail 50 -f <service>  # follow logs
```

### Update a service image

```bash
cd /opt/<service>
docker compose pull
docker compose up -d
# old containers are replaced; volumes persist
```

### Check status across all stacks

```bash
docker ps --format "table {{.Names}}\t{{.Status}}"
```

## Backups

All Postgres dumps go to `/opt/backups/<service>/`, gzipped, 30-day retention.

| Service | Cron | Script |
|---------|------|--------|
| Twenty | `0 3 * * *` | `/opt/scripts/backup-twenty.sh` |
| Chatwoot | `10 3 * * *` | `/opt/scripts/backup-chatwoot.sh` |
| n8n | `20 3 * * *` | `/opt/scripts/backup-n8n.sh` |

### Manual backup

```bash
/opt/scripts/backup-twenty.sh
ls -lh /opt/backups/twenty/
```

### Restore drill (verify backups work)

```bash
# Spin up throwaway postgres
docker run -d --rm --name pg-restore-test -e POSTGRES_PASSWORD=test -p 127.0.0.1:5433:5432 postgres:16

# Wait, create target DB
sleep 8
docker exec pg-restore-test psql -U postgres -c "CREATE DATABASE restored;"

# Restore latest backup
LATEST=$(ls -t /opt/backups/twenty/*.sql.gz | head -1)
gunzip -c "$LATEST" | docker exec -i pg-restore-test psql -U postgres -d restored

# Verify
docker exec pg-restore-test psql -U postgres -d restored -tAc \
  "SELECT schema_name FROM information_schema.schemata;"

# Cleanup
docker stop pg-restore-test
```

### Actual restore (disaster recovery)

```bash
# Example: restore Twenty
cd /opt/twenty
docker compose stop server worker
docker exec -i twenty-db-1 psql -U postgres -c "DROP DATABASE default;"
docker exec -i twenty-db-1 psql -U postgres -c "CREATE DATABASE default;"
gunzip -c /opt/backups/twenty/twenty-YYYYMMDD-HHMMSS.sql.gz | \
  docker exec -i twenty-db-1 psql -U postgres -d default
docker compose start server worker
```

## Monitoring & alerting

### Health check (every 15 min via cron)

`/opt/scripts/health-check.sh` checks:
- All critical containers running + healthy
- All service URLs return 2xx/3xx
- Disk usage under 85%

Alerts sent via Resend to `eyalteiger@gmail.com` when anything fails.

Logs: `/var/log/health-check.log`

### Uptime Kuma

Full monitoring dashboard at https://status.getgotravel.com.vn (once DNS propagated).
Configure monitors + notification channels (Discord, Telegram, etc.) in the UI.

## SSL certificates

Managed by Traefik via Let's Encrypt (HTTP-01 challenge). Auto-renewal runs daily; certs renewed at 30 days before expiry.

Cert storage: `traefik_traefik-letsencrypt` Docker volume (mounted at `/letsencrypt/acme.json` inside container).

```bash
# Inspect current certs
docker exec traefik-traefik-1 cat /letsencrypt/acme.json | \
  jq '.letsencrypt.Certificates[].domain.main'
```

**TODO:** Update `ACME_EMAIL` in `/docker/traefik/.env` from placeholder to a monitored inbox to receive Let's Encrypt expiry warnings.

## Log rotation

Docker daemon configured for 10MB × 3 files per container at `/etc/docker/daemon.json`. Applies to containers started after the config change. To apply to older containers, recreate them (`docker compose up -d --force-recreate`).

## Incident playbooks

### Service won't start

```bash
cd /opt/<service>
docker compose logs --tail 100 <service>
# Common: OOM, env var typo, DB connection refused, port conflict
```

### Can't reach service via HTTPS

1. Check DNS: `dig +short <subdomain>.getgotravel.com.vn` (must return `187.127.146.51`)
2. Check container: `docker ps | grep <service>`
3. Check Traefik: `docker logs traefik-traefik-1 --tail 30 | grep -iE "<service>|acme|error"`
4. Check Let's Encrypt cert: see SSL section above

### VPS disk full

```bash
df -h /                                    # overall
docker system df                            # docker usage
docker system prune -a --volumes            # aggressive cleanup (careful — removes unused volumes)
du -sh /opt/backups/*                       # backup size
journalctl --vacuum-time=7d                 # trim systemd logs
```

### Database corruption / bad migration

Restore from backup (see above).

### Need to roll back a service update

```bash
cd /opt/<service>
# Pull previous tag explicitly instead of :latest
# Edit docker-compose.yml: image: twentycrm/twenty:v0.XX.X
docker compose up -d
```

## Secrets rotation

Resend API keys:
1. Create new key in Resend dashboard (scope to single service)
2. Update `.env` in `/opt/<service>/`
3. `docker compose up -d` to reload
4. Revoke old key in Resend dashboard

Database passwords: require coordinated restart — easier to just rely on VPS-level access control.

## Adding a new service

1. Add DNS A record in Namecheap: `<subdomain>` → `187.127.146.51`
2. Create `/opt/<service>/docker-compose.yml` with Traefik labels:
   ```yaml
   labels:
     - "traefik.enable=true"
     - "traefik.http.routers.<name>.rule=Host(`<subdomain>.getgotravel.com.vn`)"
     - "traefik.http.routers.<name>.entrypoints=websecure"
     - "traefik.http.routers.<name>.tls.certresolver=letsencrypt"
     - "traefik.http.services.<name>.loadbalancer.server.port=<port>"
   ```
3. **Do NOT** expose ports to host (`ports:` block) — Traefik handles access
4. `docker compose up -d`
5. Add Postgres backup script to `/opt/scripts/` if service has its own DB
6. Add to `health-check.sh` container + URL checks
7. Add to Uptime Kuma monitors
8. Document here

## Known gaps / deferred hardening

- **Port 3000 exposed publicly** on Twenty (bypasses SSL) — close when team is onboarded
- **Public signup enabled** on Twenty — set `IS_SIGN_UP_DISABLED=true` after team invites
- **Root SSH password auth** — switch to key-only when team access policies defined
- **No firewall (UFW/iptables)** — relying on Hostinger's default network
- **ACME_EMAIL is placeholder** — update to monitored inbox
- **Chatwoot inboxes not connected** — pending FB/WhatsApp/Gmail credentials from partners

See `.claude/plans/twinkling-cooking-raccoon.md` for the full ops platform plan and deferred phases.
