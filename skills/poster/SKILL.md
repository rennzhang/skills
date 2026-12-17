---
name: poster
description: "把已有文案、报告或数据做成手机海报、信息长图或分享卡片，交付可编辑 HTML 和 PNG。支持参考图排版和多轮改图。Use for mobile posters, share cards and report graphics from supplied material."
---

# Poster

先确定读者看完要记住什么。用原材料中的一句话或一个带单位的数字做主标题，让其余信息按阅读顺序解释它。保留用户指定的原文、事实、时间范围、分母和限制条件。引用和推测要能分清，缺失的数据保留为未知。

## 选版式

用户指定风格时直接使用。给了参考图或设计规范时，按[参考图指南](guides/reference.md)提取版式。其余情况由你读完材料后自行选择，非交互调用也一样。

先找出读者最值得带走的一件事。证据是一组差距，就让读者一眼看出差多少。证据是一次意外，就把预期和实际发生的事放在一起。根据内容的语气、信息密度和阅读顺序选风格，重新组织标题、图形和留白。选用的风格 ID 和一句具体理由放在交付说明里。删掉无助于理解的字段，保留影响结论的限制条件。

先读[排版与检查](styles/_principles.md)，再读选中的一份指南。下面的名称是风格 ID，每份指南包含布局建议和可直接复用的 CSS 变量。

| 视觉方向 | 可选风格 |
| --- | --- |
| 手写便签、知识整理 | [techo-journal](styles/techo-journal.md) · [notion-card](styles/notion-card.md) |
| 白底简报、蓝白工作报告 | [minimal-tech](styles/minimal-tech.md) · [lark](styles/lark.md) |
| 等宽终端、深紫清单、命令面板 | [geek-terminal](styles/geek-terminal.md) · [linear](styles/linear.md) · [raycast](styles/raycast.md) |
| 数据对照、报刊评论 | [business-data](styles/business-data.md) · [economist](styles/economist.md) |
| 发布会大字、蓝紫渐变、暖纸长图 | [apple-keynote](styles/apple-keynote.md) · [stripe](styles/stripe.md) · [claude-design](styles/claude-design.md) |
| 黑橙排行、霓虹错位 | [ph-dark](styles/ph-dark.md) · [tiktok](styles/tiktok.md) |

## 制作与交付

1. 在用户工作目录创建本次输出目录，默认使用 `poster/<主题>/`。把所需图片放在旁边的 `assets/` 子目录，写出静态 `poster.html`。将材料中的文本按 HTML 转义。只渲染自己生成或已检查的文件。
2. 让 `SKILL_DIR` 指向本文件所在目录的绝对路径。在可信的工作目录运行[导出脚本](scripts/render.mjs)。输入和输出相对当前工作目录解析，示例中的路径按实际位置替换。

   ```bash
   node "$SKILL_DIR/scripts/render.mjs" --input "poster/weekly/poster.html" --output "poster/weekly/poster.png"
   ```

   PNG 导出需要 Node.js 22+、工作目录或技能目录可用的 `playwright` 包及其配套 Chromium。默认宽度为 375 CSS px、倍率为 3，输出宽 1125 像素。可用 `--width 440 --scale 2` 调整。高度随内容变化。缺少环境时交付已写好的 HTML 和素材，说明 PNG 导出的具体阻塞。安装软件或使用付费服务前先取得授权。
3. 打开 PNG，从首屏到页脚检查可读性，逐项核对关键数字、单位、顺序和图片。发现问题就修改 HTML 再导出。用户只要 HTML 时可跳过 PNG。交付文件路径和实际检查结果，注明仍缺的材料。
4. 后续改图沿用上一版 HTML 和素材，只改用户点名的部分。默认另存新版本，保留可回看版本。

## 试跑示例

在已配好渲染环境的工作目录用[读书会样例](samples/book-club.html)检查导出。打开成图，确认宽度为 1125 像素，标题、集合时间、地点和底部的带书提示均完整。

```bash
node "$SKILL_DIR/scripts/render.mjs" --input "$SKILL_DIR/samples/book-club.html" --output "poster/book-club.png"
```

## 由其他任务调用

调用方提供本轮可展示的材料和边界，执行技能的 Agent 选风格、编排内容并制作 HTML。导出脚本只接收完成的 HTML。

```json
{
  "input": "reports/weekly.md",
  "brief": "分别标明任务数和评审次数，保留未知费用。",
  "width": 375,
  "output_path": "poster/weekly/",
  "non_interactive": true
}
```

`input` 可以是文案、结构化数据或文件路径。可选的 `style` 指定风格 ID，省略或填 `auto` 时自行选择。`scene` 指定内容顺序，`brief` 指定额外约束，二者均可省略。`output_path` 是输出目录。

在非交互模式下直接执行。缺少材料、材料不可读或指定风格无法识别时，返回具体原因。保持调用方指定的风格和材料版本。失败后可从已生成的 HTML 重新导出，向调用方报告实际产物和待解决的问题。

调用方提供导出环境并要求返回排版稿时，按约定返回 `style`、`reason` 和 `html`，由调用方保存和导出。此时可省略 `output_path`。自行写文件时需要明确输出目录。
