import { spawnSync } from "node:child_process";

export const CANONICAL = new Set(["omp", "codex", "claude", "gemini", "opencode", "antigravity"]);

const ALIASES = {
  omp: "omp",
  ompcode: "omp",
  claude: "claude",
  codex: "codex",
  gemini: "gemini",
  opencode: "opencode",
  antigravity: "antigravity",
  agy: "antigravity",
  "claude code": "claude",
  "claude-code": "claude",
  claude_code: "claude",
  "claude cli": "claude",
  "codex code": "codex",
  "codex-code": "codex",
  codex_code: "codex",
  "codex cli": "codex",
  "gemini code": "gemini",
  "gemini-code": "gemini",
  gemini_code: "gemini",
  "gemini cli": "gemini",
  "open code": "opencode",
  "open-code": "opencode",
  open_code: "opencode",
  "antigravity cli": "antigravity",
  "antigravity-cli": "antigravity",
  antigravity_cli: "antigravity",
  "agy cli": "antigravity",
  "agy-cli": "antigravity",
  agy_cli: "antigravity",
};

export function cleanText(value) {
  return value === undefined || value === null ? "" : String(value).trim();
}

function hasAnyEnv(env, keys) {
  return keys.some((key) => Boolean(cleanText(env[key])));
}

export function canonicalProviderName(value) {
  const raw = cleanText(value);
  if (!raw) return "";
  const primary = raw.includes("/") ? raw.split("/", 1)[0].trim() : raw;
  const lower = primary.toLocaleLowerCase();
  if (ALIASES[lower]) return ALIASES[lower];
  for (const canonical of CANONICAL) {
    if (lower === canonical || lower.startsWith(`${canonical} `) || lower.startsWith(`${canonical}-`)) {
      return canonical;
    }
  }
  return primary;
}

export function isCanonical(value) {
  return CANONICAL.has(cleanText(value).toLocaleLowerCase());
}

function firstEnv(env, keys) {
  for (const key of keys) {
    const value = cleanText(env[key]);
    if (value) return value;
  }
  return "";
}

function parseProvider(value) {
  const provider = canonicalProviderName(value);
  return isCanonical(provider) ? provider : "";
}

function parseModel(value) {
  const raw = cleanText(value);
  if (!raw || !raw.includes("/")) return "";
  return raw.split("/").slice(1).join("/").trim();
}

export function readProcessFrame(pid, includeTty = false) {
  const args = includeTty
    ? ["-p", String(pid), "-o", "ppid=", "-o", "tty=", "-o", "comm=", "-o", "args="]
    : ["-p", String(pid), "-o", "ppid=", "-o", "comm=", "-o", "args="];
  const result = spawnSync("ps", args, { encoding: "utf8", timeout: 1000 });
  if (result.status !== 0) return null;
  const line = (result.stdout || "").trim();
  if (!line) return null;
  const parts = line.split(/\s+/, includeTty ? 4 : 3);
  if (includeTty) {
    if (parts.length < 4) return null;
    const ppid = Number.parseInt(parts[0], 10);
    if (!Number.isFinite(ppid)) return null;
    return { pid, ppid, tty: parts[1].trim(), command: parts[2].trim(), args: parts[3].trim() };
  }
  if (parts.length < 3) return null;
  const ppid = Number.parseInt(parts[0], 10);
  if (!Number.isFinite(ppid)) return null;
  return { pid, ppid, command: parts[1].trim(), args: parts[2].trim() };
}

export function ancestorFrames(maxDepth = 8, includeTty = false) {
  const frames = [];
  let pid = process.pid;
  const seen = new Set();
  for (let i = 0; i < maxDepth; i += 1) {
    const frame = readProcessFrame(pid, includeTty);
    if (!frame || seen.has(frame.pid)) break;
    frames.push(frame);
    seen.add(frame.pid);
    if (frame.ppid <= 1) break;
    pid = frame.ppid;
  }
  return frames;
}

function hasAncestor(frames, tokens) {
  return frames.some((frame) => {
    const haystack = `${frame.command} ${frame.args}`.toLocaleLowerCase();
    return tokens.some((token) => haystack.includes(token));
  });
}

