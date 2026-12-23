/* Som: tudo sintetizado na hora com Web Audio, sem arquivos.
   Motor, pneus, batidas, turbo, buzina, mar, grilos, pássaros e uma música calma. */
import { on, memory } from './estado.js';

export const sound = { on: memory.get('som', true), music: memory.get('musica', true) };
let ctx = null;
let out = null;          // volume geral
let tunes = null;        // volume da música
let hiss = null;         // ruído branco pronto
let engine = null;
let voices = 0;
const last = {};

const ramp = (param, value, time) => param.setTargetAtTime(value, ctx.currentTime, time);
const midi = n => 440 * 2 ** ((n - 69) / 12);

function filter(type, frequency, q = 0.7) {
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = frequency;
    f.Q.value = q;
    return f;
}
function gain(value = 0) {
    const g = ctx.createGain();
    g.gain.value = value;
    return g;
}
function chain(...nodes) {
    nodes.reduce((a, b) => { a.connect(b); return b; });
    return nodes[0];
}
function noise(loop = true) {
    const s = ctx.createBufferSource();
    s.buffer = hiss;
    s.loop = loop;
    return s;
}

/* Nota curta: frequência que desliza de "from" a "to" */
function note({ type = 'sine', from, to = from, at = ctx.currentTime, attack = 0.004, long = 0.2, loud = 0.2, dest = out, cut = 0 }) {
    if (voices > 28) return;
    voices += 1;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(from, at);
    if (to !== from) o.frequency.exponentialRampToValueAtTime(to, at + long);
    const g = gain(0);
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(loud, at + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, at + attack + long);
    if (cut) chain(o, filter('lowpass', cut), g, dest);
    else chain(o, g, dest);
    o.start(at);
    o.stop(at + attack + long + 0.05);
    o.onended = () => { voices -= 1; };
}
/* Sopro de ruído filtrado */
function gust({ type = 'bandpass', from, to = from, q = 1, at = ctx.currentTime, attack = 0.003, long = 0.1, loud = 0.2, dest = out }) {
    if (voices > 28) return;
    voices += 1;
    const s = noise(false);
    const f = filter(type, from, q);
    f.frequency.setValueAtTime(from, at);
    if (to !== from) f.frequency.exponentialRampToValueAtTime(to, at + long);
    const g = gain(0);
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(loud, at + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, at + attack + long);
    chain(s, f, g, dest);
    s.start(at, Math.random());
    s.stop(at + attack + long + 0.05);
    s.onended = () => { voices -= 1; };
}

/* ---------- Motor, pneus e vento ---------- */
function buildEngine() {
    const e = { gain: gain(0), cut: filter('lowpass', 500, 1.1), parts: [] };
    [['sawtooth', 1, 0.4], ['sawtooth', 1.006, 0.32], ['sawtooth', 0.5, 0.3], ['triangle', 2, 0.2]].forEach(([type, times, loud]) => {
        const o = ctx.createOscillator();
        o.type = type;
        o.frequency.value = 50 * times;
        chain(o, gain(loud), e.cut);
        o.start();
        e.parts.push({ o, times });
    });
    // um leve tremor, para não soar como um órgão
    const throb = gain(0.88);
    e.wobble = ctx.createOscillator();
    e.wobble.type = 'triangle';
    e.wobble.frequency.value = 22;
    chain(e.wobble, gain(0.12), throb.gain);
    e.wobble.start();
    chain(e.cut, throb, filter('highpass', 48), e.gain, out);

    e.skid = gain(0);
    const s = noise();
    chain(s, filter('bandpass', 1050, 2.6), e.skid, out);
    s.start();
    e.roll = gain(0);
    e.rollTone = filter('bandpass', 420, 0.8);
    const r = noise();
    chain(r, e.rollTone, e.roll, out);
    r.start();
    e.jet = gain(0);
    e.jetTone = filter('bandpass', 900, 0.7);
    const j = noise();
    chain(j, e.jetTone, e.jet, out);
    j.start();
    return e;
}
const GEARS = [[-1, 5], [4, 9], [7.5, 13], [11, 17.5], [15, 22.5], [20, 31]];
let gear = 0;
export function runEngine({ speed, gas, rev, boosting, slide, grounded, ground, wet }, alive) {
    if (!engine || !sound.on) return;
    const v = Math.abs(speed);
    while (gear < GEARS.length - 1 && v > GEARS[gear][1]) gear += 1;
    while (gear > 0 && v < GEARS[gear][0]) gear -= 1;
    const [lo, hi] = GEARS[gear];
    let turns = 0.3 + 0.7 * Math.min(1, Math.max(0, (v - lo) / (hi - lo)));
    if (!grounded && gas) turns = 1.08;
    if (!gas) turns *= 0.8;
    if (rev) turns = Math.max(turns, 0.24 + rev * 0.62);      // acelerada em ponto morto
    const base = 62 + turns * 176 + gear * 9;
    engine.parts.forEach(({ o, times }) => ramp(o.frequency, base * times, 0.05));
    ramp(engine.wobble.frequency, base / 4, 0.08);
    ramp(engine.cut.frequency, 340 + turns * 1300 + (gas ? 650 : 0) + (boosting ? 800 : 0), 0.07);
    ramp(engine.gain.gain, alive ? (0.024 + turns * 0.026 + (gas ? 0.022 : 0) + (boosting ? 0.014 : 0)) * (1 - wet * 0.5) : 0, 0.08);
    const road = ground === 'road';
    ramp(engine.skid.gain, alive && road ? slide * 0.1 : 0, 0.05);
    ramp(engine.rollTone.frequency, road ? 300 + v * 16 : 620 + v * 26, 0.1);
    ramp(engine.roll.gain, alive && grounded ? Math.min(1, v / 26) * (road ? 0.035 : 0.075) : 0, 0.08);
    ramp(engine.jetTone.frequency, boosting ? 1500 : 500, 0.2);
    ramp(engine.jet.gain, alive && boosting ? 0.075 : 0, boosting ? 0.05 : 0.2);
}

