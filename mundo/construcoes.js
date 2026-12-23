/* Construções: pontes, quiosque do mapa, tendas, boneco de vento, farol, píer e barco */
import { THREE, CANNON } from './vendor/libs.js';
import { BRIDGES, track } from './mapa.js';
import { MAT, bake, basic, block, brandShape, dress, extrude, lambert, lerp, scene, settle, shared, shine, texture, tube } from './base.js';
import { movable, shape, solid, world } from './fisica.js';
import { lamps } from './ceu.js';

const wood = lambert(0xb5677a);
const beam = lambert(0x7a4470);
const roof = lambert(0x8a3fd6);
const roofDark = lambert(0x6a2bb4);
export const cloth = lambert(0x231a38);

/* ---------- Pontes e píer ---------- */
const DECK = 0.52;
function bridge([x, z, turn, long, wide, pier]) {
    const run = 2.7;                                   // comprimento de cada rampa
    const flat = long - run * (pier ? 1 : 2);
    const from = -long / 2;
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = turn;
    const heightAt = u => {
        if (u < from + run) return DECK * (u - from) / run;
        if (!pier && u > -from - run) return DECK * (-from - u) / run;
        return DECK;
    };
    const angle = Math.atan2(DECK, run);
    const count = Math.round(long / 0.46);
    for (let i = 0; i < count; i += 1) {
        const u = from + (i + 0.5) * long / count;
        const slope = u < from + run ? angle : !pier && u > -from - run ? -angle : 0;
        block(g, i % 3 ? wood : lambert(0xa85b72), long / count - 0.05, 0.14, wide + (i % 2 ? 0.1 : -0.06), u, heightAt(u) - 0.07, 0, [0, 0, slope]);
    }
    [-1, 1].forEach(side => {
        const w = side * (wide / 2 - 0.12);
        const posts = Math.max(3, Math.round(long / 2.4));
        for (let i = 0; i <= posts; i += 1) {
            const u = lerp(from + 0.3, -from - 0.3, i / posts);
            block(g, beam, 0.24, 1.15, 0.24, u, heightAt(u) + 0.45, w);
            block(g, beam, 0.32, 0.1, 0.32, u, heightAt(u) + 1.06, w);
            if (i === posts) continue;
            const v = lerp(from + 0.3, -from - 0.3, (i + 1) / posts);
            const tilt = Math.atan2(heightAt(v) - heightAt(u), v - u);
            [0.42, 0.82].forEach(h => block(g, wood, Math.hypot(v - u, heightAt(v) - heightAt(u)), 0.16, 0.1, (u + v) / 2, (heightAt(u) + heightAt(v)) / 2 + h, w, [0, 0, tilt]));
        }
    });
    if (pier) {
        for (let u = from + run + 1; u < -from; u += 3.4) [-1, 1].forEach(side => tube(g, beam, 0.16, 2.6, u, -0.6, side * (wide / 2 + 0.05), null, 8));
    }
    scene.add(settle(g));

    // colisão: rampas, tabuleiro e corrimãos num corpo só
    const body = new CANNON.Body({ type: CANNON.Body.STATIC, position: new CANNON.Vec3(x, 0, z) });
    const thick = 0.4;
    const slab = (u, y, length, tilt) => body.addShape(shape(length, thick, wide), new CANNON.Vec3(u, y, 0), new CANNON.Quaternion().setFromEuler(0, 0, tilt));
    const hyp = Math.hypot(run, DECK) + 0.1;
    const lift = DECK / 2 - Math.cos(angle) * thick / 2;
    slab(from + run / 2 + Math.sin(angle) * thick / 2, lift, hyp, angle);
    slab(pier ? run / 2 : 0, DECK - thick / 2, flat + 0.05, 0);
    if (!pier) slab(-from - run / 2 - Math.sin(angle) * thick / 2, lift, hyp, -angle);
    [-1, 1].forEach(side => body.addShape(shape(long - 0.4, 1.3, 0.2), new CANNON.Vec3(0, 0.7, side * (wide / 2 - 0.1))));
    body.quaternion.setFromEuler(0, turn, 0);
    body.updateAABB();
    world.addBody(body);
}

