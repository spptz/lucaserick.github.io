/* Brinquedos: caixotes, TNT, boliche e o carrinho de café */
import { THREE } from './vendor/libs.js';
import { MAT, bake, basic, block, lambert, scene, settle, shine, texture, tube } from './base.js';
import { blast, movable, restore, solid, vanish } from './fisica.js';
import { chassis, charge } from './carro.js';
import { explode, puff } from './rastros.js';
import { say, tell } from './estado.js';
import { spot } from './pontos.js';

const clones = parts => {
    const g = new THREE.Group();
    parts.forEach(({ geometry, material }) => g.add(new THREE.Mesh(geometry, material)));
    return g;
};

/* ---------- Caixotes ---------- */
let crateParts = null;
export function crate(x, y, z, turn = 0, group = null) {
    if (!crateParts) {
        const g = new THREE.Group();
        const red = lambert(0xc2405a);
        const paint = lambert(0x6a55c8);
        block(g, red, 0.96, 0.96, 0.96, 0, 0, 0);
        [-0.45, 0.45].forEach(a => [-0.45, 0.45].forEach(b => {
            block(g, paint, 0.17, 1.08, 0.17, a, 0, b);
            block(g, paint, 1.08, 0.17, 0.17, 0, a, b);
            block(g, paint, 0.17, 0.17, 1.08, a, b, 0);
        }));
        const long = 1.05;
        [[0, 0, 0.5, [0, 0, 0.785]], [0, 0, -0.5, [0, 0, 0.785]]].forEach(([a, b, c, rot]) => block(g, paint, long, 0.13, 0.06, a, b, c, rot));
        [[0.5, 0, 0, [0.785, 0, 0]], [-0.5, 0, 0, [0.785, 0, 0]]].forEach(([a, b, c, rot]) => block(g, paint, 0.06, 0.13, long, a, b, c, rot));
        crateParts = bake(g);
    }
    return movable(clones(crateParts), [1.08, 1.08, 1.08], [x, y, z], 3, group, turn, 'wood');
}

/* ---------- TNT: explode um instante depois de uma pancada ---------- */
let tntParts = null;
export const bombs = [];
export function tnt(x, y, z, turn = 0) {
    if (!tntParts) {
        const g = new THREE.Group();
        const red = lambert(0xff3b3b);
        for (let i = 0; i < 3; i += 1) for (let j = 0; j < 3; j += 1) tube(g, red, 0.17, 1.06, (i - 1) * 0.34, 0, (j - 1) * 0.34, null, 10);
        [-0.28, 0.28].forEach(h => block(g, MAT.ink, 1.1, 0.16, 1.1, 0, h, 0));
        block(g, MAT.white, 1.12, 0.32, 1.12, 0, 0, 0);
        tube(g, MAT.ink, 0.025, 0.3, 0.05, 0.62, 0, [0, 0, -0.3], 6);
        block(g, shine(0xffb030, 3), 0.09, 0.09, 0.09, 0.1, 0.78, 0);
        tntParts = bake(g);
        const c = document.createElement('canvas');
        c.width = 128;
        c.height = 40;
        const p = c.getContext('2d');
        p.fillStyle = '#1a1426';
        p.font = '800 38px Archivo, Arial, sans-serif';
        p.textAlign = 'center';
        p.textBaseline = 'middle';
        p.fillText('TNT', 64, 22);
        tntParts.word = basic(0xffffff, { map: texture(c), transparent: true });
    }
    const g = clones(tntParts);
    [0, 1, 2, 3].forEach(i => {
        const word = new THREE.Mesh(new THREE.PlaneGeometry(0.96, 0.3), tntParts.word);
        word.position.set(Math.sin(i * Math.PI / 2) * 0.565, 0, Math.cos(i * Math.PI / 2) * 0.565);
        word.rotation.y = i * Math.PI / 2;
        g.add(word);
    });
    const item = movable(g, [1.12, 1.12, 1.12], [x, y, z], 4, null, turn, 'wood');
    item.fuse = -1;
    item.body.addEventListener('collide', event => {
        if (item.fuse < 0 && Math.abs(event.contact.getImpactVelocityAlongNormal()) > 3.4) item.fuse = 0.22;
    });
    bombs.push(item);
    return item;
}
function burnFuses(dt) {
    bombs.forEach(item => {
        if (item.fuse < 0) return;
        item.fuse -= dt;
        item.mesh.scale.setScalar(1 + 0.12 * Math.abs(Math.sin(item.fuse * 60)));
        if (item.fuse > 0) return;
        item.fuse = -1;
        item.mesh.scale.setScalar(1);
        const { x, y, z } = item.body.position;
        vanish(item);
        explode(x, y, z);
        blast(x, y, z, 8.5, 13, [chassis]);
        // uma explosão acende a outra
        bombs.forEach(other => { if (other !== item && other.fuse < 0 && other.body.position.distanceTo(item.body.position) < 60 && Math.hypot(other.body.position.x - x, other.body.position.z - z) < 7) other.fuse = 0.18; });
        tell('boom', { x, z });
    });
}

