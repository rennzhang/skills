# Claude Code Skills

A collection of custom skills for [Claude Code](https://docs.anthropic.com/en/docs/agents-and-tools/claude-code/overview).

## Skills

Most skills are written in Chinese. The examples below are in English.

### [work-report](skills/work-report/SKILL.md)

Reconstruct a week, two weeks, or a month of work from messages, tickets, documents, code reviews, and AI conversations. Follow up on open items, reconcile conflicting updates, and count each outcome once. Start with pasted notes. [Local preferences](skills/work-report/references/profile.example.md) are optional.

> Try “Here’s last week’s report and this week’s chat. A ticket was closed on Thursday, but the rollout was reversed on Friday. Draft my update and flag anything you still need to verify.”

### [distill](skills/distill/SKILL.md)

Turn conversations, articles, or project logs into notes you can trace back to the original passages. Keep earlier reasoning when conclusions change. Use it with a Markdown vault or ask for a draft in chat.

> Try “The March test succeeded, but we only decided in April. Which notes should change? Show me the evidence before editing.”

### [learn-from](skills/learn-from/SKILL.md)

Compare a specific project, article, or workflow with your current setup. Identify what you already have and what would be worth testing.

> Try “Their rename tool catches conflicts before writing. Compare that with ours and suggest one small experiment. Keep the repo unchanged.”

### [agent-cli-design](skills/agent-cli-design/SKILL.md)

Design or review a command-line interface for agents. Check whether a caller can distinguish an empty result from an error or safely recover after a timeout. Includes a [verification guide](skills/agent-cli-design/references/guide.md).

> Try “Review our bulk import command. If the connection drops, how can an agent tell which rows were saved?”

### [skill-creator](skills/skill-creator/SKILL.md)

Build a skill from a repeated task, refine an existing one, or check whether it delivers the intended result. Test both the requests it should handle and those it should leave alone.

> Try “Turn our meeting notes workflow into a skill. Test it on a transcript where everyone makes suggestions but nobody makes a decision.”

### [model-conductor](skills/model-conductor/SKILL.md)

Decide what to handle yourself, which model to bring in, and how to check the result. Choose a quick pass, a full delivery workflow, or a custom split. Use native delegation in T3 Code or AI Dispatch elsewhere.

> Try “Make sure the CSV export respects the active filters. Who should implement it, and how would someone test it without seeing the code? Just give me the plan.”

### [ui-craft](skills/ui-craft/SKILL.md)

Refine a working interface when there's no fixed mockup. Trace the main task, give secondary controls a home, and check the result with real content, a narrow window, and a failed action.

> Try “The export dialog feels crowded. Keep every option and make the default path obvious.”

### [party-review](skills/party-review/SKILL.md)

Review an existing change, design, or plan from three independent perspectives. Check disputed findings against the original requirement and report which reviewers actually ran. Works with native subagents or an approved dispatcher. A single-agent pass is labeled separately.

> Try “Review this patch against the original issue. Reproduce any blocking finding and leave the code untouched.”

### [image-to-design](skills/image-to-design/SKILL.md)

Turn a reference screenshot into a design spec, an evidence log, and a prompt for reconstruction. The agent reads the image. A bundled Bun 1.3+ script renders and checks the files offline.

> Try “Extract the design language from this screenshot. Mark anything we can’t tell from a still image.”

### [poster](skills/poster/SKILL.md)

Turn notes, data, or a report into a mobile poster. Poster picks a style based on the material, or you can choose one of 14 styles or supply a reference image. Keep the editable HTML and export a full-height PNG locally with Node.js 22+, Playwright, and Chromium.

> Try “Turn this weekly report into a phone-sized poster. Lead with what shipped, keep the open issues visible, and label the units on every chart.”

### [shopping-advisor](skills/shopping-advisor/SKILL.md)

Compare equivalent products, check what the warranty covers, and separate confirmed discounts from conditional offers. An optional Node.js 18+ script compares order totals and unit prices.

> Try “I need one box. Does the two-pack still make sense after shipping?”

### [research-propose](skills/research-propose/SKILL.md)

Compare options against the same constraints, trace claims to their sources, and identify the smallest experiment that could change the recommendation.

### [doc-writer](skills/doc-writer/SKILL.md)

Turn rough notes into a guide, handoff, or decision memo. Keep the next action visible and label any step that still needs verification.

### [eli5](skills/eli5/SKILL.md)

Explain a technical concept with an HTML diagram. Walk the reader through one concrete example and keep the vocabulary they’ll need later.

### [notify](skills/notify/SKILL.md)

Send non-blocking, runtime-aware task notifications from coding agents or automation hooks (Telegram, Feishu, Bark, ServerChan) with automatic provider/session attribution, deduplication, and JSONL auditing. Runs directly on Node.js (`.mjs`, zero dependencies).

### skill-reflection

Metacognitive introspection tool. Examines any skill's execution process from a third-eye perspective to discover cognitive blind spots.

**Four-layer framework**: Observe (What) → Analyze (Why) → Reflect (So What) → Suggest (Now What)

> Output is analysis reports only — no automatic modifications.

### team-compete

Competitive multi-team proposal review. Three differentiated teams produce independent proposals in parallel, then an isolated expert reviewer scores and merges the best solution.

**Team differentiation**:
- Team 1: Pragmatic & stable
- Team 2: User experience maximalist
- Team 3: Minimalist & disruptive

### doubao-exporter

Export Doubao public share threads (`doubao.com/thread/...`) to Markdown with optional image download.

**Core workflow**: Fetch SSR HTML via HTTP → Parse `data-fn-args` JSON → Extract messages/images → Filter empty messages by default → Generate Markdown output

## Installation

From the repository root, choose a skill directory and copy it with its supporting files. Change `distill` to the skill you want. If your agent already has a skill with the same name, especially `skill-creator`, compare the two before installing.

```bash
skill=distill
target="$HOME/.claude/skills"
if [ -e "$target/$skill" ] || [ -L "$target/$skill" ]; then
  echo "Already exists: $target/$skill"
else
  mkdir -p "$target" && cp -R "skills/$skill" "$target/"
fi
```

## License

MIT
