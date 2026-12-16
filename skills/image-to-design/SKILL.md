---
name: image-to-design
description: "当用户给参考图、设计稿、产品截图、海报截图，要求复刻、提取设计系统、\n生成 DESIGN.md、给 GPT Image/Codex/Cursor 复用设计语言，或需要还原成 HTML/PNG/代码并自迭代时使用。"
---

# image-to-design

把参考图转成可审计的设计规格包，并驱动复刻和区域级自迭代：

```text
reference image
  -> analysis.json
  -> DESIGN.md
  -> evidence.md
  -> prompt-guide.md
  -> reconstruction
  -> region review
  -> iteration
```

## 工具与路径

使用 Bun 1.3 或更高版本运行 `scripts/image-to-design.ts`，无需安装第三方包。图片由当前 Agent 分析，脚本只处理本地 JSON 和 Markdown。

下文的 `SKILL_DIR` 指本文件所在目录的绝对路径，调用前按实际安装位置设置。模板、规范和指南相对于该目录解析。输入、输出路径相对于用户的工作目录解析，保持当前工作目录不变。

## 运行模式

按用户意图选择模式，不要把轻量需求拖进完整复刻成本：

### spec-only

用户只要 `DESIGN.md`、设计系统、prompt guide、给 GPT Image/Codex/Cursor 的参考说明时使用。

```text
reference image
  -> analysis.json
  -> DESIGN.md / evidence.md / prompt-guide.md
  -> validate-run
```

完成标准：

- 必须产出 `analysis.json`、`DESIGN.md`、`evidence.md`、`prompt-guide.md`。
- 必须跑 `validate-run`。
- 自检两轮只检查规格质量：第一轮看结构和 evidence，第二轮看脱敏、estimated/unknown 和下游可执行性。
- 不要求 HTML、PNG、截图、区域裁图。

### full-reconstruction

用户要复刻、还原、HTML/PNG/代码产物、或验证复刻效果时使用。

```text
spec-only
  -> reconstruction/v1
  -> region-review/v1
  -> reconstruction/v2
  -> region-review/v2
  -> comparison.md
```

完成标准：

- 必须先满足 `spec-only`。
- 必须读取 `guides/region-iteration.md`。
- 必须保留至少两轮复刻目录和区域对照：`v1`、`v2`，不要只覆盖同一个 `v1`。
- 每一轮都必须用原图和复刻图做 side-by-side 区域比对；如果原图缺失，必须标注 blocker。
- 每轮必须写清 `vN issue`、`vN fix`、remaining differences。
- `v2` 必须证明相对 `v1` 的可见提升：逐区域标注 `improved`、`unchanged` 或 `regressed`，并做退化检查。
- 图标和 logo 必须标注还原等级：`exact asset`、`library match`、`approximate SVG`、`generic placeholder`、`intentionally omitted`。
- 水印、时间戳、平台标记和截图流转痕迹默认忽略，不进入复刻图；只在 evidence/comparison 中说明。
- 区域至少覆盖 navigation/sidebar、main list/content 或 main content/cards、header/toolbar、primary card、details/dense text、icon/control sheet；没有对应区域时写明不适用原因。
- 自检必须由当前 agent 视觉能力完成：先看整图，再看区域 contact sheet，再看 icon/button/input/badge/list row/card anatomy。
- 如果用户指定要在某个项目里复刻，必须先做项目侦察，再写代码：识别技术栈、路由结构、样式方案、Tailwind 配置、组件库、公共组件目录、图标库和现有页面范式。
- 项目内复刻优先复用公共组件；没有匹配时使用项目已有原子组件或局部 Tailwind 组合。
- 默认不得为了单张设计稿修改公共组件的全局样式或默认 variant；需要差异样式时在调用处用 `className`、wrapper、slot、局部组合或新建业务局部组件承接。
- 只有用户明确要求沉淀为通用组件，且确认影响范围后，才允许修改公共组件。

### evolve

用户要求对比 getdesign.md、Mohtasham/getdesign、外部产品、多模型结果、失败案例，目的是升级本 skill 的识图、复刻和区域自检规则时使用。

```text
full-reconstruction or spec-only
  -> comparison/getdesign-product.md
  -> comparison/codex-review.md
  -> comparison/delta.md
  -> proposed skill changes
```

完成标准：

- 外部结果必须作为独立 comparison artifact，不能污染核心 run。
- 对比结论必须说明对方强在哪里、弱在哪里、哪些规则要吸收回本技能。
- 只把可复用规则吸收回 skill / guide / prompt / schema；不要把单个 case 的硬编码细节写成通用规则。
- 如果外部产品需要登录、额度或无法访问，必须明确 blocker，不能冒充已对比。

## 触发条件

- 用户说提取设计稿规范：`提取这张图片设计稿的规范`、`提取设计稿规范`、`设计说明`、`DESIGN.md`、`从图片提取设计系统`、`参考图转设计规范`。
- 用户说还原或复刻设计稿：`还原这张图片设计稿`、`复刻这个图片设计稿`、`帮我还原设计稿`、`完整链路复刻`、`复刻模式`。
- 用户给设计稿/截图/海报图片，要求复刻、临摹、优化生图 prompt。
- 用户说直接给图片生图复刻效果差，需要中间设计规格。
- 用户说进化本能力：`复盘设计还原失败`、`把失败经验沉淀回规则`、`进化设计还原流程`、`对比 getdesign 后升级 skill`。

