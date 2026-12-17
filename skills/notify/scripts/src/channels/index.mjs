import { ensureEnv } from "../config.mjs";
import { barkChannel } from "./bark.mjs";
import { feishuChannel } from "./feishu.mjs";
import { serverChanChannel } from "./serverchan.mjs";
import { telegramChannel } from "./telegram.mjs";

export const CHANNELS = [telegramChannel, feishuChannel, serverChanChannel, barkChannel];

function allowlist() {
  const raw = (process.env.NOTIFY_CHANNELS || "").trim();
  if (!raw) return null;
  return new Set(raw.split(",").map((item) => item.trim().toLowerCase()).filter(Boolean));
}

export function selectedChannels(target = {}) {
  ensureEnv();
  const allow = allowlist();
  return CHANNELS.filter((ch) => ch.enabled(target) && (!allow || allow.has(ch.id))).map((ch) => ch.id);
}

function formatError(channel, error) {
  if (error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError")) return "timeout";
  if (error instanceof Error && error.message) {
    return channel.sanitizeError ? channel.sanitizeError(error.message) : error.message.slice(0, 120);
  }
  return "failed";
}

async function settle(channel, model, target) {
  try {
    const ok = await channel.send(model, target);
    return ok ? { id: channel.id, ok } : { id: channel.id, ok: false, error: "failed" };
  } catch (error) {
    return { id: channel.id, ok: false, error: formatError(channel, error) };
  }
}

export async function deliver(model, target = {}) {
  const activeIds = new Set(selectedChannels(target));
  const jobs = CHANNELS.filter((ch) => activeIds.has(ch.id)).map((ch) => settle(ch, model, target));
  return Promise.all(jobs);
}
