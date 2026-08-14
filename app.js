document.addEventListener('DOMContentLoaded', function() {
    var serverIntervals = {};
    var historyLength = 30;

    var serversGrid = document.getElementById('serversGrid');
    var totalServers = document.getElementById('totalServers');
    var onlineServers = document.getElementById('onlineServers');
    var avgPing = document.getElementById('avgPing');
    var toast = document.getElementById('toast');
    var cursorGlow = document.getElementById('cursorGlow');

    var prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // --- Cursor Glow ---
    document.addEventListener('mousemove', function(e) {
        cursorGlow.style.left = e.clientX + 'px';
        cursorGlow.style.top = e.clientY + 'px';
    });

    // --- Smoke particles (оптимизировано: меньше форм, ниже FPS) ---
    var canvas = document.getElementById('particlesCanvas');
    var ctx = canvas.getContext('2d');
    var blobs = [];
    var isCoarsePointer = window.matchMedia('(pointer: coarse)').matches;

    function resizeCanvas() {
        var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        canvas.width = window.innerWidth * dpr;
        canvas.height = window.innerHeight * dpr;
        canvas.style.width = window.innerWidth + 'px';
        canvas.style.height = window.innerHeight + 'px';
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    window.addEventListener('resize', resizeCanvas);
    resizeCanvas();

    var smokePalette = [
        { h: 190, s: 70, l: 50 },
        { h: 200, s: 60, l: 45 },
        { h: 180, s: 65, l: 40 }
    ];

    function createBlob() {
        var p = smokePalette[Math.floor(Math.random() * smokePalette.length)];
        var isLarge = Math.random() < 0.3;
        var depth = isLarge ? 0.4 : 0.7;
        return {
            x: Math.random() * window.innerWidth,
            y: Math.random() * window.innerHeight,
            baseR: isLarge ? (180 + Math.random() * 150) : (80 + Math.random() * 100),
            vx: (Math.random() - 0.5) * 0.05 * depth,
            vy: (Math.random() - 0.5) * 0.04 * depth,
            fx: 0, fy: 0,
            depth: depth,
            h: p.h, s: p.s, l: p.l,
            baseOp: (isLarge ? 0.015 : 0.025) * depth,
            swirl: Math.random() * Math.PI * 2,
            swirlSpeed: 0.0002 + Math.random() * 0.0005,
            swirlAmp: 12 + Math.random() * 30,
            pulse: Math.random() * Math.PI * 2,
            pulseSpeed: 0.0002 + Math.random() * 0.0006,
            squish: 0.6 + Math.random() * 0.3
        };
    }

    var BLOB_COUNT = isCoarsePointer ? 4 : 8;
    for (var i = 0; i < BLOB_COUNT; i++) blobs.push(createBlob(i));

    var smokeMouse = { x: -9999, y: -9999, tx: -9999, ty: -9999 };

    if (!isCoarsePointer && !prefersReducedMotion) {
        document.addEventListener('mousemove', function(e) {
            smokeMouse.tx = e.clientX;
            smokeMouse.ty = e.clientY;
        }, { passive: true });
    }

    function animateBlobs() {
        var W = window.innerWidth, H = window.innerHeight;

        smokeMouse.x += (smokeMouse.tx - smokeMouse.x) * 0.15;
        smokeMouse.y += (smokeMouse.ty - smokeMouse.y) * 0.15;

        ctx.clearRect(0, 0, W, H);
        ctx.globalCompositeOperation = 'screen';

        for (var i = 0; i < blobs.length; i++) {
            var b = blobs[i];
            b.swirl += b.swirlSpeed;
            b.pulse += b.pulseSpeed;

            // Взаимодействие с курсором (упрощено)
            var dx = b.x - smokeMouse.x;
            var dy = b.y - smokeMouse.y;
            var dist = Math.sqrt(dx * dx + dy * dy);
            var radius = 300 * (0.6 + b.depth * 0.4);
            if (dist < radius && dist > 0.1) {
                var force = (1 - dist / radius) * 0.08 * b.depth;
                b.fx += (dx / dist) * force;
                b.fy += (dy / dist) * force;
            }
            b.fx *= 0.92;
            b.fy *= 0.92;

            b.x += b.vx + b.fx;
            b.y += b.vy + b.fy;
            if (b.x < -b.baseR) b.x = W + b.baseR;
            else if (b.x > W + b.baseR) b.x = -b.baseR;
            if (b.y < -b.baseR) b.y = H + b.baseR;
            else if (b.y > H + b.baseR) b.y = -b.baseR;

            var ox = Math.cos(b.swirl) * b.swirlAmp;
            var oy = Math.sin(b.swirl * 1.3) * b.swirlAmp * 0.8;
            var pulseFactor = 1 + Math.sin(b.pulse) * 0.08;
            var r = b.baseR * pulseFactor;
            var op = b.baseOp * (0.85 + Math.sin(b.pulse * 0.7) * 0.15);
            var cx = b.x + ox, cy = b.y + oy;

            ctx.save();
            ctx.translate(cx, cy);
            ctx.scale(1.2, b.squish);
            var grd = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
            grd.addColorStop(0, 'hsla(' + b.h + ',' + b.s + '%,' + b.l + '%,' + op + ')');
            grd.addColorStop(0.5, 'hsla(' + b.h + ',' + b.s + '%,' + b.l + '%,' + (op * 0.35) + ')');
            grd.addColorStop(1, 'hsla(' + b.h + ',' + b.s + '%,' + b.l + '%,0)');
            ctx.fillStyle = grd;
            ctx.beginPath();
            ctx.arc(0, 0, r, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
        ctx.globalCompositeOperation = 'source-over';

        if (!prefersReducedMotion) requestAnimationFrame(animateBlobs);
    }

    // Запускаем дым с пониженной частотой для экономии
    if (!prefersReducedMotion) {
        // Первый кадр сразу, дальше через requestAnimationFrame
        animateBlobs();
    }

    // --- Language ---
    function getI18n(key) {
        return (window.i18n.ru && window.i18n.ru[key]) || key;
    }

    // --- Server data ---
    function generateRandomData() {
        var data = [];
        for (var i = 0; i < historyLength; i++) {
            data.push({ cpu: 10 + Math.random() * 70, ram: 20 + Math.random() * 60 });
        }
        return data;
    }

    function generateMetrics() {
        return {
            ping: Math.floor(15 + Math.random() * 85),
            uptime: Math.floor(10 + Math.random() * 30),
            threads: Math.floor(200 + Math.random() * 800),
            packets: Math.floor(1000 + Math.random() * 4000)
        };
    }

    var serverHistory = {};
    window.serverData.forEach(function(s) {
        serverHistory[s.id] = generateRandomData();
    });

    function drawChart(canvas, history, metric, color) {
        if (!canvas) return;
        var parent = canvas.parentElement;
        if (!parent) return;
        var width = parent.clientWidth || 300;
        var height = 50;

        canvas.width = width * 2;
        canvas.height = height * 2;
        canvas.style.width = width + 'px';
        canvas.style.height = height + 'px';

        var cctx = canvas.getContext('2d');
        cctx.scale(2, 2);

        var data = history.map(function(d) { return d[metric]; });
        var max = Math.max(100, Math.max.apply(null, data) * 1.15);
        var padding = 3;

        cctx.clearRect(0, 0, width, height);

        // Grid
        cctx.strokeStyle = 'rgba(0,245,255,0.04)';
        cctx.lineWidth = 0.5;
        for (var i = 0; i < 3; i++) {
            var y = padding + (height - padding * 2) * (i / 2);
            cctx.beginPath();
            cctx.moveTo(0, y);
            cctx.lineTo(width, y);
            cctx.stroke();
        }

        if (data.length < 2) return;
        var step = (width - padding * 2) / (data.length - 1);
        var startX = padding;
        var startY = padding + (height - padding * 2) * (1 - data[0] / max);

        cctx.beginPath();
        cctx.strokeStyle = color || '#00f5ff';
        cctx.lineWidth = 1.5;
        cctx.shadowColor = color || '#00f5ff';
        cctx.shadowBlur = 6;
        cctx.moveTo(startX, startY);

        for (var j = 1; j < data.length; j++) {
            var x = padding + j * step;
            var y = padding + (height - padding * 2) * (1 - data[j] / max);
            cctx.lineTo(x, y);
        }
        cctx.stroke();

        var lastX = padding + (data.length - 1) * step;
        cctx.lineTo(lastX, height - padding);
        cctx.lineTo(startX, height - padding);
        cctx.closePath();
        var grad = cctx.createLinearGradient(0, 0, 0, height);
        grad.addColorStop(0, (color || '#00f5ff') + '20');
        grad.addColorStop(1, (color || '#00f5ff') + '00');
        cctx.fillStyle = grad;
        cctx.fill();
        cctx.shadowBlur = 0;
    }

    function renderServers() {
        if (!serversGrid) return;
        serversGrid.innerHTML = '';

        window.serverData.forEach(function(server, idx) {
            var card = document.createElement('div');
            card.className = 'server-card reveal tilt';
            card.style.setProperty('--status-color', server.online ? '#00f5ff' : '#ff6b6b');

            var statusText = server.online ? getI18n('status_online') : getI18n('status_offline');
            var history = serverHistory[server.id] || generateRandomData();
            var last = history[history.length - 1] || { cpu: 0, ram: 0 };
            var metrics = generateMetrics();

            card.innerHTML = `
                <div class="server-header">
                    <span class="server-name">${server.name}</span>
                    <span class="server-status">
                        <span class="status-dot ${server.online ? 'online' : 'offline'}"></span>
                        <span class="status-text">${statusText}</span>
                    </span>
                </div>
                <div class="server-charts">
                    <div class="chart-wrapper">
                        <canvas id="chart-cpu-${server.id}"></canvas>
                        <span class="chart-label">CPU</span>
                    </div>
                    <div class="chart-wrapper">
                        <canvas id="chart-ram-${server.id}"></canvas>
                        <span class="chart-label">RAM</span>
                    </div>
                </div>
                <div class="server-metrics">
                    <div class="metric"><span class="metric-value cpu">${Math.round(last.cpu)}%</span><span class="metric-label">${getI18n('metric_cpu')}</span></div>
                    <div class="metric"><span class="metric-value ram">${Math.round(last.ram)}%</span><span class="metric-label">${getI18n('metric_ram')}</span></div>
                    <div class="metric"><span class="metric-value ping">${metrics.ping}</span><span class="metric-label">${getI18n('metric_ping')}</span></div>
                    <div class="metric"><span class="metric-value uptime">${metrics.uptime}d</span><span class="metric-label">${getI18n('metric_uptime')}</span></div>
                    <div class="metric"><span class="metric-value threads">${metrics.threads}</span><span class="metric-label">${getI18n('metric_threads')}</span></div>
                    <div class="metric"><span class="metric-value pkts">${metrics.packets}</span><span class="metric-label">${getI18n('metric_pkts')}</span></div>
                </div>
            `;

            serversGrid.appendChild(card);

            setTimeout(function() {
                var cpuCanvas = document.getElementById('chart-cpu-' + server.id);
                var ramCanvas = document.getElementById('chart-ram-' + server.id);
                if (cpuCanvas) drawChart(cpuCanvas, history, 'cpu', server.online ? '#00f5ff' : '#6b7280');
                if (ramCanvas) drawChart(ramCanvas, history, 'ram', server.online ? '#00d4ff' : '#6b7280');
            }, 30);

            if (serverIntervals[server.id]) clearInterval(serverIntervals[server.id]);
            if (server.online) {
                serverIntervals[server.id] = setInterval(function() {
                    updateServerData(server.id);
                }, 3000);
            }
        });

        updateStats();
        setupTilt();
        setupScrollReveal();
    }

    function updateServerData(serverId) {
        var server = window.serverData.find(function(s) { return s.id === serverId; });
        if (!server || !server.online) return;

        var history = serverHistory[serverId] || [];
        var prev = history.length ? history[history.length - 1] : { cpu: 30, ram: 40 };
        var newPoint = {
            cpu: Math.min(100, Math.max(5, prev.cpu + (Math.random() - 0.5) * 10)),
            ram: Math.min(95, Math.max(15, prev.ram + (Math.random() - 0.5) * 7))
        };
        history.push(newPoint);
        if (history.length > historyLength) history.shift();
        serverHistory[serverId] = history;

        var cards = document.querySelectorAll('.server-card');
        for (var i = 0; i < cards.length; i++) {
            var nameEl = cards[i].querySelector('.server-name');
            if (nameEl && nameEl.textContent === server.name) {
                var cpuVal = cards[i].querySelector('.metric-value.cpu');
                var ramVal = cards[i].querySelector('.metric-value.ram');
                if (cpuVal) cpuVal.textContent = Math.round(newPoint.cpu) + '%';
                if (ramVal) ramVal.textContent = Math.round(newPoint.ram) + '%';

                var cpuCanvas = cards[i].querySelector('#chart-cpu-' + server.id);
                var ramCanvas = cards[i].querySelector('#chart-ram-' + server.id);
                if (cpuCanvas) drawChart(cpuCanvas, history, 'cpu', '#00f5ff');
                if (ramCanvas) drawChart(ramCanvas, history, 'ram', '#00d4ff');
                break;
            }
        }
        updateStats();
        showToast();
    }

    function updateStats() {
        var online = window.serverData.filter(function(s) { return s.online; }).length;
        var total = window.serverData.length;
        var pings = window.serverData.filter(function(s) { return s.online; }).map(function() {
            return 15 + Math.random() * 70;
        });
        var avg = pings.length ? Math.round(pings.reduce(function(a, b) { return a + b; }, 0) / pings.length) : 0;

        if (totalServers) totalServers.textContent = total;
        if (onlineServers) onlineServers.textContent = online;
        if (avgPing) avgPing.textContent = avg;
    }

    function setupScrollReveal() {
        var observer = new IntersectionObserver(function(entries) {
            entries.forEach(function(entry) {
                if (entry.isIntersecting) {
                    entry.target.classList.add('visible');
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });
        document.querySelectorAll('.reveal').forEach(function(el) { observer.observe(el); });
    }

    function setupTilt() {
        if (prefersReducedMotion) return;
        document.querySelectorAll('.tilt').forEach(function(el) {
            if (el._tiltBound) return;
            el._tiltBound = true;
            var mult = parseFloat(getComputedStyle(el).getPropertyValue('--tilt-mult')) || 1;
            var rafId = 0, pending = null;

            function apply() {
                rafId = 0;
                if (!pending) return;
                var rect = el.getBoundingClientRect();
                if (!rect.width || !rect.height) return;
                var mx = pending.x - rect.left;
                var my = pending.y - rect.top;
                var nx = Math.max(-0.5, Math.min(0.5, mx / rect.width - 0.5));
                var ny = Math.max(-0.5, Math.min(0.5, my / rect.height - 0.5));
                var aspect = rect.width / rect.height;
                var maxAngle = (aspect > 3 ? 4 : (aspect > 2 ? 6 : 8)) * mult;
                el.style.setProperty('--rx', (-ny * maxAngle).toFixed(2) + 'deg');
                el.style.setProperty('--ry', (nx * maxAngle).toFixed(2) + 'deg');
                el.style.setProperty('--lift', (4 * mult).toFixed(1) + 'px');
            }

            el.addEventListener('mouseenter', function(e) {
                el.classList.add('tilting');
                pending = { x: e.clientX, y: e.clientY };
                if (!rafId) rafId = requestAnimationFrame(apply);
            });
            el.addEventListener('mousemove', function(e) {
                pending = { x: e.clientX, y: e.clientY };
                if (!rafId) rafId = requestAnimationFrame(apply);
            });
            el.addEventListener('mouseleave', function() {
                el.classList.remove('tilting');
                el.style.setProperty('--rx', '0deg');
                el.style.setProperty('--ry', '0deg');
                el.style.setProperty('--lift', '0px');
                pending = null;
            });
        });
    }

    var toastTimeout, toastHideTimeout;

    function showToast() {
        clearTimeout(toastTimeout);
        clearTimeout(toastHideTimeout);
        var jx = 40 + (Math.random() - 0.5) * 16;
        var jy = 50 + (Math.random() - 0.5) * 20;
        toast.style.setProperty('--jelly-dx', jx.toFixed(0) + 'px');
        toast.style.setProperty('--jelly-dy', jy.toFixed(0) + 'px');
        toast.classList.remove('show', 'hide');
        void toast.offsetWidth;
        toast.classList.add('show');
        toastTimeout = setTimeout(function() {
            toast.classList.remove('show');
            toast.classList.add('hide');
            toastHideTimeout = setTimeout(function() { toast.classList.remove('hide'); }, 300);
        }, 1000);
    }

    var progressBar = document.getElementById('scrollProgress');
    if (progressBar && !prefersReducedMotion) {
        window.addEventListener('scroll', function() {
            var max = document.documentElement.scrollHeight - window.innerHeight;
            var p = max > 0 ? Math.min(window.scrollY / max, 1) : 0;
            progressBar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
        }, { passive: true });
    }

    renderServers();

    var resizeTimeout;
    window.addEventListener('resize', function() {
        clearTimeout(resizeTimeout);
        resizeTimeout = setTimeout(function() {
            window.serverData.forEach(function(s) {
                var cards = document.querySelectorAll('.server-card');
                for (var i = 0; i < cards.length; i++) {
                    var nameEl = cards[i].querySelector('.server-name');
                    if (nameEl && nameEl.textContent === s.name) {
                        var cpuCanvas = cards[i].querySelector('#chart-cpu-' + s.id);
                        var ramCanvas = cards[i].querySelector('#chart-ram-' + s.id);
                        var history = serverHistory[s.id] || [];
                        if (cpuCanvas) drawChart(cpuCanvas, history, 'cpu', s.online ? '#00f5ff' : '#6b7280');
                        if (ramCanvas) drawChart(ramCanvas, history, 'ram', s.online ? '#00d4ff' : '#6b7280');
                        break;
                    }
                }
            });
        }, 200);
    });

    window.addEventListener('beforeunload', function() {
        Object.values(serverIntervals).forEach(function(id) { clearInterval(id); });
    });
}); 