# Aurora Noël · 极光冬夜（v3 · 原版渲染引擎版）

圣诞祝福页。UI 层为自研原生 JS（开场动画/倒计时/面板/相册/祝福），3D 渲染层
直接采用原站的场景模块（`src/world.js`，导出 `createWorld`）——针叶树、螺旋灯管、
彩球礼盒、全屏极光星空着色器、泛光后期、OrbitControls 全部与原站一致。

### 三版演进
- v1：Three.js 从零手写（自研着色器，视觉效果自拟）
- v2：解包原站提取参数，UI 逐项对齐，3D 仍为自研
- v3（当前）：渲染引擎换成原站场景模块，精细度与原站逐像素一致

### 关于 `src/world.js` 与 `src/index-DI_pQTI_.js`
- `world.js`：原站构建产物原样引入（617KB，自包含 three.js，仅导出 `createWorld`）
- `index-DI_pQTI_.js`：原站此文件是整个 React 应用（顶层即挂载 #root），这里只保留
  它导出的种子随机数函数（mulberry32）的等价实现
- **改不了 3D 细节**：world.js 是压缩产物，改 3D 视觉需要改原站源码；改 UI/文案/
  面板/相册直接改本仓库对应文件即可

## 本地运行

```bash
cd aurora-noel-rewrite
npm install
npm run dev        # http://127.0.0.1:8766
npm run build      # dist/，gzip 约 171KB（不含音频）
```

## 已实现的功能清单

| 功能 | 说明 |
|---|---|
| 开场动画（雪花+星点 canvas、跳过、点击任意处进入） | ✅ 自研 UI |
| 圣诞倒计时（天/时/分/秒，当天显示「今天是圣诞节」） | ✅ 自研 UI |
| 圣诞音乐：曲目切换 + 播放暂停 + 上传本地音乐（≤5MB） | ✅ 自研 UI，另接 WebAudio 频谱驱动灯串呼吸 |
| 展示模式：圣诞树 / 星光漂浮 | ✅ world.setMode |
| 场景工具：粒子/主色/点缀色/礼盒/彩球/配色/自动旋转 | ✅ world.config（每次传完整配置对象） |
| 拖动旋转 · 滚轮缩放 · 双指缩放 · 按住绽放 | ✅ world 内置 OrbitControls |
| 回忆相册：照片挂树旁、点击拉近翻转；空相册时常驻 5 个米色装饰相框 | ✅ world.photos()（注意它本身就是函数） |
| 祝福定制（本地保存） | ✅ 自研 UI（分享链接功能已按需求删除） |
| 手势控制 | ❌ 已按需求删除 |
| 霞鹜文楷中文手写体（unicode-range 分片按需加载） | ✅ |
| 翻牌倒计时 / 标题逐字浮现+金色光晕扫过 | ✅ |
| 前景飘雪 overlay / 电影暗角+胶片颗粒 | ✅ |
| 点击画面金色星屑爆开 | ✅ |
| 圣诞当天庆祝态：金色标题+全屏礼花+合成铃铛声（?xmas=1 可预览） | ✅ |
| 问候语随时段变化（清晨/上午/午后/黄昏/深夜） | ✅ |
| 音乐 2s 淡入淡出、切歌平滑过渡、频谱条、雪花图标随节奏旋转 | ✅ |
| dock 全屏按钮 | ✅ |

## 本地运行

```bash
cd aurora-noel-rewrite
npm install
npm run dev        # http://127.0.0.1:8766
npm run build      # dist/，gzip 约 144KB（不含音频）
```

## 与原版对齐的功能清单

