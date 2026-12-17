import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { barkTarget, buildBarkPayload, sanitizeBarkError } from "../src/channels/bark.mjs";
import { buildFeishuCard } from "../src/channels/feishu.mjs";
import { buildServerChanPayload, serverChanEndpoint } from "../src/channels/serverchan.mjs";
import { fitTelegramHtml } from "../src/channels/telegram.mjs";
import { barkMarkdown, extractHeadings, feishuMarkdown, plainPreview, telegramHtml } from "../src/markdown.mjs";
import { buildNotificationModel, displayTitle, renderNotification, resumeCopyText } from "../src/model.mjs";
import { canonicalProviderName, inferRuntimeContext } from "../src/runtime/provider.mjs";
import { buildResumePayload, resumeCommand } from "../src/runtime/session.mjs";

const CLI = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "notify.mjs");

function runCli(args, env = {}) {
  return spawnSync(process.execPath, [CLI, ...args], {
    encoding: "utf8",
    env: { ...process.env, NOTIFY_FOREGROUND: "1", ...env },
  });
}

test("markdown rendering adapts TG HTML, Feishu, Bark, plainPreview, and ignores headings in code blocks", () => {
  const md = [
    "## Summary",
    "",
    "Fixed **auth** with `token < 1` & [docs](https://example.com/a(b)).",
    "",
    "```md",
    "## Not a heading",
    "```",
    "",
    "## Notes",
    "",
    "- First item",
    "- Second item",
  ].join("\n");

  assert.deepEqual(extractHeadings(md, 2), ["Summary", "Notes"]);

  const tg = telegramHtml(md);
  assert.match(tg, /<b>Summary<\/b>/);
  assert.match(tg, /<code>token &lt; 1<\/code>/);
  assert.match(tg, /<pre>## Not a heading<\/pre>/);
  assert.match(tg, /• First item/);

  const feishu = feishuMarkdown(md);
  assert.match(feishu, /\*\*Summary\*\*/);
  assert.match(feishu, /```md\n## Not a heading\n```/);

  const bark = barkMarkdown(md, 500);
  assert.match(bark, /## Summary/);

  const preview = plainPreview(md, 40);
  assert.ok(preview.length <= 40);
  assert.ok(!preview.includes("**"));
});

test("runtime attribution and resume payload work cleanly", () => {
  assert.equal(canonicalProviderName("agy"), "antigravity");
  assert.equal(canonicalProviderName("Claude Code"), "claude");

  const ctx = inferRuntimeContext({ CODEX_THREAD_ID: "thr-123", CODEX_MODEL: "gpt-6.2-sol" }, { frames: [] });
  assert.equal(ctx.provider, "codex");
  assert.equal(ctx.sessionId, "thr-123");
  assert.equal(ctx.model, "gpt-6.2-sol");

  const payload = buildResumePayload("codex", "codex", { title: "Demo" }, "thr-123", ctx);
  assert.equal(payload.schema, "notify_resume_v1");
  assert.equal(payload.session_id, "thr-123");
  assert.equal(resumeCommand("codex", "thr-123"), "codex resume thr-123");
  assert.ok(resumeCopyText(payload)?.includes("thr-123"));
});

test("channel helpers build valid payloads and sanitize secrets", () => {
  assert.deepEqual(barkTarget("", "my-secret-key"), { endpoint: "https://api.day.app/my-secret-key" });
  assert.equal(sanitizeBarkError("POST https://api.day.app/my-secret-key failed"), "POST https://api.day.app/<key> failed");
  assert.equal(serverChanEndpoint("sctp1234tABC"), "https://1234.push.ft07.com/send/sctp1234tABC.send");

  const model = buildNotificationModel("codex", "task", "success", {
    title: "Ship notify skill",
    body: "## Result\n\nAll tests passed.",
    labels: ["feat", "notify"],
    provider: "codex",
  });
  assert.equal(displayTitle(model), "codex · Ship notify skill");
  assert.match(renderNotification(model), /codex · Ship notify skill/);
  assert.equal(buildFeishuCard(model).msg_type, "interactive");
  assert.match(buildBarkPayload(model).title, /codex · Ship notify skill/);
  assert.equal(buildServerChanPayload(model).tags, "feat|notify");

  const clipped = fitTelegramHtml("a".repeat(200), 60);
  assert.ok(clipped.length <= 60);
});

test("CLI smoke, dry-run JSON, --no-notify, --body-file, and optional required sections", () => {
  const smoke = runCli(["smoke", "--format", "json"]);
  assert.equal(smoke.status, 0, smoke.stderr);
  const smokeJson = JSON.parse(smoke.stdout);
  assert.equal(smokeJson.ok, true);
  assert.equal(smokeJson.command, "smoke");

  const dry = runCli(["--task-title", "Dry run test", "--body=---\nLeading dashes work", "--dry-run", "--format", "json"]);
  assert.equal(dry.status, 0, dry.stderr);
  const dryJson = JSON.parse(dry.stdout);
  assert.equal(dryJson.ok, true);
  assert.equal(dryJson.dry_run, true);
  assert.equal(dryJson.model.title, "Dry run test");

  const suppressed = runCli(["--no-notify"]);
  assert.equal(suppressed.status, 0);

  const tmpFile = path.join(os.tmpdir(), `notify-test-${process.pid}.md`);
  fs.writeFileSync(tmpFile, "## 本轮结果\n\n完成。\n\n## 关键说明\n\n无异常。", "utf8");
  try {
    const okReq = runCli(
      ["--task-title", "Section check pass", "--body-file", tmpFile, "--dry-run", "--format", "json"],
      { NOTIFY_REQUIRE_SECTIONS: "本轮结果,关键说明" },
    );
    assert.equal(okReq.status, 0, okReq.stderr);

    const badReq = runCli(
      ["--task-title", "Section check fail", "--body", "Missing sections", "--dry-run", "--format", "json"],
      { NOTIFY_REQUIRE_SECTIONS: "本轮结果,关键说明" },
    );
    assert.equal(badReq.status, 2);
    assert.equal(JSON.parse(badReq.stdout).ok, false);
  } finally {
    fs.rmSync(tmpFile, { force: true });
  }
});