/* ---------- Quiosque do mapa ---------- */
function kiosk(x, z) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = 0.12;
    [-1.3, 1.3].forEach(a => [-0.45, 0.45].forEach(b => block(g, beam, 0.2, 2.5, 0.2, a, 1.25, b)));
    block(g, wood, 2.9, 0.5, 1.1, 0, 0.42, 0);
    block(g, beam, 3.1, 0.12, 1.3, 0, 0.72, 0);
    block(g, wood, 2.6, 1.5, 0.12, 0, 1.6, -0.3);
    // telhado de duas águas, com telhas
    [-1, 1].forEach(side => {
        for (let row = 0; row < 4; row += 1) {
            for (let k = 0; k < 8; k += 1) {
                block(g, (row + k) % 3 ? roof : roofDark, 0.45, 0.1, 0.44, -1.6 + k * 0.457 + (row % 2) * 0.06, 2.62 + (3 - row) * 0.2, side * (0.14 + row * 0.3), [side * 0.62, 0, 0]);
            }
        }
    });
    block(g, beam, 3.8, 0.14, 0.2, 0, 3.36, 0);
    settle(g);

    // o mapa em miniatura no painel
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 144;
    const p = c.getContext('2d');
    p.fillStyle = '#1f3f96';
    p.fillRect(0, 0, 256, 144);
    const X = v => (v + 120) * 1.1;
    const Z = v => (v + 92) * 0.8;
    p.lineCap = p.lineJoin = 'round';
    p.beginPath();
    track.points.forEach((q, i) => p[i ? 'lineTo' : 'moveTo'](X(q.x), Z(q.z)));
    p.closePath();
    p.strokeStyle = '#f0b08a';
    p.lineWidth = 24;
    p.stroke();
    [[0, -50, 0, 66], [0, 2, 82, 2], [-86, 0, 0, 2], [35, -48, 35, -8], [2, 26, 32, 27]].forEach(([a, b, d, e]) => { p.beginPath(); p.moveTo(X(a), Z(b)); p.lineTo(X(d), Z(e)); p.stroke(); });
    p.beginPath();
    track.points.forEach((q, i) => p[i ? 'lineTo' : 'moveTo'](X(q.x), Z(q.z)));
    p.closePath();
    p.strokeStyle = '#2a1f36';
    p.lineWidth = 8;
    p.stroke();
    p.fillStyle = '#fff';
    [[0, 0], [50, 0], [-60, -4], [0, -40], [30, 27], [1, 56], [-56, 36], [35, -36]].forEach(([a, b]) => { p.save(); p.translate(X(a), Z(b)); p.rotate(Math.PI / 4); p.fillRect(-4, -4, 8, 8); p.restore(); });
    const face = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.29), basic(0xe8e2f6, { map: texture(c) }));
    face.position.set(0, 1.62, -0.23);
    g.add(face);
    scene.add(g);
    solid(x, z, 3, 3, 1.2, 0.12);
}

/* ---------- Tendas, cones e boneco de vento ---------- */
function tent(x, z, turn, logo) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = turn;
    [-2.1, 2.1].forEach(a => [-1.7, 1.7].forEach(b => {
        block(g, MAT.grey, 0.1, 2.7, 0.1, a, 1.35, b);
        block(g, MAT.ink, 0.36, 0.1, 0.36, a, 0.05, b);
        solid(x + a * Math.cos(turn) + b * Math.sin(turn), z - a * Math.sin(turn) + b * Math.cos(turn), 0.3, 2.4, 0.3);
    }));
    const top = new THREE.Mesh(new THREE.ConeGeometry(3.35, 1.25, 4), cloth);
    top.rotation.y = Math.PI / 4;
    top.scale.set(1, 1, 0.82);
    top.position.y = 3.5;
    g.add(top);
    [[4.7, 0.06, 0, 1.93], [4.7, 0.06, 0, -1.93]].forEach(([w, d, a, b]) => block(g, cloth, w, 0.42, d, a, 2.72, b));
    [-2.36, 2.36].forEach(a => block(g, cloth, 0.06, 0.42, 3.86, a, 2.72, 0));
    settle(g);
    if (logo) {
        const mark = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 1.25), basic(0xffffff, { map: logo, transparent: true, depthWrite: false }));
        mark.position.set(0, 3.47, 1.02);
        mark.rotation.x = -0.98;
        g.add(mark);
    }
    scene.add(g);
}

export const cones = [];
let coneParts = null;
export function trafficCone(x, z) {
    if (!coneParts) {
        const g = new THREE.Group();
        const orange = lambert(0xff6a2a);
        block(g, orange, 0.72, 0.08, 0.72, 0, -0.42, 0);
        const slice = (r0, r1, y0, y1, mat) => {
            const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, y1 - y0, 14), mat);
            m.position.y = (y0 + y1) / 2;
            g.add(m);
        };
        slice(0.27, 0.21, -0.38, -0.14, orange);
        slice(0.21, 0.15, -0.14, 0.12, MAT.white);
        slice(0.15, 0.07, 0.12, 0.46, orange);
        coneParts = bake(g);
    }
    const g = new THREE.Group();
    coneParts.forEach(({ geometry, material }) => g.add(new THREE.Mesh(geometry, material)));
    const item = movable(g, [0.66, 0.92, 0.66], [x, 0.47, z], 1.6, null, x, 'plastic');
    cones.push(item);
    return item;
}

