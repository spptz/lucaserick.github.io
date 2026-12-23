/* Pista: asfalto, zebras, largada, obstáculos e a corrida contra o relógio */
import { THREE, CANNON } from './vendor/libs.js';
import { JUMP, KERB, TRACK_HALF, ZONES, alongTrack, dice, onTrack, track } from './mapa.js';
import { MAT, bake, basic, block, dress, lambert, lerp, scatter, scene, settle, shine, texture, tube } from './base.js';
import { movable, restore, shape, solid, world } from './fisica.js';
import { chassis, charge, ghostOf, heading, place, ride } from './carro.js';
import { trafficCone } from './construcoes.js';
import { crate, tnt } from './diversao.js';
import { memory, say, tell } from './estado.js';

const { points, total } = track;
const count = points.length;
const at = i => points[((i % count) + count) % count];

/* ---------- Asfalto e zebras ---------- */
function road() {
    // zebra só nas curvas, com começo e fim suavizados
    const curvy = points.map(p => (p.bend > 1 / 44 ? 1 : 0));
    const zebra = points.map((_, i) => {
        let sum = 0;
        for (let d = -6; d <= 6; d += 1) sum += curvy[(i + d + count) % count];
        return sum / 13;
    });
    const position = [];
    const normal = [];
    const lane = [];
    const index = [];
    const half = TRACK_HALF + KERB;
    for (let i = 0; i <= count; i += 1) {
        const p = at(i);
        [-half, half].forEach(side => {
            position.push(p.x - p.tz * side, 0.014, p.z + p.tx * side);
            normal.push(0, 1, 0);
            lane.push(side, i === count ? total : p.s, zebra[i % count]);
        });
        if (i < count) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
    geo.setAttribute('lane', new THREE.Float32BufferAttribute(lane, 3));
    geo.setIndex(index);
    const stripe = (total / Math.round(total / 4.2)).toFixed(4);
    const f = n => n.toFixed(2);
    const material = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
    material.userData.leafy = true;
    dress(material, {
        head: '#ifndef IN_FRAGMENT\nattribute vec3 lane;\n#endif\nvarying vec3 vLane;\n',
        vertex: 'vLane = lane;',
        color: /* glsl */`
            if (terrain(vW.xz).g < 0.12) discard;      // o canal corta o asfalto
            float a = abs(vLane.x);
            float rough = grain(vW.xz * 7.0) * 0.55 + grain(vW.xz * 1.6) * 0.45;
            vec3 road = mix(vec3(0.046, 0.026, 0.06), vec3(0.078, 0.048, 0.098), rough);
            road += vec3(0.16, 0.12, 0.2) * smoothstep(0.985, 1.0, dot21(floor(vW.xz * 9.0)));
            road *= 1.0 - 0.28 * (1.0 - smoothstep(0.1, 0.6, abs(a - 0.95))) * smoothstep(0.3, 0.7, grain(vec2(vLane.x * 2.0, vLane.y * 0.07)));
            road *= 1.0 - trail(vW.xz).g * 0.72;
            road = mix(road, vec3(0.9), smoothstep(${f(TRACK_HALF - 0.44)}, ${f(TRACK_HALF - 0.41)}, a) * (1.0 - smoothstep(${f(TRACK_HALF - 0.23)}, ${f(TRACK_HALF - 0.2)}, a)));
            if (vLane.y < 2.1 && a < ${f(TRACK_HALF - 0.44)}) {
                vec2 q = floor(vec2(vLane.x, vLane.y) / 0.7);
                road = mix(vec3(0.05), vec3(0.95), mod(q.x + q.y, 2.0));
            }
            if (a > ${f(TRACK_HALF)}) {
                if (vLane.z < 0.5) discard;
                road = mod(vLane.y, ${stripe}) < ${stripe} * 0.5 ? vec3(0.95, 0.045, 0.06) : vec3(0.95, 0.84, 0.9);
            }
            diffuseColor.rgb = road;
        `
    });
    const mesh = new THREE.Mesh(geo, material);
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    scene.add(mesh);
}

/* Pintura no asfalto */
function paint(draw, sx, sz, x, z, turn, material = null, w = 128, h = 128) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    draw(c.getContext('2d'), w, h);
    const mat = material || dress(new THREE.MeshLambertMaterial({ map: texture(c), transparent: true, depthWrite: false }));
    if (material) { mat.map = texture(c); mat.needsUpdate = true; }
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(sx, sz), mat);
    mesh.rotation.set(-Math.PI / 2, 0, turn);
    mesh.position.set(x, 0.024, z);
    mesh.renderOrder = 1;
    mesh.receiveShadow = true;
    scene.add(mesh);
    return mesh;
}
function markings() {
    // colchetes do grid
    const bracket = g => {
        g.strokeStyle = '#fff';
        g.lineWidth = 11;
        g.beginPath();
        g.moveTo(62, 14); g.lineTo(14, 14); g.lineTo(14, 114); g.lineTo(62, 114);
        g.stroke();
    };
    const [gx] = ZONES.pista.at;
    for (let i = 0; i < 5; i += 1) paint(bracket, 2.7, 2.7, gx - 0.6 + i * 3.6, 36 + (i % 2 ? 2 : -2), 0);
    // faixa de pedestre onde o caminho da experiência cruza a pista
    const cross = onTrack(-20, 4);
    paint((g, w, h) => {
        g.fillStyle = '#fff';
        for (let i = 0; i < 6; i += 1) g.fillRect(w / 6 * i + w / 24, 0, w / 12, h);
    }, 9, 3.6, cross.point.x, cross.point.z, Math.PI / 2 * 0, null, 384, 128);
}

