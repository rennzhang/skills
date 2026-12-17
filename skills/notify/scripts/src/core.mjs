import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { deliver } from "./channels/index.mjs";
import { sendTgPhoto } from "./channels/telegram.mjs";
import { dedupStorePath, reportDir } from "./config.mjs";
import { buildNotificationModel, normalizeNotifyKwargs, validateBody, validateTitle } from "./model.mjs";
import { canonicalProviderName } from "./runtime/provider.mjs";

const SEVERITIES = new Set(["critical", "error", "warning", "success", "info", "debug"]);
const DEDUP_WINDOW = 300;
const GLOBAL_RATE_LIMIT = 10;
const KEY_FIELDS = ["epic_id", "provider", "task", "cycle"];

export const recentEvents = new Map();
export const globalSends = [];

export function coerceSeverity(severity) {
  return SEVERITIES.has(severity) ? severity : "info";
}

function readDedupStore() {
  try {
    const parsed = JSON.parse(fs.readFileSync(dedupStorePath(), "utf8"));
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function writeDedupStore(store) {
  const file = dedupStorePath();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const temp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(temp, JSON.stringify(store));
  fs.renameSync(temp, file);
}

export function dedupKey(source, event, kwargs = {}) {
  const fields = Object.fromEntries(KEY_FIELDS.map((key) => {
    if (!(key in kwargs) || kwargs[key] === undefined || kwargs[key] === null || kwargs[key] === "") return [key, ""];
    const value = key === "provider" ? canonicalProviderName(kwargs[key]) || String(kwargs[key]) : String(kwargs[key]);
    return [key, value];
  }));
  return JSON.stringify({ source, event, ...fields });
}

export function shouldSend(source, event, kwargs = {}) {
  const now = Date.now() / 1000;
  const key = dedupKey(source, event, kwargs);
  const mem = recentEvents.get(key);
  if (mem && now - mem < DEDUP_WINDOW) return false;
  const stored = readDedupStore()[key];
  if (stored && now - stored < DEDUP_WINDOW) {
    recentEvents.set(key, stored);
    return false;
  }
  for (let i = globalSends.length - 1; i >= 0; i -= 1) {
    if (now - globalSends[i] >= 60) globalSends.splice(i, 1);
  }
  return globalSends.length < GLOBAL_RATE_LIMIT;
}

export function recordSend(source, event, kwargs = {}) {
  const now = Date.now() / 1000;
  const key = dedupKey(source, event, kwargs);
  recentEvents.set(key, now);
  globalSends.push(now);
  const store = readDedupStore();
  store[key] = now;
  for (const [k, ts] of Object.entries(store)) {
    if (now - ts >= DEDUP_WINDOW) delete store[k];
  }
  writeDedupStore(store);
  for (const [k, ts] of recentEvents) {
    if (now - ts >= DEDUP_WINDOW) recentEvents.delete(k);
  }
}

export function clearOnFailure(source, event, kwargs = {}) {
  const key = dedupKey(source, event, kwargs);
  recentEvents.delete(key);
  const store = readDedupStore();
  if (!(key in store)) return;
  delete store[key];
  writeDedupStore(store);
}

function git(args, cwd) {
  try {
    return (spawnSync("git", args, { cwd, encoding: "utf8", timeout: 2000 }).stdout || "").trim();
  } catch {
    return "";
  }
}

export function appendAudit(model, success, raw = {}, channels = []) {
  try {
    const now = new Date();
    const timeDisplay = now.toISOString().replace("T", " ").slice(0, 19);
    const cwd = process.cwd();
    const base = path.basename(cwd);
    const parent = path.basename(path.dirname(cwd));
    const entry = {
      time_display: timeDisplay,
      agent_name: String(raw.agent_name || ""),
      agent_session_id: String(raw.session_id || raw.agent_session_id || model.resume_payload?.session_id || ""),
      model_name: String(raw.model || ""),
      project_name: parent ? `${parent}/${base}` : base,
      project_path: cwd,
      task_title: model.title,
      body: model.body,
      task_type: model.labels,
      iso_time: now.toISOString(),
      event: "agent_notify",
      payload_hash: crypto.createHash("sha256").update(model.body + now.toISOString()).digest("hex"),
      success,
      environment: `${os.type()}-${os.release()}-${os.arch()}`,
      files: model.changed_files,
      git_context: {
        branch: String(raw.branch || git(["branch", "--show-current"], cwd) || "N/A"),
        commit: String(raw.git_commit || "N/A"),
        remote: git(["remote", "get-url", "origin"], cwd) || "local",
      },
      source: model.source,
      channels: channels.map((ch) => ({ id: ch.id, ok: ch.ok, error: ch.error ?? null })),
    };
    const date = timeDisplay.slice(0, 10);
    const targetDir = path.join(reportDir(), date.slice(0, 7));
    fs.mkdirSync(targetDir, { recursive: true });
    fs.appendFileSync(path.join(targetDir, `${date}.jsonl`), `${JSON.stringify(entry)}\n`, "utf8");
  } catch {
    // best effort audit
  }
}

function autopilotSuppressed(source) {
  return process.env.AUTOPILOT_SUPPRESS_WORKER_NOTIFY === "1" && !source.toLocaleLowerCase().startsWith("autopilot");
}

async function dispatchNotification(input) {
  const kwargs = input.kwargs ?? {};
  const severity = coerceSeverity(input.severity);
  if (severity === "debug") return true;
  if (!input.force && !shouldSend(input.source, input.event, kwargs)) return false;

  const model = buildNotificationModel(input.source, input.event, severity, kwargs);
  recordSend(input.source, input.event, kwargs);
  const results = await deliver(model, {
    chat_id: input.chat_id,
    topic_id: input.topic_id,
    document_path: input.document_path,
  });
  const noticeOk = results.some((r) => r.ok);
  const documentOk = results.some((r) => r.id === "telegram" && r.ok);
  const fulfilled = input.document_path ? documentOk : noticeOk;
  if (!fulfilled) clearOnFailure(input.source, input.event, kwargs);
  appendAudit(model, fulfilled, kwargs, results);
  return fulfilled;
}

export async function send(source, event, options = {}) {
  try {
    if (autopilotSuppressed(source)) return true;
    const normalized = normalizeNotifyKwargs(options);
    const title = validateTitle(normalized.title);
    const body = validateBody(normalized.body);
    return await dispatchNotification({
      source,
      event,
      severity: options.severity ? String(options.severity) : "info",
      force: Boolean(options.force),
      chat_id: typeof options.chat_id === "string" ? options.chat_id : null,
      topic_id: typeof options.topic_id === "number" ? options.topic_id : null,
      kwargs: { ...normalized, title, body },
    });
  } catch {
    return false;
  }
}

export async function sendDocument(filePath, options) {
  try {
    const source = options.source || "system";
    if (autopilotSuppressed(source)) return true;
    const normalized = normalizeNotifyKwargs(options);
    const title = validateTitle(normalized.title);
    const body = validateBody(normalized.body);
    return await dispatchNotification({
      source,
      event: options.event || "document",
      severity: options.severity || "info",
      force: Boolean(options.force),
      chat_id: options.chat_id,
      topic_id: options.topic_id,
      kwargs: { ...normalized, title, body },
      document_path: filePath,
    });
  } catch {
    return false;
  }
}

export async function sendPhoto(imagePath, options = {}) {
  try {
    if (autopilotSuppressed(options.source || "system")) return true;
    return await sendTgPhoto(imagePath, options);
  } catch {
    return false;
  }
}