function dancer(x, z, seed) {
    const g = new THREE.Group();
    const skin = lambert(0xa06bff);
    const part = (geo, mat, px, py, pz, rot) => {
        const m = new THREE.Mesh(geo, mat);
        m.position.set(px, py, pz);
        if (rot) m.rotation.set(...rot);
        g.add(m);
    };
    part(new THREE.CylinderGeometry(0.4, 0.44, 3.5, 16, 16, true), skin, 0, 2.2, 0);
    part(new THREE.IcosahedronGeometry(0.4, 3), skin, 0, 3.95, 0);
    [-1, 1].forEach(s => {
        part(new THREE.CylinderGeometry(0.14, 0.19, 1.3, 10, 6), skin, s * 0.72, 3.15, 0, [0, 0, -s * 0.9]);
        part(new THREE.IcosahedronGeometry(0.14, 2), skin, s * 1.23, 3.56, 0);
        part(new THREE.IcosahedronGeometry(0.075, 2), MAT.ink, s * 0.15, 3.78, 0.385);
        [0, 1, 2].forEach(k => part(new THREE.CylinderGeometry(0.02, 0.05, 0.4, 6), MAT.brandBack, s * 0.12 * k, 4.45, 0, [0, 0, -s * 0.3 * k]));
    });
    part(new THREE.TorusGeometry(0.11, 0.045, 8, 14), MAT.ink, 0, 3.5, 0.41);
    const geo = bake(g)[0].geometry;
    const material = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    material.userData.leafy = true;
    dress(material, {
        head: `#define DANCE_SEED ${seed.toFixed(1)}\n`,
        vertex: /* glsl */`
            float up = max(0.0, position.y - 0.5) / 3.6;
            float t = uTime * 3.4 + DANCE_SEED;
            float bend = up * up;
            transformed.x += (sin(t + up * 3.2) * 0.85 + sin(t * 1.7 + up * 5.0) * 0.3) * bend;
            transformed.z += cos(t * 0.8 + up * 2.6) * 0.5 * bend;
            transformed.y -= (0.35 + 0.35 * sin(t * 1.3)) * bend;
            transformed.y += abs(position.x) * step(0.45, abs(position.x)) * sin(t * 2.1 + sign(position.x) * 1.4) * 0.65;`
    });
    const mesh = new THREE.Mesh(geo, material);
    mesh.position.set(x, 0, z);
    mesh.castShadow = true;
    mesh.frustumCulled = false;
    scene.add(mesh);
    const base = new THREE.Group();
    block(base, MAT.ink, 0.95, 0.62, 0.95, 0, 0.31, 0);
    tube(base, MAT.grey, 0.46, 0.1, 0, 0.66, 0, null, 14);
    base.position.set(x, 0, z);
    scene.add(settle(base));
    solid(x, z, 0.95, 2.6, 0.95);
}

/* ---------- Farol ---------- */
const beams = new THREE.Group();
function lighthouse(x, z) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const ring = (r0, r1, y0, y1, mat, seg = 22) => {
        const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, y1 - y0, seg), mat);
        m.position.y = (y0 + y1) / 2;
        g.add(m);
    };
    ring(2.5, 2.3, 0, 0.5, MAT.grey);
    const tall = 9.4;
    for (let i = 0; i < 6; i += 1) {
        const a = i / 6;
        const b = (i + 1) / 6;
        ring(lerp(1.75, 1.15, a), lerp(1.75, 1.15, b), 0.5 + tall * a, 0.5 + tall * b, i % 2 ? MAT.brand : MAT.white);
    }
    ring(1.75, 1.75, 9.9, 10.1, MAT.ink);
    for (let i = 0; i < 12; i += 1) tube(g, MAT.ink, 0.035, 0.7, Math.cos(i * 0.5236) * 1.62, 10.4, Math.sin(i * 0.5236) * 1.62, null, 6);
    const rail = new THREE.Mesh(new THREE.TorusGeometry(1.62, 0.04, 6, 28), MAT.ink);
    rail.rotation.x = Math.PI / 2;
    rail.position.y = 10.75;
    g.add(rail);
    ring(0.92, 0.92, 10.1, 10.3, MAT.brandBack);
    for (let i = 0; i < 6; i += 1) tube(g, MAT.ink, 0.05, 1.3, Math.cos(i * 1.0472) * 0.86, 10.95, Math.sin(i * 1.0472) * 0.86, null, 6);
    ring(1.1, 0.1, 11.6, 12.5, MAT.brand, 18);
    block(g, MAT.ink, 0.08, 0.6, 0.08, 0, 12.7, 0);
    block(g, MAT.ink, 0.95, 1.5, 0.3, 0, 1.2, 1.66);
    block(g, shine(0xffc061, 1.5), 0.4, 0.5, 0.1, 0, 4.4, 1.5, [-0.06, 0, 0]);
    block(g, shine(0xffc061, 1.5), 0.36, 0.46, 0.1, 0, 7.4, 1.33, [-0.06, 0, 0]);
    scene.add(settle(g));
    const lens = new THREE.Mesh(new THREE.IcosahedronGeometry(0.62, 2), shine(0xfff0b8, 2.4));
    lens.position.set(x, 10.95, z);
    scene.add(lens);
    lamps.push({ material: lens.material, on: 3.2, off: 0.9 });

    // dois fachos que giram e só aparecem à noite
    const light = dress(new THREE.MeshBasicMaterial({ color: 0xffe2a0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }), {
        lit: false, head: 'varying float vFar;\n', vertex: 'vFar = position.x / 26.0;',
        color: 'diffuseColor.a *= pow(1.0 - vFar, 1.6) * 0.34 * uNight;'
    });
    [0, Math.PI].forEach(turn => {
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 0.35, 26, 20, 1, true).rotateZ(-Math.PI / 2).translate(13, 0, 0), light);
        shaft.rotation.y = turn;
        shaft.rotation.z = 0;
        beams.add(shaft);
    });
    beams.position.set(x, 10.95, z);
    beams.renderOrder = 7;
    scene.add(beams);
    solid(x, z, 3.6, 8, 3.6);
}

