import { spawnSync } from "node:child_process";
import path from "node:path";
import { escapeHtml, telegramHtml } from "./markdown.mjs";
import { canonicalProviderName, cleanText, inferRuntimeContext, isCanonical } from "./runtime/provider.mjs";
import { buildResumePayload, lookupSessionTitle, resolveCurrentClaudeSessionId, resumeCommand, resumeProvider } from "./runtime/session.mjs";

export const SEVERITY_STYLES = {
  critical: { icon: "🚨", label: "报警", bar: "🟥🟦" },
  error: { icon: "❌", label: "报警", bar: "🟥" },
  warning: { icon: "⚠️", label: "警告", bar: "🟨" },
  success: { icon: "✅", label: "成功", bar: "🟩" },
  info: { icon: "ℹ️", label: "信息", bar: "⬜" },
  debug: { icon: "🔍", label: "信息", bar: "⬜" },
};

export const SECTION_TITLE = {
  session: "会话",
  changes: "改动",
  context: "上下文",
};

const DISPLAY_PROVIDER = { antigravity: "agy" };
const COPY_TEXT_LIMIT = 256;
const TEMP_REPO_RE = /^repo-[0-9a-f]{6,}$/;

const STATUS_LABELS = new Map([
  ["dispatch/task_timeout", ["系统调度", "超时"]],
  ["dispatch/fallback", ["系统调度", "降级切换"]],
  ["dispatch/quota_exhausted", ["系统调度", "额度"]],
  ["dispatch/task_failed", ["系统调度", "失败"]],
  ["codex_pool/account_switched", ["账号切换"]],
]);

export function normalizeList(value) {
  if (value === undefined || value === null) return [];
  if (Array.isArray(value)) return value.flatMap((item) => normalizeList(item));
  const raw = String(value).trim();
  if (!raw) return [];
  if (raw.startsWith("[") && raw.endsWith("]")) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed.flatMap((item) => normalizeList(item));
    } catch {
      // fall through
    }
  }
  if (raw.includes("||")) return raw.split("||").map((part) => part.trim()).filter(Boolean);
  if (raw.includes("\n")) return raw.split(/\r?\n/).map((part) => part.trim()).filter(Boolean);
  return [raw];
}

export function validateTitle(value) {
  const title = cleanText(value);
  if (!title) throw new Error("title is required");
  return title;
}

export function validateBody(value) {
  if (typeof value !== "string" || !value.trim()) throw new Error("body is required");
  return value;
}

export function normalizeNotifyKwargs(options) {
  const kwargs = { ...options };
  const aliases = [
    ["title", "task_title"],
    ["labels", "task_type"],
    ["files", "changed_files"],
    ["model", "model_name"],
    ["session_id", "agent_session_id"],
  ];
  for (const [canonical, legacy] of aliases) {
    const current = kwargs[canonical];
    if ((current === undefined || current === null || current === "") && kwargs[legacy] !== undefined) {
      kwargs[canonical] = kwargs[legacy];
    }
  }
  return kwargs;
}

