# 手账风

用暖米色方格纸和深棕色正文。把日期或短标题写在页首，引用用衬线体，便签标题用无衬线粗体。手写字体只用在短句、引号或日期上。

- 纸面叠加 `var(--grid-bg)`，格距 24px。便签交替使用芥末黄、珊瑚粉和鼠尾草绿，左侧留 4px 同色系深边。
- 便签旋转约 ±0.4°，上沿贴一小段半透明斜纹胶带。给旋转后的边缘留出空隙，正文保持平直。
- 深棕色只用于末尾的一条关键观察，用暖灰白正文和金色关键词。

```css
:root {
  --bg: #f8f4ee;
  --bg-card: rgba(255, 255, 255, 0.5);
  --bg-dark: #271a0e;
  --mustard:  #f5d97e; --mustard-border: #c8920a;
  --coral:    #f2b8b0; --coral-border:   #c45040;
  --sage:     #b8d8b8; --sage-border:    #508050;
  --mist:     #b8cee8; --mist-border:    #4878a8;
  --lavender: #d0bce0; --lavender-border:#8858a8;
  --tape-amber: rgba(200, 158, 90, 0.78);
  --tape-sage:  rgba(130, 168, 138, 0.75);
  --tape-mist:  rgba(122, 155, 174, 0.75);
  --tape-coral: rgba(196, 120, 100, 0.75);
  --text-primary:   #3d3020;
  --text-secondary: #7a6858;
  --text-dim:       rgba(100, 75, 50, 0.6);
  --text-dark-card: #c8bfb0;
  --text-highlight: #f0c050;
  --font-body:    'Noto Serif SC', serif;
  --font-display: 'Ma Shan Zheng', 'Kaiti SC', STKaiti, KaiTi, cursive;
  --font-label:   'ZCOOL KuaiLe', 'Kaiti SC', STKaiti, KaiTi, cursive;
  --font-title:   'Noto Sans SC', sans-serif;
  --pad-h:       22px;
  --pad-section: 14px;
  --radius:      8px;
  --grid-bg: linear-gradient(rgba(110,88,65,0.09) 1px, transparent 1px),
             linear-gradient(90deg, rgba(110,88,65,0.06) 1px, transparent 1px);
  --grid-size: 24px 24px;
}
```
