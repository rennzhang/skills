import { channelTimeoutSignal, ensureEnv, getServerChanSendKey, getServerChanSendUrl } from "../config.mjs";
import { plainPreview } from "../markdown.mjs";
import { displayTitle, noticeBlocks, SECTION_TITLE, SEVERITY_STYLES } from "../model.mjs";

const DISABLED = { "0": true, false: true, no: true, off: true };

export function serverChanEndpoint(sendkey, explicitUrl = "") {
  const key = sendkey.trim();
  const uid = key.match(/^sctp(\d+)t/i)?.[1];
  const derived = key && uid ? `https://${uid}.push.ft07.com/send/${key}.send` : "";
  const url = explicitUrl.trim();
  const broken = key && (url === `https://${key}.push.ft07.com/send` || url === `https://${key}.push.ft07.com/send/`);
  if (url && !broken) return url;
  return derived;
}

export function serverChanEnabled() {
  ensureEnv();
  const flag = (process.env.NOTIFY_SERVERCHAN_ENABLED || "").trim().toLocaleLowerCase();
  if (DISABLED[flag]) return false;
  return Boolean(serverChanEndpoint(getServerChanSendKey(), getServerChanSendUrl()));
}

const inlineCode = (value) => `\`${value.replaceAll("`", "")}\``;

function renderBlock(block) {
  switch (block.id) {
    case "tags":
      return block.labels.map(inlineCode).filter((label) => label !== "``").join(" ");
    case "session":
      return `**${SECTION_TITLE.session}** ${block.text}`;
    case "changes":
      return [`**${SECTION_TITLE.changes}**`, ...block.items.map((item) => `- ${inlineCode(item)}`)].join("\n");
    case "context":
      return [`**${SECTION_TITLE.context}**`, ...block.pairs.map(([key, value]) => `- ${key}: ${key === "续接" ? inlineCode(value) : value}`)].join("\n");
    case "time":
      return block.text;
    default:
      return "";
  }
}

export function buildServerChanPayload(model) {
  const style = SEVERITY_STYLES[model.status] ?? SEVERITY_STYLES.info;
  const blocks = noticeBlocks(model);
  const leading = blocks.filter((block) => block.id === "tags" || block.id === "session").map(renderBlock);
  const trailing = blocks.filter((block) => block.id !== "tags" && block.id !== "session").map(renderBlock);
  return {
    title: displayTitle(model),
    desp: [...leading, model.body, ...trailing].filter(Boolean).join("\n\n"),
    short: `${style.icon} ${plainPreview(model.body, 96)}`,
    tags: model.labels.map((label) => label.trim().replaceAll("|", "")).filter(Boolean).join("|"),
  };
}

export const serverChanChannel = {
  id: "serverchan",
  enabled: () => serverChanEnabled(),
  sanitizeError: (message) => String(message).replace(/sctp\d+t[A-Za-z0-9]+/gi, "<key>").slice(0, 120),
  send: async (model) => {
    if (!serverChanEnabled()) return false;
    const endpoint = serverChanEndpoint(getServerChanSendKey(), getServerChanSendUrl());
    if (!endpoint) return false;
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json;charset=utf-8" },
      body: JSON.stringify(buildServerChanPayload(model)),
      signal: channelTimeoutSignal(),
    });
    const result = await response.json().catch(() => ({}));
    const ok = response.ok && Number(result.code) === 0;
    if (!ok) {
      const raw = typeof result.message === "string" ? result.message : typeof result.error === "string" ? result.error : `HTTP ${response.status}`;
      throw new Error(serverChanChannel.sanitizeError(raw));
    }
    return true;
  },
};
