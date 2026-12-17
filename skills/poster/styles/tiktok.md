# 霓虹错位

纯黑底，白色粗标题。用 `text-shadow: -2px 0 #69c9d0, 2px 0 #ee1d52` 给短标题做青红色差。正文和小字保持单色。

- 主数字用 48–72px 粗体，单位贴近数值。榜单序号和指标各占固定的一列。
- 在关键条目左侧放一段青色短线，红底标签只标出需要强调的变化。
- 需要扫描纹理时，在留白处使用低透明度的重复线性渐变，避开细字和小数点。

```css
:root {
  --bg:              #000000;
  --bg-card:         rgba(255, 255, 255, 0.05);
  --bg-card-hover:   rgba(255, 255, 255, 0.08);
  --tiktok-cyan:     #69C9D0;
  --tiktok-red:      #EE1D52;
  --text-primary:    #FFFFFF;
  --text-secondary:  rgba(255, 255, 255, 0.6);
  --text-tertiary:   rgba(255, 255, 255, 0.35);
  --border-cyan:     rgba(105, 201, 208, 0.3);
  --border-red:      rgba(238, 29, 82, 0.3);
  --border-white:    rgba(255, 255, 255, 0.08);
  --font-body: Inter, 'Noto Sans SC', 'PingFang SC', Helvetica, Arial, sans-serif;
  --text-xs:    11px;
  --text-sm:    13px;
  --text-base:  15px;
  --text-lg:    20px;
  --text-xl:    28px;
  --text-hero:  48px;
  --text-mega:  64px;
  --pad-h:       16px;
  --pad-section: 12px;
  --radius:       4px;
  --glow-cyan:   0 0 12px rgba(105, 201, 208, 0.6);
  --glow-red:    0 0 12px rgba(238, 29, 82, 0.6);
  --glow-cyan-strong: 0 0 20px rgba(105, 201, 208, 0.8), 0 0 40px rgba(105, 201, 208, 0.3);
  --glitch-shadow: -2px 0 #EE1D52, 2px 0 #69C9D0;
  --card-glow: 0 0 10px rgba(105, 201, 208, 0.25), inset 0 0 10px rgba(105, 201, 208, 0.03);
}
```
