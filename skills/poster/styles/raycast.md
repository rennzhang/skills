# 命令面板

深灰底，列表按操作名称、用途和快捷键组织。彩色渐变只出现在图标底色、标题边线或当前重点上。

- 左列放圆角图标，中列标题和一句说明，右列按键用等宽体、6px 圆角和细边。只展示有依据的快捷键。
- 用 10px 圆角和半透明边线围住同类命令。选中行底色稍亮，左边加 2px 渐变线。
- 红橙、紫蓝、绿青三组渐变分别用于不同类别，文字本身保持清晰。

```css
:root {
  --bg:          #1C1C1E;
  --bg-card:     #252527;
  --bg-input:    #2C2C2E;
  --bg-kbd:      #3A3A3C;
  --bg-glass:    rgba(37, 37, 39, 0.85);
  --border:      rgba(255, 255, 255, 0.08);
  --border-card: rgba(255, 255, 255, 0.10);
  --border-kbd:  rgba(255, 255, 255, 0.12);
  --text-primary:   #FFFFFF;
  --text-secondary: #8E8E93;
  --text-tertiary:  rgba(255, 255, 255, 0.3);
  --gradient-red-orange:  linear-gradient(135deg, #FF6369, #FF9F1C);
  --gradient-purple-blue: linear-gradient(135deg, #6B4EFF, #3B82F6);
  --gradient-green-cyan:  linear-gradient(135deg, #34D399, #06B6D4);
  --red:    #FF6369;
  --orange: #FF9F1C;
  --purple: #6B4EFF;
  --blue:   #3B82F6;
  --green:  #34D399;
  --cyan:   #06B6D4;
  --shadow-searchbox:
    inset 0 0 20px rgba(107, 78, 255, 0.08),
    0 0 0 1px rgba(255, 255, 255, 0.06);
  --shadow-card: 0 8px 24px rgba(0, 0, 0, 0.32);
  --tag-bg-purple: rgba(107, 78, 255, 0.15);
  --tag-bg-red:    rgba(255, 99, 105, 0.15);
  --tag-bg-green:  rgba(52, 211, 153, 0.15);
  --font-body: Inter, 'Noto Sans SC', -apple-system, BlinkMacSystemFont, sans-serif;
  --font-mono: 'JetBrains Mono', 'Courier New', monospace;
  --text-xs:   11px;
  --text-sm:   12px;
  --text-base: 14px;
  --text-lg:   16px;
  --text-xl:   20px;
  --text-2xl:  28px;
  --pad-item:    12px;
  --pad-section: 16px;
  --icon-size:   40px;
  --icon-radius: 10px;
  --radius-sm:   6px;
  --radius-card: 10px;
  --radius-lg:   12px;
  --radius-icon: 10px;
}
```
