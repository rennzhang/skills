# 商业数据

白底，深色通栏放主题和统计范围。首个大数字直接跟上单位、时间和比较基准。数字用等宽体或 `font-variant-numeric: tabular-nums`。

- 两列对照时让小数点或右边缘对齐。长标签改成上下两行，给数值留够位置。
- 按资料中约定的涨跌配色标记变化，旁边同时写出正负号或方向。红色短线可以强调关键结论。
- 末尾标记数据来源和口径，保留缺失值及解释。比较图使用同一尺度。

```css
:root {
  --bg:          #FFFFFF;
  --bg-dark:     #1C1C1C;
  --bg-card:     #FFFFFF;
  --bg-subtle:   #F7F7F9;
  --text-primary:   #000000;
  --text-secondary: #6F7174;
  --text-tertiary:  #ACACB3;
  --text-on-dark:   #FFFFFF;
  --salmon:      #DA282A;
  --green:       #4DB250;
  --red:         #F05143;
  --blue:        #0097FF;
  --border:       #CCCCCC;
  --border-light: #F0F0F3;
  --font-body: 'Noto Sans SC', 'PingFang SC', 'Microsoft YaHei', Helvetica, Arial, sans-serif;
  --font-mono: 'JetBrains Mono', 'Courier New', monospace;
  --text-xs:    11px;
  --text-sm:    13px;
  --text-base:  15px;
  --text-lg:    18px;
  --text-xl:    24px;
  --text-data:  28px;
  --pad-h:       20px;
  --pad-section: 16px;
  --radius-sm:    4px;
  --radius-card: 12px;
  --shadow-card:
    rgba(0, 0, 0, 0.03) 0px 4px 4px 0px,
    rgba(0, 0, 0, 0.08) 0px 8px 32px 0px;
  --shadow-subtle: rgba(0, 0, 0, 0.06) 0px 1px 3px 0px;
}
```
