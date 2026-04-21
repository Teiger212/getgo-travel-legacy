# Daily UI health check

Headless Claude Code job that navigates key GetGo pages each morning, captures console errors / broken images / content bugs, and writes `reports/ui-daily-YYYY-MM-DD.md`.

## Files
- `run.sh` — the actual headless invocation (`claude -p` with whitelisted tools).
- `com.eyal.getgo-daily-ui.plist` — launchd schedule (8am daily).

## First runs (manual, before scheduling)
```bash
# Run once manually against staging
bash scripts/daily-ui/run.sh

# Or hit prod instead
GETGO_DAILY_TARGET=https://getgotravel.com bash scripts/daily-ui/run.sh
```

Review `reports/ui-daily-*.md` for 2–3 days before automating. Tune the prompt in `run.sh` based on signal/noise.

## Automate
```bash
cp scripts/daily-ui/com.eyal.getgo-daily-ui.plist ~/Library/LaunchAgents/
launchctl load ~/Library/LaunchAgents/com.eyal.getgo-daily-ui.plist
# Trigger once to test
launchctl start com.eyal.getgo-daily-ui
```

## Unload
```bash
launchctl unload ~/Library/LaunchAgents/com.eyal.getgo-daily-ui.plist
```

## Guardrails
- `--max-turns 30` — bounded cost per run.
- `--allowed-tools` — read-only on source, write only to `reports/`, browser tools whitelisted. No `Edit`, no `git`, no `Bash(rm)` etc.
- `reports/` is gitignored — findings never accidentally get committed.
- No `browser_snapshot` (14k tokens per call). Use targeted `browser_evaluate`.

## Tune
If it's too chatty or misses things, edit the `PROMPT` block in `run.sh`. Common tweaks:
- Add/remove routes
- Tighten severity definitions
- Drop the vi pass to halve the token cost once you trust the en pass
