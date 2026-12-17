# 深紫色项目清单

深紫黑背景，标题区后方放低透明度紫蓝光晕。用 1px 半透明白边和 8px 圆角把同组内容放在一起。

- 每行左侧放 6px 状态点，中间放标题和说明，右侧对齐短状态文字。窄屏可让说明独占下一行。
- 日期、编号或按键用等宽体。仅给当前重点加 3px 紫色竖线。
- 可在底色上叠加 `radial-gradient(ellipse at 85% 0%, rgba(94,106,210,.22), transparent 48%)`。保持文字区背景均匀。

```css
:root {
  --bg:          #0F0F12;
  --bg-card:     #1C1C26;
  --bg-raised:   #24242E;
  --bg-hover:    rgba(255, 255, 255, 0.04);
  --bg-selected: rgba(94, 106, 210, 0.12);
  --border:      rgba(255, 255, 255, 0.07);
  --border-md:   rgba(255, 255, 255, 0.12);
  --text-primary:   #EDEDF0;
  --text-secondary: #8B8D97;
  --text-tertiary:  rgba(255, 255, 255, 0.3);
  --purple:      #5E6AD2;
  --purple-glow: rgba(94, 106, 210, 0.2);
  --aurora-purple: rgba(94, 106, 210, 0.18);
  --aurora-blue:   rgba(56, 182, 255, 0.12);
  --aurora-teal:   rgba(45, 212, 191, 0.10);
  --urgent:    #E55C5C;
  --high:      #E8804A;
  --medium:    #E5A030;
  --low:       #5E6AD2;
  --no-prio:   #5A5A6A;
  --done:      #4CAF6E;
  --cancelled: rgba(255, 255, 255, 0.25);
  --font-body: Inter, 'Noto Sans SC', -apple-system, BlinkMacSystemFont, sans-serif;
  --font-mono: 'JetBrains Mono', 'Courier New', monospace;
  --text-xs:   11px;
  --text-sm:   13px;
  --text-base: 14px;
  --text-lg:   16px;
  --text-xl:   20px;
  --text-2xl:  28px;
  --pad-h:       16px;
  --pad-section: 12px;
  --radius-sm:    5px;
  --radius-card:  8px;
}
```