/* ---------- Veleiro ---------- */
const boat = new THREE.Group();
function sailboat(x, z) {
    const g = new THREE.Group();
    const hull = extrude(g, MAT.white, [[-2.1, 0.5], [2.5, 0.62], [1.7, -0.25], [-1.7, -0.25]], 0.9, { bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.34, bevelSegments: 2 });
    hull.position.y = 0.1;
    block(g, MAT.brand, 4.5, 0.14, 1.66, 0.1, 0.6, 0, [0, 0, 0.026]);
    block(g, wood, 3.4, 0.08, 1.1, 0, 0.69, 0);
    tube(g, beam, 0.07, 5.4, 0.35, 3.2, 0, null, 8);
    tube(g, beam, 0.05, 2.6, -0.95, 1.2, 0, [0, 0, Math.PI / 2], 8);
    extrude(g, MAT.white, [[0.25, 1.35], [0.25, 5.7], [-2.2, 1.35]], 0.04);
    extrude(g, MAT.brandBack, [[0.5, 1.2], [0.5, 5.2], [2.2, 0.85]], 0.04);
    const mark = extrude(g, MAT.brand, brandShape(1.35), 0.07);
    mark.position.set(-1.05, 1.75, 0);
    boat.add(settle(g));
    boat.position.set(x, 0, z);
    boat.rotation.y = 0.5;
    scene.add(boat);
}

/* ---------- Painel "Sobre mim" ---------- */
export function portrait(x, z, turn, map) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = turn;
    [-1.35, 1.35].forEach(a => block(g, beam, 0.22, 3, 0.22, a, 1.5, -0.1));
    block(g, MAT.white, 3.3, 3.7, 0.2, 0, 2.7, 0, [-0.1, 0, 0]);
    settle(g);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(2.86, 2.86), basic(map ? 0xf2eefc : 0x5a1fc0, map ? { map } : {}));
    face.position.set(0, 2.92, 0.13);
    face.rotation.x = -0.1;
    g.add(face);
    scene.add(g);
    solid(x, z, 3.3, 4, 0.6, turn);
}

export function buildPlaces(logo) {
    BRIDGES.forEach(bridge);
    kiosk(10.8, -6.6);
    tent(-45.6, 21.4, 0.06, logo);
    tent(-52.6, 20.6, -0.05, logo);
    dancer(-40.6, 27.6, 0);
    dancer(-70.4, 28, 2.4);
    lighthouse(81.6, -53);
    sailboat(9.6, 82);
    [[-49, 26.6], [-43.4, 27.2], [-56.2, 26.8], [-38.4, 29], [-73.6, 28.6], [-9.2, 7.6], [30, 31.6], [38.6, -23]].forEach(([x, z]) => trafficCone(x, z));
}

export function movePlaces(time) {
    beams.rotation.y = time * 0.55;
    beams.visible = shared.uNight.value > 0.03;
    boat.position.y = Math.sin(time * 1.1) * 0.1 - 0.06;
    boat.rotation.set(Math.sin(time * 0.9) * 0.05, 0.5 + Math.sin(time * 0.23) * 0.1, Math.cos(time * 0.8) * 0.035);
}
