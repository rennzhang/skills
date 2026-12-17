import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { commandHelp, EXAMPLES, QUICK_HELP_TAIL, runDoctor, runSmoke, USAGE_HINT, writeDryRun, writeJson } from "./commands.mjs";
import { requiredTaskSections } from "./config.mjs";
import { send, sendDocument } from "./core.mjs";
import { extractHeadings } from "./markdown.mjs";
import { buildNotificationModel } from "./model.mjs";
import { inferRuntimeContext } from "./runtime/provider.mjs";

const SEVERITIES = new Set(["critical", "error", "warning", "success", "info", "debug"]);
const SCALAR_KEYS = new Set([
  "task_title", "source_display", "agent_name", "agent_session_id", "model_name",
  "git_commit", "severity", "source_flag", "event_flag", "chat_id", "document",
  "body", "body_file", "format",
]);

const VALUE_FLAGS = new Map([
  ["--task-title", "task_title"], ["--title", "task_title"],
  ["--body", "body"], ["--body-file", "body_file"],
  ["--task-type", "task_type"], ["--labels", "task_type"],
  ["--files", "files"], ["--changed-files", "files"],
  ["--source-display", "source_display"], ["--agent-name", "agent_name"],
  ["--agent-session-id", "agent_session_id"], ["--session-id", "agent_session_id"],
  ["--model-name", "model_name"], ["--model", "model_name"],
  ["--git-commit", "git_commit"], ["--severity", "severity"],
  ["--source", "source_flag"], ["--event", "event_flag"],
  ["--topic-id", "topic_id"], ["--chat-id", "chat_id"],
  ["--document", "document"], ["--format", "format"],
  ["--provider", "provider"], ["--repo", "repo"], ["--branch", "branch"],
  ["--task", "task"], ["--caller", "caller"], ["--epic-id", "epic_id"],
  ["--cycle", "cycle"], ["--context-source", "context_source"],
]);

const ENTRY_PATH = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "notify.mjs");

function fail(kind, lines, format = "text") {
  if (format === "json") {
    writeJson({
      ok: false,
      error: {
        type: kind.toLocaleLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, ""),
        message: lines.map((line) => line.trim()).filter(Boolean).join("\n"),
        suggestion: "Run `notify --help` for flags or `notify --examples` for real cases.",
        retryable: false,
      },
    });
    process.exit(2);
  }
  process.stderr.write(`notify: ❌ ${kind}\n${"─".repeat(60)}\n`);
  for (const line of lines) process.stderr.write(`${line}\n`);
  process.stderr.write(`\nstandard usage:\n${USAGE_HINT}${QUICK_HELP_TAIL}`);
  process.exit(2);
}