/* ---------- Faixas de turbo ---------- */
const pads = [];
function turboPad(lap) {
    const p = alongTrack(lap);
    const material = shine(0xffffff, 1.5, { transparent: true, depthWrite: false });
    const mesh = paint((g, w, h) => {
        g.fillStyle = 'rgba(76, 230, 242, 0.22)';
        g.fillRect(0, 0, w, h);
        g.strokeStyle = '#4ce6f2';
        g.lineWidth = 15;
        g.lineJoin = 'miter';
        for (let i = 0; i < 3; i += 1) {
            const x = 26 + i * 74;
            g.beginPath();
            g.moveTo(x, 18); g.lineTo(x + 46, h / 2); g.lineTo(x, h - 18);
            g.stroke();
        }
    }, 4.6, 3.6, p.x, p.z, p.angle, material, 256, 192);
    pads.push({ ...p, mesh, material, rest: 0 });
}
function checkPads(dt, x, z, time) {
    pads.forEach(p => {
        p.rest -= dt;
        p.material.color.setScalar(1.2 + 0.9 * Math.max(0, Math.sin(time * 7)));
        if (p.rest > 0 || (p.x - x) ** 2 + (p.z - z) ** 2 > 6 || !ride.grounded) return;
        p.rest = 1;
        charge(1.05);
        tell('boost');
    });
}

/* ---------- Pórtico com as cinco luzes ---------- */
const OFF = new THREE.Color(0x35122e);
const ON = new THREE.Color(0xff2038).multiplyScalar(2.6);
const signals = [];
function gantry() {
    const { x, z } = at(0);
    const steel = lambert(0xa05a86);
    const g = new THREE.Group();
    const wide = TRACK_HALF + KERB + 1.1;
    [-1, 1].forEach(side => {
        [[-0.45, -0.45], [0.45, -0.45], [0.45, 0.45], [-0.45, 0.45]].forEach(([a, b]) => block(g, steel, 0.15, 5.9, 0.15, a, 2.95, side * wide + b));
        for (let k = 0; k < 5; k += 1) {
            const y = 0.75 + k * 1.1;
            const lean = (k % 2 ? 1 : -1) * 0.7;
            [-0.45, 0.45].forEach(a => block(g, steel, 0.09, 1.35, 0.09, a, y, side * wide, [lean, 0, 0]));
            [-0.45, 0.45].forEach(b => block(g, steel, 0.09, 1.35, 0.09, 0, y, side * wide + b, [0, 0, lean]));
        }
        block(g, MAT.ink, 1.5, 0.24, 1.5, 0, 0.12, side * wide);
        solid(x, z + side * wide, 1.2, 4, 1.2);
    });
    [[-0.45, 5.05], [0.45, 5.05], [-0.45, 5.9], [0.45, 5.9]].forEach(([a, y]) => block(g, steel, 0.15, 0.15, wide * 2 + 1, a, y, 0));
    const bays = Math.round(wide * 2 / 1.1);
    for (let k = 0; k < bays; k += 1) {
        const b = -wide + (k + 0.5) * wide * 2 / bays;
        const lean = (k % 2 ? 1 : -1) * 0.9;
        [-0.45, 0.45].forEach(a => block(g, steel, 0.08, 1.25, 0.08, a, 5.47, b, [lean, 0, 0]));
        block(g, steel, 1.1, 0.08, 0.08, 0, 5.9, b, [0, lean * 0.6, 0]);
    }
    for (let k = 0; k < 5; k += 1) block(g, MAT.ink, 0.6, 0.8, 0.72, 0.1, 4.72, (k - 2) * 1.05);
    g.position.set(x, 0, z);
    scene.add(settle(g));
    for (let k = 0; k < 5; k += 1) {
        const lamp = new THREE.Mesh(new THREE.IcosahedronGeometry(0.27, 2), basic(0x35122e));
        lamp.position.set(x + 0.36, 4.7, z + (k - 2) * 1.05);
        scene.add(lamp);
        signals.push(lamp);
    }
}
const showLights = lit => signals.forEach((lamp, i) => lamp.material.color.copy(i < lit ? ON : OFF));

