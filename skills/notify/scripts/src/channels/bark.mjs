import { channelTimeoutSignal, ensureEnv, getBarkKey, getBarkUrl } from "../config.mjs";
import { barkMarkdown } from "../markdown.mjs";
import { displayTitle, noticeBlocks, SECTION_TITLE, SEVERITY_STYLES } from "../model.mjs";

const DEFAULT_BARK_ORIGIN = "https://api.day.app";
const DEFAULT_BARK_LEVEL = "active";
const BARK_MARKDOWN_LIMIT = 1400;
const DISABLED = { "0": true, false: true, no: true, off: true };
const BARK_LEVELS = new Set(["passive", "active", "timeSensitive", "critical"]);

export function barkTarget(rawUrl = "", rawKey = "") {
  let url = rawUrl.trim();
  let key = rawKey.trim();
  if (!url && /^https?:\/\//i.test(key)) {
    url = key;
    key = "";
  }
  if (!url) {
    if (!key) return null;
    return { endpoint: `${DEFAULT_BARK_ORIGIN}/${encodeURIComponent(key)}` };
  }
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }
  const cleanUrl = url.replace(/\/+$/, "");
  if (parsed.pathname === "/push" || parsed.pathname === "/push/") {
    return key ? { endpoint: cleanUrl, deviceKey: key } : { endpoint: cleanUrl };
  }
  if (key && (parsed.pathname === "/" || parsed.pathname === "")) {
    return { endpoint: `${cleanUrl}/${encodeURIComponent(key)}` };
  }
  return parsed.pathname && parsed.pathname !== "/" ? { endpoint: cleanUrl } : null;
}

export function barkEnabled() {
  ensureEnv();
  const flag = (process.env.NOTIFY_BARK_ENABLED || "").trim().toLocaleLowerCase();
  if (DISABLED[flag]) return false;
  return Boolean(barkTarget(getBarkUrl(), getBarkKey()));
}

export function sanitizeBarkError(message) {
  const key = getBarkKey().trim();
  let clean = String(message || "");
  if (key) clean = clean.split(key).join("<key>");
  clean = clean.replace(/(https?:\/\/[^/\s]+\/)([^/?#\s]+)/gi, "$1<key>");
  return clean.slice(0, 120);
}

function renderBlock(block) {
  switch (block.id) {
    case "changes":
      return `**${SECTION_TITLE.changes}**：${block.items.map((item) => `\`${item.replaceAll("`", "")}\``).join("、")}`;
    case "context": {
      const text = block.pairs
        .map(([key, value]) => (key === "续接" ? `${key} \`${value.replaceAll("`", "")}\`` : `${key}: ${value}`))
        .join(" | ");
      return text ? `**${SECTION_TITLE.context}**：${text}` : "";
    }
    case "time":
      return `⏱ ${block.text}`;
    default:
      return "";
  }
}

export function buildBarkPayload(model, deviceKey) {
  const style = SEVERITY_STYLES[model.status] ?? SEVERITY_STYLES.info;
  const title = `${style.icon} ${displayTitle(model)}`.trim();
  const trailing = noticeBlocks(model).map(renderBlock).filter(Boolean).join("\n\n");
  const mainMarkdown = barkMarkdown(model.body, Math.max(240, BARK_MARKDOWN_LIMIT - trailing.length - 8));
  const markdown = [mainMarkdown, trailing].filter(Boolean).join("\n\n");
  const parts = [];
  if (model.session_title) parts.push(model.session_title);
  if (model.labels.length) parts.push(model.labels.slice(0, 3).map((label) => `#${label}`).join(" "));
  const subtitle = parts.join(" · ").trim();
  const configuredLevel = (process.env.BARK_LEVEL || "").trim();
  const repo = model.context.find(([key]) => key === "仓库")?.[1]?.trim();
  const payload = {
    title,
    markdown,
    group: (process.env.BARK_GROUP || "").trim() || repo || "AI 通知",
    level: BARK_LEVELS.has(configuredLevel) ? configuredLevel : DEFAULT_BARK_LEVEL,
  };
  if (subtitle) payload.subtitle = subtitle;
  if (deviceKey) payload.device_key = deviceKey;
  return payload;
}

export const barkChannel = {
  id: "bark",
  enabled: () => barkEnabled(),
  sanitizeError: sanitizeBarkError,
  send: async (model) => {
    if (!barkEnabled()) return false;
    const target = barkTarget(getBarkUrl(), getBarkKey());
    if (!target) return false;
    const response = await fetch(target.endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify(buildBarkPayload(model, target.deviceKey)),
      signal: channelTimeoutSignal(),
    });
    const result = await response.json().catch(() => ({}));
    const ok = response.ok && (result.code === undefined || Number(result.code) === 200);
    if (!ok) {
      throw new Error(sanitizeBarkError(typeof result.message === "string" ? result.message : `HTTP ${response.status}`));
    }
    return true;
  },
};