/* ---------- Boliche ---------- */
const ALLEY = { x: 35, top: -50.5, foot: -25 };
export const pins = [];
let ball = null;
let drawPins = () => {};
let fallen = 0;
let settleClock = 0;
function bowling(logo) {
    const { x, top, foot } = ALLEY;
    const long = foot - top;
    const g = new THREE.Group();
    const lane = lambert(0xe9b48a);
    const laneDark = lambert(0xd99a78);
    for (let i = 0; i < 7; i += 1) block(g, i % 2 ? lane : laneDark, 0.64, 0.04, long, x - 1.92 + i * 0.64, 0.012, (top + foot) / 2);
    [-1, 1].forEach(side => {
        block(g, MAT.brand, 0.42, 0.62, long, x + side * 2.62, 0.31, (top + foot) / 2);
        block(g, MAT.neon, 0.1, 0.05, long, x + side * 2.62, 0.645, (top + foot) / 2);
        solid(x + side * 2.62, (top + foot) / 2, 0.42, 1.1, long);
    });
    block(g, MAT.ink, 5.7, 2.6, 0.5, x, 1.3, top - 0.6);
    [-2.7, 2.7].forEach(a => block(g, MAT.ink, 0.4, 5.6, 0.5, x + a, 2.8, top - 0.6));
    block(g, lambert(0x4b34a0), 6.4, 2.5, 0.4, x, 5, top - 0.6, [-0.1, 0, 0]);
    solid(x, top - 0.6, 6, 4, 0.6);
    for (let i = 0; i < 3; i += 1) block(g, MAT.brand, 0.5, 0.012, 0.16, x, 0.04, foot - 4 - i * 0.7, [0, 0.7, 0]);
    settle(g);
    scene.add(g);

    const profile = [[0, -0.75], [0.17, -0.75], [0.27, -0.42], [0.3, -0.18], [0.24, 0.12], [0.13, 0.36], [0.125, 0.45], [0.19, 0.6], [0.165, 0.72], [0.08, 0.78], [0, 0.79]].map(p => new THREE.Vector2(...p));
    const model = new THREE.Group();
    model.add(new THREE.Mesh(new THREE.LatheGeometry(profile, 16), MAT.white));
    [[0.34, 0.143], [0.42, 0.132]].forEach(([y, r]) => tube(model, MAT.brand, r, 0.045, 0, y, 0, null, 16));
    const parts = bake(model);
    for (let row = 0; row < 4; row += 1) {
        for (let k = 0; k <= row; k += 1) pins.push(movable(clones(parts), [0.36, 1.52, 0.36], [x + (k - row / 2) * 0.82, 0.79, top + 4.4 - row * 0.74], 0.4, null, 0, 'pin'));
    }
    pins.forEach(({ body }) => { body.angularDamping = 0.08; });

    const globe = new THREE.Group();
    globe.add(new THREE.Mesh(new THREE.IcosahedronGeometry(1.05, 5), lambert(0x5a2fd6)));
    [[0.2, 0.1], [-0.2, 0.1], [0, -0.26]].forEach(([a, b]) => {
        const hole = new THREE.Mesh(new THREE.IcosahedronGeometry(0.12, 2), MAT.ink);
        hole.position.set(a, 0.97, b);
        globe.add(hole);
    });
    settle(globe);
    if (logo) {
        const mark = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.62), basic(0xffffff, { map: logo, transparent: true, depthWrite: false }));
        mark.position.z = 1.06;
        globe.add(mark);
    }
    ball = movable(globe, 1.05, [x, 1.06, foot - 1.2], 28, null, 0, 'ball');
    ball.body.linearDamping = 0.05;

    const c = document.createElement('canvas');
    c.width = 640;
    c.height = 224;
    const map = texture(c);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(6, 2.1), basic(0xffffff, { map }));
    face.position.set(x, 5.03, top - 0.37);
    face.rotation.x = -0.1;
    scene.add(face);
    drawPins = () => {
        const p = c.getContext('2d');
        p.fillStyle = '#141417';
        p.fillRect(0, 0, 640, 224);
        p.textBaseline = 'middle';
        p.textAlign = 'center';
        p.fillStyle = fallen === 10 ? '#4ce6f2' : '#f4f4f6';
        p.font = '800 128px Archivo, Arial, sans-serif';
        p.fillText(fallen === 10 ? 'STRIKE!' : fallen ? `${fallen}/10` : say('spot.bowling'), 320, 118, 580);
        map.needsUpdate = true;
    };
    drawPins();
    spot({ x: x + 4.6, y: 1.5, z: foot + 1.4, text: () => say('spot.pins'), act: setPins });
}
export function setPins() {
    restore([...pins, ball]);
    fallen = 0;
    drawPins();
    tell('ui');
}
export const refreshPins = () => drawPins();
function countPins(dt) {
    settleClock += dt;
    if (settleClock < 0.25 || !pins.length) return;
    settleClock = 0;
    const down = pins.filter(({ body }) => {
        const { x, z } = body.quaternion;
        return 1 - 2 * (x * x + z * z) < 0.75 || body.position.y < 0.4;
    }).length;
    if (down === fallen) return;
    fallen = down;
    drawPins();
    if (down === 10) tell('strike');
}

