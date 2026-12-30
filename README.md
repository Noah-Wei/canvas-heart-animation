<div align="center">

# 💗 canvas-heart-animation

**基于原生 HTML5 Canvas 的纯静态浪漫粒子动画网页**

[![Deploy static content to Pages](https://github.com/Noah-Wei/canvas-heart-animation/actions/workflows/deploy.yml/badge.svg)](https://github.com/Noah-Wei/canvas-heart-animation/actions/workflows/deploy.yml)
[![GitHub Pages](https://img.shields.io/badge/Live%20Demo-GitHub%20Pages-f584b7?logo=githubpages&logoColor=white)](https://noah-wei.github.io/canvas-heart-animation/)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Zero Dependencies](https://img.shields.io/badge/Dependencies-Zero-brightgreen.svg)](#项目亮点)

👉 **[点击在线体验 Live Demo](https://noah-wei.github.io/canvas-heart-animation/)** 👈

</div>

---

## 项目简介

**canvas-heart-animation** 是一个零依赖、开箱即用的纯静态网页动画项目，使用原生 **HTML5 Canvas + CSS + JavaScript** 实现。页面将背景字符雨、倒计时文字粒子与跳动爱心粒子串联为完整的浪漫视觉流程，适用于表白、纪念日或生日祝福场景，也可直接 Fork 后定制为个人专属页面并免费托管在 GitHub Pages 上。

## 效果预览

![canvas-heart-animation 页面效果预览](./docs/preview.png)

## 项目亮点

- **零依赖纯静态**：无需 Node.js、构建工具或第三方 CDN，双击 `index.html` 即可运行。
- **三重动态视觉衔接**：`I LOVE U` 字符雨背景 + 粒子倒计时文案 + 动态爱心粒子与中心寄语无缝过渡。
- **性能与细节优化**：
  - 全链路基于 `requestAnimationFrame` 驱动（后台标签页自动休眠省电），倒计时结束后自动释放倒计时渲染循环。
  - 倒计时发光粒子与迷你爱心均采用**离屏 Canvas 精灵预渲染**，避免每帧逐粒子计算 `shadowBlur` 带来的性能开销。
  - 环形粒子对象池（`ParticlePool`）实现 `O(1)` 复用与零 GC 抖动，结合帧率无关 `deltaTime` 归一化与浮点发射累加器，在 60Hz / 120Hz / 144Hz 屏幕上动画节奏完全一致。
  - 支持高清屏（Retina / HiDPI）像素比适配与移动端窄屏字号、粒子密度、爱心尺寸自动缩放，并内置内联 SVG 图标避免 `/favicon.ico` 404 报错。
- **自动部署**：内置标准 GitHub Actions 工作流，推送到 `main` 分支后自动部署至 GitHub Pages。

## 动画流程与实现原理

页面由三层全屏 `<canvas>` 与居中寄语层叠加构成：

| 图层 / 元素 | 视觉效果 | 核心实现 |
| :--- | :--- | :--- |
| `#canvas` | 粉色 `I LOVE U` 字符雨背景 | `requestAnimationFrame` 节流驱动，按列维护下落坐标 `drops`，叠加半透明黑色蒙层形成渐隐拖尾 |
| `#countdownCanvas` | 倒计时与祝福文字粒子动画 | 离屏 Canvas 采样文字像素点，结合预渲染发光精灵经历 **汇聚（forming）→ 停留（holding）→ 发散（dispersing）** 三阶段 |
| `#pinkboard` | 中心粉色爱心粒子动效 | 基于心形参数方程 `pointOnHeart(t)` 生成发射路径，配合高清离屏心形精灵与 `ParticlePool` 环形对象池持续渲染 |
| `#child` | 倒计时结束后的专属祝福语 | 倒计时完成后隐藏 `#countdownCanvas`，并通过 CSS 过渡平滑渐显居中寄语与署名 |

## 目录结构

```text
canvas-heart-animation/
├── .github/
│   └── workflows/
│       └── deploy.yml    # GitHub Pages 自动部署工作流
├── css/
│   └── style.css         # 全屏画布图层与祝福文字样式
├── docs/
│   └── preview.png       # README 效果预览图
├── js/
│   └── main.js           # 字符雨、倒计时粒子与爱心粒子动画逻辑
├── .gitignore            # Git 忽略规则
├── .nojekyll             # 禁用 GitHub Pages 默认 Jekyll 解析
├── index.html            # 静态站点入口文件与寄语文案
├── LICENSE               # MIT 开源协议
└── README.md             # 项目说明文档
```

## 快速开始（本地预览）

### 方式一：直接浏览器打开

下载或克隆仓库后，直接双击打开根目录下的 `index.html` 即可查看完整动画。

### 方式二：启动本地静态服务（推荐）

```bash
# 1. 克隆仓库
git clone https://github.com/Noah-Wei/canvas-heart-animation.git
cd canvas-heart-animation

# 2. 使用 Python 3 启动本地服务（任选其一）
python3 -m http.server 8000
# 或使用 Node.js
# npx serve .
```

启动后在浏览器访问 `http://localhost:8000/`（也可使用 VS Code 的 **Live Server** 插件一键预览）。

## 自定义配置指南

所有可定制参数已集中收拢至 [`js/main.js`](./js/main.js) 顶部的 `CONFIG` 配置对象与 [`index.html`](./index.html) 中，修改后刷新页面即可生效：

### 1. 修改字符雨、倒计时文案与粒子参数

编辑 [`js/main.js`](./js/main.js) 顶部的 `CONFIG` 对象：

```js
var CONFIG = {
    rain: {
        text: 'I LOVE U',        // 背景字符雨内容
        color: '#f584b7',        // 字符雨颜色
        // ...
    },
    countdown: {
        // 倒计时依次展示的文字（设为空数组 [] 可跳过倒计时直接展示爱心）
        texts: ['3', '2', '1', '小爱同学', '生日快乐', '我喜欢你'],
        color: '#f584b7',        // 倒计时文字粒子颜色
        holdDuration: 1.0,       // 每组文字成型后的停留秒数
        // ...
    },
    heart: {
        particleCount: 500,      // 爱心粒子数量
        duration: 2.0,           // 粒子生命周期（秒）
        color: '#ea80b0',        // 爱心粒子颜色
        // ...
    }
};
```

### 2. 修改中心祝福语与署名

编辑 [`index.html`](./index.html) 中的 `#child` 容器（样式会自动水平与垂直居中，无需手动敲空格对齐）：

```html
<div id="child" aria-live="polite">
    <h4>💗永远为你着迷💗</h4>
    <h4>Noah</h4>
</div>
```

### 3. 修改文字字体与配色

- 祝福语字体、自适应字号与发光阴影：编辑 [`css/style.css`](./css/style.css) 中的 `h4` 样式（默认配色 `#f584b7`）。
- 各层粒子配色：修改 [`js/main.js`](./js/main.js) 顶部 `CONFIG` 中的 `rain.color`、`countdown.color` 与 `heart.color`。

## Fork 并部署属于你的页面

本仓库已配置好 [`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml)，且所有资源均采用相对路径，天然兼容 GitHub Pages 子路径部署：

1. 点击右上角 **Fork** 将仓库复制到你的 GitHub 账号下。
2. 按上文「自定义配置指南」修改 `index.html` 和 `js/main.js` 中的专属文案。
3. 进入你仓库的 **Settings → Pages**，在 **Build and deployment → Source** 中选择 **GitHub Actions**。
4. 推送改动到 `main` 分支（或在 **Actions** 页面手动运行 `Deploy static content to Pages`）。
5. 等待工作流运行完成后，即可通过以下地址访问你的专属页面：
   ```text
   https://<你的用户名>.github.io/<仓库名>/
   ```

## 浏览器兼容性

支持所有现代桌面与移动端浏览器（Chrome、Edge、Safari、Firefox 等支持 HTML5 Canvas 2D 的浏览器）。

## 开源协议

本项目基于 [MIT License](./LICENSE) 开源，欢迎自由修改、定制与分享。
