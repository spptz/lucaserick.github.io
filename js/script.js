/* Lucas Erick | Portfólio v3.0 — JavaScript puro, sem dependências */
(function () {
    'use strict';

    const root = document.documentElement;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // textos traduzidos (js/i18n.js); sem ele, fica o português
    const PT = {
        'menu.open': 'Abrir menu',
        'menu.close': 'Fechar menu',
        'copy.label': 'Copiar',
        'copy.done': 'Copiado',
        'copy.manual': 'Copie manualmente',
        'copy.statusOk': 'E-mail copiado',
        'copy.statusFail': 'Não foi possível copiar. Selecione o e-mail e copie manualmente.'
    };
    const t = key => (window.I18N ? window.I18N.t(key) : PT[key]);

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
        menuBtn.setAttribute('aria-label', t(isOpen ? 'menu.close' : 'menu.open'));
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
        window.matchMedia('(min-width: 1024px)').addEventListener('change', event => {
            if (event.matches) setMobileMenuOpen(false);
        });
        setMobileMenuOpen(!menu.hidden);
        document.addEventListener('i18n:change', () => setMobileMenuOpen(!menu.hidden));
        // abrir o seletor de idioma fecha o menu mobile (um painel por vez)
        const langBtn = document.getElementById('lang-btn');
        if (langBtn) langBtn.addEventListener('click', () => setMobileMenuOpen(false));
    }

    /* ------------------------------------------------------------------
       Menu: destaca a seção que está na tela
       ------------------------------------------------------------------ */
    const steps = Array.from(document.querySelectorAll('[data-step]'));
    const navLinks = Array.from(document.querySelectorAll('.nav__links a[data-section]'));
    let ticking = false;

    function update() {
        ticking = false;
        if (navbar) navbar.classList.toggle('is-scrolled', window.scrollY > 8);

        const atEnd = window.scrollY + window.innerHeight >= root.scrollHeight - 4;
        const line = window.innerHeight * 0.4;
        let active = steps[0];
        steps.forEach(step => { if (step.getBoundingClientRect().top <= line) active = step; });
        if (atEnd) active = steps[steps.length - 1];

        navLinks.forEach(link => {
            const isActive = link.dataset.section === active.id;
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
    window.addEventListener('resize', requestUpdate);
    update();

    /* ------------------------------------------------------------------
       Entrada dos blocos conforme a rolagem (uma vez só). A classe
       "motion" vem do <head> e não existe para quem pediu menos movimento.
       ------------------------------------------------------------------ */
    const reveals = document.querySelectorAll('[data-reveal]');
    if (root.classList.contains('motion') && 'IntersectionObserver' in window) {
        const revealer = new IntersectionObserver(entries => {
            entries.forEach(entry => {
                // o que já passou (link direto para uma seção, por exemplo) também aparece
                if (!entry.isIntersecting && entry.boundingClientRect.top > 0) return;
                entry.target.classList.add('is-in');
                revealer.unobserve(entry.target);
            });
        }, { rootMargin: '0px 0px -10% 0px' });
        reveals.forEach(el => revealer.observe(el));
    } else {
        root.classList.remove('motion');
    }
    window.PORTFOLIO_READY = true;

    /* ------------------------------------------------------------------
       Carrossel de projetos: a rolagem é nativa; aqui ficam só as setas
       ------------------------------------------------------------------ */
    const track = document.getElementById('projects-track');
    const trackBtns = Array.from(document.querySelectorAll('#projects-nav [data-dir]'));

    if (track && trackBtns.length) {
        // aria-disabled (e não disabled) para o botão não perder o foco ao chegar na ponta
        const syncTrack = () => {
            const max = track.scrollWidth - track.clientWidth;
            trackBtns.forEach(btn => {
                const atEdge = btn.dataset.dir === '1' ? track.scrollLeft >= max - 2 : track.scrollLeft <= 2;
                btn.setAttribute('aria-disabled', String(atEdge));
            });
            track.classList.toggle('is-end', track.scrollLeft >= max - 2);
        };

        trackBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                if (btn.getAttribute('aria-disabled') === 'true') return;
                const [first, second] = track.children;
                track.scrollBy({
                    left: Number(btn.dataset.dir) * (second.offsetLeft - first.offsetLeft),
                    behavior: prefersReducedMotion ? 'auto' : 'smooth'
                });
            });
        });

        track.addEventListener('scroll', syncTrack, { passive: true });
        window.addEventListener('resize', syncTrack);
        syncTrack();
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

            label.textContent = t(copied ? 'copy.done' : 'copy.manual');
            if (status) status.textContent = t(copied ? 'copy.statusOk' : 'copy.statusFail');
            copyBtn.classList.toggle('is-copied', copied);
            if (iconUse && copied) iconUse.setAttribute('href', '#i-check');
            window.clearTimeout(resetTimer);
            resetTimer = window.setTimeout(() => {
                label.textContent = t('copy.label');
                copyBtn.classList.remove('is-copied');
                if (iconUse) iconUse.setAttribute('href', '#i-copy');
                if (status) status.textContent = '';
            }, 2000);
        });
    }
})();

/* ------------------------------------------------------------------
   Arte do hero: um "L" cursivo feito de uma única fita de linhas finas.
   A fita segue uma curva central (x, y) e, em cada ponto, as linhas se
   espalham na direção (sx, sy). Onde esse espalhamento passa por zero,
   todas se juntam: são as pontas e os brilhos.
   ------------------------------------------------------------------ */