/* ---------- Carrinho de café ---------- */
const cups = [];
let cupParts = null;
let poured = 0;
const steam = { x: 0, z: 0, clock: 0 };
function coffeeCart(x, z) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const wood = lambert(0x9a5a72);
    block(g, wood, 3, 1.15, 1.3, 0, 0.75, 0);
    [-1.2, -0.6, 0, 0.6, 1.2].forEach(a => block(g, lambert(0x84496a), 0.08, 1.05, 0.04, a, 0.75, 0.66));
    block(g, MAT.white, 3.3, 0.12, 1.6, 0, 1.38, 0);
    [-1.05, 1.05].forEach(a => {
        tube(g, MAT.ink, 0.36, 0.12, a, 0.36, 0.74, [Math.PI / 2, 0, 0], 18);
        tube(g, MAT.neon, 0.24, 0.14, a, 0.36, 0.74, [Math.PI / 2, 0, 0], 18);
        tube(g, MAT.ink, 0.1, 0.16, a, 0.36, 0.74, [Math.PI / 2, 0, 0], 10);
    });
    [-1.5, 1.5].forEach(a => block(g, MAT.ink, 0.09, 1.9, 0.09, a, 2.3, -0.55));
    for (let i = 0; i < 7; i += 1) block(g, i % 2 ? MAT.white : MAT.brand, 0.5, 0.09, 2, -1.5 + i * 0.5, 3.22, 0.18, [0.24, 0, 0]);
    for (let i = 0; i < 7; i += 1) block(g, i % 2 ? MAT.white : MAT.brand, 0.5, 0.3, 0.07, -1.5 + i * 0.5, 2.86, 1.14);
    // máquina de café
    block(g, MAT.brandBack, 1.05, 0.72, 0.66, -0.7, 1.8, -0.1);
    block(g, MAT.ink, 0.8, 0.3, 0.1, -0.7, 1.72, 0.24);
    block(g, MAT.grey, 1.1, 0.08, 0.7, -0.7, 2.18, -0.1);
    [-0.92, -0.5].forEach(a => tube(g, MAT.ink, 0.05, 0.16, a, 1.66, 0.34, null, 8));
    block(g, shine(0xffb040, 2), 0.1, 0.1, 0.03, -0.36, 1.98, 0.24);
    [[0.3, 0], [0.62, 0.2], [0.94, -0.05]].forEach(([a, b]) => { tube(g, MAT.white, 0.12, 0.24, a, 1.56, b, null, 12); tube(g, lambert(0x4a2618), 0.1, 0.02, a, 1.68, b, null, 12); });
    settle(g);
    scene.add(g);
    solid(x, z, 3.2, 2, 1.5);
    const sign = document.createElement('canvas');
    sign.width = 256;
    sign.height = 96;
    const p = sign.getContext('2d');
    p.fillStyle = '#f4f4f6';
    p.font = '400 92px "Covered By Your Grace", cursive';
    p.textAlign = 'center';
    p.textBaseline = 'middle';
    p.fillText('Café', 128, 52);
    const word = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.56), basic(0xffffff, { map: texture(sign), transparent: true }));
    word.position.set(x + 0.55, 0.78, z + 0.69);
    scene.add(word);
    Object.assign(steam, { x: x - 0.7, z: z + 0.1 });

    const cup = new THREE.Group();
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.25, 0.7, 16), MAT.white);
    cup.add(wall);
    tube(cup, MAT.brand, 0.325, 0.26, 0, 0.02, 0, null, 16);
    tube(cup, lambert(0x4a2618), 0.3, 0.02, 0, 0.352, 0, null, 16);
    cupParts = bake(cup);
    spot({ x: x + 0.4, y: 2.1, z: z + 3.4, reach: 3.2, text: () => say('spot.coffee'), act: () => pour(x + 1.05, z + 0.4) });
}
function pour(x, z) {
    poured += 1;
    let cup = cups.length >= 8 ? cups.shift() : null;
    if (!cup) cup = movable(clones(cupParts), [0.58, 0.7, 0.58], [x, 1.9, z], 0.5, null, 0, 'plastic');
    else restore([cup]);
    cups.push(cup);
    cup.body.position.set(x, 1.95, z);
    cup.body.quaternion.set(0, 0, 0, 1);
    cup.body.velocity.set((Math.random() - 0.5) * 1.6, 2.4, 2.6 + Math.random());
    cup.body.angularVelocity.set(1, 0, Math.random() - 0.5);
    cup.body.wakeUp();
    charge(2.2);
    tell('coffee', poured);
    tell('boost');
}

