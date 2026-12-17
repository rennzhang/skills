import fs from "node:fs";
import { selectedChannels } from "./channels/index.mjs";
import { reportDir } from "./config.mjs";
import { buildNotificationModel, renderNotification } from "./model.mjs";
import { inferRuntimeContext } from "./runtime/provider.mjs";

export const USAGE_HINT = `  notify --task-title "<what happened>" \\
         --body-file "<markdown body file>" \\
         --files "<changed files>"
`;

export const QUICK_HELP_TAIL = "\nMore: `notify -h` · `notify --examples` · `notify doctor -h` · `notify doctor --format json`\n";

const FULL_HELP = `notify - send task notifications with runtime-aware agent attribution

Usage:
  notify [source] [event] --task-title <title> (--body <markdown> | --body-file <path>) [options]
  notify doctor [--format json]
  notify smoke [--format json]
  notify --examples

Required for send:
  --task-title <text>       What happened this time. Not the session name.
  --body <markdown>         Complete notification body, passed through unchanged.
                            Use --body=<markdown> when the body starts with --.
  --body-file <path>        Read the complete body from a UTF-8 file.

Common options:
  --task-type <label>       Label/task type. Repeatable.
  --severity <level>        critical|error|warning|success|info|debug. Default: info.
  --provider <name>         Explicit provider override.
  --caller <name[/model]>   Caller metadata used for provider/model inference.
  --agent-name <text>       Display agent name.
  --agent-session-id <id>   Explicit resumable session id.
  --model-name <name>       Explicit model name.
  --source <source>         Explicit source. Otherwise inferred from runtime.
  --event <event>           Explicit event. Default: task.
  --repo <name>             Repo context override.
  --branch <name>           Branch context override.
  --epic-id <id>            Parallel chain dedup key.
  --cycle <id>              Parallel chain cycle marker.
  --chat-id <id>            Telegram chat override.
  --topic-id <id>           Telegram topic/thread id.
  --document <path>         Send document with rendered caption.
  --force                   Bypass dedup.
  --wait                    Do not detach; wait for transport result.
  --dry-run                 Build and print the notification model without sending.
  --format text|json        Output format. JSON disables detach.
  --no-notify               Exit 0 without validation or send.
  -h, --help                Show this help.
  --examples                Show real examples.

Environment:
  NOTIFY_ENV_FILES          Path(s) to .env files (default: ~/.config/notify/notify.env).
  NOTIFY_CHANNELS           Comma-separated allowlist: telegram,feishu,serverchan,bark.
  NOTIFY_REPORT_DIR         JSONL audit log directory (default: ~/.config/notify/logs).
  NOTIFY_REQUIRE_SECTIONS   Optional comma-separated required ## headings for event=task.
`;

const DOCTOR_HELP = `notify doctor - read-only notification stack self-check

Usage:
  notify doctor [--format json]

Checks:
  runtime_provider  Runtime agent/provider attribution
  channels          Enabled notification channels
  report_dir        Whether audit log directory is writable

Exit: 0 when all pass, 1 when any check fails.
`;

const SMOKE_HELP = `notify smoke - build and render a sample notification without sending

Usage:
  notify smoke [--task-title <text>] [--body <markdown>] [--format json]

Exit: 0 when rendering succeeds, 1 otherwise.
`;

export const EXAMPLES = `notify CLI examples
─────────────────────────────────────────────────────

▸ Coding agent finished a task:
  notify \\
    --task-title "Fix webhook retry backoff" \\
    --body-file /tmp/notify-body.md \\
    --task-type fix \\
    --files src/retry.ts \\
    --git-commit 878db012

▸ Inline short body:
  notify --task-title "Design review ready" --body "## Summary

Compared three options and updated the spec."

▸ Dry-run machine verification (no side effects):
  notify --task-title "Check attribution" --body "Test body" --dry-run --format json

▸ Suppress sensitive notifications:
  notify --task-title "..." --body "..." --no-notify
`;

export function commandHelp(command) {
  if (command === "doctor") return DOCTOR_HELP;
  if (command === "smoke") return SMOKE_HELP;
  return FULL_HELP;
}

export function writeJson(value) {
  process.stdout.write(`${JSON.stringify(value, null, 2)}\n`);
}

export function writeDryRun(args, ctx, body) {
  const model = buildNotificationModel(ctx.source, ctx.event, args.severity, ctx.kwargs);
  const rendered = renderNotification(model);
  if (args.format === "json") {
    writeJson({
      ok: true,
      dry_run: true,
      command: "send",
      source: ctx.source,
      event: ctx.event,
      force: ctx.force,
      provider: model.provider,
      model,
      rendered,
      document: args.document || null,
    });
    return;
  }
  process.stdout.write(`${rendered}\n`);
}

export function runDoctor(args) {
  const runtime = inferRuntimeContext();
  const dir = reportDir();
  let writable = false;
  try {
    fs.mkdirSync(dir, { recursive: true });
    fs.accessSync(dir, fs.constants.W_OK);
    writable = true;
  } catch {
    writable = false;
  }
  const selected = selectedChannels();
  const checks = [
    { name: "runtime_provider", ok: Boolean(runtime.provider), detail: runtime.provider || "unknown" },
    { name: "channels", ok: selected.length > 0, detail: selected.join(", ") || "none selected" },
    { name: "report_dir", ok: writable, detail: dir },
  ];
  const ok = checks.every((check) => check.ok);
  if (args.format === "json") {
    writeJson({ ok, command: "doctor", runtime, checks });
    process.exitCode = ok ? 0 : 1;
    return;
  }
  for (const check of checks) {
    process.stdout.write(`${check.ok ? "OK" : "FAIL"} ${check.name}: ${check.detail}\n`);
  }
  process.exitCode = ok ? 0 : 1;
}

export function runSmoke(args, buildRunContext, resolveBody) {
  const sample = {
    ...args,
    command: "send",
    task_title: args.task_title || "notify-smoke",
    dry_run: true,
    no_notify: false,
  };
  const body = args.body !== undefined || args.body_file !== undefined
    ? resolveBody(args)
    : "## Markdown smoke\n\nRender **body** without sending.\n\n1. Preserve content.\n2. Adapt channel markup.";
  const ctx = buildRunContext(sample, body);
  const model = buildNotificationModel(ctx.source, ctx.event, sample.severity, ctx.kwargs);
  const rendered = renderNotification(model);
  const ok = Boolean(model.title && model.body && rendered.includes(model.title));
  if (args.format === "json") {
    writeJson({
      ok,
      command: "smoke",
      source: ctx.source,
      event: ctx.event,
      provider: model.provider,
      title: model.title,
      body: model.body,
      rendered_preview: rendered.split("\n").slice(0, 4).join("\n"),
    });
    process.exitCode = ok ? 0 : 1;
    return;
  }
  process.stdout.write(`${ok ? "OK" : "FAIL"} notify smoke: ${model.provider || ctx.source}\n`);
  process.exitCode = ok ? 0 : 1;
}
