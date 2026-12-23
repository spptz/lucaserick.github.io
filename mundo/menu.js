/* Menu, opções, conquistas, avisos e o mapa */
import { memory, on, say, tell } from './estado.js';
import { setMusic, setSound, sound } from './som.js';

const $ = id => document.getElementById(id);
const icon = name => `<svg class="icon" aria-hidden="true"><use href="#i-${name}" /></svg>`;

/* ---------- Conquistas: [nome, quantas partes] ---------- */
const TROPHIES = [
    ['largada', 1], ['turista', 8], ['curioso', 4], ['faxina', 9], ['cafe', 3], ['voo', 1], ['banho', 1], ['boom', 1], ['strike', 1], ['volta', 1], ['ouro', 1], ['farol', 1]
];
let won = memory.get('conquistas', {});
let parts = memory.get('partes', {});
const amount = name => (won[name] ? TROPHIES.find(t => t[0] === name)[1] : Array.isArray(parts[name]) ? parts[name].length : parts[name] || 0);

function drawTrophies() {
    $('trophy-count').textContent = `${TROPHIES.filter(([name]) => won[name]).length}/${TROPHIES.length}`;
    $('trophies').replaceChildren(...TROPHIES.map(([name, total]) => {
        const li = document.createElement('li');
        if (won[name]) li.className = 'is-won';
        li.innerHTML = icon(won[name] ? `cup-${name}` : 'lock');
        const text = document.createElement('p');
        const title = document.createElement('b');
        title.textContent = say(`cup.${name}`);
        text.append(title, say(`cup.${name}.d`));
        li.append(text);
        if (total > 1) {
            const count = document.createElement('small');
            count.textContent = `${Math.min(amount(name), total)}/${total}`;
            li.append(count);
        }
        return li;
    }));
}

/* part: um item de uma lista (sem repetir) ou uma quantidade */
export function award(name, part) {
    if (won[name]) return;
    const total = TROPHIES.find(t => t[0] === name)[1];
    if (total > 1) {
        if (typeof part === 'number') {
            if (part <= (parts[name] || 0)) return;
            parts[name] = part;
        } else {
            const list = parts[name] || [];
            if (list.includes(part)) return;
            parts[name] = [...list, part];
        }
        memory.set('partes', parts);
        if (amount(name) < total) { drawTrophies(); return; }
    }
    won[name] = true;
    memory.set('conquistas', won);
    drawTrophies();
    toast(name);
}
export function forgetTrophies() {
    won = {};
    parts = {};
    memory.clear(['conquistas', 'partes']);
    drawTrophies();
}

/* ---------- Avisos, um de cada vez ---------- */
const queue = [];
let showing = false;
function toast(name) {
    queue.push(name);
    if (!showing) nextToast();
}
function nextToast() {
    const name = queue.shift();
    showing = !!name;
    if (!name) return;
    const box = document.createElement('div');
    box.className = 'toast';
    box.innerHTML = icon(`cup-${name}`);
    const text = document.createElement('p');
    const title = document.createElement('b');
    title.textContent = say(`cup.${name}`);
    text.append(title, say(`cup.${name}.d`));
    box.append(text);
    $('toasts').append(box);
    tell('fanfare');
    window.setTimeout(() => box.classList.add('is-leaving'), 3400);
    window.setTimeout(() => { box.remove(); nextToast(); }, 3900);
}

/* ---------- Painel ---------- */
const panel = $('panel');
const tabs = [...panel.querySelectorAll('[role="tab"]')];
let onChange = () => {};
export const panelOpen = () => !panel.hidden;
export const mapOpen = () => !$('map').hidden;

function pickTab(name, focus) {
    tabs.forEach(tab => {
        const picked = tab.dataset.tab === name;
        tab.setAttribute('aria-selected', String(picked));
        tab.tabIndex = picked ? 0 : -1;
        $(`page-${tab.dataset.tab}`).hidden = !picked;
        if (picked && focus) tab.focus({ preventScroll: true });
    });
    $('panel-picture').src = `fotos/${name}.jpg`;
}
export function openPanel(name = 'home') {
    toggleMap(false);
    pickTab(name);
    if (!panel.hidden) return;
    panel.hidden = false;
    $('menu-button').setAttribute('aria-expanded', 'true');
    tabs.find(t => t.dataset.tab === name).focus({ preventScroll: true });
    tell('ui', true);
    onChange();
}
export function closePanel() {
    if (panel.hidden) return;
    panel.hidden = true;
    disarm();
    $('menu-button').setAttribute('aria-expanded', 'false');
    if (document.activeElement) document.activeElement.blur();
    tell('ui', false);
    onChange();
}
$('menu-button').addEventListener('click', () => (panel.hidden ? openPanel() : closePanel()));
$('panel-close').addEventListener('click', closePanel);
panel.addEventListener('click', event => { if (event.target === panel) closePanel(); });
tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => { pickTab(tab.dataset.tab); tell('ui', true); });
    tab.addEventListener('keydown', event => {
        const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
        if (!step) return;
        event.preventDefault();
        pickTab(tabs[(i + step + tabs.length) % tabs.length].dataset.tab, true);
    });
});
// o foco dá a volta dentro do painel
panel.addEventListener('keydown', event => {
    if (event.key !== 'Tab') return;
    const all = [...panel.querySelectorAll('a[href], button')].filter(el => el.offsetParent && el.tabIndex >= 0);
    const edge = event.shiftKey ? all[0] : all[all.length - 1];
    if (document.activeElement !== edge) return;
    event.preventDefault();
    (event.shiftKey ? all[all.length - 1] : all[0]).focus();
});

