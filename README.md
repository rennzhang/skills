# Claude Code Skills

A collection of custom skills for [Claude Code](https://docs.anthropic.com/en/docs/agents-and-tools/claude-code/overview).

## Skills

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

### [shopping-advisor](skills/shopping-advisor/SKILL.md)

Compare equivalent products, check what the warranty covers, and separate confirmed discounts from conditional offers. An optional Node.js 18+ script compares order totals and unit prices.

> Try “I need one box. Does the two-pack still make sense after shipping?”

### [research-propose](skills/research-propose/SKILL.md)

Compare options against the same constraints, trace claims to their sources, and identify the smallest experiment that could change the recommendation.

### [doc-writer](skills/doc-writer/SKILL.md)

Turn rough notes into a guide, handoff, or decision memo. Keep the next action visible and label any step that still needs verification.

### [eli5](skills/eli5/SKILL.md)

Explain a technical concept with an HTML diagram. Walk the reader through one concrete example and keep the vocabulary they’ll need later.

### doc-reviewer

Technical document deep review & optimization. Treats review comments as hypotheses to verify against actual code, not commands to blindly follow.

**Core workflow**: Classify suggestions → Verify against code (Grep/Read) → Accept / Partially accept / Reject → Apply minimal fixes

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

Copy any skill folder into your `~/.claude/skills/` directory:

```bash
cp -r skills/ui-craft ~/.claude/skills/
cp -r skills/party-review ~/.claude/skills/
cp -r skills/image-to-design ~/.claude/skills/
cp -r skills/shopping-advisor ~/.claude/skills/
cp -r skills/research-propose ~/.claude/skills/
cp -r skills/doc-writer ~/.claude/skills/
cp -r skills/eli5 ~/.claude/skills/
cp -r skills/doc-reviewer ~/.claude/skills/
cp -r skills/skill-reflection ~/.claude/skills/
cp -r skills/team-compete ~/.claude/skills/
cp -r skills/doubao-exporter ~/.claude/skills/
```

## License

MIT
