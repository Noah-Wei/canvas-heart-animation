# I-LOVE-YOU

一个基于原生 **HTML5 Canvas + CSS + JavaScript** 构建的纯静态浪漫粒子动画网页，无需任何构建工具或外部依赖。页面结合了背景字符雨、倒计时粒子文字与动态爱心粒子效果，适合用于表白、纪念日或生日祝福展示。

## 在线预览

- **在线访问地址**：`https://<你的用户名>.github.io/<仓库名>/`（占位符，请替换为实际地址）
- **本仓库 GitHub Pages 地址**：[https://noah-wei.github.io/I-LOVE-YOU/](https://noah-wei.github.io/I-LOVE-YOU/) *(开启 GitHub Pages 后生效)*

## 动画效果说明

1. **背景文字雨（`#canvas`）**
   - 动态渲染粉色 `I LOVE U` 字符雨，从屏幕顶部持续落下并支持窗口尺寸自适应。
2. **倒计时粒子文字（`#countdownCanvas`）**
   - 依次以粒子 **汇聚（forming）→ 停留（holding）→ 发散（dispersing）** 的动画呈现倒计时与祝福文字（默认：`3`、`2`、`1`、`小爱同学`、`生日快乐`、`我喜欢你`）。
   - 播放完成后自动结束倒计时动画循环，避免后台资源占用。
3. **爱心粒子与专属寄语（`#pinkboard` & `#child`）**
   - 倒计时结束后，使用心形参数方程与 `ParticlePool` 粒子池持续发射粉色爱心粒子，同时在屏幕中央显示定制文案。

## 目录结构

```text
I-LOVE-YOU/
├── .github/
│   └── workflows/
│       └── deploy.yml    # GitHub Pages 自动部署工作流
├── css/
│   └── style.css         # 页面布局与文字样式
├── js/
│   └── main.js           # 文字雨、倒计时粒子与爱心粒子动画逻辑
├── .gitignore            # Git 忽略规则
├── .nojekyll             # 禁用 GitHub Pages 默认 Jekyll 解析
├── index.html            # 静态站点入口文件
├── LICENSE               # MIT 开源协议
└── README.md             # 项目说明文档
```

## 本地预览方式

本项目为纯静态网页，无需安装依赖或执行打包命令，任选以下方式即可本地预览：

### 方式一：直接打开

直接用浏览器打开项目根目录下的 `index.html`。

### 方式二：使用本地 HTTP 服务（推荐）

```bash
# 克隆仓库
git clone https://github.com/Noah-Wei/I-LOVE-YOU.git
cd I-LOVE-YOU

# 使用 Python 3 启动本地服务
python3 -m http.server 8000
```

随后在浏览器访问 `http://localhost:8000/`。也可以使用 `npx serve .` 或 VS Code 的 **Live Server** 插件预览。

## 自定义文案与样式

- **修改倒计时文字**：编辑 `js/main.js` 中的 `countdownTexts` 数组。
- **修改背景雨文字**：编辑 `js/main.js` 中的 `rainTexts`。
- **修改中心祝福语与签名**：编辑 `index.html` 中 `#child` 容器内的 `<h4>` 内容。
- **修改配色与字体**：编辑 `css/style.css` 与 `js/main.js` 中的颜色值（默认粉色 `#f584b7` / `#ea80b0`）。

## GitHub Pages 自动部署

仓库已内置标准 GitHub Actions 工作流（`.github/workflows/deploy.yml`），当代码推送到 `main` 分支（或手动触发工作流）时会自动部署至 GitHub Pages。

首次部署前请在 GitHub 仓库页面完成一次性配置：

1. 进入仓库 **Settings → Pages**。
2. 在 **Build and deployment → Source** 中选择 **GitHub Actions**。
3. 推送更新到 `main` 分支（或在 **Actions** 页面手动运行 `Deploy static content to Pages`），等待部署完成即可通过线上地址访问。

## 开源协议

本项目基于 [MIT License](./LICENSE) 开源。
