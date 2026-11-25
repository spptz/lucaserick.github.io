/* Lucas Erick | Portfólio v2.0 — JavaScript puro, sem dependências */
(function () {
    'use strict';

    const root = document.documentElement;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* ------------------------------------------------------------------
       Navbar: borda ao rolar + menu mobile
       ------------------------------------------------------------------ */
    const navbar = document.getElementById('navbar');
    const menuBtn = document.getElementById('mobile-menu-btn');
    const menu = document.getElementById('mobile-menu');

    function setMobileMenuOpen(isOpen) {
        if (!menu || !menuBtn) return;
        menu.hidden = !isOpen;
        menuBtn.setAttribute('aria-expanded', String(isOpen));
        menuBtn.setAttribute('aria-label', isOpen ? 'Fechar menu' : 'Abrir menu');
    }

    if (menuBtn && menu) {
        menuBtn.addEventListener('click', () => setMobileMenuOpen(menu.hidden));
        menu.querySelectorAll('a').forEach(link => {
            link.addEventListener('click', () => setMobileMenuOpen(false));
        });
        document.addEventListener('keydown', event => {
            if (event.key === 'Escape' && !menu.hidden) {
                setMobileMenuOpen(false);
                menuBtn.focus();
            }
        });
        window.matchMedia('(min-width: 921px)').addEventListener('change', event => {
            if (event.matches) setMobileMenuOpen(false);
        });
    }

    /* ------------------------------------------------------------------
       Linha de execução (spine): preenche com a rolagem e marca cada
       seção como etapa concluída. Também destaca o link ativo no menu.
       ------------------------------------------------------------------ */
    const run = document.querySelector('.run');
    const nodes = run ? Array.from(run.querySelectorAll('.node')) : [];
    const steps = nodes.map(node => node.closest('[data-step]'));
    const navLinks = Array.from(document.querySelectorAll('.nav__links a[data-section]'));
    let geometry = null;
    let ticking = false;

    function measure() {
        if (!run || nodes.length < 2) return;
        const runTop = run.getBoundingClientRect().top + window.scrollY;
        const centers = nodes.map(node => {
            const rect = node.getBoundingClientRect();
            return rect.top + window.scrollY + rect.height / 2 - runTop;
        });
        const top = centers[0];
        const height = Math.max(1, centers[centers.length - 1] - top);
        run.style.setProperty('--spine-top', top + 'px');
        run.style.setProperty('--spine-h', height + 'px');
        geometry = { runTop, centers, top, height };
        update();
    }

    function update() {
        ticking = false;
        if (navbar) navbar.classList.toggle('is-scrolled', window.scrollY > 8);
        if (!geometry) return;

        const { runTop, centers, top, height } = geometry;
        const scrollBottom = window.scrollY + window.innerHeight;
        const atEnd = scrollBottom >= document.documentElement.scrollHeight - 4;
        const head = window.scrollY + window.innerHeight * 0.55 - runTop - top;
        const fill = atEnd ? height : Math.min(height, Math.max(0, head));

        run.style.setProperty('--p', (fill / height).toFixed(4));

        let current = -1;
        centers.forEach((center, i) => {
            const done = center - top <= fill + 0.5;
            nodes[i].classList.toggle('is-done', done);
            if (done) current = i;
        });
        nodes.forEach((node, i) => node.classList.toggle('is-current', i === current));

        const activeId = current >= 0 && steps[current] ? steps[current].id : '';
        navLinks.forEach(link => {
            const isActive = link.dataset.section === activeId;
            link.classList.toggle('is-active', isActive);
            if (isActive) link.setAttribute('aria-current', 'true');
            else link.removeAttribute('aria-current');
        });
    }

    function requestUpdate() {
        if (!ticking) {
            ticking = true;
            window.requestAnimationFrame(update);
        }
    }

    window.addEventListener('scroll', requestUpdate, { passive: true });
    window.addEventListener('resize', measure);
    window.addEventListener('load', measure);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
    if ('ResizeObserver' in window && run) new ResizeObserver(measure).observe(run);
    measure();

    /* ------------------------------------------------------------------
       Painel de execução do hero: roda uma vez ao carregar a página
       ------------------------------------------------------------------ */
    const runSteps = Array.from(document.querySelectorAll('.runpanel .run-step'));

    function finishRun() {
        runSteps.forEach(step => step.classList.remove('is-active'));
        root.classList.remove('run-pending');
    }

    if (root.classList.contains('run-pending') && runSteps.length) {
        let i = 0;
        const tick = () => {
            if (i > 0) {
                runSteps[i - 1].classList.remove('is-active');
                runSteps[i - 1].classList.add('is-done');
            }
            if (i === runSteps.length) {
                window.setTimeout(finishRun, 200);
                return;
            }
            runSteps[i].classList.add('is-active');
            i += 1;
            window.setTimeout(tick, 380);
        };
        window.setTimeout(tick, 450);
    } else {
        finishRun();
    }

    /* ------------------------------------------------------------------
       Máquina de escrever (começa com o primeiro texto já escrito)
       ------------------------------------------------------------------ */
    const texts = [
        "Engenharia de Software",
        "Desenvolvimento FullStack",
        "Análise de Dados"
    ];
    const typingElement = document.getElementById('typing-text');

    if (typingElement && !prefersReducedMotion) {
        let count = 0;
        let index = texts[0].length;
        let isDeleting = true;

        const type = () => {
            const currentText = texts[count];
            index += isDeleting ? -1 : 1;
            typingElement.textContent = currentText.slice(0, index);

            let delay = isDeleting ? 45 : 90;

            if (!isDeleting && index === currentText.length) {
                delay = 2200;          // pausa com a palavra completa
                isDeleting = true;
            } else if (isDeleting && index === 0) {
                isDeleting = false;
                count = (count + 1) % texts.length;
                delay = 450;           // pausa antes da próxima palavra
            }

            window.setTimeout(type, delay);
        };

        window.setTimeout(type, 3200);
    }

    /* ------------------------------------------------------------------
       Copiar e-mail
       ------------------------------------------------------------------ */
    const copyBtn = document.getElementById('copy-email');

    if (copyBtn) {
        const label = copyBtn.querySelector('.channel__copy-text');
        const status = document.getElementById('copy-status');
        const iconUse = copyBtn.querySelector('use');
        let resetTimer;

        copyBtn.addEventListener('click', async () => {
            const value = copyBtn.dataset.copy;
            let copied = false;

            try {
                await navigator.clipboard.writeText(value);
                copied = true;
            } catch (error) {
                const field = document.createElement('textarea');
                field.value = value;
                field.setAttribute('readonly', '');
                field.style.position = 'absolute';
                field.style.left = '-9999px';
                document.body.appendChild(field);
                field.select();
                try { copied = document.execCommand('copy'); } catch (e) { copied = false; }
                field.remove();
            }

            label.textContent = copied ? 'Copiado' : 'Copie manualmente';
            if (status) status.textContent = copied ? 'E-mail copiado' : 'Não foi possível copiar. Selecione o e-mail e copie manualmente.';
            copyBtn.classList.toggle('is-copied', copied);
            if (iconUse && copied) iconUse.setAttribute('href', '#i-check');
            window.clearTimeout(resetTimer);
            resetTimer = window.setTimeout(() => {
                label.textContent = 'Copiar';
                copyBtn.classList.remove('is-copied');
                if (iconUse) iconUse.setAttribute('href', '#i-copy');
                if (status) status.textContent = '';
            }, 2000);
        });
    }
})();