function parseArgs(argv) {
  const fmtIdx = argv.indexOf("--format");
  const preFormat = fmtIdx !== -1 && argv[fmtIdx + 1] === "json" ? "json" : "text";
  const command = argv[0] === "doctor" || argv[0] === "smoke" ? argv[0] : "send";
  const tokens = command === "send" ? argv : argv.slice(1);
  const args = {
    command, positional: [], task_type: [], files: [],
    severity: "info", no_notify: false, force: false,
    examples: false, dry_run: false, wait: false,
    format: preFormat, passthrough: {},
  };

  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i];
    if (token === "-h" || token === "--help") {
      if (preFormat === "json") writeJson({ ok: true, command, help: commandHelp(command) });
      else process.stdout.write(commandHelp(command));
      process.exit(0);
    }
    if (token === "--") {
      args.positional.push(...tokens.slice(i + 1));
      break;
    }
    if (token.startsWith("--body=")) { args.body = token.slice("--body=".length); continue; }
    if (token.startsWith("--body-file=")) { args.body_file = token.slice("--body-file=".length); continue; }
    if (token.startsWith("-") && !token.startsWith("--") && token !== "-") {
      fail("invocation error", [`problem: unrecognized arguments: ${token}`], preFormat);
    }
    if (!token.startsWith("--")) { args.positional.push(token); continue; }
    if (token === "--examples") { args.examples = true; continue; }
    if (token === "--no-notify") { args.no_notify = true; continue; }
    if (token === "--force") { args.force = true; continue; }
    if (token === "--dry-run") { args.dry_run = true; continue; }
    if (token === "--wait") { args.wait = true; continue; }

    const key = VALUE_FLAGS.get(token);
    if (!key) fail("invocation error", [`problem: unrecognized arguments: ${token}`], args.format);
    const value = tokens[i + 1];
    if (value === undefined || value.startsWith("--")) {
      fail("invocation error", [`problem: argument ${token} expected one argument`], args.format);
    }
    i += 1;
    if (key === "task_type") {
      args.task_type.push(value);
    } else if (key === "files") {
      for (const item of value.split(/,|\|\||\r?\n/)) {
        if (item.trim()) args.files.push(item.trim());
      }
    } else if (key === "topic_id") {
      const parsed = Number.parseInt(value, 10);
      if (!Number.isFinite(parsed)) fail("invocation error", [`problem: ${token} must be an integer`], args.format);
      args.topic_id = parsed;
    } else if (key === "format") {
      if (value !== "text" && value !== "json") fail("invocation error", [`problem: argument --format: invalid choice: '${value}'`], args.format);
      args.format = value;
    } else if (SCALAR_KEYS.has(key)) {
      args[key] = value;
    } else {
      args.passthrough[key] = value;
    }
  }
  if (!SEVERITIES.has(args.severity)) {
    fail("invocation error", [`problem: argument --severity: invalid choice: '${args.severity}'`], args.format);
  }
  return args;
}

function joinMulti(values) {
  const cleaned = values.map((v) => String(v).trim()).filter(Boolean);
  return cleaned.length ? cleaned.join("||") : undefined;
}

function resolveBody(args) {
  if (args.body !== undefined && args.body_file !== undefined) {
    fail("invocation error", ["  • --body and --body-file are mutually exclusive"], args.format);
  }
  if (args.body_file !== undefined) {
    let text;
    try {
      text = fs.readFileSync(args.body_file, "utf8");
    } catch {
      fail("body file error", [`  • --body-file unreadable: ${args.body_file}`], args.format);
    }
    if (!text.trim()) fail("invalid body", [`  • --body-file is empty: ${args.body_file}`], args.format);
    return text;
  }
  if (args.body === undefined) {
    fail("missing required flag(s)", ["  • --body or --body-file is required (UTF-8 Markdown)."], args.format);
  }
  if (!args.body.trim()) fail("invalid body", ["  • --body cannot be empty"], args.format);
  return args.body;
}

function buildRunContext(args, body) {
  const sourceExplicit = Boolean((args.source_flag || args.positional[0] || "").trim());
  const eventExplicit = Boolean((args.event_flag || args.positional[1] || "").trim());
  const source = (args.source_flag || args.positional[0] || "").trim()
    || process.env.NOTIFY_DEFAULT_SOURCE
    || inferRuntimeContext().source
    || "claude-code";
  const event = (args.event_flag || args.positional[1] || "").trim() || "task";
  const force = args.force || !(sourceExplicit && eventExplicit);
  const kwargs = { body, title: String(args.task_title || "").trim() };
  const labels = joinMulti(args.task_type);
  const files = joinMulti(args.files);
  if (labels) kwargs.labels = labels;
  if (files) kwargs.files = files;
  if (args.source_display) kwargs.source_display = args.source_display;
  if (args.agent_name) kwargs.agent_name = args.agent_name;
  if (args.agent_session_id) kwargs.session_id = args.agent_session_id;
  if (args.model_name) kwargs.model = args.model_name;
  if (args.git_commit) kwargs.git_commit = args.git_commit;
  for (const [k, v] of Object.entries(args.passthrough)) {
    if (v.trim()) kwargs[k] = v.trim();
  }
  return { sourceExplicit, eventExplicit, source, event, force, kwargs };
}