/* ---------- Arquibancada e bandeiras ---------- */
function stands() {
    const g = new THREE.Group();
    const roll = dice(88);
    const base = lambert(0x7a5fd0);
    const seat = lambert(0xf0e6ff);
    const crowd = [MAT.cyan, MAT.red, MAT.lilac, MAT.brand, lambert(0xffab45), lambert(0xff6a9c)];
    for (let s = 0; s < 4; s += 1) {
        block(g, base, 11, 0.75 * (s + 1), 1.05, 0, 0.375 * (s + 1), -s * 1.05);
        block(g, seat, 10.6, 0.1, 0.5, 0, 0.75 * (s + 1) + 0.05, -s * 1.05 - 0.15);
        for (let k = 0; k < 11; k += 1) {
            if (roll() < 0.3) continue;
            const mat = crowd[Math.floor(roll() * crowd.length)];
            const x = -5 + k + (roll() - 0.5) * 0.3;
            const y = 0.75 * (s + 1);
            block(g, mat, 0.42, 0.62, 0.34, x, y + 0.4, -s * 1.05 - 0.1);
            block(g, seat, 0.28, 0.28, 0.28, x, y + 0.86, -s * 1.05 - 0.1);
        }
    }
    [-5.4, 5.4].forEach(x => block(g, base, 0.2, 6, 0.2, x, 3, -3.4));
    block(g, MAT.brand, 11.4, 0.16, 4.2, 0, 5.9, -2.2, [0.12, 0, 0]);
    g.position.set(-79, 0, 27);
    scene.add(settle(g));
    solid(-79, 25.4, 11, 4, 4.4);

    const flag = new THREE.Group();
    block(flag, MAT.white, 0.09, 4.2, 0.09, 0, 2.1, 0);
    block(flag, MAT.brand, 0.95, 2.9, 0.05, 0.52, 2.65, 0);
    block(flag, MAT.brandBack, 0.95, 0.42, 0.06, 0.52, 1.4, 0);
    const spots = [[-36, 28.8], [-66.8, 28.4], [-58.4, 28.4], [-40, 43.6], [-46.6, 43.8], [-60, 43.8], [-68, 43.8]].map(([x, z], i) => ({ x, z, turn: 0.15 + (i % 3) * 0.12 }));
    scatter(bake(flag), spots);
}