/* ---------- Ambiente: mar o tempo todo, grilos à noite, pássaros de dia ---------- */
let sea = null;
let nextBug = 0;
let nextBird = 0;
function buildSea() {
    sea = gain(0.014);
    const s = noise();
    chain(s, filter('lowpass', 460, 0.4), sea, out);
    s.start();
    const swell = ctx.createOscillator();
    swell.frequency.value = 0.11;
    chain(swell, gain(0.008), sea.gain);
    swell.start();
}
export function breathe(night, nearWater) {
    if (!ctx || !sound.on) return;
    const now = ctx.currentTime;
    ramp(sea.gain, 0.012 + nearWater * 0.03, 0.8);
    if (now > nextBug) {
        nextBug = now + 0.7 + Math.random() * 1.6;
        if (night > 0.6) {
            const f = 3900 + Math.random() * 500;
            [0, 1, 2].forEach(i => note({ from: f, at: now + i * 0.055, attack: 0.008, long: 0.03, loud: 0.0075 }));
        }
    }
    if (now > nextBird) {
        nextBird = now + 2.5 + Math.random() * 6;
        if (night < 0.3) {
            const f = 2100 + Math.random() * 1300;
            const n = 2 + Math.floor(Math.random() * 3);
            for (let i = 0; i < n; i += 1) note({ from: f * (1 + Math.random() * 0.2), to: f * (0.8 + Math.random() * 0.5), at: now + i * 0.13, attack: 0.012, long: 0.08, loud: 0.013 });
        }
    }
}

