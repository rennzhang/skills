import fs from "node:fs";
import path from "node:path";
import { channelTimeoutSignal, getBotToken, getChatId } from "../config.mjs";
import { buildReplyMarkup, renderNotification } from "../model.mjs";

const TG_API_BASE = "https://api.telegram.org/bot";
const MAX_MESSAGE_LENGTH = 4096;
const CAPTION_LIMIT = 1024;

export function fitTelegramHtml(text, limit) {
  if (text.length <= limit) return text;
  const notice = "\n\n⚠️ (truncated)";
  const budget = Math.max(0, limit - notice.length);
  const blocks = text.split("\n\n");
  const kept = [];
  let size = 0;
  for (const block of blocks) {
    const next = kept.length ? size + 2 + block.length : block.length;
    if (next > budget) break;
    kept.push(block);
    size = next;
  }
  if (kept.length) return `${kept.join("\n\n")}${notice}`;
  return `${text.replace(/<[^>]+>/g, "").slice(0, budget)}${notice}`;
}

export async function sendTgMessage(text, options = {}) {
  const token = getBotToken();
  const chatId = options.chat_id || getChatId();
  if (!token || !chatId) return false;
  const payload = {
    chat_id: chatId,
    text: fitTelegramHtml(text, MAX_MESSAGE_LENGTH),
    parse_mode: "HTML",
    disable_web_page_preview: true,
  };
  if (options.reply_markup) payload.reply_markup = options.reply_markup;
  if (options.topic_id) payload.message_thread_id = options.topic_id;
  const response = await fetch(`${TG_API_BASE}${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal: channelTimeoutSignal(),
  });
  if (!response.ok) return false;
  const result = await response.json().catch(() => ({}));
  return Boolean(result.ok);
}

async function sendTgMedia(endpoint, field, filePath, options = {}) {
  const token = getBotToken();
  const chatId = options.chat_id || getChatId();
  if (!token || !chatId || !fs.existsSync(filePath)) return false;
  const form = new FormData();
  form.set("chat_id", chatId);
  if (options.topic_id) form.set("message_thread_id", String(options.topic_id));
  if (options.caption) {
    form.set("caption", fitTelegramHtml(options.caption, CAPTION_LIMIT));
    form.set("parse_mode", "HTML");
  }
  form.set(field, new File([fs.readFileSync(filePath)], path.basename(filePath)));
  const response = await fetch(`${TG_API_BASE}${token}/${endpoint}`, {
    method: "POST",
    body: form,
    signal: channelTimeoutSignal(),
  });
  if (!response.ok) return false;
  const result = await response.json().catch(() => ({}));
  return Boolean(result.ok);
}

export const sendTgDocument = (filePath, options = {}) => sendTgMedia("sendDocument", "document", filePath, options);
export const sendTgPhoto = (imagePath, options = {}) => sendTgMedia("sendPhoto", "photo", imagePath, options);

export const telegramChannel = {
  id: "telegram",
  enabled: (target = {}) => Boolean(getBotToken() && (target.chat_id || getChatId())),
  sanitizeError: (message) => String(message).replace(/bot\d+:[A-Za-z0-9_-]+/g, "bot<token>").slice(0, 120),
  send: async (model, target = {}) => {
    const rendered = renderNotification(model);
    if (target.document_path) {
      return sendTgDocument(target.document_path, {
        caption: rendered,
        chat_id: target.chat_id,
        topic_id: target.topic_id,
      });
    }
    return sendTgMessage(rendered, {
      chat_id: target.chat_id,
      topic_id: target.topic_id,
      reply_markup: buildReplyMarkup(model.resume_payload),
    });
  },
};