const RUNTIME_PROVIDER_ADAPTERS = [
  {
    provider: "omp",
    source: "omp",
    detect: ({ env, callerProvider }) => callerProvider === "omp" || hasAnyEnv(env, ["OMPCODE"]),
  },
  {
    provider: "claude",
    source: "claude-code",
    detect: ({ env, callerProvider }) => callerProvider === "claude"
      || hasAnyEnv(env, ["CLAUDE_SESSION_ID", "AI_DISPATCH_CLAUDE_SESSION_ID", "CLAUDECODE", "CLAUDE_CODE"]),
    sessionId: (env) => firstEnv(env, ["CLAUDE_SESSION_ID", "AI_DISPATCH_CLAUDE_SESSION_ID"]),
    model: (env) => firstEnv(env, ["CLAUDE_MODEL", "ANTHROPIC_MODEL"]),
  },
  {
    provider: "opencode",
    source: "opencode",
    detect: ({ env, frames, callerProvider }) => callerProvider === "opencode"
      || hasAnyEnv(env, ["OPENCODE_SESSION_ID", "OPENCODE_MODEL"])
      || hasAncestor(frames, ["opencode"]),
    sessionId: (env) => firstEnv(env, ["OPENCODE_SESSION_ID", "AI_DISPATCH_OPENCODE_SESSION_ID"]),
    model: (env) => firstEnv(env, ["OPENCODE_MODEL"]),
  },
  {
    provider: "codex",
    source: "codex",
    detect: ({ env, callerProvider }) => {
      const originator = cleanText(env.CODEX_INTERNAL_ORIGINATOR_OVERRIDE).toLocaleLowerCase();
      return callerProvider === "codex"
        || hasAnyEnv(env, ["CODEX_THREAD_ID", "CODEX_SHELL", "CODEX_CI"])
        || originator.includes("codex");
    },
    sessionId: (env) => cleanText(env.CODEX_THREAD_ID),
    model: (env) => firstEnv(env, ["CODEX_MODEL", "OPENAI_MODEL"]),
  },
  {
    provider: "antigravity",
    source: "antigravity",
    detect: ({ env, frames, callerProvider }) => callerProvider === "antigravity"
      || hasAnyEnv(env, ["ANTIGRAVITY_AGENT", "ANTIGRAVITY_CONVERSATION_ID", "ANTIGRAVITY_APP_DATA_DIR", "ANTIGRAVITY_AGENTAPI_EXE"])
      || hasAncestor(frames, ["antigravity", "agy --print", "/agy"]),
    sessionId: (env) => firstEnv(env, ["ANTIGRAVITY_SESSION_ID", "ANTIGRAVITY_CONVERSATION_ID", "AGY_SESSION_ID", "AI_DISPATCH_AGY_SESSION_ID"]),
    model: (env) => firstEnv(env, ["ANTIGRAVITY_MODEL", "AGY_MODEL", "AI_DISPATCH_AGY_MODEL"]),
  },
  {
    provider: "gemini",
    source: "gemini",
    detect: ({ callerProvider }) => callerProvider === "gemini",
    model: (env) => firstEnv(env, ["GEMINI_MODEL"]),
  },
];

export function inferRuntimeContext(env = process.env, options = {}) {
  const explicit = canonicalProviderName(env.NOTIFY_PROVIDER);
  const callerProviderRaw = firstEnv(env, ["AI_DISPATCH_CALLER_PROVIDER", "NOTIFY_CALLER_PROVIDER"]);
  const callerProvider = parseProvider(callerProviderRaw);
  const provider = isCanonical(explicit) ? explicit : callerProvider;
  const frames = options.frames ?? (provider ? [] : ancestorFrames());
  const adapter = RUNTIME_PROVIDER_ADAPTERS.find((item) => item.provider === provider)
    ?? RUNTIME_PROVIDER_ADAPTERS.find((item) => item.detect({ env, frames, callerProvider }));
  if (!adapter) {
    return { provider: "", source: "", sessionId: "", model: parseModel(callerProviderRaw), reason: "" };
  }
  return {
    provider: adapter.provider,
    source: adapter.source,
    sessionId: adapter.sessionId?.(env) ?? "",
    model: parseModel(callerProviderRaw) || adapter.model?.(env) || "",
    reason: isCanonical(explicit) ? "notify-provider" : callerProvider ? "caller-provider" : "runtime-adapter",
  };
}

export function inferRuntimeProvider(env = process.env) {
  return inferRuntimeContext(env).provider;
}
