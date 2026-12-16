#!/usr/bin/env bun
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";


const REQUIRED_SECTIONS = [
  "## 1. Visual Theme & Atmosphere",
  "## 2. Color Palette & Roles",
  "## 3. Typography Rules",
  "## 4. Component Stylings",
  "## 5. Layout Principles",
  "## 6. Depth & Elevation",
  "## 7. Interaction & Motion",
  "## 8. Responsive Behavior",
  "## 9. Agent Prompt Guide",
];

const EMPTY_MARKERS = new Set(["", "n/a", "na", "none", "null", "tbd", "todo", "unknown", "未观察到", "未确认"]);
const TYPOGRAPHY_FIELDS = ["role", "family", "size", "weight", "line_height", "confidence"];
const DENSE_REGION_GROUPS: Record<string, string[]> = {
  "navigation/sidebar": ["navigation", "sidebar", "nav", "account"],
  "list/queue/table": ["list", "queue", "table", "row"],
  "header/toolbar": ["header", "toolbar", "search", "breadcrumb"],
  "detail/content": ["detail", "content", "reader", "main"],
  "dense text": ["dense text", "body", "copy", "paragraph", "quote"],
  "icon/control": ["icon/control", "icon", "button", "badge", "tag"],
};
const REGION_REVIEW_DIMENSIONS = [
  "alignment",
  "anatomy",
  "border",
  "color",
  "corner",
  "fill",
  "gutter",
  "height",
  "hierarchy",
  "indentation",
  "line height",
  "metadata",
  "padding",
  "placement",
  "radius",
  "rhythm",
  "selected",
  "sizing",
  "spacing",
  "state",
  "stroke",
  "typography",
  "width",
];

type Dict = Record<string, unknown>;

interface ExecuteResult {
  code: number;
  payload: unknown;
}

function isRecord(value: unknown): value is Dict {
  return Boolean(value && typeof value === "object" && !Array.isArray(value));
}

function asRecord(value: unknown): Dict {
  return isRecord(value) ? value : {};
}