(function () {
    'use strict';

    const canvas = document.getElementById('hero-art');
    const ctx = canvas && canvas.getContext ? canvas.getContext('2d') : null;
    if (!ctx) return;

    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const LINES = 28;
    const STEPS = 220;
    const INTRO = 2.6;          // segundos para a fita se desenhar ao abrir a página
    const BOX = [126, 124];     // quadro em que os pontos abaixo foram desenhados

    // [x, y, sx, sy]
    const PATH = [
        [6, 45, 0, 0],
        [30, 43, 1, 3],
        [62, 37, 2, 9],
        [92, 23, 9, 7],
        [92, 6, 8, -7],
        [74, 4, -5, -8],
        [63, 23, -9, -1],
        [59, 46, -2, 1],
        [53, 68, 7, 3],
        [40, 88, 4, 7],
        [25, 89, -5, 5],
        [26, 77, -4, -5],
        [46, 75, 1, -6],
        [68, 86, -2, 2],
        [94, 95, 4, 9],
        [114, 82, 8, 4],
        [113, 62, 0, 0]
    ];

    // pesos da B-spline cúbica: curva suave, sem quinas, calculada uma vez só
    const ctrl = [PATH[0], PATH[0], ...PATH, PATH[PATH.length - 1], PATH[PATH.length - 1]];
    const spans = ctrl.length - 3;
    const basis = Array.from({ length: STEPS + 1 }, (_, i) => {
        const u = Math.min(i / STEPS * spans, spans - 1e-6);
        const at = Math.floor(u);
        const f = u - at;
        return [at, (1 - f) ** 3 / 6, (3 * f ** 3 - 6 * f ** 2 + 4) / 6, (-3 * f ** 3 + 3 * f ** 2 + 3 * f + 1) / 6, f ** 3 / 6];
    });
    const spine = Array.from(basis, () => [0, 0, 0, 0]);

    let w = 0;
    let h = 0;
    let dpr = 1;
    let ink = null;
    let visible = true;
    let raf = 0;
    let time = 0;
    let last = 0;
    const aim = { x: 0, y: 0 };
    const eye = { x: 0, y: 0 };

    function draw() {
        const scale = Math.min(w / BOX[0], h / BOX[1]);
        const ox = w - BOX[0] * scale;
        const oy = (h - BOX[1] * scale) / 2 + 13 * scale;   // folga para a volta de cima não ser cortada

        // cada ponto respira devagar e o espalhamento gira, o que faz a fita torcer
        const now = ctrl.map(([x, y, sx, sy], i) => {
            const turn = Math.sin(time * 0.32 + i * 0.55) * 0.55 + eye.x * 0.35;
            const open = 1 + Math.sin(time * 0.45 + i * 0.8) * 0.28;
            const cos = Math.cos(turn) * open;
            const sin = Math.sin(turn) * open;
            return [
                x + Math.sin(time * 0.38 + i * 0.7) * 1.5 + eye.x * 1.2,
                y + Math.cos(time * 0.31 + i * 0.9) * 1.5 + eye.y * 1.2,
                sx * cos - sy * sin,
                sx * sin + sy * cos
            ];
        });
        basis.forEach(([at, a, b, c, d], i) => {
            for (let k = 0; k < 4; k += 1) {
                spine[i][k] = now[at][k] * a + now[at + 1][k] * b + now[at + 2][k] * c + now[at + 3][k] * d;
            }
        });

        const intro = still ? 1 : Math.min(1, time / INTRO);
        const drawn = STEPS * (1 - (1 - intro) ** 3);

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);
        ctx.setTransform(dpr * scale, 0, 0, dpr * scale, ox * dpr, oy * dpr);
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = ink;
        ctx.lineJoin = 'round';
        ctx.lineWidth = 1 / scale;
        for (let l = 0; l < LINES; l += 1) {
            // linhas mais juntas numa borda do que na outra, como órbitas
            const k = 1.25 - 2.5 * Math.pow(l / (LINES - 1), 0.72);
            ctx.globalAlpha = 0.36 + 0.4 * Math.pow(l / (LINES - 1), 2);
            ctx.beginPath();
            // cada linha termina de se desenhar um pouco depois da anterior
            const end = Math.min(STEPS, Math.max(0, drawn - (1 - intro) * l * 1.2));
            for (let i = 0; i <= end; i += 1) {
                const p = spine[i];
                ctx.lineTo(p[0] + p[2] * k, p[1] + p[3] * k);
            }
            ctx.stroke();
        }
        ctx.globalAlpha = 1;
    }

    function frame(now) {
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        time += dt;
        eye.x += (aim.x - eye.x) * 0.05;
        eye.y += (aim.y - eye.y) * 0.05;
        draw();
        raf = visible ? window.requestAnimationFrame(frame) : 0;
    }

    function play() {
        if (still || raf || !visible) return;
        last = performance.now();
        raf = window.requestAnimationFrame(frame);
    }

    function resize() {
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        w = canvas.clientWidth;
        h = canvas.clientHeight;
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        // violeta do começo ao fim, com o ciano do logo só na ponta que termina
        ink = ctx.createLinearGradient(30, 0, 116, 92);
        ink.addColorStop(0, '#9B49F5');
        ink.addColorStop(0.72, '#9B49F5');
        ink.addColorStop(1, '#4CE6F2');
        draw();
    }

    if ('ResizeObserver' in window) new ResizeObserver(resize).observe(canvas);
    else window.addEventListener('resize', resize);
    resize();

    // fora da tela a animação para, para não gastar bateria
    if ('IntersectionObserver' in window) {
        new IntersectionObserver(entries => {
            visible = entries[entries.length - 1].isIntersecting;
            play();
        }).observe(canvas);
    }

    window.addEventListener('pointermove', event => {
        if (event.pointerType !== 'mouse') return;
        aim.x = event.clientX / window.innerWidth * 2 - 1;
        aim.y = event.clientY / window.innerHeight * 2 - 1;
    }, { passive: true });

    play();
})();
