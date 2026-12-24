(function () {
    'use strict';

    // ==================== 1. 背景文字雨粒子动画 ====================
    var rainCanvas = document.getElementById('canvas');
    var rainCtx = rainCanvas.getContext('2d');
    var rainTexts = 'I LOVE U'.split('');
    var rainFontSize = 16;
    var drops = [];

    function resizeRainCanvas() {
        rainCanvas.width = window.innerWidth;
        rainCanvas.height = window.innerHeight;
        var columns = Math.ceil(rainCanvas.width / rainFontSize);
        var nextDrops = [];
        for (var x = 0; x < columns; x++) {
            nextDrops[x] = x < drops.length ? drops[x] : 1;
        }
        drops = nextDrops;
    }

    function drawRain() {
        rainCtx.fillStyle = 'rgba(0, 0, 0, 0.05)';
        rainCtx.fillRect(0, 0, rainCanvas.width, rainCanvas.height);
        rainCtx.fillStyle = '#f584b7';
        rainCtx.font = rainFontSize + 'px arial';

        for (var i = 0; i < drops.length; i++) {
            var text = rainTexts[Math.floor(Math.random() * rainTexts.length)];
            rainCtx.fillText(text, i * rainFontSize, drops[i] * rainFontSize);

            if (drops[i] * rainFontSize > rainCanvas.height || Math.random() > 0.95) {
                drops[i] = 0;
            }
            drops[i]++;
        }
    }

    resizeRainCanvas();
    setInterval(drawRain, 33);

    // ==================== 2. 倒计时文字粒子系统 ====================
    var countdownCanvas = document.getElementById('countdownCanvas');
    var countdownCtx = countdownCanvas.getContext('2d');
    var countdownParticles = [];
    var countdownTexts = ['3', '2', '1', '小爱同学', '生日快乐', '我喜欢你'];
    var currentTextIndex = 0;
    var countdownStage = 'forming'; // forming, holding, dispersing
    var countdownHoldTime = 0;
    var countdownFinished = false;
    var pinkboardStarted = false;
    var particleSize = 5;
    var particleDensity = 18;

    function initCountdownCanvas() {
        countdownCanvas.width = window.innerWidth;
        countdownCanvas.height = window.innerHeight;
    }

    function createTextParticles(text) {
        countdownParticles = [];
        var tempCanvas = document.createElement('canvas');
        var tempCtx = tempCanvas.getContext('2d');
        var fontSize = Math.max(24, Math.min(window.innerWidth / 5, 500));
        tempCanvas.width = Math.max(1, Math.floor(window.innerWidth));
        tempCanvas.height = Math.max(1, Math.ceil(fontSize * 1.5));

        tempCtx.font = 'bold ' + fontSize + 'px Arial';
        tempCtx.fillStyle = '#f584b7';
        tempCtx.textAlign = 'center';
        tempCtx.textBaseline = 'middle';
        tempCtx.fillText(text, tempCanvas.width / 2, tempCanvas.height / 2);

        var imageData = tempCtx.getImageData(0, 0, tempCanvas.width, tempCanvas.height);
        var data = imageData.data;

        for (var y = 0; y < tempCanvas.height; y += particleDensity) {
            for (var x = 0; x < tempCanvas.width; x += particleDensity) {
                var index = (y * tempCanvas.width + x) * 4;
                if (data[index + 3] > 128) {
                    countdownParticles.push({
                        x: Math.random() * window.innerWidth,
                        y: Math.random() * window.innerHeight,
                        targetX: x - tempCanvas.width / 2 + window.innerWidth / 2,
                        targetY: y - tempCanvas.height / 2 + window.innerHeight / 2,
                        vx: 0,
                        vy: 0,
                        color: '#f584b7',
                        size: particleSize + Math.random() * 1
                    });
                }
            }
        }

        // 添加额外粒子使文字效果更饱满
        var baseCount = countdownParticles.length;
        for (var i = 0; i < baseCount / 2; i++) {
            var p = countdownParticles[i];
            countdownParticles.push({
                x: p.x + (Math.random() - 0.5) * 100,
                y: p.y + (Math.random() - 0.5) * 100,
                targetX: p.targetX,
                targetY: p.targetY,
                vx: 0,
                vy: 0,
                color: '#f584b7',
                size: particleSize * 0.8 + Math.random() * 1.2
            });
        }
    }

    function updateCountdownParticles() {
        if (countdownFinished) {
            return;
        }

        countdownCtx.clearRect(0, 0, countdownCanvas.width, countdownCanvas.height);

        var allReachedTarget = true;
        var speedFactor = 0.1;

        for (var i = 0; i < countdownParticles.length; i++) {
            var p = countdownParticles[i];

            if (countdownStage === 'forming') {
                var dx = p.targetX - p.x;
                var dy = p.targetY - p.y;
                p.vx = dx * speedFactor;
                p.vy = dy * speedFactor;

                if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
                    allReachedTarget = false;
                }
            } else if (countdownStage === 'dispersing') {
                var centerX = window.innerWidth / 2;
                var centerY = window.innerHeight / 2;
                var angle = Math.atan2(p.y - centerY, p.x - centerX);
                var distance = Math.sqrt(Math.pow(p.x - centerX, 2) + Math.pow(p.y - centerY, 2));

                p.vx = Math.cos(angle) * 8 * (1 + distance / window.innerWidth);
                p.vy = Math.sin(angle) * 8 * (1 + distance / window.innerWidth);
            }

            p.x += p.vx;
            p.y += p.vy;

            countdownCtx.shadowBlur = p.size * 2;
            countdownCtx.shadowColor = p.color;
            countdownCtx.fillStyle = p.color;
            countdownCtx.beginPath();
            countdownCtx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            countdownCtx.fill();
        }

        if (countdownStage === 'forming' && allReachedTarget) {
            countdownStage = 'holding';
            countdownHoldTime = 0;
        } else if (countdownStage === 'holding') {
            countdownHoldTime++;
            if (countdownHoldTime > 60) {
                countdownStage = 'dispersing';
            }
        } else if (countdownStage === 'dispersing') {
            var particlesOnScreen = countdownParticles.filter(function (item) {
                return (
                    item.x > -50 &&
                    item.x < window.innerWidth + 50 &&
                    item.y > -50 &&
                    item.y < window.innerHeight + 50
                );
            }).length;

            if (particlesOnScreen < countdownParticles.length * 0.1) {
                currentTextIndex++;
                if (currentTextIndex < countdownTexts.length) {
                    createTextParticles(countdownTexts[currentTextIndex]);
                    countdownStage = 'forming';
                } else {
                    countdownFinished = true;
                    countdownCanvas.style.display = 'none';
                    document.getElementById('child').style.display = 'block';
                    if (!pinkboardStarted) {
                        initPinkboard();
                        pinkboardStarted = true;
                    }
                    return;
                }
            }
        }

        requestAnimationFrame(updateCountdownParticles);
    }

    // ==================== 3. 爱心粒子系统 ====================
    function initPinkboard() {
        var settings = {
            particles: {
                length: 500,
                duration: 2,
                velocity: 100,
                effect: -0.75,
                size: 30
            }
        };

        var Point = (function () {
            function Point(x, y) {
                this.x = typeof x !== 'undefined' ? x : 0;
                this.y = typeof y !== 'undefined' ? y : 0;
            }
            Point.prototype.clone = function () {
                return new Point(this.x, this.y);
            };
            Point.prototype.length = function (length) {
                if (typeof length === 'undefined') {
                    return Math.sqrt(this.x * this.x + this.y * this.y);
                }
                this.normalize();
                this.x *= length;
                this.y *= length;
                return this;
            };
            Point.prototype.normalize = function () {
                var length = this.length();
                if (length === 0) {
                    return this;
                }
                this.x /= length;
                this.y /= length;
                return this;
            };
            return Point;
        })();

        var Particle = (function () {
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
                this.acceleration.x = dx * settings.particles.effect;
                this.acceleration.y = dy * settings.particles.effect;
                this.age = 0;
            };
            Particle.prototype.update = function (deltaTime) {
                this.position.x += this.velocity.x * deltaTime;
                this.position.y += this.velocity.y * deltaTime;
                this.velocity.x += this.acceleration.x * deltaTime;
                this.velocity.y += this.acceleration.y * deltaTime;
                this.age += deltaTime;
            };
            Particle.prototype.draw = function (context, image) {
                function ease(t) {
                    return (--t) * t * t + 1;
                }
                var size = image.width * ease(this.age / settings.particles.duration);
                context.globalAlpha = 1 - this.age / settings.particles.duration;
                context.drawImage(
                    image,
                    this.position.x - size / 2,
                    this.position.y - size / 2,
                    size,
                    size
                );
            };
            return Particle;
        })();

        var ParticlePool = (function () {
            var particles;
            var firstActive = 0;
            var firstFree = 0;
            var duration = settings.particles.duration;

            function ParticlePool(length) {
                particles = new Array(length);
                for (var i = 0; i < particles.length; i++) {
                    particles[i] = new Particle();
                }
            }
            ParticlePool.prototype.add = function (x, y, dx, dy) {
                particles[firstFree].initialize(x, y, dx, dy);
                firstFree++;
                if (firstFree === particles.length) firstFree = 0;
                if (firstActive === firstFree) firstActive++;
                if (firstActive === particles.length) firstActive = 0;
            };
            ParticlePool.prototype.update = function (deltaTime) {
                var i;
                if (firstActive < firstFree) {
                    for (i = firstActive; i < firstFree; i++) {
                        particles[i].update(deltaTime);
                    }
                }
                if (firstFree < firstActive) {
                    for (i = firstActive; i < particles.length; i++) {
                        particles[i].update(deltaTime);
                    }
                    for (i = 0; i < firstFree; i++) {
                        particles[i].update(deltaTime);
                    }
                }
                while (particles[firstActive].age >= duration && firstActive !== firstFree) {
                    firstActive++;
                    if (firstActive === particles.length) firstActive = 0;
                }
            };
            ParticlePool.prototype.draw = function (context, image) {
                var i;
                if (firstActive < firstFree) {
                    for (i = firstActive; i < firstFree; i++) {
                        particles[i].draw(context, image);
                    }
                }
                if (firstFree < firstActive) {
                    for (i = firstActive; i < particles.length; i++) {
                        particles[i].draw(context, image);
                    }
                    for (i = 0; i < firstFree; i++) {
                        particles[i].draw(context, image);
                    }
                }
            };
            return ParticlePool;
        })();

        (function (canvas) {
            var context = canvas.getContext('2d');
            var particles = new ParticlePool(settings.particles.length);
            var particleRate = settings.particles.length / settings.particles.duration;
            var time;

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

            var heartSprite = (function () {
                var offscreen = document.createElement('canvas');
                var offCtx = offscreen.getContext('2d');
                offscreen.width = settings.particles.size;
                offscreen.height = settings.particles.size;

                function to(t) {
                    var point = pointOnHeart(t);
                    point.x = settings.particles.size / 2 + (point.x * settings.particles.size) / 350;
                    point.y = settings.particles.size / 2 - (point.y * settings.particles.size) / 350;
                    return point;
                }

                offCtx.beginPath();
                var t = -Math.PI;
                var point = to(t);
                offCtx.moveTo(point.x, point.y);
                while (t < Math.PI) {
                    t += 0.01;
                    point = to(t);
                    offCtx.lineTo(point.x, point.y);
                }
                offCtx.closePath();
                offCtx.fillStyle = '#ea80b0';
                offCtx.fill();
                return offscreen;
            })();

            function render() {
                requestAnimationFrame(render);
                var newTime = new Date().getTime() / 1000;
                var deltaTime = Math.min(newTime - (time || newTime), 0.1);
                time = newTime;

                context.clearRect(0, 0, canvas.width, canvas.height);

                var amount = particleRate * deltaTime;
                for (var i = 0; i < amount; i++) {
                    var pos = pointOnHeart(Math.PI - 2 * Math.PI * Math.random());
                    var dir = pos.clone().length(settings.particles.velocity);
                    particles.add(
                        canvas.width / 2 + pos.x,
                        canvas.height / 2 - pos.y,
                        dir.x,
                        -dir.y
                    );
                }

                particles.update(deltaTime);
                particles.draw(context, heartSprite);
            }

            function onResize() {
                canvas.width = canvas.clientWidth;
                canvas.height = canvas.clientHeight;
            }

            window.addEventListener('resize', onResize);
            setTimeout(function () {
                onResize();
                render();
            }, 10);
        })(document.getElementById('pinkboard'));
    }

    // ==================== 4. 统一初始化与窗口自适应 ====================
    window.addEventListener('resize', function () {
        resizeRainCanvas();
        if (!countdownFinished) {
            initCountdownCanvas();
        }
    });

    window.addEventListener('load', function () {
        initCountdownCanvas();
        createTextParticles(countdownTexts[0]);
        updateCountdownParticles();
    });
})();
