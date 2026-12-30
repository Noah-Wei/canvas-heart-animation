/**
 * canvas-heart-animation 核心动画脚本
 *
 * 页面由三个按序衔接的视觉模块组成：
 * 1. 背景字符雨（#canvas）：常驻底层，按列随机下落 "I LOVE U" 字符并通过半透明遮罩形成拖尾。
 * 2. 倒计时文字粒子（#countdownCanvas）：开场顶层，利用离屏 Canvas 对文字像素采样，
 *    驱动粒子依次完成「汇聚（forming）→ 停留（holding）→ 发散（dispersing）」三阶段动画。
 * 3. 中心跳动爱心粒子（#pinkboard）：倒计时结束后与居中祝福语（#child）同步显现，
 *    基于心形参数方程、离屏精灵缓存与环形对象池（ParticlePool）持续渲染浪漫爱心动效。
 */
(function () {
    'use strict';

    // ==================== 0. 全局可定制配置项 ====================
    var CONFIG = {
        // 背景字符雨参数
        rain: {
            text: 'I LOVE U',          // 下落字符内容（会自动拆分为单字符随机抽取）
            fontSize: 16,              // 字符字号与单列宽度（px）
            color: '#f584b7',          // 字符颜色
            fadeAlpha: 0.05,           // 每帧黑色蒙层透明度（值越小字符拖尾越长）
            intervalMs: 33,            // 帧更新间隔（约 30 FPS，还原经典字符雨下落节奏）
            resetThreshold: 0.95       // 随机重置回顶部的概率阈值（0~1，越大越不易提前重置）
        },

        // 开场倒计时与祝福文字粒子参数
        countdown: {
            // 依次展示的文字序列；若设为空数组 [] 则直接跳过倒计时进入爱心画面
            texts: ['3', '2', '1', '小爱同学', '生日快乐', '我喜欢你'],
            color: '#f584b7',          // 文字粒子与发光颜色
            baseParticleSize: 5,       // 桌面端基准粒子半径（px）
            baseParticleDensity: 18,   // 桌面端基准像素采样间距（px，值越小粒子越密集）
            extraParticleRatio: 0.5,   // 额外叠加粒子比例，使文字笔画更饱满立体
            formSpeed: 0.1,            // 汇聚阶段缓动速率（以 60 FPS 为基准）
            holdDuration: 1.0,         // 文字成型后的停留展示时长（秒）
            disperseSpeed: 8,          // 发散阶段粒子向外扩散的基础速率
            remainRatioToNext: 0.1     // 屏幕内剩余粒子低于该比例时切换至下一组文字
        },

        // 中心爱心粒子系统参数
        heart: {
            particleCount: 500,        // 环形对象池最大粒子数量
            duration: 2.0,             // 单个爱心粒子的生命周期（秒）
            velocity: 100,             // 粒子沿心形径向向外发射的初速度（px/s）
            accelerationFactor: -0.75, // 阻尼加速度系数（负值使粒子向外扩散后柔和减速）
            spriteSize: 30,            // 单个迷你爱心精灵的基准尺寸（px）
            color: '#ea80b0',          // 爱心粒子填充颜色
            referenceViewport: 480     // 移动端自适应缩放参考视口尺寸（px，桌面端保持 1:1）
        },

        // 最大设备像素比上限（兼顾 Retina 高清屏锐度与多层全屏画布的渲染性能）
        maxDevicePixelRatio: 2
    };

    // ==================== 通用画布与数学工具函数 ====================

    /**
     * 获取受上限保护的当前设备像素比（DPR）
     * @returns {number}
     */
    function getDevicePixelRatio() {
        return Math.min(window.devicePixelRatio || 1, CONFIG.maxDevicePixelRatio);
    }

    /**
     * 将全屏 Canvas 适配到当前窗口尺寸与设备像素比，并将绘图坐标系归一化为 CSS 逻辑像素
     * @param {HTMLCanvasElement} canvas 目标画布
     * @param {CanvasRenderingContext2D} ctx 2D 绘图上下文
     * @returns {{ width: number, height: number, dpr: number }}
     */
    function resizeFullscreenCanvas(canvas, ctx) {
        var width = Math.max(1, window.innerWidth);
        var height = Math.max(1, window.innerHeight);
        var dpr = getDevicePixelRatio();

        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        return { width: width, height: height, dpr: dpr };
    }

    /**
     * 三次缓出函数（Ease-Out Cubic），用于爱心粒子尺寸随生命周期自然舒展
     * @param {number} t 归一化进度 [0, 1]
     * @returns {number}
     */
    function easeOutCubic(t) {
        var inv = t - 1;
        return inv * inv * inv + 1;
    }

    // ==================== 1. 背景文字雨粒子动画 ====================
    var rainCanvas = document.getElementById('canvas');
    var rainCtx = rainCanvas.getContext('2d');
    var rainChars = CONFIG.rain.text.split('');
    var rainViewport = { width: 0, height: 0, dpr: 1 };
    var drops = []; // 记录每一列当前下落到的行号
    var lastRainTimestamp = 0;

    /**
     * 初始化或响应窗口缩放时重置字符雨画布尺寸，并尽量保留已有列的下落进度
     */
    function resizeRainCanvas() {
        rainViewport = resizeFullscreenCanvas(rainCanvas, rainCtx);

        // 重置画布尺寸后填充纯黑底色，避免首帧出现透明闪烁
        rainCtx.fillStyle = '#000000';
        rainCtx.fillRect(0, 0, rainViewport.width, rainViewport.height);

        var columns = Math.ceil(rainViewport.width / CONFIG.rain.fontSize);
        var nextDrops = new Array(columns);
        for (var col = 0; col < columns; col++) {
            nextDrops[col] = col < drops.length ? drops[col] : 1;
        }
        drops = nextDrops;
    }

    /**
     * 绘制单帧字符雨：先叠加半透明黑色矩形产生渐隐尾迹，再逐列绘制新字符
     */
    function drawRainFrame() {
        rainCtx.fillStyle = 'rgba(0, 0, 0, ' + CONFIG.rain.fadeAlpha + ')';
        rainCtx.fillRect(0, 0, rainViewport.width, rainViewport.height);

        rainCtx.fillStyle = CONFIG.rain.color;
        rainCtx.font = CONFIG.rain.fontSize + 'px Arial, sans-serif';

        for (var i = 0; i < drops.length; i++) {
            var charIndex = Math.floor(Math.random() * rainChars.length);
            var x = i * CONFIG.rain.fontSize;
            var y = drops[i] * CONFIG.rain.fontSize;

            rainCtx.fillText(rainChars[charIndex], x, y);

            // 当字符超出屏幕底部或触发随机阈值时重置回顶部，形成上密下疏的错落雨幕
            if (y > rainViewport.height || Math.random() > CONFIG.rain.resetThreshold) {
                drops[i] = 0;
            }
            drops[i]++;
        }
    }

    /**
     * 使用 requestAnimationFrame + 时间戳节流驱动字符雨：
     * 相比 setInterval，在浏览器切换至后台标签页时可自动休眠以节省 CPU 与电量
     * @param {number} timestamp
     */
    function animateRain(timestamp) {
        requestAnimationFrame(animateRain);
        if (timestamp - lastRainTimestamp < CONFIG.rain.intervalMs) {
            return;
        }
        lastRainTimestamp = timestamp;
        drawRainFrame();
    }

    // ==================== 2. 倒计时文字粒子系统 ====================
    var countdownCanvas = document.getElementById('countdownCanvas');
    var countdownCtx = countdownCanvas.getContext('2d');
    var countdownViewport = { width: 0, height: 0, dpr: 1 };
    var countdownParticles = [];
    var currentTextIndex = 0;
    var countdownStage = 'forming'; // 当前动画阶段：'forming' | 'holding' | 'dispersing'
    var countdownHoldElapsed = 0;   // 'holding' 阶段已停留秒数
    var countdownLastTime = 0;      // 上一帧时间戳（秒）
    var countdownFinished = false;
    var pinkboardStarted = false;

    /**
     * 预渲染发光圆点离屏精灵：
     * 避免在每帧数百个粒子的循环中重复调用高开销的 ctx.shadowBlur 高斯模糊
     */
    var countdownGlowSprite = (function createGlowSprite() {
        var baseRadius = 16;
        var blurPadding = baseRadius * 2;
        var halfSize = baseRadius + blurPadding;
        var sprite = document.createElement('canvas');
        sprite.width = halfSize * 2;
        sprite.height = halfSize * 2;

        var sCtx = sprite.getContext('2d');
        sCtx.shadowBlur = baseRadius * 2;
        sCtx.shadowColor = CONFIG.countdown.color;
        sCtx.fillStyle = CONFIG.countdown.color;
        sCtx.beginPath();
        sCtx.arc(halfSize, halfSize, baseRadius, 0, Math.PI * 2);
        sCtx.fill();

        return {
            canvas: sprite,
            // 精灵总边长与核心圆半径的比例，用于按粒子实际半径换算 drawImage 绘制尺寸
            scaleRatio: (halfSize * 2) / baseRadius
        };
    })();

    /**
     * 初始化或缩放倒计时画布；若倒计时正在进行，同步平移现有粒子的坐标以保持居中
     */
    function resizeCountdownCanvas() {
        var prevWidth = countdownViewport.width;
        var prevHeight = countdownViewport.height;
        countdownViewport = resizeFullscreenCanvas(countdownCanvas, countdownCtx);

        if (prevWidth > 0 && prevHeight > 0 && countdownParticles.length > 0) {
            var offsetX = (countdownViewport.width - prevWidth) / 2;
            var offsetY = (countdownViewport.height - prevHeight) / 2;
            for (var i = 0; i < countdownParticles.length; i++) {
                countdownParticles[i].x += offsetX;
                countdownParticles[i].y += offsetY;
                countdownParticles[i].targetX += offsetX;
                countdownParticles[i].targetY += offsetY;
            }
        }
    }

    /**
     * 在离屏 Canvas 上绘制目标文字并采样不透明像素点，生成对应的粒子集合
     * @param {string} text 当前要展示的倒计时数字或祝福词
     */
    function createTextParticles(text) {
        countdownParticles = [];

        var viewWidth = countdownViewport.width;
        var viewHeight = countdownViewport.height;
        var tempCanvas = document.createElement('canvas');
        var tempCtx = tempCanvas.getContext('2d');

        // 根据视口宽高计算初始字号，并通过 measureText 自动收缩超长自定义文案以防裁切
        var fontSize = Math.max(36, Math.min(viewWidth / 5, viewHeight * 0.55, 500));
        tempCtx.font = 'bold ' + fontSize + 'px Arial, "Microsoft YaHei", "PingFang SC", sans-serif';
        var maxTextWidth = viewWidth * 0.86;
        var measuredWidth = tempCtx.measureText(text).width;
        if (measuredWidth > maxTextWidth && measuredWidth > 0) {
            fontSize = Math.max(28, Math.floor(fontSize * (maxTextWidth / measuredWidth)));
        }

        // 在小屏设备上按字号等比缩小采样步长与粒子尺寸，保证移动端多笔画汉字依然清晰可辨
        var responsiveScale = Math.min(1, fontSize / 260);
        var sampleStep = Math.max(
            4,
            Math.round(CONFIG.countdown.baseParticleDensity * responsiveScale)
        );
        var particleRadius = Math.max(
            1.8,
            CONFIG.countdown.baseParticleSize * responsiveScale
        );

        tempCanvas.width = Math.max(1, Math.floor(viewWidth));
        tempCanvas.height = Math.max(1, Math.ceil(fontSize * 1.5));

        // 调整画布宽高会重置 Context 状态，需重新设置字体与对齐属性
        tempCtx.font = 'bold ' + fontSize + 'px Arial, "Microsoft YaHei", "PingFang SC", sans-serif';
        tempCtx.fillStyle = CONFIG.countdown.color;
        tempCtx.textAlign = 'center';
        tempCtx.textBaseline = 'middle';
        tempCtx.fillText(text, tempCanvas.width / 2, tempCanvas.height / 2);

        var imageData = tempCtx.getImageData(0, 0, tempCanvas.width, tempCanvas.height).data;
        var offsetX = viewWidth / 2 - tempCanvas.width / 2;
        var offsetY = viewHeight / 2 - tempCanvas.height / 2;

        // 按固定步长扫描像素 Alpha 通道（> 128 视为文字笔画内部）
        for (var y = 0; y < tempCanvas.height; y += sampleStep) {
            for (var x = 0; x < tempCanvas.width; x += sampleStep) {
                var alphaIndex = (y * tempCanvas.width + x) * 4 + 3;
                if (imageData[alphaIndex] > 128) {
                    countdownParticles.push({
                        x: Math.random() * viewWidth,
                        y: Math.random() * viewHeight,
                        targetX: x + offsetX,
                        targetY: y + offsetY,
                        size: particleRadius + Math.random() * responsiveScale
                    });
                }
            }
        }

        // 按比例追加辅助粒子，让文字边缘与笔画显得更加丰满柔和
        var baseCount = countdownParticles.length;
        if (baseCount > 0) {
            var extraCount = Math.floor(baseCount * CONFIG.countdown.extraParticleRatio);
            for (var i = 0; i < extraCount; i++) {
                var source = countdownParticles[i % baseCount];
                countdownParticles.push({
                    x: source.x + (Math.random() - 0.5) * 100,
                    y: source.y + (Math.random() - 0.5) * 100,
                    targetX: source.targetX,
                    targetY: source.targetY,
                    size: particleRadius * 0.8 + Math.random() * 1.2 * responsiveScale
                });
            }
        }
    }

    /**
     * 结束倒计时流程：隐藏顶层倒计时画布，渐显中心祝福语并启动爱心粒子系统
     */
    function finishCountdown() {
        if (countdownFinished) {
            return;
        }
        countdownFinished = true;
        countdownCanvas.style.display = 'none';

        var blessingEl = document.getElementById('child');
        if (blessingEl) {
            blessingEl.classList.add('is-visible');
        }

        if (!pinkboardStarted) {
            pinkboardStarted = true;
            initPinkboard();
        }
    }

    /**
     * 倒计时粒子主渲染循环（基于帧间隔 deltaTime 归一化，兼容 60Hz/120Hz/144Hz 屏幕）
     * @param {number} timestamp
     */
    function updateCountdownParticles(timestamp) {
        if (countdownFinished) {
            return;
        }

        var nowSeconds = timestamp / 1000;
        var deltaTime = countdownLastTime ? Math.min(nowSeconds - countdownLastTime, 0.1) : 1 / 60;
        countdownLastTime = nowSeconds;

        var frameScale = deltaTime * 60;
        // 与帧率无关的指数缓动系数：在 60Hz 下等价于配置值 formSpeed
        var easeFactor = 1 - Math.pow(1 - CONFIG.countdown.formSpeed, frameScale);

        var viewWidth = countdownViewport.width;
        var viewHeight = countdownViewport.height;
        var centerX = viewWidth / 2;
        var centerY = viewHeight / 2;

        countdownCtx.clearRect(0, 0, viewWidth, viewHeight);

        var allReachedTarget = true;
        var particlesOnScreen = 0;

        for (var i = 0; i < countdownParticles.length; i++) {
            var p = countdownParticles[i];

            if (countdownStage === 'forming') {
                var dx = p.targetX - p.x;
                var dy = p.targetY - p.y;

                if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
                    p.x += dx * easeFactor;
                    p.y += dy * easeFactor;
                    allReachedTarget = false;
                } else {
                    // 抵达目标点附近后直接吸附对齐，防止停留阶段产生微小漂移
                    p.x = p.targetX;
                    p.y = p.targetY;
                }
            } else if (countdownStage === 'dispersing') {
                var offsetFromCenterX = p.x - centerX;
                var offsetFromCenterY = p.y - centerY;
                var angle = Math.atan2(offsetFromCenterY, offsetFromCenterX);
                var distance = Math.sqrt(
                    offsetFromCenterX * offsetFromCenterX +
                        offsetFromCenterY * offsetFromCenterY
                );
                var speed =
                    CONFIG.countdown.disperseSpeed * (1 + distance / Math.max(1, viewWidth));

                p.x += Math.cos(angle) * speed * frameScale;
                p.y += Math.sin(angle) * speed * frameScale;

                // 在主循环内直接统计仍处于屏幕可见范围的粒子数，避免每帧额外 filter 分配数组
                if (
                    p.x > -50 &&
                    p.x < viewWidth + 50 &&
                    p.y > -50 &&
                    p.y < viewHeight + 50
                ) {
                    particlesOnScreen++;
                }
            }

            // 使用预渲染的发光精灵绘制粒子，性能远高于逐粒子实时计算 shadowBlur
            var drawSize = p.size * countdownGlowSprite.scaleRatio;
            countdownCtx.drawImage(
                countdownGlowSprite.canvas,
                p.x - drawSize / 2,
                p.y - drawSize / 2,
                drawSize,
                drawSize
            );
        }

        // 状态机流转：汇聚完成 -> 定格停留 -> 向外发散 -> 切换下一词或收尾
        if (countdownStage === 'forming' && allReachedTarget) {
            countdownStage = 'holding';
            countdownHoldElapsed = 0;
        } else if (countdownStage === 'holding') {
            countdownHoldElapsed += deltaTime;
            if (countdownHoldElapsed >= CONFIG.countdown.holdDuration) {
                countdownStage = 'dispersing';
            }
        } else if (countdownStage === 'dispersing') {
            if (particlesOnScreen <= countdownParticles.length * CONFIG.countdown.remainRatioToNext) {
                currentTextIndex++;
                if (currentTextIndex < CONFIG.countdown.texts.length) {
                    createTextParticles(CONFIG.countdown.texts[currentTextIndex]);
                    countdownStage = 'forming';
                } else {
                    finishCountdown();
                    return;
                }
            }
        }

        requestAnimationFrame(updateCountdownParticles);
    }

    // ==================== 3. 中心爱心粒子系统 ====================
    var resizeHeartCanvas = null; // 在 initPinkboard 启动后挂载窗口缩放回调

    /**
     * 启动中心跳动爱心粒子渲染系统
     */
    function initPinkboard() {
        var heartConfig = CONFIG.heart;

        /**
         * 二维向量类：封装心形轨迹采样点与速度/加速度向量运算
         */
        function Point(x, y) {
            this.x = typeof x !== 'undefined' ? x : 0;
            this.y = typeof y !== 'undefined' ? y : 0;
        }

        Point.prototype.clone = function () {
            return new Point(this.x, this.y);
        };

        /**
         * 不传参时返回向量模长；传入 newLength 时将向量缩放为指定长度并返回自身
         * @param {number} [newLength]
         * @returns {number|Point}
         */
        Point.prototype.length = function (newLength) {
            if (typeof newLength === 'undefined') {
                return Math.sqrt(this.x * this.x + this.y * this.y);
            }
            this.normalize();
            this.x *= newLength;
            this.y *= newLength;
            return this;
        };

        Point.prototype.normalize = function () {
            var currentLength = this.length();
            if (currentLength === 0) {
                return this;
            }
            this.x /= currentLength;
            this.y /= currentLength;
            return this;
        };

        /**
         * 单个爱心粒子实体：维护位置、速度、阻尼加速度与存活时间
         */
        function Particle() {
            this.position = new Point();
            this.velocity = new Point();
            this.acceleration = new Point();
            this.age = 0;
        }

        Particle.prototype.initialize = function (x, y, dx, dy) {
            this.position.x = x;
            this.position.y = y;
            this.velocity.x = dx;
            this.velocity.y = dy;
            this.acceleration.x = dx * heartConfig.accelerationFactor;
            this.acceleration.y = dy * heartConfig.accelerationFactor;
            this.age = 0;
        };

        Particle.prototype.update = function (deltaTime) {
            this.position.x += this.velocity.x * deltaTime;
            this.position.y += this.velocity.y * deltaTime;
            this.velocity.x += this.acceleration.x * deltaTime;
            this.velocity.y += this.acceleration.y * deltaTime;
            this.age += deltaTime;
        };

        Particle.prototype.draw = function (context, spriteImage, scale) {
            var progress = Math.min(1, this.age / heartConfig.duration);
            var size = heartConfig.spriteSize * scale * easeOutCubic(progress);

            context.globalAlpha = Math.max(0, 1 - progress);
            context.drawImage(
                spriteImage,
                this.position.x - size / 2,
                this.position.y - size / 2,
                size,
                size
            );
        };

        /**
         * 环形粒子对象池（Ring Buffer）：
         * 预先分配固定数量的 Particle 实例，通过 firstActive 与 firstFree 双指针循环复用，
         * 实现 O(1) 发射与回收，彻底避免高频创建对象导致的垃圾回收（GC）卡顿。
         * @param {number} capacity 对象池容量
         */
        function ParticlePool(capacity) {
            // 环形队列预留 1 个哨兵空位用于区分「队空」与「队满」，确保可同时容纳完整的 capacity 个活跃粒子
            var poolLength = capacity + 1;
            this.particles = new Array(poolLength);
            this.firstActive = 0;
            this.firstFree = 0;
            this.duration = heartConfig.duration;

            for (var i = 0; i < poolLength; i++) {
                this.particles[i] = new Particle();
            }
        }

        ParticlePool.prototype.add = function (x, y, dx, dy) {
            this.particles[this.firstFree].initialize(x, y, dx, dy);
            this.firstFree = (this.firstFree + 1) % this.particles.length;

            // 若队列已满，推进队首指针以覆盖最老的粒子
            if (this.firstActive === this.firstFree) {
                this.firstActive = (this.firstActive + 1) % this.particles.length;
            }
        };

        ParticlePool.prototype.update = function (deltaTime) {
            var i;
            if (this.firstActive < this.firstFree) {
                for (i = this.firstActive; i < this.firstFree; i++) {
                    this.particles[i].update(deltaTime);
                }
            } else if (this.firstFree < this.firstActive) {
                for (i = this.firstActive; i < this.particles.length; i++) {
                    this.particles[i].update(deltaTime);
                }
                for (i = 0; i < this.firstFree; i++) {
                    this.particles[i].update(deltaTime);
                }
            }

            // 回收所有超过生命周期的队首粒子
            while (
                this.firstActive !== this.firstFree &&
                this.particles[this.firstActive].age >= this.duration
            ) {
                this.firstActive = (this.firstActive + 1) % this.particles.length;
            }
        };

        ParticlePool.prototype.draw = function (context, spriteImage, scale) {
            var i;
            if (this.firstActive < this.firstFree) {
                for (i = this.firstActive; i < this.firstFree; i++) {
                    this.particles[i].draw(context, spriteImage, scale);
                }
            } else if (this.firstFree < this.firstActive) {
                for (i = this.firstActive; i < this.particles.length; i++) {
                    this.particles[i].draw(context, spriteImage, scale);
                }
                for (i = 0; i < this.firstFree; i++) {
                    this.particles[i].draw(context, spriteImage, scale);
                }
            }
            // 恢复默认不透明度，保持 Canvas 上下文状态整洁
            context.globalAlpha = 1;
        };

        /**
         * 经典心形参数方程（t ∈ [-π, π]）：
         * x(t) = 160 * sin³(t)
         * y(t) = 130 * cos(t) - 50 * cos(2t) - 20 * cos(3t) - 10 * cos(4t) + 25
         * @param {number} t 弧度参数
         * @returns {Point}
         */
        function pointOnHeart(t) {
            return new Point(
                160 * Math.pow(Math.sin(t), 3),
                130 * Math.cos(t) -
                    50 * Math.cos(2 * t) -
                    20 * Math.cos(3 * t) -
                    10 * Math.cos(4 * t) +
                    25
            );
        }

        /**
         * 按设备像素比在离屏 Canvas 上预渲染一枚高清迷你爱心精灵贴图
         * @returns {HTMLCanvasElement}
         */
        function createHeartSprite() {
            var dpr = getDevicePixelRatio();
            var pixelSize = Math.ceil(heartConfig.spriteSize * dpr);
            var offscreen = document.createElement('canvas');
            var offCtx = offscreen.getContext('2d');

            offscreen.width = pixelSize;
            offscreen.height = pixelSize;

            function mapToSpritePoint(t) {
                var pt = pointOnHeart(t);
                pt.x = pixelSize / 2 + (pt.x * pixelSize) / 350;
                pt.y = pixelSize / 2 - (pt.y * pixelSize) / 350;
                return pt;
            }

            offCtx.beginPath();
            var t = -Math.PI;
            var pt = mapToSpritePoint(t);
            offCtx.moveTo(pt.x, pt.y);
            while (t < Math.PI) {
                t += 0.01;
                pt = mapToSpritePoint(t);
                offCtx.lineTo(pt.x, pt.y);
            }
            offCtx.closePath();
            offCtx.fillStyle = heartConfig.color;
            offCtx.fill();

            return offscreen;
        }

        var canvas = document.getElementById('pinkboard');
        var context = canvas.getContext('2d');
        var particles = new ParticlePool(heartConfig.particleCount);
        var particleRate = heartConfig.particleCount / heartConfig.duration; // 每秒恒定发射粒子数
        var emissionAccumulator = 0; // 浮点粒子发射累加器，确保高刷屏（120Hz/240Hz）发射速率严格一致
        var heartSprite = createHeartSprite();
        var heartViewport = { width: 0, height: 0, dpr: 1 };
        var heartScale = 1;
        var lastTimeSeconds = 0;

        resizeHeartCanvas = function () {
            var prevDpr = heartViewport.dpr;
            heartViewport = resizeFullscreenCanvas(canvas, context);
            // 桌面端保持 1:1 原始比例；窄屏手机按视口平滑缩小，防止爱心两侧超出屏幕
            heartScale = Math.min(
                1,
                Math.min(heartViewport.width, heartViewport.height) / heartConfig.referenceViewport
            );
            // 若窗口跨显示器移动导致 DPR 变化，重新生成对应分辨率的精灵贴图
            if (prevDpr !== heartViewport.dpr) {
                heartSprite = createHeartSprite();
            }
        };

        /**
         * 爱心粒子主渲染循环
         * @param {number} timestamp
         */
        function renderHeart(timestamp) {
            requestAnimationFrame(renderHeart);

            var nowSeconds = timestamp / 1000;
            // 限制单帧最大 deltaTime 为 0.1s，防止后台切回标签页时瞬间爆发大量粒子或位置跳变
            var deltaTime = lastTimeSeconds ? Math.min(nowSeconds - lastTimeSeconds, 0.1) : 1 / 60;
            lastTimeSeconds = nowSeconds;

            context.clearRect(0, 0, heartViewport.width, heartViewport.height);

            // 使用累加器精确按时间比例生成粒子，避免在高刷新率屏幕上因向上取整导致过度发射
            emissionAccumulator += particleRate * deltaTime;
            var emitCount = Math.floor(emissionAccumulator);
            emissionAccumulator -= emitCount;

            var centerX = heartViewport.width / 2;
            var centerY = heartViewport.height / 2;

            for (var i = 0; i < emitCount; i++) {
                var pos = pointOnHeart(Math.PI - 2 * Math.PI * Math.random());
                var dir = pos.clone().length(heartConfig.velocity * heartScale);
                particles.add(
                    centerX + pos.x * heartScale,
                    centerY - pos.y * heartScale,
                    dir.x,
                    -dir.y
                );
            }

            particles.update(deltaTime);
            particles.draw(context, heartSprite, heartScale);
        }

        resizeHeartCanvas();
        requestAnimationFrame(renderHeart);
    }

    // ==================== 4. 统一生命周期初始化与防抖窗口自适应 ====================
    var resizePending = false;

    /**
     * 统一合并的窗口 resize 处理器（通过 requestAnimationFrame 节流，避免连续缩放时重复重排画布）
     */
    window.addEventListener('resize', function () {
        if (resizePending) {
            return;
        }
        resizePending = true;
        requestAnimationFrame(function () {
            resizePending = false;
            resizeRainCanvas();
            if (!countdownFinished) {
                resizeCountdownCanvas();
            }
            if (typeof resizeHeartCanvas === 'function') {
                resizeHeartCanvas();
            }
        });
    });

    /**
     * 启动开场倒计时或直接进入爱心主画面
     */
    function startExperience() {
        if (!CONFIG.countdown.texts || CONFIG.countdown.texts.length === 0) {
            finishCountdown();
            return;
        }
        resizeCountdownCanvas();
        createTextParticles(CONFIG.countdown.texts[0]);
        requestAnimationFrame(updateCountdownParticles);
    }

    // 立即启动底层背景字符雨
    resizeRainCanvas();
    requestAnimationFrame(animateRain);

    // 等待页面资源就绪后启动前景倒计时粒子动画
    if (document.readyState === 'complete') {
        startExperience();
    } else {
        window.addEventListener('load', startExperience);
    }
})();
