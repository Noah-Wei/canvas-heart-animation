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
  - 倒计时结束后自动停止倒计时渲染循环，避免后台空转。
  - 使用对象池（`ParticlePool`）复用爱心粒子，并对帧间隔 `deltaTime` 做上限保护，防止切换标签页返回时卡顿。
  - 支持窗口尺寸变化实时自适应，并内置内联 SVG 图标避免 `/favicon.ico` 404 报错。
- **自动部署**：内置标准 GitHub Actions 工作流，推送到 `main` 分支后自动部署至 GitHub Pages。

## 动画流程与实现原理

页面由三层全屏 `<canvas>` 与居中寄语层叠加构成：

| 图层 / 元素 | 视觉效果 | 核心实现 |
| :--- | :--- | :--- |
| `#canvas` | 粉色 `I LOVE U` 字符雨背景 | 按列维护下落坐标 `drops`，周期性绘制半透明黑色蒙层实现渐隐拖尾 |
| `#countdownCanvas` | 倒计时与祝福文字粒子动画 | 离屏 Canvas 绘制文字并用 `getImageData()` 采样像素点，经历 **汇聚（forming）→ 停留（holding）→ 发散（dispersing）** 三阶段 |
| `#pinkboard` | 中心粉色爱心粒子动效 | 基于心形参数方程 `pointOnHeart(t)` 生成发射路径，配合离屏心形精灵与 `ParticlePool` 对象池持续渲染 |
| `#child` | 倒计时结束后的专属祝福语 | 倒计时完成后淡出 `#countdownCanvas` 并展示居中寄语与署名 |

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

所有文案与样式均集中在少量位置，修改后刷新页面即可生效：

### 1. 修改倒计时与字符雨文字

编辑 [`js/main.js`](./js/main.js)：

```js
// 背景字符雨内容
var rainTexts = 'I LOVE U'.split('');

// 倒计时粒子依次展示的文字
var countdownTexts = ['3', '2', '1', '小爱同学', '生日快乐', '我喜欢你'];
```

如需调整粒子外观，可修改同文件中的 `particleSize`、`particleDensity` 以及 `initPinkboard()` 内的 `settings.particles` 参数（粒子总数、持续时间、发射速度与尺寸）。

### 2. 修改中心祝福语与署名

编辑 [`index.html`](./index.html) 中的 `#child` 容器：

```html
<div id="child" style="display: none;">
    <h4>💗永远为你着迷💗</h4>
    <h4>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;Noah</h4>
</div>
```

### 3. 修改配色与字体

- 文字字体、字号与颜色：编辑 [`css/style.css`](./css/style.css) 中的 `h4` 样式（默认配色 `#f584b7`）。
- 粒子颜色：编辑 [`js/main.js`](./js/main.js) 中的 `#f584b7`（字符雨与倒计时粒子）及 `#ea80b0`（爱心粒子）。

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
