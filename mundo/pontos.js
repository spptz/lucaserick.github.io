/* Pontos de interação: um losango que, de perto, vira um rótulo com a tecla Enter */
import { THREE } from './vendor/libs.js';
import { clamp } from './base.js';
import { say } from './estado.js';

const holder = document.getElementById('spots');
const list = [];
let current = null;

/* No celular, o que está por perto vira um botão grande embaixo */
const use = document.getElementById('use');
let offered = null;
use.addEventListener('click', event => {
    pressSpot();
    if (event.detail) use.blur();
});
function offer() {
    if (current === offered) return;
    offered = current;
    document.body.classList.toggle('is-near', !!current);
    if (current) use.setAttribute('aria-label', `${say('key.use')}: ${current.text()}`);
}

/* { x, y, z, reach, text(), act(), when() } */
export function spot(options) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'spot';
    button.tabIndex = -1;
    const text = document.createElement('span');
    text.className = 'spot__text';
    const key = document.createElement('span');
    key.className = 'spot__key';
    key.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 6v6H7m0 0 4-4m-4 4 4 4" /></svg>';
    button.append(text, key);
    const item = { y: 1.7, reach: 3.4, when: () => true, ...options, button, label: text, shown: false, near: false };
    button.addEventListener('click', () => { if (item.near) item.act(); });
    text.textContent = item.text();
    holder.append(button);
    list.push(item);
    return item;
}

export function relabel() { list.forEach(item => { item.label.textContent = item.text(); }); }

const at = new THREE.Vector3();
export function placeSpots(camera, w, h, x, z, active) {
    current = null;
    let best = Infinity;
    list.forEach(item => {
        const d = Math.hypot(item.x - x, item.z - z);
        item.far = d;
        if (active && d < item.reach && d < best && item.when()) { best = d; current = item; }
    });
    offer();
    list.forEach(item => {
        const show = active && item.far < 34 && item.when();
        if (show) {
            at.set(item.x, item.y, item.z).project(camera);
            const px = (at.x * 0.5 + 0.5) * w;
            const py = (-at.y * 0.5 + 0.5) * h;
            if (px < -60 || px > w + 60 || py < -60 || py > h + 60) { hide(item); return; }
            // o rótulo aberto nunca sai da tela
            const half = item === current ? item.button.offsetWidth / 2 + 10 : 0;
            item.button.style.transform = `translate(${clamp(px, half, w - half).toFixed(1)}px, ${py.toFixed(1)}px) translate(-50%, -50%)`;
        }
        if (show !== item.shown) {
            item.shown = show;
            item.button.classList.toggle('is-shown', show);
        }
        const near = item === current;
        if (near !== item.near) {
            item.near = near;
            item.button.classList.toggle('is-near', near);
            item.button.tabIndex = near ? 0 : -1;
        }
    });
}
function hide(item) {
    if (!item.shown) return;
    item.shown = item.near = false;
    item.button.classList.remove('is-shown', 'is-near');
    item.button.tabIndex = -1;
}

/* Tecla Enter: aciona o ponto mais próximo. Devolve se havia algum. */
export function pressSpot() {
    if (!current) return false;
    current.act();
    return true;
}
/* Toque rápido em cima do rótulo aberto */
export function tapSpot(x, y) {
    if (!current) return false;
    const box = current.button.getBoundingClientRect();
    return x > box.left - 10 && x < box.right + 10 && y > box.top - 10 && y < box.bottom + 10 && pressSpot();
}