function notificationTime() {
  const timeZone = (process.env.NOTIFY_TIMEZONE || "").trim() || undefined;
  const formatter = new Intl.DateTimeFormat("sv-SE", {
    ...(timeZone ? { timeZone } : {}),
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
  return formatter.format(new Date()).replace("T", " ");
}

function inferRepoContext() {
  let repo = path.basename(process.cwd()) || "unknown";
  let branch = "";
  try {
    const top = spawnSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8", timeout: 2000 });
    if (top.status === 0 && top.stdout.trim()) repo = path.basename(top.stdout.trim());
    const branchProc = spawnSync("git", ["rev-parse", "--abbrev-ref", "HEAD"], { encoding: "utf8", timeout: 2000 });
    if (branchProc.status === 0) branch = branchProc.stdout.trim();
  } catch {
    // best effort context only
  }
  return [repo, branch];
}

function guessProvider(source, kwargs, runtime) {
  for (const key of ["provider", "caller"]) {
    const value = canonicalProviderName(kwargs[key]);
    if (value) return value;
  }
  if (runtime.provider) return runtime.provider;
  const fromAgentName = canonicalProviderName(kwargs.agent_name);
  if (fromAgentName) return fromAgentName;
  const fromSource = canonicalProviderName(source);
  if (isCanonical(fromSource)) return fromSource;
  return null;
}

function guessSessionId(source, provider, kwargs, runtime) {
  const explicit = cleanText(kwargs.session_id || kwargs.resume_id || kwargs.agent_session_id);
  if (explicit) return explicit;
  if (provider && provider === runtime.provider && runtime.sessionId) return runtime.sessionId;
  const providerName = resumeProvider(source, provider, kwargs);
  if (providerName === "codex") return cleanText(process.env.CODEX_THREAD_ID);
  if (providerName === "claude") {
    const fromIndex = resolveCurrentClaudeSessionId({ cwd: cleanText(process.env.AI_DISPATCH_EXEC_CWD) || undefined });
    return fromIndex || cleanText(process.env.CLAUDE_SESSION_ID || process.env.AI_DISPATCH_CLAUDE_SESSION_ID);
  }
  return "";
}

function guessLabels(source, event, kwargs) {
  const explicit = normalizeList(kwargs.labels);
  if (explicit.length) return explicit;
  const mapped = STATUS_LABELS.get(`${source}/${event}`) ?? [];
  const taskTypes = normalizeList(kwargs.task_type);
  return [...mapped, ...taskTypes.filter((item) => !mapped.includes(item))];
}

function guessContext(provider, kwargs, runtime) {
  const [repoName, inferredBranch] = inferRepoContext();
  const repo = cleanText(kwargs.repo) || repoName;
  const model = cleanText(kwargs.model) || (provider === runtime.provider ? runtime.model : "");
  const branch = cleanText(kwargs.branch) || inferredBranch || "—";
  const providerName = canonicalProviderName(provider);
  const context = [];
  for (const [label, value] of [["仓库", repo], ["分支", branch]]) {
    if (!value || value === "—") continue;
    if (label === "仓库" && TEMP_REPO_RE.test(value)) continue;
    if (label === "分支" && value.toLocaleUpperCase() === "HEAD") continue;
    context.push([label, value]);
  }
  if (model && model !== "—" && canonicalProviderName(model) !== providerName) context.push(["模型", model]);
  const agent = cleanText(kwargs.agent_name);
  const commit = cleanText(kwargs.git_commit);
  const extraSource = cleanText(kwargs.context_source);
  if (agent) context.push(["执行体", agent]);
  if (commit) context.push(["提交", commit]);
  if (extraSource) context.push(["来源", extraSource]);
  return context;
}

export function buildNotificationModel(source, event, severity, kwargs) {
  const runtime = inferRuntimeContext();
  const provider = guessProvider(source, kwargs, runtime);
  const sessionId = guessSessionId(source, provider, kwargs, runtime);
  const explicitSessionTitle = cleanText(kwargs.session_title);
  return {
    status: severity,
    source: cleanText(source),
    source_display: cleanText(kwargs.source_display) || null,
    provider,
    title: validateTitle(kwargs.title),
    labels: guessLabels(source, event, kwargs),
    body: validateBody(kwargs.body),
    changed_files: normalizeList(kwargs.files || kwargs.changed_files),
    session_title: explicitSessionTitle || lookupSessionTitle(provider, sessionId) || null,
    context: guessContext(provider, kwargs, runtime),
    resume_payload: buildResumePayload(source, provider, kwargs, sessionId, runtime),
    resume_command: resumeCommand(resumeProvider(source, provider, kwargs), sessionId),
    time: notificationTime(),
  };
}

export function displayTitle(model) {
  const rawProvider = model.provider?.trim() || "";
  const provider = DISPLAY_PROVIDER[rawProvider.toLocaleLowerCase()] ?? rawProvider;
  const title = model.title.trim();
  if (!provider || title === provider || title.startsWith(`${provider} `) || title.startsWith(`${provider}·`) || title.startsWith(`${provider} ·`)) {
    return title;
  }
  return `${provider} · ${title}`;
}

export function noticeBlocks(model) {
  const blocks = [];
  if (model.labels.length) blocks.push({ id: "tags", labels: model.labels });
  if (model.session_title) blocks.push({ id: "session", text: model.session_title });
  if (model.changed_files.length) blocks.push({ id: "changes", items: model.changed_files });
  const context = model.resume_command ? [...model.context, ["续接", model.resume_command]] : model.context;
  if (context.length) blocks.push({ id: "context", pairs: context });
  blocks.push({ id: "time", text: model.time });
  return blocks;
}

export function resumeCopyText(payload) {
  if (!payload?.schema || !payload.provider || !payload.session_id) return undefined;
  const minimal = { schema: payload.schema, provider: payload.provider, session_id: payload.session_id };
  const encoded = JSON.stringify(minimal);
  if (encoded.length > COPY_TEXT_LIMIT) return undefined;
  let title = payload.title ?? "";
  while (title) {
    const candidate = JSON.stringify({ ...minimal, title });
    if (candidate.length <= COPY_TEXT_LIMIT) return candidate;
    title = title.slice(0, -1);
  }
  return encoded;
}

export function buildReplyMarkup(payload) {
  const text = resumeCopyText(payload);
  if (!text) return undefined;
  return { inline_keyboard: [[{ text: "Copy Resume", copy_text: { text } }]] };
}

function filterSourceForTg(source, provider) {
  if (!source.trim()) return "";
  if (source.trim().toLocaleLowerCase() === "autopilot-confirm") return "autopilot";
  const srcCanonical = canonicalProviderName(source);
  if (provider && srcCanonical && srcCanonical === canonicalProviderName(provider)) return "";
  if (isCanonical(srcCanonical)) return "";
  return source;
}

function renderTgBlock(block) {
  switch (block.id) {
    case "tags":
      return block.labels.map((v) => v.trim().replace(/\s+/g, "_").replace(/^#+/, "")).filter(Boolean).map((tag) => `#${escapeHtml(tag)}`).join(" ");
    case "session":
      return `<b>${SECTION_TITLE.session}</b> ${escapeHtml(block.text)}`;
    case "time":
      return `<i>⏱ ${escapeHtml(block.text)}</i>`;
    case "context": {
      const lines = block.pairs.filter(([, value]) => value).map(([label, value]) => `▸ ${escapeHtml(label)}: <code>${escapeHtml(value)}</code>`);
      return lines.length ? `<b>${SECTION_TITLE.context}</b>\n<blockquote expandable>${lines.join("\n")}</blockquote>` : "";
    }
    case "changes":
      return `<b>${SECTION_TITLE.changes}</b>\n<blockquote expandable>${block.items.map((item) => `▸ ${escapeHtml(item)}`).join("\n")}</blockquote>`;
    default:
      return "";
  }
}

export function renderNotification(model) {
  const style = SEVERITY_STYLES[model.status] ?? SEVERITY_STYLES.info;
  const meta = [];
  let leadingIcon = style.icon;
  if (model.source_display) {
    meta.push(`<b>${escapeHtml(model.source_display)}</b>`);
    leadingIcon = ["error", "critical"].includes(model.status) ? style.icon : "";
  } else {
    const displaySource = filterSourceForTg(model.source, model.provider);
    if (displaySource) meta.push(`<code>${escapeHtml(displaySource)}</code>`);
  }
  if (model.title) meta.push(`<b>${escapeHtml(displayTitle(model))}</b>`);
  const header = [leadingIcon, meta.join(" · ")].filter(Boolean).join(" ");
  const blocks = noticeBlocks(model);
  const leading = blocks.filter((block) => block.id === "tags" || block.id === "session").map(renderTgBlock);
  const trailing = blocks.filter((block) => block.id !== "tags" && block.id !== "session").map(renderTgBlock);
  return [header, ...leading, telegramHtml(model.body), ...trailing].filter(Boolean).join("\n\n");
}
