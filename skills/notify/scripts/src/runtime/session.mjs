import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { ancestorFrames, canonicalProviderName, cleanText } from "./provider.mjs";

const require = createRequire(import.meta.url);

export const NOTIFY_RESUME_SCHEMA = "notify_resume_v1";

const RESUME_COMMANDS = {
  claude: (id) => `claude --resume ${id}`,
  codex: (id) => `codex resume ${id}`,
  omp: (id) => `omp --resume ${id}`,
  gemini: (id) => `gemini --resume ${id}`,
  opencode: (id) => `opencode --session ${id}`,
  antigravity: (id) => `agy --conversation ${id}`,
};

const ACTIVE_TTL_SECONDS = 24 * 60 * 60;
const CLAUDE_SOURCE_TOKENS = ["claude", "claude-code", "claude code"];
const CLAUDE_TAIL_BYTES = 128 * 1024;

function openSqliteReadonly(file) {
  if (!fs.existsSync(file)) return null;
  try {
    const mod = require("node:sqlite");
    if (mod?.DatabaseSync) {
      const db = new mod.DatabaseSync(file, { open: true, readOnly: true });
      return {
        all: (sql, params) => db.prepare(sql).all(...params),
        close: () => db.close(),
      };
    }
  } catch {
    // Try bun:sqlite fallback below.
  }
  try {
    const mod = require("bun:sqlite");
    if (mod?.Database) {
      const db = new mod.Database(file, { readonly: true });
      return {
        all: (sql, params) => db.query(sql).all(...params),
        close: () => db.close(),
      };
    }
  } catch {
    return null;
  }
  return null;
}

function claudeDbPath() {
  const override = process.env.CLAUDE_SESSION_INDEX_DB;
  if (override) return path.resolve(override.replace(/^~/, os.homedir()));
  return path.join(os.homedir(), ".claude/state/session-index.sqlite3");
}

function resolveUnique(db, where, params) {
  const rows = db.all(
    `SELECT session_id FROM claude_sessions WHERE ${where} ORDER BY updated_at DESC LIMIT 2`,
    params,
  );
  const sessions = rows.map((row) => String(row.session_id || "").trim()).filter(Boolean);
  return new Set(sessions).size === 1 ? sessions[0] : "";
}

export function resolveCurrentClaudeSessionId(options = {}) {
  const db = openSqliteReadonly(claudeDbPath());
  if (!db) return "";
  try {
    const cutoff = Math.floor(Date.now() / 1000) - ACTIVE_TTL_SECONDS;
    const frames = options.frames ?? ancestorFrames(8, true);
    for (const frame of frames) {
      const haystack = `${frame.command} ${frame.args}`.toLocaleLowerCase();
      if (!CLAUDE_SOURCE_TOKENS.some((token) => haystack.includes(token))) continue;
      const found = resolveUnique(db, "claude_pid = ? AND updated_at >= ?", [frame.pid, cutoff]);
      if (found) return found;
    }
    const ttys = [];
    for (const frame of frames) {
      if (frame.tty && !["?", "??", "-"].includes(frame.tty) && !ttys.includes(frame.tty)) ttys.push(frame.tty);
    }
    for (const tty of options.ttys ?? []) {
      if (tty && !ttys.includes(tty)) ttys.push(tty);
    }
    for (const tty of ttys) {
      const found = resolveUnique(db, "tty = ? AND updated_at >= ? AND status != 'ended'", [tty, cutoff]);
      if (found) return found;
    }
    const cwd = String(options.cwd || process.cwd()).trim();
    if (cwd) return resolveUnique(db, "cwd = ? AND updated_at >= ? AND status != 'ended'", [cwd, cutoff]);
    return "";
  } catch {
    return "";
  } finally {
    db.close();
  }
}

function readTail(file, bytes) {
  const stat = fs.statSync(file);
  const start = Math.max(0, stat.size - bytes);
  const fd = fs.openSync(file, "r");
  try {
    const length = stat.size - start;
    const buffer = Buffer.alloc(length);
    fs.readSync(fd, buffer, 0, length, start);
    const text = buffer.toString("utf8");
    const newline = text.indexOf("\n");
    return start > 0 && newline >= 0 ? text.slice(newline + 1) : text;
  } finally {
    fs.closeSync(fd);
  }
}

export function lookupSessionTitle(provider, sessionId) {
  if (!provider || !sessionId) return "";
  try {
    if (provider === "codex") {
      const home = process.env.CODEX_HOME || path.join(os.homedir(), ".codex");
      const index = path.join(home, "session_index.jsonl");
      if (!fs.existsSync(index)) return "";
      let title = "";
      for (const line of fs.readFileSync(index, "utf8").split("\n")) {
        if (!line.includes(sessionId)) continue;
        try {
          const row = JSON.parse(line);
          if (row.id === sessionId && row.thread_name?.trim()) title = row.thread_name.trim();
        } catch {
          // Ignore malformed line.
        }
      }
      return title;
    }
    if (provider === "claude") {
      const cwd = process.env.AI_DISPATCH_EXEC_CWD || process.cwd();
      const file = path.join(os.homedir(), ".claude", "projects", cwd.replaceAll("/", "-"), `${sessionId}.jsonl`);
      if (!fs.existsSync(file)) return "";
      let custom = "";
      let generated = "";
      for (const line of readTail(file, CLAUDE_TAIL_BYTES).split("\n")) {
        if (!line.includes("customTitle") && !line.includes("aiTitle")) continue;
        try {
          const row = JSON.parse(line);
          if (row.type === "custom-title" && row.customTitle?.trim()) custom = row.customTitle.trim();
          if (row.type === "ai-title" && row.aiTitle?.trim()) generated = row.aiTitle.trim();
        } catch {
          // Ignore split tail line.
        }
      }
      return custom || generated;
    }
  } catch {
    return "";
  }
  return "";
}

export function resumeProvider(source, provider, kwargs) {
  return canonicalProviderName(kwargs.provider) || canonicalProviderName(provider) || canonicalProviderName(source);
}

export function buildResumePayload(source, provider, kwargs, sessionId, runtime) {
  if (!sessionId) return null;
  const providerName = resumeProvider(source, provider, kwargs);
  const payload = {
    schema: NOTIFY_RESUME_SCHEMA,
    source: cleanText(source),
    session_id: sessionId,
  };
  if (providerName) payload.provider = providerName;
  const model = cleanText(kwargs.model) || (providerName === runtime.provider ? runtime.model : "");
  const title = cleanText(kwargs.title);
  if (model && model !== "—") payload.model = model;
  if (title) payload.title = title;
  return payload;
}

export function resumeCommand(provider, sessionId) {
  if (!provider || !/^[A-Za-z0-9_.:-]{1,128}$/.test(sessionId)) return null;
  return RESUME_COMMANDS[provider]?.(sessionId) || null;
}
