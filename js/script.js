/* Lucas Erick | Portfólio v2.0 — JavaScript puro, sem dependências */
(function () {
    'use strict';

    const root = document.documentElement;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // textos traduzidos (js/i18n.js); sem ele, fica o português
    const PT = {
        'menu.open': 'Abrir menu',
        'menu.close': 'Fechar menu',
        'typing': ['Engenharia de Software', 'Desenvolvimento FullStack', 'Análise de Dados'],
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
        window.matchMedia('(min-width: 921px)').addEventListener('change', event => {
            if (event.matches) setMobileMenuOpen(false);
        });
        setMobileMenuOpen(!menu.hidden);
        document.addEventListener('i18n:change', () => setMobileMenuOpen(!menu.hidden));
        // abrir o seletor de idioma fecha o menu mobile (um painel por vez)
        const langBtn = document.getElementById('lang-btn');
        if (langBtn) langBtn.addEventListener('click', () => setMobileMenuOpen(false));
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
    const typingElement = document.getElementById('typing-text');
    let texts = t('typing');
    let count = 0;
    let index = texts[0].length;
    let isDeleting = true;

    if (typingElement) {
        typingElement.textContent = texts[0];
        // ao trocar de idioma, recomeça já com a primeira palavra escrita
        document.addEventListener('i18n:change', () => {
            texts = t('typing');
            count = 0;
            index = texts[0].length;
            isDeleting = true;
            typingElement.textContent = texts[0];
        });
    }

    if (typingElement && !prefersReducedMotion) {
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
    const MAX_LEN = TRAIL * CELL;
    const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    const COLORS = ['76, 230, 242', '76, 230, 242', '76, 230, 242', '176, 120, 255'];
    const isSmall = window.matchMedia('(max-width: 720px), (pointer: coarse)').matches;
    const TARGET = isSmall ? 6 : 12;
    // No celular a rolagem por toque não espera o JavaScript: um canvas fixo na
    // tela, redesenhado a cada quadro, fica para trás e as luzes dão saltos.
    // Lá o canvas faz parte da página (o navegador rola junto, sem atraso),
    // cobre só algumas telas em volta da área visível e é reposicionado quando
    // ela chega perto da borda. A grade de pontos fica no fundo do body.
    const inPage = isSmall;
    const SPAN = 3;             // altura do canvas no celular, em telas

    let w = 0;
    let h = 0;                  // altura do canvas
    let vh = 0;                 // altura da área visível
    let canvasTop = 0;          // y do canvas no documento (só no celular)
    let dpr = 1;
    let pattern = null;
    let pulses = [];
    let rings = [];
    let last = performance.now();
    let nextSpawn = last + 900;  // começa depois do painel do hero
    let lastPointer = 0;
    // áreas onde os pulsos não aparecem: o carrossel de projetos esmaece os cards
    // das bordas (fica semitransparente) e as luzes apareceriam através deles
    const noFlow = Array.from(document.querySelectorAll('.projects'));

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
        vh = window.innerHeight;
        const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
        const nextW = canvas.clientWidth;
        // no celular a barra de endereço muda a altura da tela durante a rolagem:
        // a altura do canvas usa a da tela do aparelho, para não recriá-lo a cada vez,
        // e nunca passa do fim da página (senão aumentaria a área de rolagem)
        const nextH = inPage
            ? Math.min(Math.round(Math.max(vh, window.screen.height) * SPAN), document.body.offsetHeight)
            : canvas.clientHeight;
        if (nextW === w && nextH === h && nextDpr === dpr) return;
        w = nextW;
        h = nextH;
        dpr = nextDpr;
        if (inPage) canvas.style.height = h + 'px';
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        makePattern();
    }

    // Celular: move o canvas para manter a área visível no meio dele.
    // Devolve o y do documento que corresponde ao topo do canvas.
    function place(sy) {
        if (!inPage) return sy;
        const maxTop = Math.max(0, document.body.offsetHeight - h);
        const margin = vh / 2;
        if (sy < canvasTop + margin || sy + vh > canvasTop + h - margin || canvasTop > maxTop) {
            const next = Math.min(maxTop, Math.max(0, Math.round(sy + vh / 2 - h / 2)));
            if (next !== canvasTop) {
                canvasTop = next;
                canvas.style.transform = `translateY(${canvasTop}px)`;
            }
        }
        return canvasTop;
    }

    function spawn(gx, gy) {
        if (gx === undefined) {
            gx = randInt(0, cols() - 1);
            gy = Math.floor((window.scrollY + Math.random() * vh) / CELL);
        }
        let dir = DIRS[randInt(0, 3)];
        if (gx + dir[0] < 0 || gx + dir[0] >= cols()) dir = [-dir[0], 0];  // nasce na borda: anda para dentro
        pulses.push({
            pts: [[gx, gy]],
            dir,
            seg: randInt(2, 6),
            steps: 0,
            life: randInt(10, 26),
            prog: 0,
            speed: rand(3, 5.5),   // células por segundo
            dying: false,
            age: 0,                // segundos de vida, para o fade de entrada
            cut: 0,                // quanto do rastro já recolheu ao terminar (px)
            dieLen: 0,             // tamanho do rastro no momento em que terminou (px)
            color: COLORS[randInt(0, COLORS.length - 1)]
        });
    }

    // comprimento visível do rastro em px (cresce ao nascer, encolhe ao terminar)
    const trailLen = p => Math.min((p.steps + p.prog) * CELL, MAX_LEN) - p.cut;

    const turn = p => {
        // curva de 90°, como um conector de fluxo
        p.dir = p.dir[0] !== 0 ? [0, Math.random() < 0.5 ? 1 : -1] : [Math.random() < 0.5 ? 1 : -1, 0];
        p.seg = randInt(2, 7);
    };

    // A luz chegou à próxima casa: registra o ponto onde ela está de fato
    // e só então escolhe a direção do próximo trecho. Assim a curva sai
    // exatamente da esquina, sem a luz pular para o lado.
    function advance(p) {
        const [x, y] = p.pts[p.pts.length - 1];
        const nx = x + p.dir[0];
        const ny = y + p.dir[1];
        p.pts.push([nx, ny]);
        if (p.seg - 1 <= 0) turn(p);
        else p.seg -= 1;
        // perto da borda da tela: vira para cima/baixo em vez de sair
        const tx = nx + p.dir[0];
        if (tx < 0 || tx >= cols()) {
            p.dir = [0, Math.random() < 0.5 ? 1 : -1];
            p.seg = randInt(2, 7);
        }
        if (p.pts.length > TRAIL + 2) p.pts.shift();
        p.steps += 1;
        if (p.steps >= p.life) {
            p.dying = true;
            p.prog = 0;
            p.dieLen = trailLen(p);
            rings.push({ x: nx, y: ny, t: 0, color: p.color });  // "etapa concluída"
        }
    }

    const px = g => OFF + g * CELL;

    function drawPulse(p, sy) {
        const len = trailLen(p);
        if (len < 0.5) return;

        // fade de entrada ao nascer e de saída enquanto o rastro recolhe
        const fadeIn = Math.min(1, p.age / 0.35);
        const fadeOut = p.dying ? Math.max(0, 1 - p.cut / p.dieLen) : 1;
        const fade = fadeIn * fadeOut;
        const alphaAt = d => (0.34 * Math.pow(1 - d / len, 1.4) * fade).toFixed(3);

        const last = p.pts[p.pts.length - 1];
        const head = [px(last[0]) + p.dir[0] * CELL * p.prog, px(last[1]) - sy + p.dir[1] * CELL * p.prog];

        // percorre o caminho da cabeça para trás, com degradê contínuo pela distância
        ctx.lineWidth = 1.5;
        ctx.lineCap = 'butt';   // pontas retas: sem "contas" mais claras a cada célula
        let a = head;
        let da = 0;
        for (let i = p.pts.length - 1; i >= 0 && da < len; i -= 1) {
            const b = [px(p.pts[i][0]), px(p.pts[i][1]) - sy];
            const segLen = Math.hypot(b[0] - a[0], b[1] - a[1]);
            if (segLen < 0.01) continue;
            let end = b;
            let db = da + segLen;
            if (db > len) {
                const k = (len - da) / segLen;
                end = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
                db = len;
            }
            const grad = ctx.createLinearGradient(a[0], a[1], end[0], end[1]);
            grad.addColorStop(0, `rgba(${p.color}, ${alphaAt(da)})`);
            grad.addColorStop(1, `rgba(${p.color}, ${alphaAt(db)})`);
            ctx.strokeStyle = grad;
            ctx.beginPath();
            ctx.moveTo(a[0], a[1]);
            ctx.lineTo(end[0], end[1]);
            ctx.stroke();
            a = b;
            da = db;
        }

        // brilho suave em volta da cabeça
        const glow = ctx.createRadialGradient(head[0], head[1], 0, head[0], head[1], 8);
        glow.addColorStop(0, `rgba(${p.color}, ${(0.28 * fade).toFixed(3)})`);
        glow.addColorStop(1, `rgba(${p.color}, 0)`);
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(head[0], head[1], 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `rgba(${p.color}, ${(0.85 * fade).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(head[0], head[1], 1.9, 0, Math.PI * 2);
        ctx.fill();
    }

    function frame(now) {
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        const sy = window.scrollY;

        // atualiza
        pulses.forEach(p => {
            p.age += dt;
            if (p.dying) {
                p.cut += p.speed * CELL * dt;   // rastro recolhe na mesma velocidade em que andava
                return;
            }
            p.prog += p.speed * dt;
            while (p.prog >= 1 && !p.dying) {
                p.prog -= 1;
                advance(p);
            }
        });
        pulses = pulses.filter(p => {
            if (p.dying && trailLen(p) <= 0.5) return false;
            const y = px(p.pts[p.pts.length - 1][1]) - sy;
            return y > -vh && y < vh * 2;   // longe da tela: descarta
        });
        if (pulses.length < TARGET && now >= nextSpawn) {
            spawn();
            nextSpawn = now + rand(180, 420);
        }
        rings.forEach(r => { r.t += dt; });
        rings = rings.filter(r => r.t < 0.9);

        // desenha (oy: y do documento no topo do canvas)
        const oy = place(sy);
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        if (!inPage) {
            ctx.translate(0, -Math.round((oy % CELL) * dpr));
            ctx.fillStyle = pattern;
            ctx.fillRect(0, 0, canvas.width, canvas.height + Math.ceil(CELL * dpr));
        }
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        // recorta as áreas sem pulsos (coordenadas da tela → do canvas: + sy - oy)
        ctx.save();
        if (noFlow.length) {
            ctx.beginPath();
            ctx.rect(0, 0, w, h);
            noFlow.forEach(el => {
                const r = el.getBoundingClientRect();
                ctx.rect(r.left, r.top + sy - oy, r.width, r.height);
            });
            ctx.clip('evenodd');
        }

        pulses.forEach(p => drawPulse(p, oy));

        rings.forEach(r => {
            const k = r.t / 0.9;
            const ease = 1 - Math.pow(1 - k, 3);   // abre rápido e desacelera
            ctx.strokeStyle = `rgba(${r.color}, ${(0.5 * (1 - k) * (1 - k)).toFixed(3)})`;
            ctx.lineWidth = 1.25;
            ctx.beginPath();
            ctx.arc(px(r.x), px(r.y) - oy, 3 + ease * 12, 0, Math.PI * 2);
            ctx.stroke();
        });
        ctx.restore();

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
    // no celular a altura do canvas depende da altura da página (fontes, imagens)
    if (inPage && 'ResizeObserver' in window) new ResizeObserver(resize).observe(document.body);
    document.documentElement.classList.add('has-flow');
    if (inPage) document.documentElement.classList.add('flow-in-page');
    resize();
    window.requestAnimationFrame(frame);
})();
