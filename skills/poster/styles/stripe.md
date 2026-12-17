# 蓝紫渐变

用深海军蓝到紫色的对角渐变做底，把主标题放在较深的一侧。青色高光沿另一侧斜向延伸。

- 标题左对齐，数字可用白到浅青的渐变。辅助文字用足够明亮的白色。
- 半透明白色卡片配 1px 细边、12px 圆角和 10px 背景模糊。让一组数字共用一张卡片。
- 把装饰光斑放在文字边界外，检查白字和高光的交界。必要时加深该处背景。

```css
:root {
  --stripe-purple: #635BFF;
  --navy: #0A2540;
  --cyan: #00D4FF;
  --light-cyan: #80E9FF;
  --violet: #764ba2;
  --periwinkle: #667eea;
  --text-primary: #FFFFFF;
  --text-secondary: rgba(255, 255, 255, 0.7);
  --text-muted: rgba(255, 255, 255, 0.45);
  --card-bg: rgba(255, 255, 255, 0.08);
  --card-border: rgba(255, 255, 255, 0.15);
  --card-border-radius: 12px;
  --card-blur: blur(10px);
  --gradient-main: linear-gradient(135deg, #0A2540 0%, #635BFF 100%);
  --gradient-alt: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  --gradient-horizontal: linear-gradient(to right, #0A2540, #635BFF);
  --gradient-text: linear-gradient(90deg, #80E9FF, #635BFF);
  --gradient-accent-bar: linear-gradient(to right, #635BFF, #00D4FF);
  --glow-purple: rgba(99, 91, 255, 0.4);
  --glow-cyan: rgba(0, 212, 255, 0.3);
  --glow-blur: 60px;
  --font-sans: 'Inter', 'Noto Sans SC', -apple-system, BlinkMacSystemFont, sans-serif;
  --spacing-card: 24px;
  --spacing-section: 40px;
}
```
