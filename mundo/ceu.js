/* Céu: a luz do mundo e a passagem do dia (noite, amanhecer, dia, entardecer) */
import { THREE } from './vendor/libs.js';
import { COARSE, scene, shared, lerp } from './base.js';

export const DAY = 180;            // segundos de um dia inteiro
const START = 0.05;                // a visita começa à noite

const KEYS = [
    // momento, luz principal e força, ambiente de cima e de baixo e força, névoa, quanto é noite
    [0.00, '#5b4dff', 3.1, '#4b2cc4', '#4a1a8a', 2.0, '#1b1684', 1],
    [0.17, '#5b4dff', 3.1, '#4b2cc4', '#4a1a8a', 2.0, '#1b1684', 1],
    [0.31, '#ff6aa8', 2.8, '#8f49dc', '#8a2a80', 2.1, '#8436b4', 0.5],
    [0.45, '#ffd08a', 3.4, '#c698d4', '#e07858', 2.1, '#f2a07e', 0],
    [0.66, '#ffd08a', 3.4, '#c698d4', '#e07858', 2.1, '#f2a07e', 0],
    [0.80, '#ff5668', 3.0, '#a448cf', '#84206c', 2.0, '#b03a80', 0.4],
    [0.92, '#5b4dff', 3.1, '#4b2cc4', '#4a1a8a', 2.0, '#1b1684', 1],
    [1.00, '#5b4dff', 3.1, '#4b2cc4', '#4a1a8a', 2.0, '#1b1684', 1]
].map(([at, sun, sunPower, top, low, power, fog, night]) => ({
    at, sunPower, power, night, sun: new THREE.Color(sun), top: new THREE.Color(top), low: new THREE.Color(low), fog: new THREE.Color(fog)
}));

export const ambient = new THREE.HemisphereLight(0xffffff, 0xffffff, 1);
export const sun = new THREE.DirectionalLight(0xffffff, 1);
sun.castShadow = true;
sun.shadow.mapSize.setScalar(COARSE ? 1024 : 2048);
sun.shadow.bias = -0.0006;
sun.shadow.normalBias = 0.05;
Object.assign(sun.shadow.camera, { left: -32, right: 32, top: 32, bottom: -32, near: 1, far: 100 });
scene.add(ambient, sun, sun.target);
scene.fog = new THREE.Fog(0xffffff, 40, 110);

/* Materiais de lâmpada: acendem à noite. { material, on, off } */
export const lamps = [];
const plain = new THREE.Color(1, 1, 1);
const DAYTIME = { auto: null, day: 0.55, night: 0.05 };
export const hour = { mode: 'auto', now: null };

export function passTime(seconds, dt = 0) {
    // hora fixa, escolhida nas opções: anda até ela em vez de pular
    const wanted = DAYTIME[hour.mode];
    const running = (START + seconds / DAY) % 1;
    if (hour.now === null || wanted === null) hour.now = running;
    else {
        const gap = ((wanted - hour.now) % 1 + 1.5) % 1 - 0.5;
        hour.now = (hour.now + Math.sign(gap) * Math.min(Math.abs(gap), dt * 0.16) + 1) % 1;
    }
    const t = hour.now;
    const next = KEYS.findIndex(k => k.at > t);
    const a = KEYS[next - 1];
    const b = KEYS[next];
    let k = (t - a.at) / (b.at - a.at);
    k = k * k * (3 - 2 * k);
    sun.color.lerpColors(a.sun, b.sun, k);
    sun.intensity = lerp(a.sunPower, b.sunPower, k);
    ambient.color.lerpColors(a.top, b.top, k);
    ambient.groundColor.lerpColors(a.low, b.low, k);
    ambient.intensity = lerp(a.power, b.power, k);
    scene.fog.color.lerpColors(a.fog, b.fog, k);
    const night = lerp(a.night, b.night, k);
    shared.uNight.value = night;
    const lit = Math.min(1, night * 2.2);
    lamps.forEach(lamp => {
        const { material, on, off } = lamp;
        if (off === undefined) { material.opacity = on * lit; return; }
        if (!lamp.base) lamp.base = material.vertexColors ? plain : material.color.clone().multiplyScalar(1 / Math.max(material.color.r, material.color.g, material.color.b));
        material.color.copy(lamp.base).multiplyScalar(lerp(off, on, lit));
    });
}
/* Segundos equivalentes à hora atual, para o "automático" continuar de onde estava */
export const secondsNow = () => ((hour.now - START + 1) % 1) * DAY;

/* A luz e a névoa acompanham a câmera */
export function centerSky(look, distance) {
    sun.target.position.set(look.x, 0, look.z);
    sun.position.set(look.x - 17, 32, look.z + 17);
    scene.fog.near = distance + 10;
    scene.fog.far = distance + 85;
}