/* ---------- Obstáculos ---------- */
const clones = parts => {
    const g = new THREE.Group();
    parts.forEach(({ geometry, material }) => g.add(new THREE.Mesh(geometry, material)));
    return g;
};
function obstacles() {
    const items = [];
    const barrel = new THREE.Group();
    const orange = lambert(0xff6a2a);
    [0, 1, 2, 3].forEach(k => tube(barrel, k % 2 ? MAT.white : orange, 0.46 - k * 0.025, 0.3, 0, -0.42 + k * 0.3, 0, null, 14));
    tube(barrel, MAT.ink, 0.55, 0.1, 0, -0.55, 0, null, 14);
    const barrelParts = bake(barrel);
    const drop = (parts, lap, side, size, mass, kind) => {
        const p = alongTrack(lap, side);
        const item = movable(clones(parts), size, [p.x, size[1] / 2 + 0.01, p.z], mass, null, lap * 90, kind);
        items.push(item);
        return item;
    };
    [[0.163, -2.6], [0.176, 2.4], [0.189, -2.2], [0.202, 2.6], [0.213, -2.6], [0.213, 0.4], [0.9, 2.8], [0.915, -2.6]].forEach(([lap, side]) => drop(barrelParts, lap, side, [1, 1.2, 1], 3, 'plastic'));

    // pilhas de pneu do lado de fora das curvas mais fechadas
    const tyre = new THREE.Group();
    [0, 1, 2].forEach(k => {
        tube(tyre, k === 1 ? MAT.white : MAT.ink, 0.5, 0.34, 0, -0.36 + k * 0.36, 0, null, 14);
        tube(tyre, MAT.violet, 0.24, 0.35, 0, -0.36 + k * 0.36, 0, null, 10);
    });
    const tyreParts = bake(tyre);
    points.forEach((p, i) => {
        if (i % 3 || p.bend < 1 / 17) return;
        drop(tyreParts, i / count, (p.turn > 0 ? -1 : 1) * (TRACK_HALF + KERB + 0.9), [0.96, 1.08, 0.96], 7, 'tyre');
    });

    // blocos de concreto com pneus em cima, primeiro de um lado, depois do outro
    const single = new THREE.Group();
    tube(single, MAT.ink, 0.46, 0.34, 0, 0, 0, null, 14);
    tube(single, orange, 0.24, 0.35, 0, 0, 0, null, 10);
    const singleParts = bake(single);
    const slab = new THREE.Group();
    block(slab, MAT.white, 1.7, 0.9, 1, 0, 0.45, 0);
    block(slab, lambert(0x8f84ab), 1.74, 0.16, 1.04, 0, 0.08, 0);
    const slabSpots = [];
    [[0.403, [3.2, 4.9]], [0.437, [-4.7, -3]], [0.471, [1.7, 3.4, 5.1]]].forEach(([lap, sides]) => sides.forEach((side, k) => {
        const p = alongTrack(lap, side);
        slabSpots.push({ x: p.x, z: p.z, turn: p.angle + Math.PI / 2 });
        solid(p.x, p.z, 1.7, 0.9, 1, p.angle + Math.PI / 2);
        if (k < 2) items.push(movable(clones(singleParts), [0.88, 0.34, 0.88], [p.x, 1.08, p.z], 2.4, null, k, 'tyre'));
    }));
    scatter(bake(slab), slabSpots);

    // parede de caixotes com uma surpresa no meio
    [-3.9, -2.75, -1.6, 1.6, 2.75, 3.9].forEach((side, k) => {
        const p = alongTrack(0.52, side);
        [0, 1].forEach(row => items.push(crate(p.x, 0.55 + row * 1.1, p.z, p.angle)));
        if (k === 2) {
            const q = alongTrack(0.52, 0);
            items.push(tnt(q.x, 0.56, q.z, p.angle));
        }
    });
    // muretas que fazem ziguezague no fim da pista
    const wall = new THREE.Group();
    block(wall, orange, 3.9, 0.95, 0.7, 0, 0.48, 0);
    block(wall, MAT.white, 3.94, 0.2, 0.74, 0, 0.5, 0);
    tube(wall, orange, 0.35, 0.95, -1.95, 0.48, 0, null, 14);
    tube(wall, orange, 0.35, 0.95, 1.95, 0.48, 0, null, 14);
    scatter(bake(wall), [[0.722, 3.1], [0.766, -3.1], [0.81, 3.1]].map(([lap, side]) => {
        const p = alongTrack(lap, side);
        solid(p.x, p.z, 4.5, 0.95, 0.7, p.angle + Math.PI / 2);
        return { x: p.x, z: p.z, turn: p.angle + Math.PI / 2 };
    }));
    [0.945, 0.953, 0.961, 0.969].forEach(lap => { const p = alongTrack(lap, 4.1); items.push(trafficCone(p.x, p.z)); });
    [0.03, 0.236, 0.493, 0.836].forEach(turboPad);
    return items;
}

