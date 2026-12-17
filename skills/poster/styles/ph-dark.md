# 黑橙极夜

深灰底配白色文字，用少量高饱和橙突出排行或关键数值。卡片靠亮度差分层，圆角统一为 5px。

- 主数字用 32–48px 等宽粗体，橙色标签配深色字，次级说明用浅灰。
- 比较条使用同一基准，橙色条高 3–4px，数值直接标在旁边。数据不足时只展示文字。
- 标题前可放一条宽 24px 的橙色短线，末尾用橙色左边线引出结论。

```css
:root {
  --bg:          #1B1B1B;
  --bg-card:     #282828;
  --bg-raised:   #323232;
  --text-primary:   #FFFFFF;
  --text-secondary: #999999;
  --text-tertiary:  #666666;
  --orange:       #FF9000;
  --orange-dark:  #CC7400;
  --orange-glow:  rgba(255, 144, 0, 0.15);
  --border:       rgba(255, 255, 255, 0.08);
  --font-body: Inter, 'Noto Sans SC', 'PingFang SC', Helvetica, Arial, sans-serif;
  --font-mono: 'JetBrains Mono', 'Courier New', monospace;
  --text-xs:    11px;
  --text-sm:    13px;
  --text-base:  15px;
  --text-lg:    18px;
  --text-xl:    24px;
  --text-hero:  40px;
  --pad-h:       16px;
  --pad-section: 12px;
  --radius:       5px;
  --shadow-orange: 0 0 12px rgba(255, 144, 0, 0.25);
  --shadow-card:   0 2px 8px rgba(0, 0, 0, 0.4);
}
```
