# 极客终端

深蓝黑底上按命令、结果、解释的顺序排版。等宽字体用于命令、数字和路径，中文说明用无衬线体。

- 绿色提示符后接真实命令，代码用更深的底色和 `white-space: pre-wrap`。路径很长时允许换行。
- 用 1px 低对比度细边区分结果区，重点段落加 3px 紫色左边线。用双斜线和短标题标记下一节。
- 标明真实运行状态及含义，只有结果确认成功时才显示绿色成功提示。

```css
:root {
  --bg:        #0F1217;
  --bg-card:   #161B22;
  --bg-raised: #1C2128;
  --bg-code:   #0d1117;
  --border:     rgba(94, 106, 210, 0.22);
  --border-dim: rgba(255, 255, 255, 0.06);
  --primary: #5E6AD2;
  --green:   #36D399;
  --yellow:  #FFD166;
  --red:     #FF6B6B;
  --orange:  #FF9F43;
  --dot-red:   #FF5F57;
  --dot-yellow:#FFBD2E;
  --dot-green: #28CA41;
  --text-1: #E6EDF3;
  --text-2: #8B949E;
  --text-3: rgba(230, 237, 243, 0.38);
  --font-mono: 'JetBrains Mono', monospace;
  --font-body: 'Inter', 'Noto Sans SC', sans-serif;
  --pad-h:       16px;
  --pad-section: 12px;
  --radius:      6px;
  --scanline-bg: repeating-linear-gradient(
    0deg, transparent, transparent 3px,
    rgba(0, 0, 0, 0.04) 3px, rgba(0, 0, 0, 0.04) 4px
  );
}
```
