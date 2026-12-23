# Aurora Noël · 你好的小李子 🎄

一个极光冬夜主题的三维圣诞祝福页。**UI 层为自研原生 JS**（开场动画、翻牌倒计时、
设置面板、回忆相册、祝福定制、氛围特效），**3D 渲染层**采用场景模块 `src/world.js`
（导出 `createWorld`）——针叶树、螺旋灯管、彩球礼盒、全屏极光星空着色器、泛光后期、
轨道控制全部内置。

**线上地址：https://sa-gima.github.io/aurora-noel/**

## 本地运行

```bash
npm install
npm run dev        # http://127.0.0.1:8766（局域网内其他设备也可访问）
npm run build      # 产物输出到 docs/（GitHub Pages 的发布目录）
```

## 部署（GitHub Pages）

- 构建产物在 `docs/`，Pages 源设置为 **main 分支 /docs 目录**
- `vite.config.js` 已配置 `base: './'`（项目页相对路径）与 `outDir: 'docs'`
- 修改代码后：`npm run build` → 提交推送 `docs/` 即自动更新线上

## 功能清单

| 功能 | 说明 |
|---|---|
| 开场动画（雪花+星点 canvas、跳过、点击任意处进入） | 自研 UI |
| 圣诞倒计时（天/时/分/秒翻牌，当天显示「今天是圣诞节」；面板可开关） | 自研 UI |
| 圣诞音乐：两首曲目切换 + 播放暂停 + 上传本地音乐（≤5MB） | 自研 UI，WebAudio 频谱驱动灯串呼吸 |
| 展示模式：圣诞树 / 星光漂浮 | `world.setMode` |
| 场景工具：粒子数量/主色/点缀色/礼盒/彩球/配色/自动旋转 | `world.config`（每次传完整配置对象） |
| 拖动旋转 · 滚轮缩放 · 双指缩放 · 按住绽放 | world 内置轨道控制 |
| 回忆相册：照片挂树旁、点击拉近；空相册时常驻 5 个装饰相框 | `world.photos()`（本身就是函数） |
| 祝福定制（localStorage 本地保存） | 自研 UI |
| 场景背景图：AI 生成手绘极光雪山（`public/scene-bg.jpg`），可整体替换 | 见「常用二改位置」 |
| 霞鹜文楷中文手写体（unicode-range 分片按需加载） | |
| 前景飘雪 / 点击星屑爆开 / 电影暗角+胶片颗粒 | 自研特效层 |
| 圣诞当天庆祝态：金色标题+全屏礼花+合成铃铛声（`?xmas=1` 可预览） | |
| 问候语随时段变化（清晨/上午/午后/黄昏/深夜） | |

## 技术构成

- Vite 6 + Three.js（world.js 自包含），无框架原生 JS
- 背景 = 极光程序化着色器 + canvas 绘制的雪山层（可替换为图片）
- 彩球/礼盒 InstancedMesh、泛光后期、WebAudio 频谱分析

## 目录结构

```
src/
  main.js        编排：进入流程/音乐/倒计时/面板/相册/特效
  world.js       3D 场景模块（导出 createWorld，自包含 three.js）
  settings.js    场景默认配置
  intro.js       开场 canvas（雪花+闪烁星点）
  effects.js     前景飘雪/星屑/礼花/铃铛
  music.js       曲目管理（切换/上传/淡入淡出/频谱）
  countdown.js   圣诞倒计时
  gallery.js     IndexedDB 照片存储
  greeting.js    祝福编解码 + localStorage 持久化
public/          音频、字体、开场与场景背景图
docs/            构建产物（GitHub Pages 发布目录）
```

## 常用二改位置

- 换场景背景图：替换 `public/scene-bg.jpg` 即可（cover 方式绘制，下层极光着色器仍会透出）
- 换开场背景图：替换 `public/intro-bg.jpg`
- 场景默认值：`src/settings.js`
- 倒计时/问候语文案：`src/main.js` 顶部
