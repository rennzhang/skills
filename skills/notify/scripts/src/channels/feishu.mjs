import { channelTimeoutSignal, ensureEnv } from "../config.mjs";
import { feishuMarkdown } from "../markdown.mjs";
import { displayTitle, noticeBlocks, SECTION_TITLE } from "../model.mjs";

const BASE_URL = "https://open.feishu.cn/open-apis/bot/v2/hook/";

export function feishuEnabled() {
  ensureEnv();
  const flag = ["1", "true", "yes", "on"].includes((process.env.NOTIFY_FEISHU_ENABLED || "").trim().toLocaleLowerCase());
  return flag && Boolean(process.env.FEISHU_WEBHOOK_KEY);
}

function tagColor(tag) {
  const lower = tag.toLocaleLowerCase();
  if (/修复|fix|bug|错误|问题|异常/.test(lower)) return "red";
  if (/文档|docs|readme/.test(lower)) return "green";
  if (/重构|refactor|优化/.test(lower)) return "purple";
  if (/测试|test|qa/.test(lower)) return "turquoise";
  if (/调研|研究|analysis|research/.test(lower)) return "carmine";
  if (/feat|feature|新增|开发|实现/.test(lower)) return "blue";
  return "grey";
}

const larkMd = (content) => ({ tag: "div", text: { tag: "lark_md", content } });
const inlineCode = (value) => `\`${value.replaceAll("`", "")}\``;

function renderBlock(block) {
  switch (block.id) {
    case "tags":
      return [larkMd(block.labels.map((label) => `<text_tag color="${tagColor(label)}">${label}</text_tag>`).join(" "))];
    case "session":
      return [larkMd(`**${SECTION_TITLE.session}** ${block.text}`)];
    case "changes":
      return [{ tag: "hr" }, larkMd(`**${SECTION_TITLE.changes}**\n${block.items.map((item) => `- ${inlineCode(item)}`).join("\n")}`)];
    case "context":
      return [{ tag: "hr" }, larkMd(`**${SECTION_TITLE.context}**\n${block.pairs.map(([key, value]) => `▸ ${key}: ${inlineCode(value)}`).join("\n")}`)];
    case "time":
      return [{ tag: "hr" }, { tag: "note", elements: [{ tag: "plain_text", content: `⏰ ${block.text}` }] }];
    default:
      return [];
  }
}

function cardTitle(model) {
  if (model.provider) return displayTitle(model);
  const label = model.source_display || model.source;
  return label && !model.title.includes(label) ? `[${label}] ${model.title}` : model.title;
}

function headerTemplate(model) {
  if (model.source === "autopilot-confirm" || model.status === "error" || model.status === "critical") return "red";
  if (model.status === "warning") return "orange";
  if (model.status === "success") return "green";
  return "blue";
}

export function buildFeishuCard(model) {
  const blocks = noticeBlocks(model);
  const leading = blocks.filter((block) => block.id === "tags" || block.id === "session").flatMap(renderBlock);
  const trailing = blocks.filter((block) => block.id !== "tags" && block.id !== "session").flatMap(renderBlock);
  return {
    msg_type: "interactive",
    card: {
      header: {
        title: { tag: "plain_text", content: cardTitle(model) },
        template: headerTemplate(model),
      },
      elements: [...leading, { tag: "markdown", content: feishuMarkdown(model.body) }, ...trailing],
    },
  };
}

export const feishuChannel = {
  id: "feishu",
  enabled: () => feishuEnabled(),
  sanitizeError: (message) => String(message).replace(/hook\/[A-Za-z0-9-]+/gi, "hook/<key>").slice(0, 120),
  send: async (model) => {
    if (!feishuEnabled()) return false;
    const response = await fetch(`${BASE_URL}${process.env.FEISHU_WEBHOOK_KEY}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildFeishuCard(model)),
      signal: channelTimeoutSignal(),
    });
    if (!response.ok) return false;
    const result = await response.json().catch(() => null);
    if (!result || typeof result !== "object") return false;
    if ("code" in result) return result.code === 0;
    if ("StatusCode" in result) return result.StatusCode === 0;
    return false;
  },
};
