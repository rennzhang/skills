# 发布会大字

让一个数字或一句话占据视觉中心。短数字可用 60–80px、700 字重，长标题按语义换行。下方用 20–24px 灰色短句交代含义。

- 选择亮色或暗色底。用大块留白建立节奏，浅灰底托住补充材料。
- 角落可叠加蓝色径向渐变，边缘淡出。强调数字可用蓝色线性渐变配合 `background-clip: text`。
- 来源用 12px 小字独立一行。缩小成手机预览检查渐变最浅处的对比度。

```css
:root {
  --bg:            #FFFFFF;
  --bg-subtle:     #F5F5F7;
  --bg-elevated:   #FBFBFD;
  --text-primary:   #1D1D1F;
  --text-secondary: #6E6E73;
  --text-tertiary:  #AEAEB2;
  --border:         #D2D2D7;
  --border-subtle:  #E8E8ED;
  --apple-blue-from: #0071E3;
  --apple-blue-to:   #34AADC;
  --orb-blue:   rgba(0, 113, 227, 0.30);
  --orb-cyan:   rgba(52, 170, 220, 0.18);
  --orb-purple: rgba(175, 82, 222, 0.15);
  --font-body: Inter, 'Noto Sans SC', -apple-system, 'PingFang SC', 'Helvetica Neue', sans-serif;
  --text-hero:  72px;
  --text-h1:    48px;
  --text-h2:    32px;
  --text-h3:    24px;
  --text-body:  17px;
  --text-sm:    15px;
  --text-xs:    13px;
  --text-label: 12px;
  --weight-regular: 400;
  --weight-medium:  500;
  --weight-semibold: 600;
  --weight-bold:    700;
  --pad-page:    64px;
  --pad-section: 48px;
  --pad-block:   24px;
  --radius-sm:   6px;
  --radius-md:  12px;
  --radius-pill: 980px;
}
[data-theme="dark"], .dark {
  --bg:            #000000;
  --bg-subtle:     #1C1C1E;
  --bg-elevated:   #2C2C2E;
  --text-primary:   #FFFFFF;
  --text-secondary: #EBEBF5;
  --text-tertiary:  #EBEBF5;
  --border:         #3A3A3C;
  --border-subtle:  #2C2C2E;
  --apple-blue-from: #0071E3;
  --apple-blue-to:   #34AADC;
  --orb-blue:   rgba(0, 113, 227, 0.40);
  --orb-cyan:   rgba(52, 170, 220, 0.25);
  --orb-purple: rgba(175, 82, 222, 0.20);
}
```