/* Rampa: "z" é a borda alta; dir = -1 sobe para o norte */
function ramp(x, z, dir, wide, long, high, arrows = true) {
    const angle = Math.atan2(high, long);
    const g = new THREE.Group();
    g.position.set(x, 0, z - dir * long / 2);
    g.rotation.y = dir < 0 ? Math.PI / 2 : -Math.PI / 2;
    const s = new THREE.Shape([[-long / 2, 0], [long / 2, 0], [long / 2, high]].map(p => new THREE.Vector2(...p)));
    const body = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: wide, bevelEnabled: false }).translate(0, 0, -wide / 2), lambert(0x3a2c58));
    g.add(body);
    block(g, lambert(0xff6a2a), 0.34, 0.3, wide + 0.1, long / 2 - 0.1, high + 0.02, 0);
    [-1, 1].forEach(side => block(g, lambert(0xff6a2a), Math.hypot(long, high), 0.16, 0.22, 0, high / 2 + 0.06, side * (wide / 2 - 0.1), [0, 0, angle]));
    if (arrows) [-1.4, 0.2, 1.8].forEach(u => [-1, 1].forEach(side => block(g, MAT.neon, 1.5, 0.04, 0.24, u, high * (u + long / 2) / long + 0.03, side * 0.52, [0, side * 0.72, angle])));
    scene.add(settle(g));
    const thick = 0.6;
    const col = new CANNON.Body({ type: CANNON.Body.STATIC, shape: shape(wide, thick, Math.hypot(high, long)) });
    col.quaternion.setFromEuler(-dir * angle, 0, 0);
    col.position.set(x, high / 2 - Math.cos(angle) * thick / 2, z - dir * long / 2 + dir * Math.sin(angle) * thick / 2);
    col.updateAABB();
    world.addBody(col);
    // a parede sob a borda alta
    solid(x, z - dir * 0.4, wide, high - 0.12, 0.6);
}

/* ---------- Placar ---------- */
export const clock = t => {
    const m = Math.floor(t / 60);
    return `${m}:${(t - m * 60).toFixed(2).padStart(5, '0')}`;
};
export const MEDALS = [['gold', 21, '#ffcf4a'], ['silver', 25, '#d5d9ea'], ['bronze', 32, '#e09a62']];
export const medalFor = time => MEDALS.find(([, limit]) => time <= limit) || null;

export const race = { state: 'idle', time: 0, gate: 0, clock: 0, items: [], times: memory.get('tempos', []), result: null };
let drawBoard = () => {};
export const refreshBoard = () => drawBoard();
function scoreboard() {
    const g = new THREE.Group();
    g.position.set(-62.4, 0, 26.4);
    [-2.9, 2.9].forEach(x => block(g, MAT.ink, 0.3, 2, 0.3, x, 1, -0.1));
    block(g, lambert(0x4b34a0), 7.6, 5.2, 0.3, 0, 4, 0, [-0.12, 0, 0]);
    settle(g);
    const c = document.createElement('canvas');
    c.width = 896;
    c.height = 600;
    const map = texture(c);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(7.1, 4.75), basic(0xffffff, { map }));
    face.position.set(0, 4.02, 0.17);
    face.rotation.x = -0.12;
    g.add(face);
    scene.add(g);
    solid(-62.4, 26.3, 7.6, 6, 0.8);
    drawBoard = () => {
        const p = c.getContext('2d');
        const type = (size, weight = 800) => { p.font = `${weight} ${size}px Archivo, Arial, sans-serif`; };
        p.fillStyle = '#141417';
        p.fillRect(0, 0, 896, 600);
        p.textBaseline = 'middle';
        p.fillStyle = '#f4f4f6';
        type(78);
        p.fillText(say('race.records'), 44, 70, 800);
        for (let i = 0; i < 5; i += 1) {
            const y = 168 + i * 68;
            const time = race.times[i];
            const medal = time && medalFor(time);
            p.textAlign = 'left';
            p.fillStyle = medal ? medal[2] : '#6c6c7a';
            type(50);
            p.fillText(`${i + 1}`, 50, y);
            p.fillStyle = time ? '#f4f4f6' : '#4a4a55';
            type(60);
            p.fillText(time ? clock(time) : '-:--.--', 124, y);
            if (!medal) continue;
            p.textAlign = 'right';
            p.fillStyle = medal[2];
            type(42, 700);
            p.fillText(say(`race.${medal[0]}`), 850, y);
        }
        p.fillStyle = '#26262c';
        p.fillRect(0, 512, 896, 88);
        type(36, 700);
        MEDALS.forEach(([name, limit, color], i) => {
            p.textAlign = 'left';
            p.fillStyle = color;
            p.fillText(`${say(`race.${name}`)} ${clock(limit).slice(0, 4)}`, 44 + i * 288, 557, 270);
        });
        map.needsUpdate = true;
    };
    drawBoard();
}

/* ---------- Corrida ---------- */
const GATES = [0.1, 0.22, 0.31, 0.44, 0.56, 0.68, 0.785, 0.91];
let before = 0;
let lost = 0;
let ghost = null;
let tape = [];
let best = memory.get('fantasma', null);
let tapeClock = 0;
const STEP = 1 / 12;

