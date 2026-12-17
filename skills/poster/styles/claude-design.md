# 暖纸编辑长图

暖白纸底、深墨色衬线标题、陶土橙强调词，苔藓绿用于小范围插图和注释。首屏用一张主题图、一句标题和一行说明建立阅读顺序。

- 标题 27–33px，行高 1.2。正文用无衬线体，行高 1.7。章节间留 42–58px，靠留白区分节奏。
- 手绘插图保留纸面质感，透明背景方便跨越段落边缘。按内容需要使用脱敏的界面示意图，标明示意性质。
- 局部卡片宽度约占画布八成，圆角 13–17px，内边距 18–26px。最后一段可用深墨底收束，文字保持简短。

```css
:root {
  --bg: #faf8f2;
  --ink: #27231d;
  --accent: #d06643;
  --moss: #758b68;
  --font-title: 'Noto Serif SC', 'Songti SC', Georgia, serif;
  --font-body: 'PingFang SC', 'Noto Sans SC', system-ui, sans-serif;
  --section-gap: 48px;
  --radius: 15px;
}
```