| 功能 | 对齐情况 |
|---|---|
| 开场动画（雪花+星点 canvas、跳过、点击任意处进入） | ✅ 完整 |
| 圣诞倒计时（天/时/分/秒，当天显示「今天是圣诞节」） | ✅ 完整 |
| 点击任意处进入并开启音乐 | ✅ 完整 |
| 圣诞音乐：两首曲目切换 + 播放暂停 + 上传本地音乐（≤5MB 提示） | ✅ 完整 |
| 展示模式：圣诞树 / 星光漂浮 | ✅ 完整 |
| 场景工具：粒子数量(1000-10000)/主色/点缀色/礼物盒数量/彩球数量(0-600)/三组配色 | ✅ 完整，默认值与原版一致（6000/220/220/#ffd98a/#ff5964/#a02a41/#2d7561/#f2c14e） |
| 自动旋转 / 保持静止 | ✅ 完整 |
| 拖动旋转 · 滚轮缩放 · 双指缩放 | ✅ 完整 |
| 按住画面星光绽放，松手回到树上 | ✅ 完整 |
| 礼物盒（InstancedMesh，带缎带）+ 彩球挂树 | ✅ 完整 |
| 回忆相册：上传照片→相框挂树旁，轻点拉近 | ✅ 完整（IndexedDB 本地存储） |
| 祝福对象 + 祝福语（localStorage 键名与原版相同）| ✅ 完整 |
| 分享链接（?g= 编码，支持中文/emoji） | ✅ 祝福语随链接；照片不同步（原版需服务端，见下） |
| 手势控制（摄像头手势识别） | ✅ 已实现，MediaPipe 懒加载，需联网+摄像头权限，微信内提示用系统浏览器打开 |
| 操作指南 / 署名 | ✅ 完整（署名：sagima） |

**与原版的差异（均为部署架构差异，非能力缺失）**：
1. 原版分享链接可打包照片与音乐（走 Netlify Functions 服务端存储）；本版链接
   只带祝福语。如需照片随链接，可接 WorkBuddy 云服务做对象存储，说一声即可加。
2. 手势控制模型从 CDN 懒加载，首次需联网（与原版一致的 15–30 秒提示）。

## 技术构成

- Vite 6 + Three.js r171，7 个自定义 GLSL 着色器
- 极光 fbm 光幕 ×2、闪烁星空 2600、流星、GPU 飘雪 1800（鼠标扰动）
- 树灯 320（逐盏点亮）、彩球/礼盒 InstancedMesh、星光粒子 CPU 轨道（1000-10000）
- Reflector 冰湖反射 + UnrealBloom 泛光
- 无框架原生 JS，UI 用 dialog/label/input 原生控件

## 目录结构

```
src/
  main.js        编排：进入流程/音乐/倒计时/面板/相册/分享/手势/相框点击
  scene.js       3D 场景（NightScene 类）+ 相机轨道控制 + 设置应用
  intro.js       开场 canvas（雪花+闪烁星点）
  music.js       曲目管理（切换/上传/淡入淡出）
  countdown.js   圣诞倒计时
  gallery.js     IndexedDB 照片存储
  greeting.js    祝福编解码 + localStorage 持久化
  gesture.js     手势控制（MediaPipe 懒加载）
  shaders/       aurora / stars / snow / lights / sparkle
public/          音频、Cormorant 字体
```

## 常用二改位置

- 极光配色：`shaders/aurora.js` 三个 `col +=`
- 场景默认值：`scene.js` 顶部 `DEFAULT_SETTINGS`
- 相机构图：`scene.js` 构造函数里 orbit 初始值
- 星光密度手感：`#rebuildSparkles` 的 size/alpha 与 `shaders/sparkle.js`

## 2026-12-23 增补
- 开场背景：`public/intro-bg.jpg`（AI 生成手绘极光雪山，420KB），`.intro::before` 承载 + 44s 缓慢漂移，`::after` 极光光晕，文字层 z-index:1
- 相框 API：`world.photos(items)` 直接调用（返回对象里 photos 就是 update 函数，没有 .update 属性）
- 彩球默认浅紫 `#c4a6ef`；旧默认金 `#f2c14e` 的存量设置会自动迁移到新默认
- 倒计时重叠修复：digits 行高 1.15 + margin-top 9px + 翻牌 transform-origin 50% 100%、角度 -78°→-58°
- 顶栏 logo：雪花 → 四芒星（与开场 ✦ 同语言）
