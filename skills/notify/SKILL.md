---
name: notify
description: Send non-blocking, runtime-aware task notifications from coding agents or automation hooks (Telegram, Feishu, Bark, ServerChan) with automatic provider/session attribution, deduplication, and JSONL auditing.
---

# notify

A zero-dependency Node.js (`.mjs`, Node 20+ / Bun compatible) notification CLI built for coding agents and long-running workflows (such as Autopilot hooks).

## Quick start

Run the bundled CLI directly with Node (no `npm install` or build step required):

```bash
node scripts/notify.mjs doctor --format json
node scripts/notify.mjs smoke --format json

node scripts/notify.mjs \
  --task-title "Refactor auth middleware" \
  --body "## Summary\n\nReplaced cookie parsing with strict token validation." \
  --task-type refactor \
  --files src/auth.ts
```

Or pass a Markdown file (read synchronously before detaching, so deleting the temp file afterward is safe):

```bash
node scripts/notify.mjs \
  --task-title "Deploy staging build" \
  --body-file /tmp/notify-body.md \
  --task-type deploy
```

## Key behaviors

- **Auto-detach**: Normal `send` calls validate inputs synchronously, spawn a detached background worker, and exit `0` immediately so agent turns never block on HTTP latency. Pass `--wait` or `NOTIFY_FOREGROUND=1` to wait synchronously.
- **Runtime attribution**: Automatically infers the calling coding agent (`claude`, `codex`, `omp`, `opencode`, `antigravity`, `gemini`), `session_id`, `model`, and repo/branch context.
- **Multi-channel delivery**: Fan-out to any enabled channels (`telegram`, `feishu`, `bark`, `serverchan`) concurrently. Filter with `NOTIFY_CHANNELS=telegram,bark`.
- **Dedup & audit**: Deduplicates explicit `<source> <event>` system alerts within 5 minutes and appends structured JSONL audit logs to `NOTIFY_REPORT_DIR`.
- **Privacy escape hatch**: Pass `--no-notify` to exit `0` without sending when handling sensitive/private context.
- **Machine contract**: `--dry-run --format json` prints the resolved notification model and rendered output without side effects.

## Configuration

Set environment variables directly or put them in `~/.config/notify/notify.env` (override path with `NOTIFY_ENV_FILES`):

| Channel / Feature | Environment variables |
| :--- | :--- |
| **Telegram** | `TG_BOT_TOKEN` (or `TELEGRAM_BOT_TOKEN`), `TG_NOTIFY_CHANNEL_ID` (or `TELEGRAM_CHAT_ID`) |
| **Feishu** | `NOTIFY_FEISHU_ENABLED=true`, `FEISHU_WEBHOOK_KEY` |
| **Bark** | `BARK_KEY` and/or `BARK_URL`, optional `BARK_GROUP`, `BARK_LEVEL` |
| **ServerChan** | `SERVERCHAN_SENDKEY`, optional `SERVERCHAN_SEND_URL` |
| **General** | `NOTIFY_CHANNELS`, `NOTIFY_REPORT_DIR`, `NOTIFY_DEDUP_DIR`, `NOTIFY_REQUIRE_SECTIONS`, `NOTIFY_TIMEZONE` |

## Autopilot / Hook integration

Wire `scripts/notify.mjs` into any lifecycle or checkpoint hook:

```bash
node /path/to/skills/notify/scripts/notify.mjs autopilot checkpoint \
  --epic-id "$EPIC_ID" \
  --severity warning \
  --task-title "Human approval needed" \
  --body "Plan is ready for review."
```
