# 手机海报的排版与检查

按读者从上往下看图的顺序写静态 HTML。用 UTF-8、内联 CSS 和本地字体栈。默认画布宽 375 CSS px，左右各留 16–24px。宽度由导出时的视口决定，高度由内容撑开。

```css
*, *::before, *::after { box-sizing: border-box; }
body {
  margin: 0;
  font-family: system-ui, "PingFang SC", "Noto Sans SC", sans-serif;
  font-size: 15px;
  line-height: 1.65;
  overflow-wrap: anywhere;
}
main { display: grid; gap: 20px; padding: 24px 20px; }
main > * { min-width: 0; }
h1, h2, p, figure { margin: 0; }
h1, h2 { line-height: 1.25; }
img { display: block; max-width: 100%; height: auto; }
pre { white-space: pre-wrap; }
```

- 首屏让读者看清主题、结论和范围。正文至少 13px，图注至少 11px，章节标题至少 16px。区块间留 16px 以上，优先删重复文案，保留限定条件。长段落按语义分节。
- 用 Grid 或 Flex 排列正文。让长标签、数字和路径自然换行。避免固定高度、行数截断、省略号和隐藏溢出。绝对定位仅用于装饰，裁切装饰时给它单独的容器。
- 优先用用户提供的可展示素材。需要插图时，先确定它要解释的内容、位置和画幅，再用获准的工具制作。保留本地原图，用相对路径引用。标题和数字用 HTML 排字。离线导出时页面脚本停用，图片和字体均需本地可用。
- 缩到手机宽度看层级和色差，再放大看字形、换行、图例、边缘和尾行。检查字体替换后是否出现方框，长标题是否挤压旁边的数据，最后一节是否完整。用原始材料复核事实，尤其留意百分比、正负号和比较区间。