/* ------------------------------------------------------------------
   Fundo animado: pulsos de "dados" percorrendo a grade de pontos,
   como sinais num editor de fluxos de automação. Desligado para quem
   pediu menos movimento (a grade estática do CSS continua).
   ------------------------------------------------------------------ */
(function () {
    'use strict';

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const canvas = document.getElementById('bg-flow');
    const ctx = canvas && canvas.getContext ? canvas.getContext('2d') : null;
    if (!ctx) return;

    const CELL = 24;            // mesmo espaçamento da grade do CSS
    const OFF = 12;             // centro do ponto dentro da célula
    const TRAIL = 7;            // comprimento do rastro, em células
    const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    const COLORS = ['76, 230, 242', '76, 230, 242', '76, 230, 242', '176, 120, 255'];
    const isSmall = window.matchMedia('(max-width: 720px), (pointer: coarse)').matches;
    const TARGET = isSmall ? 6 : 12;

    let w = 0;
    let h = 0;
    let dpr = 1;
    let pattern = null;
    let pulses = [];
    let rings = [];
    let last = performance.now();
    let nextSpawn = last + 900;  // começa depois do painel do hero
    let lastPointer = 0;

    const rand = (a, b) => a + Math.random() * (b - a);
    const randInt = (a, b) => Math.floor(rand(a, b + 1));
    const cols = () => Math.max(1, Math.ceil(w / CELL));

    function makePattern() {
        const tile = document.createElement('canvas');
        tile.width = Math.round(CELL * dpr);
        tile.height = Math.round(CELL * dpr);
        const t = tile.getContext('2d');
        t.scale(dpr, dpr);
        t.fillStyle = 'rgba(163, 169, 198, 0.10)';
        t.beginPath();
        t.arc(OFF, OFF, 1.1, 0, Math.PI * 2);
        t.fill();
        pattern = ctx.createPattern(tile, 'repeat');
    }

    function resize() {
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        w = canvas.clientWidth;
        h = canvas.clientHeight;
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        makePattern();
    }

    function spawn(gx, gy) {
        if (gx === undefined) {
            gx = randInt(0, cols() - 1);
            gy = Math.floor((window.scrollY + Math.random() * h) / CELL);
        }
        pulses.push({
            pts: [[gx, gy]],
            dir: DIRS[randInt(0, 3)],
            seg: randInt(2, 6),
            steps: 0,
            life: randInt(10, 26),
            prog: 0,
            speed: rand(3, 5.5),   // células por segundo
            dying: false,
            color: COLORS[randInt(0, COLORS.length - 1)]
        });
    }

    function advance(p) {
        const [x, y] = p.pts[p.pts.length - 1];
        if (p.seg <= 0) {
            // curva de 90°, como um conector de fluxo
            p.dir = p.dir[0] !== 0 ? [0, Math.random() < 0.5 ? 1 : -1] : [Math.random() < 0.5 ? 1 : -1, 0];
            p.seg = randInt(2, 7);
        }
        let nx = x + p.dir[0];
        const ny = y + p.dir[1];
        if (nx < 0 || nx >= cols()) {
            p.dir = [-p.dir[0], 0];
            nx = x + p.dir[0];
        }
        p.pts.push([nx, ny]);
        if (p.pts.length > TRAIL + 1) p.pts.shift();
        p.seg -= 1;
        p.steps += 1;
        if (p.steps >= p.life) {
            p.dying = true;
            rings.push({ x: nx, y: ny, t: 0, color: p.color });  // "etapa concluída"
        }
    }

    const px = g => OFF + g * CELL;

    function drawPulse(p, sy) {
        const pts = p.pts.map(([gx, gy]) => [px(gx), px(gy) - sy]);
        const lerp = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];

        if (p.dying || p.pts.length === TRAIL + 1) {
            if (pts.length > 1) pts[0] = lerp(pts[0], pts[1], p.prog);
        }
        let head = null;
        if (!p.dying) {
            const end = pts[pts.length - 1];
            head = [end[0] + p.dir[0] * CELL * p.prog, end[1] + p.dir[1] * CELL * p.prog];
            pts.push(head);
        }

        const n = pts.length;
        ctx.lineWidth = 1.5;
        ctx.lineCap = 'round';
        for (let i = 0; i < n - 1; i += 1) {
            ctx.strokeStyle = `rgba(${p.color}, ${(0.32 * (i + 1) / (n - 1)).toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(pts[i][0], pts[i][1]);
            ctx.lineTo(pts[i + 1][0], pts[i + 1][1]);
            ctx.stroke();
        }

        if (head) {
            ctx.fillStyle = `rgba(${p.color}, 0.14)`;
            ctx.beginPath();
            ctx.arc(head[0], head[1], 6, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = `rgba(${p.color}, 0.8)`;
            ctx.beginPath();
            ctx.arc(head[0], head[1], 1.9, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    function frame(now) {
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        const sy = window.scrollY;

        // atualiza
        pulses.forEach(p => {
            p.prog += p.speed * dt;
            while (p.prog >= 1) {
                p.prog -= 1;
                if (p.dying) p.pts.shift();
                else advance(p);
            }
        });
        pulses = pulses.filter(p => {
            if (p.dying && p.pts.length <= 1) return false;
            const y = px(p.pts[p.pts.length - 1][1]) - sy;
            return y > -h && y < h * 2;   // longe da tela: descarta
        });
        if (pulses.length < TARGET && now >= nextSpawn) {
            spawn();
            nextSpawn = now + rand(180, 420);
        }
        rings.forEach(r => { r.t += dt; });
        rings = rings.filter(r => r.t < 0.9);

        // desenha
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.translate(0, -Math.round((sy % CELL) * dpr));
        ctx.fillStyle = pattern;
        ctx.fillRect(0, 0, canvas.width, canvas.height + Math.ceil(CELL * dpr));
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        pulses.forEach(p => drawPulse(p, sy));

        rings.forEach(r => {
            const k = r.t / 0.9;
            ctx.strokeStyle = `rgba(${r.color}, ${(0.5 * (1 - k)).toFixed(3)})`;
            ctx.lineWidth = 1.25;
            ctx.beginPath();
            ctx.arc(px(r.x), px(r.y) - sy, 3 + k * 12, 0, Math.PI * 2);
            ctx.stroke();
        });

        window.requestAnimationFrame(frame);
    }

    // no desktop, mover o mouse dispara novos pulsos a partir do cursor
    window.addEventListener('pointermove', event => {
        if (event.pointerType !== 'mouse') return;
        const now = performance.now();
        if (now - lastPointer < 240 || pulses.length >= TARGET + 8) return;
        lastPointer = now;
        spawn(Math.round((event.clientX - OFF) / CELL), Math.round((event.clientY + window.scrollY - OFF) / CELL));
    }, { passive: true });

    window.addEventListener('resize', resize);
    document.documentElement.classList.add('has-flow');
    resize();
    window.requestAnimationFrame(frame);
})();