export function buildFun(logo) {
    bowling(logo);
    coffeeCart(19.4, -3);
    const pile = [];
    [[-7.6, 0.55, 8.6, 0.2], [-8.8, 0.55, 8.9, -0.3], [-8.1, 1.65, 8.7, 0.5]].forEach(([x, y, z, turn]) => crate(x, y, z, turn, pile));
    [[24, 7.6, 0.7], [25.2, 8, 0.2], [-41, 25.4, 0.4], [-86.6, 1.4, 0.3], [-87.6, 2, 0.9], [16.4, 54, 0.4], [85.4, 5.4, 0.6]].forEach(([x, z, turn]) => crate(x, 0.55, z, turn));
    [[12.4, 10.4, 0.3], [-9.4, -47.6, 0.2], [44.6, -25.6, 0.5], [76, 3, 0.4], [-88, -2.6, 0.1]].forEach(([x, z, turn]) => tnt(x, 0.57, z, turn));
}
export function moveFun(dt) {
    burnFuses(dt);
    countPins(dt);
    steam.clock += dt;
    if (steam.clock > 0.22 && Math.hypot(steam.x - chassis.position.x, steam.z - chassis.position.z) < 34) {
        steam.clock = 0;
        puff({ x: steam.x, y: 2.3, z: steam.z, vx: 0.15 + Math.random() * 0.2, vy: 0.9, size: 0.07, grow: 3.2, life: 1.5, color: '#ffffff', drag: 0.4 });
    }
}
