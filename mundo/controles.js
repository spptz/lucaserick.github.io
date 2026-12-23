/* Teclado, dedo, mouse e controle de videogame, reunidos num só pedido por quadro */
import { clamp } from './base.js';

const KEY = {
    ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
    ShiftLeft: 'boost', ShiftRight: 'boost', ControlLeft: 'brake', ControlRight: 'brake', KeyB: 'brake', Space: 'jump'
};
const held = new Set();
/* Dedos: o primeiro dirige (direcional.js diz para onde), o segundo é o turbo.
   Quando os dois encostam juntos é uma pinça, que mexe na câmera. */
const stick = { id: null, x: 0, y: 0, x0: 0, y0: 0, since: 0, tap: false, drove: false, spent: false };
const second = { id: null, x: 0, y: 0 };
let pinch = null;
export const drag = { id: null, x: 0, y: 0, dx: 0, dy: 0 };
export const wheel = { zoom: 1 };
const pad = { off: !navigator.getGamepads, before: [] };
let jumpAsked = false;
let actions = {};
let ready = () => false;

/* actions: enter, map, menu, mute, respawn, horn, close, begin, any, tap */
export function listen(canvas, isReady, handlers) {
    actions = handlers;
    ready = isReady;

    window.addEventListener('keydown', event => {
        if (event.metaKey || event.altKey || (event.ctrlKey && !event.code.startsWith('Control'))) return;
        const key = KEY[event.code];
        const typing = event.target.closest && event.target.closest('input, textarea, select');
        if (typing) return;
        if (!ready()) {
            if (key || event.code === 'Enter') { if (actions.begin()) event.preventDefault(); }
            return;
        }
        if (event.code === 'Escape') { actions.close(); return; }
        // com o foco num botão ou link, espaço e Enter continuam sendo dele
        const onControl = event.target.closest && event.target.closest('a, button, [role="tab"]');
        if (!event.repeat) {
            if (event.code === 'KeyM') { actions.map(); return; }
            if (event.code === 'KeyL') { actions.mute(); return; }
            if (event.code === 'KeyR') { actions.respawn(); return; }
            if (event.code === 'KeyH') { actions.horn(); return; }
            if (event.code === 'Enter' && !onControl) { actions.enter(); return; }
        }
        if (!key || (key === 'jump' && onControl)) return;
        event.preventDefault();
        if (key === 'jump' && !event.repeat) jumpAsked = true;
        held.add(key);
        if (key !== 'boost') actions.any();
    });
    window.addEventListener('keyup', event => held.delete(KEY[event.code]));
    window.addEventListener('blur', letGo);

    canvas.addEventListener('pointerdown', event => {
        if (!ready()) return;
        if (document.activeElement) document.activeElement.blur();
        const { pointerId: id, clientX: x, clientY: y, timeStamp: since } = event;
        const mouse = event.pointerType === 'mouse';
        if (mouse ? drag.id !== null : stick.id !== null && second.id !== null) return;
        canvas.setPointerCapture(id);
        if (mouse) Object.assign(drag, { id, x, y });
        else if (stick.id === null) Object.assign(stick, { id, x, y, x0: x, y0: y, since, tap: true, drove: false, spent: false });
        else {
            Object.assign(second, { id, x, y });
            stick.tap = false;
            if (since - stick.since < 160) startPinch();
        }
    });
    canvas.addEventListener('pointermove', event => {
        const { pointerId: id, clientX: x, clientY: y } = event;
        if (id === drag.id) {
            drag.dx += x - drag.x;
            drag.dy += y - drag.y;
            Object.assign(drag, { x, y });
        } else if (id === stick.id) {
            Object.assign(stick, { x, y });
            if (Math.hypot(x - stick.x0, y - stick.y0) > 14) stick.tap = false;
        } else if (id === second.id) Object.assign(second, { x, y });
        if (pinch) movePinch();
    });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(type => canvas.addEventListener(type, event => {
        if (event.pointerId === stick.id) {
            // toque rápido: num rótulo aberto, usa; no carro, pula
            const tapped = type === 'pointerup' && stick.tap && event.timeStamp - stick.since < 450;
            stick.id = null;
            if (tapped && actions.tap(stick.x, stick.y)) jumpAsked = true;
        } else if (event.pointerId === second.id) second.id = null;
        else if (event.pointerId === drag.id) drag.id = null;
        else return;
        if (pinch) { pinch = null; drag.id = null; }
    }));
    // sem isto, o iPhone abre a lupa quando a pessoa toca e segura
    canvas.addEventListener('touchstart', event => event.preventDefault(), { passive: false });
    canvas.addEventListener('wheel', event => {
        event.preventDefault();
        wheel.zoom = clamp(wheel.zoom * (1 + event.deltaY * 0.0008), 0.6, 1.7);
    }, { passive: false });
    canvas.addEventListener('contextmenu', event => event.preventDefault());
}