export function startRace() {
    const [x, z, angle] = ZONES.pista.at;
    restore(race.items);
    place(x, z, angle, 0.7);
    Object.assign(race, { state: 'count', time: 0, gate: 0, clock: 0, hold: 0.7 + Math.random() * 0.7, lit: 0, result: null });
    ride.locked = true;
    before = 1;
    lost = 0;
    tape = [];
    tapeClock = 0;
    tell('race', 'count');
}
export function quitRace() {
    if (race.state === 'idle') return;
    race.state = 'idle';
    ride.locked = false;
    showLights(0);
    if (ghost) ghost.visible = false;
    tell('race', 'quit');
}

/* Volta ao último ponto de controle. Devolve se havia corrida. */
export function toCheckpoint(putDown = place) {
    if (race.state === 'count') return true;
    if (race.state !== 'run') return false;
    const lap = race.gate ? GATES[race.gate - 1] : 0.99;
    const p = alongTrack(lap + 0.004);
    putDown(p.x, p.z, p.angle, 0.9);
    return true;
}
/* Fora da corrida, mas na pista: volta para o asfalto mais próximo */
export function toRoad(putDown = place) {
    const here = onTrack(chassis.position.x, chassis.position.z);
    putDown(here.point.x, here.point.z, Math.atan2(-here.point.tz, here.point.tx), 0.9);
}

function finish() {
    const time = Math.round(race.time * 1000) / 1000;
    const record = !race.times.length || time < race.times[0];
    race.times = [...race.times, time].sort((a, b) => a - b).slice(0, 5);
    memory.set('tempos', race.times);
    if (record) {
        best = tape;
        memory.set('fantasma', best);
    }
    race.state = 'idle';
    race.result = { time, record, medal: medalFor(time) };
    if (ghost) ghost.visible = false;
    drawBoard();
    tell('race', 'finish');
}

function haunt(dt) {
    // grava esta volta
    tapeClock += dt;
    if (tapeClock >= STEP) {
        tapeClock -= STEP;
        const p = chassis.position;
        tape.push([+p.x.toFixed(2), +p.y.toFixed(2), +p.z.toFixed(2), +heading().toFixed(3)]);
    }
    // e mostra a melhor
    if (!best || !best.length) return;
    if (!ghost) {
        ghost = ghostOf(basic(0x4ce6f2, { transparent: true, opacity: 0.2, depthWrite: false }));
        scene.add(ghost);
    }
    const at_ = race.time / STEP - 1;
    const i = Math.floor(at_);
    ghost.visible = i >= 0 && i < best.length - 1;
    if (!ghost.visible) return;
    const [a, b] = [best[i], best[i + 1]];
    const k = at_ - i;
    ghost.position.set(lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k));
    const turn = Math.atan2(Math.sin(b[3] - a[3]), Math.cos(b[3] - a[3]));
    ghost.rotation.y = a[3] + turn * k;
}

/* Chamado a cada quadro. Devolve a posição do carro em relação à pista. */
export function runRace(dt, time) {
    const { x, z } = chassis.position;
    const here = onTrack(x, z);
    here.on = here.d < TRACK_HALF + KERB + 2.5;
    checkPads(dt, x, z, time);

    if (race.state === 'count') {
        race.clock += dt;
        const lit = Math.min(5, Math.floor(race.clock / 0.62));
        if (lit > race.lit) { race.lit = lit; tell('light'); }
        showLights(lit);
        if (race.clock > 5 * 0.62 + race.hold) {
            race.state = 'run';
            ride.locked = false;
            showLights(0);
            tell('go');
            tell('race', 'go');
        }
    } else if (race.state === 'run') {
        race.time += dt;
        haunt(dt);
        lost = here.d > 24 ? lost + dt : 0;
        if (lost > 5) { quitRace(); return here; }
        if (here.on) {
            const next = GATES[race.gate];
            if (next !== undefined && here.lap >= next && here.lap < next + 0.09) {
                race.gate += 1;
                tell('checkpoint');
            }
            if (race.gate === GATES.length && before > 0.9 && here.lap < 0.1) finish();
            before = here.lap;
        }
    }
    return here;
}

export function forgetTimes() {
    race.times = [];
    race.result = null;
    best = null;
    memory.clear(['tempos', 'fantasma']);
    drawBoard();
}

export function buildTrack() {
    road();
    markings();
    gantry();
    stands();
    ramp(JUMP.x, JUMP.z + 3.1, -1, 7.6, 7, 1.5);
    ramp(JUMP.x, JUMP.z - 3.5, 1, 7.6, 6.4, 1.05, false);
    race.items = obstacles();
    scoreboard();
}