/* ---------- Música: quatro acordes, baixo e um dedilhado que nunca se repete igual ---------- */
const CHORDS = [
    { root: 33, pad: [57, 60, 64, 71], pick: [69, 72, 76, 79, 83] },     // Am9
    { root: 29, pad: [57, 60, 64, 67], pick: [69, 72, 76, 77, 81] },     // Fmaj9
    { root: 36, pad: [55, 60, 64, 71], pick: [67, 72, 76, 79, 83] },     // Cmaj7
    { root: 31, pad: [55, 59, 62, 69], pick: [67, 71, 74, 79, 81] }      // G9
];
const BEAT = 60 / 76;
let bar = 0;
let nextBar = 0;
let echo = null;
function buildMusic() {
    tunes = gain(sound.music ? 0.5 : 0);
    const warm = filter('lowpass', 2600, 0.3);
    chain(tunes, warm, out);
    echo = ctx.createDelay(1);
    echo.delayTime.value = BEAT * 0.75;
    const again = gain(0.34);
    echo.connect(again);
    chain(again, filter('lowpass', 1500), echo);
    echo.connect(tunes);
}
function playBar(at) {
    const chord = CHORDS[Math.floor(bar / 2) % 4];
    if (bar % 2 === 0) {
        chord.pad.forEach((n, i) => {
            [-4, 4].forEach(cents => {
                const o = ctx.createOscillator();
                o.type = 'triangle';
                o.frequency.value = midi(n);
                o.detune.value = cents + i;
                const g = gain(0);
                g.gain.setValueAtTime(0, at);
                g.gain.linearRampToValueAtTime(0.017, at + 1.8);
                g.gain.setValueAtTime(0.017, at + BEAT * 6.5);
                g.gain.linearRampToValueAtTime(0, at + BEAT * 8 + 1.6);
                chain(o, filter('lowpass', 850, 0.3), g, tunes);
                o.start(at);
                o.stop(at + BEAT * 8 + 1.7);
            });
        });
    }
    const low = (beat, long, loud) => note({ type: 'triangle', from: midi(chord.root + 12), at: at + beat * BEAT, attack: 0.02, long, loud, dest: tunes, cut: 420 });
    low(0, 1.1, 0.1);
    low(bar % 2 ? 2.5 : 2, 0.8, 0.07);
    for (let i = 0; i < 8; i += 1) {
        if (Math.random() > (i % 2 ? 0.34 : 0.56)) continue;
        const n = chord.pick[Math.floor(Math.random() * chord.pick.length)];
        const when = at + i * BEAT / 2 + Math.random() * 0.012;
        const loud = 0.022 + Math.random() * 0.018;
        note({ type: 'triangle', from: midi(n), at: when, attack: 0.006, long: 0.5, loud, dest: tunes });
        note({ type: 'sine', from: midi(n + 12), at: when, attack: 0.004, long: 0.2, loud: loud * 0.4, dest: echo });
    }
    bar += 1;
}
export function playOn() {
    if (!ctx || !sound.on || !sound.music) return;
    if (nextBar < ctx.currentTime - 1) nextBar = ctx.currentTime + 0.1;
    while (nextBar < ctx.currentTime + 0.6) {
        playBar(nextBar);
        nextBar += BEAT * 4;
    }
}

/* ---------- Batidas e avisos ---------- */
const KNOCKS = {
    wood: f => { gust({ from: 420, q: 2, long: 0.09, loud: 0.34 * f }); note({ from: 170, to: 90, long: 0.1, loud: 0.24 * f }); },
    pin: f => { note({ type: 'triangle', from: 1240 + Math.random() * 160, long: 0.07, loud: 0.13 * f }); note({ type: 'triangle', from: 1880, long: 0.045, loud: 0.07 * f }); gust({ type: 'highpass', from: 2400, long: 0.03, loud: 0.07 * f }); },
    ball: f => note({ from: 105, to: 58, long: 0.22, loud: 0.34 * f }),
    plastic: f => { gust({ from: 760, q: 3, long: 0.08, loud: 0.3 * f }); note({ from: 260, to: 150, long: 0.07, loud: 0.12 * f }); },
    tyre: f => { note({ from: 120, to: 62, long: 0.14, loud: 0.34 * f }); gust({ type: 'lowpass', from: 320, long: 0.1, loud: 0.22 * f }); },
    stone: f => { gust({ from: 260, q: 1.6, long: 0.11, loud: 0.42 * f }); note({ from: 125, to: 70, long: 0.13, loud: 0.3 * f }); },
    metal: f => [540, 810, 1290].forEach((h, i) => note({ type: 'triangle', from: h, long: 0.26 - i * 0.05, loud: 0.05 * f }))
};
const every = (name, seconds) => {
    if (!ctx || !sound.on || ctx.state !== 'running') return false;
    if (last[name] && ctx.currentTime - last[name] < seconds) return false;
    last[name] = ctx.currentTime;
    return true;
};
const strength = force => Math.min(1, 0.18 + force / 14);