function asList(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function text(value: unknown): string {
  return typeof value === "string" ? value : value === undefined || value === null ? "" : String(value);
}

function meaningfulText(value: unknown, minLen = 8): boolean {
  if (typeof value !== "string") return false;
  const valueText = value.trim();
  if (EMPTY_MARKERS.has(valueText.toLowerCase())) return false;
  return valueText.length >= minLen;
}

function meaningfulItems(value: unknown, minItems: number, minLen = 8): boolean {
  if (!Array.isArray(value)) return false;
  let count = 0;
  for (const item of value) {
    if (meaningfulText(item, minLen)) count += 1;
    else if (isRecord(item) && Object.values(item).some((entry) => meaningfulText(entry, minLen))) count += 1;
    else if (Array.isArray(item) && item.some((entry) => meaningfulText(entry, minLen))) count += 1;
  }
  return count >= minItems;
}

function requireFields(data: Dict, fields: string[]): string[] {
  return fields.filter((field) => {
    const value = data[field];
    return value === undefined || value === null || value === "" || (Array.isArray(value) && value.length === 0) || (isRecord(value) && Object.keys(value).length === 0);
  });
}

export function readAnalysis(path: string): Dict {
  const data = JSON.parse(readFileSync(path, "utf8"));
  if (!isRecord(data)) throw new Error("analysis JSON must be an object");
  return data;
}

export function validateAnalysis(data: Dict): string[] {
  const problems = requireFields(data, [
    "meta",
    "subject",
    "canvas",
    "visual_theme",
    "palette",
    "typography",
    "components",
    "layout",
    "depth",
    "interaction",
    "evidence",
    "prompt_guide",
  ]);
  const colors = asList(asRecord(data.palette).colors);
  if (!colors.length) problems.push("palette.colors");
  const components = asList(data.components);
  if (components.length < 3) problems.push("components >= 3");
  const evidence = asRecord(data.evidence);
  if (!Array.isArray(evidence.unknown)) problems.push("evidence.unknown");
  if (!evidence.estimated) problems.push("evidence.estimated nonempty");
  if (!evidence.privacy_notes) problems.push("evidence.privacy_notes nonempty");
  problems.push(...validateImageOnlyContract(data));
  problems.push(...validateQualityContract(data));
  return problems;
}

function validateQualityContract(data: Dict): string[] {
  const problems: string[] = [];
  const subject = asRecord(data.subject);
  if (!meaningfulText(subject.name, 3)) problems.push("subject.name meaningful");
  if (!meaningfulText(subject.category, 6)) problems.push("subject.category meaningful");
  if (!meaningfulText(subject.summary, 30)) problems.push("subject.summary meaningful");

  const canvas = asRecord(data.canvas);
  const densityText = text(canvas.density).toLowerCase();
  const categoryText = text(subject.category).toLowerCase();
  const denseUi = ["dense", "high information", "dashboard", "workbench", "productivity", "console"].some((word) => `${densityText} ${categoryText}`.includes(word));
  const requiredRegions = denseUi ? 3 : 2;
  if (!meaningfulItems(canvas.major_regions, requiredRegions, 8)) problems.push(`canvas.major_regions >= ${requiredRegions}`);

  const theme = asRecord(data.visual_theme);
  if (!meaningfulText(theme.summary, 40)) problems.push("visual_theme.summary meaningful");
  if (!meaningfulItems(theme.traits, 4, 10)) problems.push("visual_theme.traits >= 4");

  const palette = asRecord(data.palette);
  if (!meaningfulText(palette.philosophy, 30)) problems.push("palette.philosophy meaningful");
  const colors = asList(palette.colors);
  if (colors.length < 4) problems.push("palette.colors >= 4");
  colors.forEach((raw, index) => {
    const color = asRecord(raw);
    if (!/^#[0-9A-Fa-f]{6}$/.test(text(color.hex))) problems.push(`palette.colors[${index}].hex must be #RRGGBB`);
    if (!meaningfulText(color.role, 6)) problems.push(`palette.colors[${index}].role meaningful`);
    if (!meaningfulText(color.where, 6)) problems.push(`palette.colors[${index}].where meaningful`);
  });

  const typography = asRecord(data.typography);
  if (!meaningfulText(typography.summary, 30)) problems.push("typography.summary meaningful");
  const hierarchy = asList(typography.hierarchy);
  if (!meaningfulItems(hierarchy, 3, 2)) problems.push("typography.hierarchy >= 3");
  hierarchy.forEach((raw, index) => {
    const item = asRecord(raw);
    for (const field of TYPOGRAPHY_FIELDS) {
      const minLen = field === "weight" || field === "confidence" ? 1 : 3;
      if (!meaningfulText(item[field], minLen)) problems.push(`typography.hierarchy[${index}].${field} meaningful`);
    }
  });
  if (!meaningfulItems(typography.principles, 2, 10)) problems.push("typography.principles >= 2");

  const layout = asRecord(data.layout);
  if (!meaningfulText(layout.grid, 20)) problems.push("layout.grid meaningful");
  if (!meaningfulItems(layout.principles, 3, 10)) problems.push("layout.principles >= 3");
  if (!meaningfulItems(layout.spacing_scale, 3, 3)) problems.push("layout.spacing_scale >= 3");

  const components = asList(data.components);
  const minComponents = denseUi ? 5 : 3;
  if (components.length < minComponents) problems.push(`components >= ${minComponents} for this UI density`);
  components.forEach((raw, index) => {
    const component = asRecord(raw);
    if (!meaningfulText(component.name, 3)) problems.push(`components[${index}].name meaningful`);
    if (!meaningfulItems(component.observations, 2, 10)) problems.push(`components[${index}].observations >= 2`);
    if (!meaningfulItems(component.do, 2, 10)) problems.push(`components[${index}].do >= 2`);
    if (!meaningfulItems(component.dont, 2, 10)) problems.push(`components[${index}].dont >= 2`);
  });

  const depth = asRecord(data.depth);
  if (!meaningfulText(depth.philosophy, 30)) problems.push("depth.philosophy meaningful");
  if (!meaningfulItems(depth.levels, 2, 1)) problems.push("depth.levels >= 2");

  const interaction = asRecord(data.interaction);
  if (!meaningfulItems(interaction.visible_affordances, 3, 10)) problems.push("interaction.visible_affordances >= 3");
  if (!meaningfulItems(interaction.unknowns, 2, 10)) problems.push("interaction.unknowns >= 2");

  const prompt = asRecord(data.prompt_guide);
  if (!meaningfulItems(prompt.quick_colors, 3, 6)) problems.push("prompt_guide.quick_colors >= 3");
  if (!meaningfulItems(prompt.example_prompts, 2, 40)) problems.push("prompt_guide.example_prompts >= 2");
  if (!meaningfulItems(prompt.iteration_tips, 3, 20)) problems.push("prompt_guide.iteration_tips >= 3");
  if (denseUi) {
    const regionPlan = asList(prompt.region_review_plan);
    if (!meaningfulItems(regionPlan, Object.keys(DENSE_REGION_GROUPS).length, 20)) problems.push(`prompt_guide.region_review_plan >= ${Object.keys(DENSE_REGION_GROUPS).length} for dense UI`);
    const regionItems = regionPlan.map((item) => text(item).toLowerCase());
    for (const [label, tokens] of Object.entries(DENSE_REGION_GROUPS)) {
      const candidates = regionItems.filter((item) => tokens.some((token) => item.includes(token)));
      if (!candidates.length) {
        problems.push(`prompt_guide.region_review_plan must cover ${label}`);
        continue;
      }
      const bestDimensionCount = Math.max(...candidates.map((item) => REGION_REVIEW_DIMENSIONS.filter((dimension) => item.includes(dimension)).length), 0);
      if (bestDimensionCount < 2) problems.push(`prompt_guide.region_review_plan[${label}] needs at least 2 concrete review dimensions`);
    }
  }

  const evidence = asRecord(data.evidence);
  if (!meaningfulItems(evidence.observed, 3, 10)) problems.push("evidence.observed >= 3");
  if (!meaningfulItems(evidence.estimated, 2, 10)) problems.push("evidence.estimated >= 2");
  if (!meaningfulItems(evidence.unknown, 1, 10)) problems.push("evidence.unknown >= 1");
  if (!meaningfulItems(evidence.privacy_notes, 1, 10)) problems.push("evidence.privacy_notes >= 1");
  return problems;
}

function validateImageOnlyContract(data: Dict): string[] {
  const problems: string[] = [];
  if (asRecord(data.meta).source_type !== "image") return problems;
  asList(asRecord(data.palette).colors).forEach((raw, index) => {
    const color = asRecord(raw);
    if (color.confidence !== "observed" && color.confidence !== "estimated") problems.push(`palette.colors[${index}].confidence must be observed or estimated`);
    if (color.confidence === "observed") problems.push(`palette.colors[${index}] cannot be observed in image-only P0; use estimated`);
  });
  asList(asRecord(data.typography).hierarchy).forEach((raw, index) => {
    const item = asRecord(raw);
    const size = text(item.size);
    const lineHeight = text(item.line_height);
    if (item.confidence !== "estimated") problems.push(`typography.hierarchy[${index}].confidence must be estimated`);
    if ((size.includes("px") || /\d/.test(lineHeight)) && !`${size} ${lineHeight}`.includes("estimated")) {
      problems.push(`typography.hierarchy[${index}] numeric values must say estimated`);
    }
  });
  asList(data.components).forEach((raw, index) => {
    const component = asRecord(raw);
    if (!component.observations || !component.do || !component.dont) problems.push(`components[${index}] must include observations/do/dont`);
  });
  return problems;
}

function table(headers: string[], rows: unknown[][]): string {
  const cell = (value: unknown) => text(value).replace(/\n/g, " ").replace(/\|/g, "\\|");
  return [`| ${headers.join(" | ")} |`, `| ${headers.map(() => "---").join(" | ")} |`, ...rows.map((row) => `| ${row.map(cell).join(" | ")} |`)].join("\n");
}

function bullets(items: unknown): string {
  const list = asList(items);
  if (!list.length) return "- 未观察到。";
  return list.map((item) => `- ${text(item)}`).join("\n");
}

function renderDesignMd(data: Dict): string {
  const subject = asRecord(data.subject);
  const theme = asRecord(data.visual_theme);
  const palette = asRecord(data.palette);
  const typography = asRecord(data.typography);
  const layout = asRecord(data.layout);
  const depth = asRecord(data.depth);
  const interaction = asRecord(data.interaction);
  const prompt = asRecord(data.prompt_guide);
  const colorRows = asList(palette.colors).map((raw) => {
    const color = asRecord(raw);
    return [`\`${text(color.hex)}\``, color.role, color.where, color.confidence];
  });
  const typeRows = asList(typography.hierarchy).map((raw) => {
    const item = asRecord(raw);
    return [item.role, item.family, item.size, item.weight, item.line_height, item.confidence];
  });
  const componentBlocks = asList(data.components).map((raw) => {
    const component = asRecord(raw);
    return [`### ${text(component.name) || "Component"}`, bullets(component.observations), "", "**Do**", bullets(component.do), "", "**Don't**", bullets(component.dont)].join("\n");
  });
  return [
    `# ${text(subject.name) || "Reference"} Design System`,
    `> Source: ${text(asRecord(data.meta).source_ref) || "unknown"}  \n> Mode: image-first visual extraction. Exact CSS values are unavailable unless explicitly marked observed.`,
    REQUIRED_SECTIONS[0],
    text(theme.summary),
    `### Key Characteristics\n${bullets(theme.traits)}`,
    REQUIRED_SECTIONS[1],
    text(palette.philosophy),
    table(["Hex", "Role", "Where seen", "Confidence"], colorRows),
    REQUIRED_SECTIONS[2],
    text(typography.summary),
    table(["Role", "Family", "Size", "Weight", "Line height", "Confidence"], typeRows),
    `### Principles\n${bullets(typography.principles)}`,
    REQUIRED_SECTIONS[3],
    componentBlocks.join("\n\n"),
    REQUIRED_SECTIONS[4],
    `### Principles\n${bullets(layout.principles)}`,
    `### Grid\n${text(layout.grid) || "未确认。"}`,
    `### Spacing Scale\n${bullets(layout.spacing_scale)}`,
    `### Responsive Unknowns\n${bullets(layout.responsive_unknowns)}`,
    REQUIRED_SECTIONS[5],
    text(depth.philosophy),
    table(["Level", "Use", "Treatment", "Confidence"], asList(depth.levels).map((item) => asList(item))),
    REQUIRED_SECTIONS[6],
    `### Visible Affordances\n${bullets(interaction.visible_affordances)}`,
    `### Unknowns\n${bullets(interaction.unknowns)}`,
    REQUIRED_SECTIONS[7],
    "Static image input only. Treat responsive behavior as unknown unless the reference image visibly contains multiple viewport states.",
    bullets(layout.responsive_unknowns),
    REQUIRED_SECTIONS[8],
    `### Quick Color Reference\n\`\`\`text\n${asList(prompt.quick_colors).map(text).join("\n")}\n\`\`\``,
    `### Example Prompts\n${bullets(prompt.example_prompts)}`,
    `### Region Review Plan\n${bullets(prompt.region_review_plan)}`,
    `### Iteration Guide\n${bullets(prompt.iteration_tips)}`,
  ].join("\n\n") + "\n";
}

function renderEvidenceMd(data: Dict): string {
  const evidence = asRecord(data.evidence);
  return [
    `# Evidence — ${text(asRecord(data.subject).name) || "Reference"}`,
    `## Observed\n${bullets(evidence.observed)}`,
    `## Estimated\n${bullets(evidence.estimated)}`,
    `## Unknown\n${bullets(evidence.unknown)}`,
    `## Privacy Notes\n${bullets(evidence.privacy_notes)}`,
  ].join("\n\n") + "\n";
}

function renderPromptGuide(data: Dict): string {
  const prompt = asRecord(data.prompt_guide);
  return [
    `# Prompt Guide — ${text(asRecord(data.subject).name) || "Reference"}`,
    "## Use This",
    bullets(prompt.example_prompts),
    "## Iterate With",
    bullets(prompt.iteration_tips),
    "## Region Review Plan",
    bullets(prompt.region_review_plan),
    "## Guardrails",
    bullets(asRecord(data.evidence).privacy_notes),
  ].join("\n\n") + "\n";
}

export function renderRun(analysisPath: string, outDir: string): Record<string, unknown> {
  const data = readAnalysis(analysisPath);
  const problems = validateAnalysis(data);
  if (problems.length) throw new Error(`invalid analysis contract: ${problems.join(", ")}`);
  mkdirSync(outDir, { recursive: true });
  const renderedAnalysis = join(outDir, "analysis.json");
  if (resolve(analysisPath) !== resolve(renderedAnalysis)) copyFileSync(analysisPath, renderedAnalysis);
  writeFileSync(join(outDir, "DESIGN.md"), renderDesignMd(data), "utf8");
  writeFileSync(join(outDir, "evidence.md"), renderEvidenceMd(data), "utf8");
  writeFileSync(join(outDir, "prompt-guide.md"), renderPromptGuide(data), "utf8");
  return { out_dir: outDir, files: ["analysis.json", "DESIGN.md", "evidence.md", "prompt-guide.md"] };
}

function validatePrivacyText(path: string): string[] {
  return /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/.test(readFileSync(path, "utf8")) ? [`${path.split("/").pop()} contains email-like text`] : [];
}

function sectionPositions(markdown: string): number[] {
  return REQUIRED_SECTIONS.map((section) => markdown.indexOf(section));
}

export function validateRunDir(runDir: string): string[] {
  const missing = ["analysis.json", "DESIGN.md", "evidence.md", "prompt-guide.md"].filter((name) => !existsSync(join(runDir, name)));
  if (missing.length) return [`missing run files: ${missing.join(", ")}`];
  const problems = validateAnalysis(readAnalysis(join(runDir, "analysis.json")));
  const markdown = readFileSync(join(runDir, "DESIGN.md"), "utf8");
  const positions = sectionPositions(markdown);
  if (positions.some((pos) => pos < 0)) problems.push("missing DESIGN.md required sections");
  if (positions.join(",") !== [...positions].sort((a, b) => a - b).join(",")) problems.push("DESIGN.md sections out of order");
  if (!readFileSync(join(runDir, "evidence.md"), "utf8").includes("## Unknown")) problems.push("evidence.md missing Unknown section");
  for (const name of ["DESIGN.md", "evidence.md", "prompt-guide.md"]) problems.push(...validatePrivacyText(join(runDir, name)));
  return problems;
}

export function validationChecks(): string[] {
  return ["files", "analysis-contract", "quality-contract", "image-only-estimates", "section-order", "evidence", "privacy-text"];
}

function ok(payload: Record<string, unknown> = {}): ExecuteResult {
  return { code: 0, payload: { ok: true, ...payload } };
}

function fail(type: string, message: string, suggestion: string): ExecuteResult {
  return { code: 1, payload: { ok: false, error: { type, message, suggestion, retryable: false } } };
}

function parseFlags(args: string[]): Map<string, string> {
  const values = new Map<string, string>();
  for (let index = 0; index < args.length; index += 1) {
    const token = args[index];
    if (!token.startsWith("--")) throw new Error(`unexpected positional argument: ${token}`);
    const value = args[index + 1];
    if (!value || value.startsWith("--")) throw new Error(`missing value for ${token}`);
    values.set(token.slice(2), value);
    index += 1;
  }
  return values;
}

function helpText(): string {
  return `image-to-design deterministic renderer and validator

Usage:
  image-to-design render --analysis FILE --out-dir DIR
  image-to-design validate-run DIR

Options:
  -h, --help   Show this help (-h and --help are equivalent)
`;
}

export async function execute(argv = process.argv.slice(2)): Promise<ExecuteResult> {
  if (!argv.length || argv.includes("-h") || argv.includes("--help")) return { code: 0, payload: helpText() };
  const [command, ...rest] = argv;
  try {
    if (command === "render") {
      const flags = parseFlags(rest);
      const analysis = flags.get("analysis");
      const outDir = flags.get("out-dir");
      if (!analysis || !outDir) throw new Error("--analysis and --out-dir are required");
      return ok(renderRun(resolve(analysis), resolve(outDir)));
    }
    if (command === "validate-run") {
      const runDir = rest[0];
      if (!runDir || rest.length > 1) throw new Error("usage: image-to-design validate-run <run-dir>");
      const problems = validateRunDir(resolve(runDir));
      if (problems.length) return fail("invalid_run", problems.join(", "), "修复 analysis 或重新 render。");
      return ok({ run_dir: resolve(runDir), checks: validationChecks() });
    }
    throw new Error(`unknown command: ${command}`);
  } catch (error) {
    return fail(command === "render" ? "render_failed" : "invalid_run", error instanceof Error ? error.message : String(error), "检查输入契约和输出目录权限后重试。");
  }
}

export async function main(argv = process.argv.slice(2)): Promise<number> {
  const result = await execute(argv);
  process.stdout.write(typeof result.payload === "string" ? result.payload : `${JSON.stringify(result.payload, null, 2)}\n`);
  return result.code;
}

if (import.meta.main) process.exit(await main());
