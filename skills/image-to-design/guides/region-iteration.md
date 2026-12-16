# Region Iteration Guide

`image-to-design` 的复刻验收不能只看整图。整图会掩盖小控件、按钮、图标、行高和局部间距错误；这些恰好是 UI 复刻最容易失败的地方。

## 核心原则

- 先看结构，再看区域，再看控件。
- 复刻不是“气质像”，而是主要区域的布局、密度、组件语法都能站住。
- 静态图片无法证明 hover、responsive、motion；不要把这些写成已验证。
- 任何一轮迭代都必须留下 `comparison.md`，记录上一版问题和下一版修正。
- full-reconstruction 模式至少两轮：第一轮建立结构，第二轮必须基于区域 contact sheet 修正可见差异。
- 不要覆盖旧版本。`v1`、`v2` 的 HTML、PNG、contact sheet 和裁图片段都要保留，方便追责和回放。
- 水印、时间戳、平台标记和截图流转痕迹不是设计语言。可以在 evidence 或 comparison 里说明它们存在，但复刻图默认忽略，不要用“安全水印”替代。

## 区域切分

按参考图类型裁 4-8 个区域。常见 UI 截图至少包含：

- Global frame：窗口外框、背景、整体分栏比例。
- Navigation / sidebar：导航项、账号区、状态计数、底部卡片。
- Main list / content stream：列表行高度、选中态、头像/图标、预览文字。
- Header / toolbar：按钮结构、图标、shortcut badge、间距和对齐。
- Primary content card：核心摘要卡、AI 卡、hero 卡或主信息区。
- Details / dense text：bullet list、引用块、表格、代码块、正文密度。
- Icon and control sheet：所有小图标、按钮、输入框、tab、badge 的集合区域。

如果原图已经落盘，必须同时裁原图和复刻图，并生成 side-by-side contact sheet。只有复刻图可用时，也要裁复刻图自查，但必须标注“缺少原图 side-by-side”。

## 控件语法检查

区域 review 必须单独检查：

- 图标是否是成体系的线性/填充风格；不要用字符、emoji 或随手画的几何块冒充 UI 图标。
- 品牌/服务 logo 是否需要近似资产；若无法复刻，写成“generic placeholder”，不要让错误图标像 bug。
- 图标和 logo 必须标注还原等级：`exact asset`、`library match`、`approximate SVG`、`generic placeholder`、`intentionally omitted`。
- 按钮是否保留原图结构：icon、label、shortcut badge、border、radius、height、padding、active/secondary 层级。
- 输入框是否保留 icon、placeholder、shortcut hint、边框和内边距。
- 列表行是否保留 avatar/icon、sender、subject、preview、tag、time 的 anatomy。
- 卡片是否保留标题行、辅助 label、图标位置、背景纹理和内边距。

## 自检修复循环

每轮都按同一个闭环执行：

1. 截取当前复刻整图。
2. 同时裁原图和复刻图，生成 side-by-side contact sheet。
3. 用视觉能力逐区找差异，不要只写主观“接近”。
4. 把差异翻译成可执行修复，例如尺寸、对齐、层级、阴影、图标语法、按钮 anatomy。
5. 修改复刻产物。
6. 重新截图和裁图。

至少保留两轮：

- `v1`：首版复刻。目标是整体结构和主要组件成立。
- `v2`：基于 `region-review/v1` 的修正版。目标是修掉最明显的区域差异，尤其是 icon、button、input、badge、list row/card anatomy。

如果 `v2` 仍有明显结构错误，不能宣布完成；继续 `v3`，并在 `comparison.md` 写清为什么两轮还不够。

第二轮不是形式要求，必须证明结果变化：

- 每个主要区域都要标注 `improved`、`unchanged` 或 `regressed`。
- `v2` 必须做退化检查：修复某一区域后，确认没有引入布局漂移、文字变粗、卡片错位、背景变脏、层级变硬等新问题。
- 如果 `v2` 只是“有改动”但没有可见提升，不能算完成；继续下一轮或明确 blocker。

## 项目内复刻检查

如果复刻目标是某个已有项目，区域 review 还要检查实现方式是否符合项目边界：

- 每个区域是否优先映射到了已有公共组件或原子组件。
- Tailwind 局部样式是否只作用在当前页面、wrapper 或业务局部组件上。
- 是否误改了公共组件默认样式、全局 token、全局 CSS 或通用 variant。
- 图标、button、input、badge、tab、card 是否使用了项目已有组件库和图标库。
- 没有匹配组件时，是否说明了为什么新建局部组件，而不是直接复制一套孤立 UI。

## 迭代记录格式

在 run 目录记录：

```text
reconstruction/
  v1/
    index.html
    reconstruction.png
  v2/
    index.html
    reconstruction.png
  region-review/
    v1/contact-sheet.png
    v2/contact-sheet.png
    v1/crops/
    v2/crops/
  comparison.md
```

`comparison.md` 至少写：

- Chain：从 DESIGN.md 到复刻图的实际路径。
- Preserved：哪些主结构保住了。
- Version issues：每一版暴露的问题。
- Version fixes：下一版具体改了什么。
- Improvement verdict：逐区域说明 `v2` 相比 `v1` 是 improved / unchanged / regressed。
- Regression check：说明第二轮有没有引入新问题。
- Icon/logo fidelity：列出关键图标和 logo 的还原等级。
- Watermark handling：说明水印是否被识别，并确认复刻图已忽略水印。
- Remaining differences：还没解决的差异。
- External comparison status：外部产品是否已跑；没跑要写阻断原因。

## Stop Rule

不要因为一版“整体像”就停止。至少跑：

1. 整图 review。
2. 区域 contact sheet review。
3. 控件语法 review。
4. 第一轮针对区域问题的修正。
5. 第二轮重新截图、重新裁图、重新 review，并修正剩余最明显差异。

如果用户明确说“不像”，优先相信区域问题还没被看到，先裁图再辩解。