/* Teclado, toque ou controle */
export function pickWay(name) {
    panel.querySelectorAll('[data-way]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.way === name)));
    panel.querySelectorAll('[data-way-page]').forEach(p => { p.hidden = p.dataset.wayPage !== name; });
}
panel.querySelectorAll('[data-way]').forEach(b => b.addEventListener('click', () => { pickWay(b.dataset.way); tell('ui', true); }));

/* ---------- Opções ---------- */
const QUALITY = ['high', 'medium', 'low'];
const TIMES = ['auto', 'day', 'night'];
let world = null;
let armed = 0;
const optionButton = name => panel.querySelector(`[data-option="${name}"]`);
function disarm() {
    window.clearTimeout(armed);
    armed = 0;
    optionButton('reset').textContent = say('opt.reset');
}
export function drawOptions() {
    if (!world) return;
    optionButton('sound').textContent = say(sound.on ? 'opt.on' : 'opt.off');
    optionButton('music').textContent = say(sound.music ? 'opt.on' : 'opt.off');
    optionButton('quality').textContent = say(`opt.${world.quality()}`);
    optionButton('time').textContent = say(`opt.${world.time()}`);
    if (!armed) optionButton('reset').textContent = say('opt.reset');
    pickLang.value = window.I18N.lang;
    document.querySelectorAll('[data-sound]').forEach(b => {
        b.setAttribute('aria-pressed', String(sound.on));
        b.querySelector('use').setAttribute('href', sound.on ? '#i-volume' : '#i-mute');
    });
}
export function toggleSound() { setSound(!sound.on); drawOptions(); tell('ui', true); }
document.querySelectorAll('[data-sound]').forEach(b => b.addEventListener('click', event => {
    toggleSound();
    if (event.detail && !panel.contains(b)) b.blur();
}));
const next = (list, value) => list[(list.indexOf(value) + 1) % list.length];
const ACTIONS = {
    sound: toggleSound,
    music: () => setMusic(!sound.music),
    quality: () => world.setQuality(next(QUALITY, world.quality())),
    time: () => world.setTime(next(TIMES, world.time())),
    respawn: () => { closePanel(); world.respawn(); },
    reset: () => {
        if (!armed) {
            optionButton('reset').textContent = say('opt.sure');
            armed = window.setTimeout(disarm, 3500);
            return;
        }
        disarm();
        forgetTrophies();
        world.forget();
    }
};
panel.querySelectorAll('[data-option]').forEach(b => b.addEventListener('click', () => {
    ACTIONS[b.dataset.option]();
    if (b.dataset.option !== 'sound') tell('ui', true);
    drawOptions();
}));

const pickLang = $('lang-pick');
pickLang.addEventListener('change', () => { window.I18N.set(pickLang.value); tell('ui', true); });

/* ---------- Mapa ---------- */
let takePicture = () => {};
export function toggleMap(open = $('map').hidden) {
    if ($('map').hidden === !open) return;
    if (open) { closePanel(); takePicture($('map-image')); }
    $('map').hidden = !open;
    $('map-button').setAttribute('aria-expanded', String(open));
    if (open) $('map-close').focus({ preventScroll: true });
    else if ($('map').contains(document.activeElement)) document.activeElement.blur();
    tell('ui', open);
    onChange();
}
$('map-button').addEventListener('click', () => toggleMap());
$('map').addEventListener('click', event => { if (event.target === $('map') || event.target.closest('#map-close')) toggleMap(false); });

export function setupMenu(options) {
    world = options;
    takePicture = options.photograph;
    onChange = options.change;
    drawTrophies();
    drawOptions();
}
on('language', () => { drawTrophies(); drawOptions(); });