function startPinch() {
    pinch = { gap: 0, zoom: wheel.zoom, x: 0, y: 0 };
    movePinch(true);
    stick.spent = true;       // este dedo já não dirige
    drag.id = 'pinch';
}
function movePinch(first) {
    const gap = Math.max(24, Math.hypot(stick.x - second.x, stick.y - second.y));
    const x = (stick.x + second.x) / 2;
    const y = (stick.y + second.y) / 2;
    if (first) pinch.gap = gap;
    else {
        wheel.zoom = clamp(pinch.zoom * pinch.gap / gap, 0.6, 1.7);
        drag.dx += x - pinch.x;
        drag.dy += y - pinch.y;
    }
    Object.assign(pinch, { x, y });
}

export function letGo() {
    held.clear();
    jumpAsked = false;
    stick.id = second.id = drag.id = pinch = null;
}

/* Controle de videogame: analógico ou setas dirigem, gatilhos aceleram e dão ré */
const PAD_ACTIONS = { 0: 'jump', 3: 'enter', 9: 'menu', 8: 'map', 11: 'horn', 4: 'respawn' };
function readPad() {
    if (pad.off) return null;
    let list;
    try { list = navigator.getGamepads(); } catch (e) { pad.off = true; return null; }     // bloqueado pelo navegador
    const g = [...list].find(p => p && p.connected && p.mapping === 'standard');
    if (!g) return null;
    const down = i => !!(g.buttons[i] && g.buttons[i].pressed);
    const fresh = i => down(i) && !pad.before[i];
    const push = i => (g.buttons[i] ? g.buttons[i].value : 0);
    Object.entries(PAD_ACTIONS).forEach(([i, name]) => {
        if (!fresh(i)) return;
        if (!ready()) { actions.begin(); return; }
        if (name === 'jump') jumpAsked = true;
        else actions[name]();
    });
    pad.before = g.buttons.map(b => b.pressed);
    const x = Math.abs(g.axes[0]) > 0.16 ? g.axes[0] : 0;
    const out = {
        gas: push(7) - push(6) + (down(12) ? 1 : 0) - (down(13) ? 1 : 0),
        turn: -x + (down(14) ? 1 : 0) - (down(15) ? 1 : 0),
        boost: down(2) || down(5), brake: down(1)
    };
    if (Math.abs(out.gas) > 0.1 || out.turn) actions.any();
    return out;
}

/* point(x, y) diz para que lado do carro, e com que força, um ponto da tela aponta */
export function wanted(blocked, point) {
    const p = readPad();
    const jump = jumpAsked;
    jumpAsked = false;
    if (blocked) return { gas: 0, turn: 0, boost: false, brake: false, jump: false, aim: null, touch: false };
    const want = {
        gas: (held.has('up') ? 1 : 0) - (held.has('down') ? 1 : 0),
        turn: (held.has('left') ? 1 : 0) - (held.has('right') ? 1 : 0),
        boost: held.has('boost'), brake: held.has('brake'), jump, aim: null,
        touch: stick.id !== null && !stick.spent
    };
    if (p) {
        want.gas = clamp(want.gas + p.gas, -1, 1);
        want.turn = clamp(want.turn + p.turn, -1, 1);
        want.boost = want.boost || p.boost;
        want.brake = want.brake || p.brake;
    }
    if (want.touch) {
        const aim = point(stick.x, stick.y);
        if (aim.push > 0) {
            want.aim = aim;
            if (!stick.drove) { stick.drove = true; actions.any(); }
        } else if (stick.drove) want.brake = true;       // voltou o dedo para cima do carro
    }
    if (second.id !== null && !pinch) want.boost = true;
    return want;
}