on('knock', ({ force, kind }) => { if (every(`knock-${kind}`, 0.045)) (KNOCKS[kind] || KNOCKS.wood)(strength(force)); });
on('hit', ({ force, body }) => {
    if (body && body.item) return;       // objetos soltos já fazem o próprio som
    if (every('hit', 0.09)) KNOCKS.stone(strength(force) * 0.9);
});
on('jump', () => { if (every('jump', 0.1)) note({ from: 190, to: 470, attack: 0.01, long: 0.16, loud: 0.12 }); });
on('land', air => { if (every('land', 0.15)) KNOCKS.tyre(Math.min(1, 0.3 + air)); });
on('splash', force => {
    if (!every('splash', 0.4)) return;
    gust({ type: 'lowpass', from: 2600, to: 320, attack: 0.02, long: 0.55, loud: Math.min(0.4, 0.14 + force * 0.02) });
    gust({ from: 3200, to: 1300, q: 0.8, at: ctx.currentTime + 0.08, attack: 0.03, long: 0.5, loud: 0.09 });
});
on('boost', () => { if (every('boost', 0.35)) gust({ from: 320, to: 2400, q: 0.9, attack: 0.05, long: 0.36, loud: 0.17 }); });
on('boom', () => {
    if (!every('boom', 0.05)) return;
    gust({ type: 'lowpass', from: 1500, to: 70, attack: 0.012, long: 1, loud: 0.36 });
    note({ from: 95, to: 30, attack: 0.012, long: 0.8, loud: 0.32 });
});
on('honk', () => {
    if (!every('honk', 0.2)) return;
    [392, 494].forEach(f => note({ type: 'square', from: f, attack: 0.012, long: 0.32, loud: 0.09, cut: 1700 }));
});
on('light', () => { if (every('light', 0.1)) note({ type: 'triangle', from: 440, attack: 0.005, long: 0.26, loud: 0.2 }); });
on('go', () => { if (every('go', 0.1)) note({ type: 'triangle', from: 880, attack: 0.005, long: 0.6, loud: 0.22 }); });
on('checkpoint', () => { if (every('checkpoint', 0.2)) [988, 1319].forEach((f, i) => note({ from: f, at: ctx.currentTime + i * 0.07, long: 0.14, loud: 0.08 })); });
on('respawn', () => {
    if (!every('respawn', 0.2)) return;
    note({ from: 330, to: 880, attack: 0.01, long: 0.2, loud: 0.13 });
    gust({ from: 500, to: 1900, q: 1, attack: 0.03, long: 0.2, loud: 0.08 });
});
on('coffee', () => {
    if (!every('coffee', 0.2)) return;
    gust({ from: 900, to: 1700, q: 5, attack: 0.05, long: 0.5, loud: 0.12 });
    note({ from: 1568, at: ctx.currentTime + 0.5, long: 0.3, loud: 0.07 });
});
on('fanfare', () => { if (every('fanfare', 0.3)) [523, 659, 784, 1047].forEach((f, i) => note({ type: 'triangle', from: f, at: ctx.currentTime + i * 0.09, long: i === 3 ? 0.6 : 0.2, loud: 0.13 })); });
on('ui', open => { if (every('ui', 0.05)) note({ type: 'triangle', from: open === false ? 620 : 480, to: open === false ? 440 : 700, long: 0.07, loud: 0.07 }); });

/* ---------- Ligar, desligar ---------- */
function build(context) {
    ctx = context;
    const samples = ctx.sampleRate * 2;
    hiss = ctx.createBuffer(1, samples, ctx.sampleRate);
    const data = hiss.getChannelData(0);
    for (let i = 0; i < samples; i += 1) data[i] = Math.random() * 2 - 1;
    out = gain(0);
    const press = ctx.createDynamicsCompressor();
    press.threshold.value = -14;
    press.ratio.value = 8;
    press.attack.value = 0.004;
    press.release.value = 0.16;
    chain(out, press, ctx.destination);
    engine = buildEngine();
    buildSea();
    buildMusic();
}
/* Só pode ser chamado depois de um clique ou tecla */
export function wakeSound() {
    if (!ctx) {
        const Context = window.AudioContext || window.webkitAudioContext;
        if (!Context) return;
        build(new Context());
        document.addEventListener('visibilitychange', settle);
    }
    settle();
}
function settle() {
    if (!ctx) return;
    const play = sound.on && !document.hidden;
    if (play) ctx.resume();
    ramp(out.gain, play ? 1.6 : 0, 0.08);
    if (!play) window.setTimeout(() => { if (!(sound.on && !document.hidden)) ctx.suspend(); }, 400);
}
export function setSound(on) {
    sound.on = on;
    memory.set('som', on);
    if (on) wakeSound(); else settle();
}
export function setMusic(on) {
    sound.music = on;
    memory.set('musica', on);
    if (ctx) ramp(tunes.gain, on ? 0.5 : 0, 0.3);
}

/* Para testes: monta tudo num contexto que não toca, só calcula */
export function rehearse(context) { build(context); out.gain.value = 1.6; sound.on = sound.music = true; }