function validateTaskSections(body, format) {
  const required = requiredTaskSections();
  if (!required.length) return;
  const headings = extractHeadings(body, 2);
  const indices = required.map((name) => headings.indexOf(name));
  const missing = required.filter((_, i) => indices[i] === -1);
  if (missing.length) {
    fail("invalid task body", [`  • task 正文缺少必需的二级栏目：${missing.map((m) => `## ${m}`).join("、")}；代码块中的标题不计入栏目。`], format);
  }
  for (let i = 1; i < indices.length; i += 1) {
    if (indices[i - 1] > indices[i]) {
      fail("invalid task body", [`  • task 正文栏目顺序错误：## ${required[i - 1]} 必须在 ## ${required[i]} 之前。`], format);
    }
  }
}

function detach(rawArgv, args, body) {
  if (process.env.NOTIFY_FOREGROUND === "1") return false;
  if (args.wait || args.dry_run || args.format === "json" || args.command !== "send") return false;
  const childArgv = [];
  let separator = false;
  let rest = [];
  for (let i = 0; i < rawArgv.length; i += 1) {
    const token = rawArgv[i];
    if (token === "--") { separator = true; rest = rawArgv.slice(i + 1); break; }
    if (token === "--body" || token === "--body-file") { i += 1; continue; }
    if (token.startsWith("--body=") || token.startsWith("--body-file=")) continue;
    childArgv.push(token);
  }
  childArgv.push(`--body=${body}`);
  if (separator) childArgv.push("--", ...rest);
  const runtime = inferRuntimeContext();
  const childEnv = { ...process.env, NOTIFY_FOREGROUND: "1", NODE_USE_ENV_PROXY: process.env.NODE_USE_ENV_PROXY || "1" };
  if (!childEnv.NOTIFY_PROVIDER && runtime.provider) childEnv.NOTIFY_PROVIDER = runtime.provider;
  const child = spawn(process.execPath, [ENTRY_PATH, ...childArgv], {
    detached: true,
    stdio: "ignore",
    env: childEnv,
  });
  child.unref();
  return true;
}

export async function main(rawArgv = process.argv.slice(2)) {
  const args = parseArgs(rawArgv);
  if (args.examples) { process.stdout.write(EXAMPLES); return; }
  if (args.command === "doctor") { runDoctor(args); return; }
  if (args.command === "smoke") { runSmoke(args, buildRunContext, resolveBody); return; }
  if (args.no_notify) return;

  if (!String(args.task_title || "").trim()) {
    fail("missing required flag(s)", ["  • --task-title  describe what happened this time (not the session name)."], args.format);
  }
  if (args.document && !fs.existsSync(args.document)) {
    fail("document file not found", [`  • --document path not found: ${args.document}`], args.format);
  }
  const body = resolveBody(args);
  const ctx = buildRunContext(args, body);
  if (ctx.event === "task") validateTaskSections(body, args.format);

  if (process.env.AUTOPILOT_SUPPRESS_WORKER_NOTIFY === "1" && process.env.AUTOPILOT_NOTIFY_STRICT_ROLE === "governor") {
    process.stderr.write("notify: ❌ autopilot governor cannot call global notify directly\n");
    process.exit(42);
  }
  if (args.dry_run) { writeDryRun(args, ctx, body); return; }
  if (detach(rawArgv, args, body)) return;

  const ok = args.document
    ? await sendDocument(args.document, { ...ctx.kwargs, title: String(ctx.kwargs.title), body, severity: args.severity, source: ctx.source, event: ctx.event, topic_id: args.topic_id, chat_id: args.chat_id, force: ctx.force })
    : await send(ctx.source, ctx.event, { ...ctx.kwargs, severity: args.severity, topic_id: args.topic_id, chat_id: args.chat_id, force: ctx.force });
  if (args.format === "json") {
    writeJson({ ok, command: "send", source: ctx.source, event: ctx.event, provider: buildNotificationModel(ctx.source, ctx.event, args.severity, ctx.kwargs).provider });
  }
  process.exitCode = ok ? 0 : 1;
}
