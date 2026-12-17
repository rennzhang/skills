import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const DEFAULT_TIMEOUT_MS = 10_000;
const loadedKeys = new Set();
let lastCacheKey = "";
let lastMtime = 0;

export function expandHome(value) {
  return String(value || "").replace(/^~(?=\/|$)/, os.homedir());
}

export function configRoot() {
  const xdg = (process.env.XDG_CONFIG_HOME || "").trim();
  const base = xdg ? expandHome(xdg) : path.join(os.homedir(), ".config");
  return path.join(base, "notify");
}

export function envFilePaths() {
  const override = (process.env.NOTIFY_ENV_FILES || process.env.NOTIFY_ENV_FILE || "").trim();
  if (override) {
    return override.split(path.delimiter).map((item) => item.trim()).filter(Boolean).map((item) => path.resolve(expandHome(item)));
  }
  return [path.join(configRoot(), "notify.env")];
}

export function ensureEnv() {
  const files = envFilePaths();
  const existing = files.filter((file) => fs.existsSync(file));
  if (!existing.length) return;
  const cacheKey = existing.join("|");
  const mtime = Math.max(...existing.map((file) => fs.statSync(file).mtimeMs));
  if (cacheKey === lastCacheKey && mtime === lastMtime) return;
  for (const file of existing) {
    for (const raw of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
      const line = raw.trim();
      if (!line || line.startsWith("#") || !line.includes("=")) continue;
      const idx = line.indexOf("=");
      const key = line.slice(0, idx).trim();
      let value = line.slice(idx + 1).trim();
      if (value.length >= 2 && value[0] === value[value.length - 1] && (value[0] === "'" || value[0] === '"')) {
        value = value.slice(1, -1);
      }
      if (!process.env[key] || loadedKeys.has(key)) {
        process.env[key] = value;
        loadedKeys.add(key);
      }
    }
  }
  lastCacheKey = cacheKey;
  lastMtime = mtime;
}

export function reportDir() {
  const raw = (process.env.NOTIFY_REPORT_DIR || process.env.NOTIFY_LOG_DIR || "").trim();
  if (raw) return path.resolve(expandHome(raw));
  return path.join(configRoot(), "logs");
}

export function dedupStorePath() {
  const raw = (process.env.NOTIFY_DEDUP_DIR || process.env.NOTIFY_REPORT_DIR || "").trim();
  const root = raw ? path.resolve(expandHome(raw)) : path.join(os.tmpdir(), "notify");
  return path.join(root, "dedup.json");
}

export function requiredTaskSections() {
  const raw = (process.env.NOTIFY_REQUIRE_SECTIONS || "").trim();
  if (!raw) return [];
  return raw.split(",").map((item) => item.trim()).filter(Boolean);
}

export function channelTimeoutSignal(defaultMs = DEFAULT_TIMEOUT_MS) {
  const raw = Number(process.env.NOTIFY_CHANNEL_TIMEOUT_MS);
  const ms = Number.isFinite(raw) && raw > 0 ? raw : defaultMs;
  return AbortSignal.timeout(ms);
}

export function getBotToken() {
  ensureEnv();
  return process.env.TG_BOT_TOKEN || process.env.TELEGRAM_BOT_TOKEN || "";
}

export function getChatId() {
  ensureEnv();
  return process.env.TG_NOTIFY_CHANNEL_ID || process.env.TELEGRAM_CHAT_ID || "";
}

export function getServerChanSendKey() {
  ensureEnv();
  return process.env.SERVERCHAN_SENDKEY || "";
}

export function getServerChanSendUrl() {
  ensureEnv();
  return process.env.SERVERCHAN_SEND_URL || "";
}

export function getBarkUrl() {
  ensureEnv();
  return process.env.BARK_URL || "";
}

export function getBarkKey() {
  ensureEnv();
  return process.env.BARK_KEY || "";
}