## 边界

P0 只支持图片识图。不要抓 URL，不接 Daytona，不调用 getdesign.md 私有服务，不自动安装 VoltAgent 模板。

外部对比可以做，但必须作为独立 comparison artifact：

```text
tmp/image-to-design-runs/<slug>/comparison/
  getdesign-product.md
  codex-review.md
  delta.md
```

## 路由决策

```text
用户要从参考图提取设计规格
  → image-to-design spec-only

用户要最终生成海报 / PNG / HTML
  → image-to-design full-reconstruction；如需生成海报，可把 DESIGN.md 作为风格输入交给可用的海报工具

用户只要照着参考图直接做一次图，不需要沉淀规格
  → 可以直接使用当前可用的图像工具临摹

用户要 URL / 官网转 DESIGN.md
  → P0 明确不支持；可先做外部调研/对比，不能冒充本技能已支持

用户要求对比 getdesign.md 或 Mohtasham/getdesign
  → image-to-design evolve；产物放入 comparison/，结论写 delta.md；核心 run 仍以本技能证据包为准

用户要求“把这次失败经验沉淀回规则”“进化这个 skill”“复盘复刻为什么不像”
  → image-to-design evolve；先定位可复用差异，再改 skill / guide / prompt / schema
```

## 执行流程

1. 确认或创建 run 目录：`tmp/image-to-design-runs/<slug>/`。
2. 若有图片文件路径，复制为 `input.png`；若只有对话附件，先用视觉能力分析，并在 evidence 里标注 `reference.png` 待补。
3. 读取 `templates/image-analysis-prompt.md`。
4. 若要产出复刻图或验证复刻效果，读取 `guides/region-iteration.md`。
5. 用当前 agent 的视觉能力输出 `analysis.json`，遵守 `schemas/image-analysis.schema.json`。dense UI 必须写 `prompt_guide.region_review_plan`，覆盖 navigation/sidebar、list/queue/table、header/toolbar、detail/content、dense text、icon/control。
6. 运行确定性渲染：

```bash
bun "$SKILL_DIR/scripts/image-to-design.ts" render \
  --analysis <analysis.json> \
  --out-dir tmp/image-to-design-runs/<slug>
```

7. 运行校验：

```bash
bun "$SKILL_DIR/scripts/image-to-design.ts" validate-run tmp/image-to-design-runs/<slug>
```

8. 自检至少两轮：
   - 第一轮看结构：9 个 section、evidence、prompt-guide 是否齐。
   - 第二轮看质量：是否脱敏、是否把估算伪装成精确 CSS、是否适合 GPT Image/Codex 消费。
9. 若做复刻验收，必须按区域裁图自迭代：
   - 不能只看整图。
   - 至少做两轮：`v1 -> region-review/v1 -> v2 -> region-review/v2`。
   - 不要覆盖 `v1`；每轮保留独立 HTML、PNG、contact sheet 和裁图片段。
   - 至少裁 `navigation/sidebar`、`main list/content`、`header/toolbar`、`primary card`、`details/dense text`、`icon/control sheet`。
   - 对 icon、button、input、badge、list row anatomy 做单独检查。
   - 每轮在 `reconstruction/comparison.md` 记录 `vN issue` 和 `vN fix`。
10. 若用户指定目标项目或代码目录，先做项目侦察并记录到 run 目录：
   - `project-recon.md`：技术栈、框架、路由、Tailwind/样式方案、组件库、图标库、公共组件目录、可复用组件清单。
   - `implementation-plan.md`：哪些区域用公共组件，哪些用原子组件或局部 Tailwind，哪些视觉差异不能改公共组件。
   - 禁止直接改公共组件默认样式；除非用户明确批准“沉淀为通用组件”。
11. 若用户要求独立复核，且有可用的审查工具，按授权范围检查 DESIGN.md 的可复用性、估算值、脱敏和证据完整性。未经允许不要上传原图或运行目录。

## 输出标准

合格 run 必须包含：

- `analysis.json`
- `DESIGN.md`
- `evidence.md`
- `prompt-guide.md`

合格内容必须满足：

- 静态图片看不出的响应式、hover、motion、精确 CSS 都写入 unknown。
- 图片中真实账号、姓名、金额、日期、邮件正文等内容不进入复刻 prompt。
- `DESIGN.md` 能指导下游 agent 重建视觉语言，而不是描述图片故事。
- `prompt-guide.md` 可以直接喂给 GPT Image / Codex / Cursor。
- 复刻验收必须至少两轮区域级 review；只看整图或只修一轮不算完成。
- 控件密集 UI 必须检查 icon / button / input / badge / list row anatomy，不能用字符或随手几何图形冒充图标体系。

## 快速验证

在工作目录中运行下列命令。内置样本是虚构的阅读界面，仅用于检查渲染和校验流程。

```bash
out_dir="$(mktemp -d)"
bun "$SKILL_DIR/scripts/image-to-design.ts" render --analysis "$SKILL_DIR/samples/reader.json" --out-dir "$out_dir"
bun "$SKILL_DIR/scripts/image-to-design.ts" validate-run "$out_dir"
```
