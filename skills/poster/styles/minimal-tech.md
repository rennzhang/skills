# 极简科技媒体

白底、黑色粗标题、灰色摘要，全图只用一种蓝色强调。适合单栏简报和更新说明。

- 标题 32–40px，摘要 16px。让首段直接说明变化和影响，空出 20px 左右页边距。
- 用浅灰蓝底和 24px 圆角包住需要一起读的内容。并列条目用细分隔线，共用一层背景。
- 关键数值用 24–32px 粗体，紧跟单位和口径。强调段可用 3px 蓝色左边线。

```css
:root {
  --bg:         #FFFFFF;
  --bg-card:    #F7F7F9;
  --bg-hover:   #F0F0F3;
  --text-primary:   #000000;
  --text-secondary: #6F7174;
  --text-tertiary:  #ACACB3;
  --accent:       #0097FF;
  --accent-light: rgba(0, 151, 255, 0.08);
  --border:       #E5E7EB;
  --divider:      #F0F0F0;
  --font-body:  'Noto Sans SC', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', sans-serif;
  --font-serif: 'Noto Serif SC', 'Songti SC', Georgia, serif;
  --text-xs:   11px;
  --text-sm:   13px;
  --text-base: 15px;
  --text-lg:   18px;
  --text-xl:   24px;
  --text-2xl:  32px;
  --pad-h:       20px;
  --pad-section: 16px;
  --radius-sm:    8px;
  --radius-card: 24px;
  --shadow-card: rgba(0, 0, 0, 0.06) 0px 1px 3px 0px;
}
```
