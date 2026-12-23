/* Coisas que passam: rastro do turbo, poeira, respingos, explosões e linhas de vento */
import { THREE } from './vendor/libs.js';
import { CALM, COARSE, basic, clamp, dress, lerp, scene, shared } from './base.js';
import { chassis, exhausts, front, ride } from './carro.js';

/* ---------- Rastro do turbo: duas fitas que saem dos escapamentos ---------- */
const LONG = 46;
const ribbons = [];
function buildRibbons() {
    const colors = [[0, '#fff3c4', 3.2], [0.1, '#ffb347', 2.6], [0.3, '#ff4fa3', 2], [0.65, '#8f3bff', 1.2], [1, '#3a1a8a', 0]];
    const tone = age => {
        const i = Math.max(1, colors.findIndex(c => c[0] >= age));
        const [a, ca, pa] = colors[i - 1];
        const [b, cb, pb] = colors[i];
        const k = (age - a) / (b - a);
        return new THREE.Color(ca).lerp(new THREE.Color(cb), k).multiplyScalar(lerp(pa, pb, k));
    };
    for (let r = 0; r < 2; r += 1) {
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(LONG * 6), 3).setUsage(THREE.DynamicDrawUsage));
        const color = new Float32Array(LONG * 6);
        const index = [];
        for (let i = 0; i < LONG; i += 1) {
            const c = tone(i / (LONG - 1));
            color.set([c.r, c.g, c.b, c.r, c.g, c.b], i * 6);
            if (i < LONG - 1) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
        }
        geo.setAttribute('color', new THREE.BufferAttribute(color, 3));
        geo.setIndex(index);
        const material = dress(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }), {
            lit: false,
            // sem o brilho da qualidade alta, as cores fortes demais virariam branco
            color: 'diffuseColor.rgb = mix(min(diffuseColor.rgb * 0.42, 1.0), diffuseColor.rgb, uLinear);'
        });
        const mesh = new THREE.Mesh(geo, material);
        mesh.frustumCulled = false;
        mesh.renderOrder = 6;
        mesh.visible = false;
        scene.add(mesh);
        ribbons.push({ mesh, trail: [], heat: 0 });
    }
}
let sample = 0;
function pullRibbons(dt) {
    sample += dt;
    const push = sample > 1 / 75;
    if (push) sample = 0;
    const tips = exhausts();
    ribbons.forEach((ribbon, r) => {
        ribbon.heat = clamp(ribbon.heat + (ride.boosting ? dt * 7 : -dt * 2.4), 0, 1);
        if (push || !ribbon.trail.length) {
            ribbon.trail.unshift({ x: tips[r].x, y: tips[r].y, z: tips[r].z, on: ride.boosting ? 1 : 0 });
            if (ribbon.trail.length > LONG) ribbon.trail.pop();
        } else Object.assign(ribbon.trail[0], { x: tips[r].x, y: tips[r].y, z: tips[r].z });
        const alive = ribbon.trail.some(p => p.on);
        ribbon.mesh.visible = alive;
        if (!alive) return;
        const out = ribbon.mesh.geometry.attributes.position;
        for (let i = 0; i < LONG; i += 1) {
            const p = ribbon.trail[Math.min(i, ribbon.trail.length - 1)];
            const q = ribbon.trail[Math.min(i + 1, ribbon.trail.length - 1)];
            const dx = p.x - q.x;
            const dz = p.z - q.z;
            const len = Math.hypot(dx, dz) || 1;
            const wide = (0.1 - 0.06 * i / LONG) * p.on;
            out.setXYZ(i * 2, p.x - dz / len * wide, p.y, p.z + dx / len * wide);
            out.setXYZ(i * 2 + 1, p.x + dz / len * wide, p.y, p.z - dx / len * wide);
        }
        out.needsUpdate = true;
    });
}
export function cutRibbons() { ribbons.forEach(r => { r.trail = []; r.mesh.visible = false; }); }

/* ---------- Partículas: poeira, respingos, faíscas, fumaça ---------- */
const MANY = COARSE ? 90 : 170;
const bits = [];
let bitMesh;
let glowMesh;
const helper = new THREE.Object3D();
const tint = new THREE.Color();
function buildBits() {
    const ball = new THREE.IcosahedronGeometry(1, 1);
    bitMesh = new THREE.InstancedMesh(ball, dress(new THREE.MeshLambertMaterial({ transparent: true, opacity: 0.72 })), MANY);
    glowMesh = new THREE.InstancedMesh(ball, basic(0xffffff, { fog: false }), 60);
    [bitMesh, glowMesh].forEach(mesh => {
        mesh.frustumCulled = false;
        for (let i = 0; i < mesh.count; i += 1) {
            helper.position.set(0, -30, 0);
            helper.scale.setScalar(0.0001);
            helper.updateMatrix();
            mesh.setMatrixAt(i, helper.matrix);
            mesh.setColorAt(i, tint.set(0xffffff));
        }
        scene.add(mesh);
    });
}
/* { x, y, z, vx, vy, vz, size, grow, life, color, glow, drag, fall } */
export function puff(options) {
    bits.push({ t: 0, vx: 0, vy: 0, vz: 0, size: 0.2, grow: 1.4, life: 0.8, color: '#ffffff', glow: 0, drag: 1.5, fall: 0, ...options });
    if (bits.length > MANY + 50) bits.shift();
}
function moveBits(dt) {
    let a = 0;
    let b = 0;
    for (let i = bits.length - 1; i >= 0; i -= 1) {
        const p = bits[i];
        p.t += dt;
        if (p.t > p.life) { bits.splice(i, 1); continue; }
        const slow = Math.exp(-p.drag * dt);
        p.vx *= slow;
        p.vz *= slow;
        p.vy = p.vy * slow - p.fall * dt;
        p.x += p.vx * dt;
        p.y = Math.max(0.04, p.y + p.vy * dt);
        p.z += p.vz * dt;
        const k = p.t / p.life;
        const mesh = p.glow ? glowMesh : bitMesh;
        const n = p.glow ? b : a;
        if (n >= (p.glow ? 60 : MANY)) continue;
        helper.position.set(p.x, p.y, p.z);
        helper.scale.setScalar(Math.max(0.0001, p.size * lerp(1, p.grow, k) * Math.min(1, (1 - k) * 2.4) * Math.min(1, k * 9 + 0.3)));
        helper.updateMatrix();
        mesh.setMatrixAt(n, helper.matrix);
        tint.set(p.color);
        if (p.glow) tint.multiplyScalar(p.glow * (1 - k * 0.7));
        mesh.setColorAt(n, tint);
        if (p.glow) b += 1; else a += 1;
    }
    bitMesh.count = a;
    glowMesh.count = b;
    [bitMesh, glowMesh].forEach(mesh => { mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true; });
}

const DUST = { sand: '#ffc7a4', grass: '#a89a4c', road: '#a89ab8', water: '#e6f6ff' };
let dustClock = 0;
function kick(dt) {
    dustClock += dt;
    if (CALM || !ride.grounded) return;
    // parado: fumacinha nos dois escapes, mais forte na acelerada
    if (ride.idle) {
        if (dustClock < (ride.rev > 0.5 ? 0.05 : 0.26)) return;
        dustClock = 0;
        exhausts().forEach(tip => puff({
            x: tip.x, y: tip.y, z: tip.z, vx: -front.x * (0.7 + ride.rev * 2.6) + (Math.random() - 0.5) * 0.3, vz: -front.z * (0.7 + ride.rev * 2.6) + (Math.random() - 0.5) * 0.3,
            vy: 0.35 + Math.random() * 0.3, size: 0.045 + ride.rev * 0.05, grow: 3.4, life: 0.8 + Math.random() * 0.4, color: '#d9d2e4', drag: 1.6
        }));
        return;
    }
    const speed = Math.abs(ride.speed);
    const { x, z } = chassis.position;
    const behind = side => ({ x: x - front.x * 1.1 - front.z * side, z: z - front.z * 1.1 + front.x * side });
    if (ride.wet > 0.25 && speed > 1.5 && dustClock > 0.03) {
        dustClock = 0;
        [1, -1].forEach(side => puff({
            ...behind(side), y: 0.15, vx: -front.x * 2 - front.z * side * (1.4 + Math.random()), vz: -front.z * 2 + front.x * side * (1.4 + Math.random()),
            vy: 2.6 + Math.random() * 2, fall: 11, size: 0.1 + Math.random() * 0.09, grow: 0.8, life: 0.6, color: DUST.water, drag: 0.6
        }));
        return;
    }
    const smoky = ride.ground === 'road' ? ride.slide > 0.25 : speed > 5 || ride.slide > 0.2;
    if (!smoky || dustClock < (ride.slide > 0.25 ? 0.022 : 0.05)) return;
    dustClock = 0;
    const side = Math.random() < 0.5 ? 1 : -1;
    puff({
        ...behind(side), y: 0.15, vx: (Math.random() - 0.5) * 1.6, vz: (Math.random() - 0.5) * 1.6, vy: 0.7 + Math.random() * 0.8,
        size: 0.14 + Math.random() * 0.12 + ride.slide * 0.08, grow: 2, life: 0.55 + Math.random() * 0.4, color: DUST[ride.ground]
    });
}

/* ---------- Explosão: bola de fogo que se desfaz, faíscas e fumaça ---------- */
const fires = [];
function fireball() {
    const uniforms = { uAge: { value: 1 } };
    const material = dress(new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }), {
        lit: false,
        head: 'varying vec3 vLocal;\nuniform float uAge;\n',
        vertex: 'vLocal = position;\ntransformed *= 1.0 + 0.16 * (grain(position.xy * 3.0 + uTime * 3.0) + grain(position.zy * 3.0 - uTime * 2.0) - 1.0);',
        color: /* glsl */`
            float burn = grain(vLocal.xy * 3.2 + vec2(0.0, uTime * 1.4)) * 0.5 + grain(vLocal.zy * 3.2 + 7.0) * 0.5;
            if (burn < uAge * 1.25 - 0.18) discard;
            float rimlight = smoothstep(uAge * 1.25 - 0.18, uAge * 1.25 + 0.06, burn);
            diffuseColor.rgb = mix(vec3(1.0, 0.07, 0.0), vec3(1.0, 0.26, 0.015), rimlight) * (1.0 + uLinear * 0.9) * (1.0 - uAge * 0.35);`
    });
    const patch = material.onBeforeCompile;
    material.onBeforeCompile = shader => { patch(shader); Object.assign(shader.uniforms, uniforms); };
    const mesh = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 5), material);
    mesh.visible = false;
    mesh.renderOrder = 4;
    scene.add(mesh);
    return { mesh, uniforms, t: 9 };
}
let nextFire = 0;
export const shake = { power: 0 };
export function explode(x, y, z) {
    const fire = fires[nextFire];
    nextFire = (nextFire + 1) % fires.length;
    fire.t = 0;
    fire.mesh.position.set(x, y + 0.4, z);
    fire.mesh.visible = true;
    shared.uBlast.value.set(x, z, 0, 1.25);
    if (!CALM) shake.power = 1;
    for (let i = 0; i < 26; i += 1) {
        const a = Math.random() * 6.283;
        const out = 3 + Math.random() * 9;
        puff({ x, y: y + 0.4, z, vx: Math.cos(a) * out, vz: Math.sin(a) * out, vy: 4 + Math.random() * 8, fall: 15, size: 0.1 + Math.random() * 0.12, grow: 0.4, life: 0.6 + Math.random() * 0.6, color: i % 2 ? '#ff9a20' : '#ff4a12', glow: 1.7, drag: 0.8 });
    }
    for (let i = 0; i < 16; i += 1) {
        const a = Math.random() * 6.283;
        const out = 1 + Math.random() * 3.4;
        puff({ x: x + Math.cos(a), y: y + 0.5, z: z + Math.sin(a), vx: Math.cos(a) * out, vz: Math.sin(a) * out, vy: 1.6 + Math.random() * 2.6, size: 0.42 + Math.random() * 0.4, grow: 1.9, life: 1.2 + Math.random() * 0.8, color: '#6d5a78', drag: 1.4 });
    }
}
function burnFires(dt) {
    fires.forEach(fire => {
        if (fire.t > 1) { fire.mesh.visible = false; return; }
        fire.t += dt / 0.75;
        const k = clamp(fire.t, 0, 1);
        fire.uniforms.uAge.value = k;
        fire.mesh.scale.setScalar(0.6 + 2.5 * (1 - (1 - k) ** 3));
        fire.mesh.position.y += dt * 1.4;
    });
    const glow = shared.uBlast.value;
    glow.w = Math.max(0, glow.w - dt * 2.4 * Math.max(0.3, glow.w));
    shake.power = Math.max(0, shake.power - dt * 2.2);
}

/* ---------- Linhas de vento ---------- */
const gusts = [];
function buildWind() {
    for (let n = 0; n < (COARSE ? 2 : 4); n += 1) {
        const uniforms = { uGo: { value: 1 }, uSeed: { value: 0 } };
        const steps = 70;
        const position = [];
        const index = [];
        for (let i = 0; i <= steps; i += 1) {
            position.push(i / steps, 0, -1, i / steps, 0, 1);
            if (i < steps) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
        geo.setIndex(index);
        const material = dress(new THREE.MeshBasicMaterial({ color: 0xf6f0ff, transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false }), {
            lit: false,
            reveal: false,
            head: 'uniform float uGo, uSeed;\n',
            vertex: /* glsl */`
                float u = position.x;
                float window_ = smoothstep(uGo - 0.42, uGo - 0.12, u) * (1.0 - smoothstep(uGo - 0.1, uGo, u));
                transformed = vec3(u * 17.0, 1.7 + sin(u * 5.0 + uSeed) * 0.5, sin(u * 6.0 + uSeed * 2.0) * 1.5 * u + position.z * 0.035 * window_);`
        });
        const patch = material.onBeforeCompile;
        material.onBeforeCompile = shader => { patch(shader); Object.assign(shader.uniforms, uniforms); };
        const mesh = new THREE.Mesh(geo, material);
        mesh.frustumCulled = false;
        mesh.visible = false;
        scene.add(mesh);
        gusts.push({ mesh, uniforms, wait: n * 1.7 + 1, t: 9 });
    }
}
function blow(dt) {
    if (CALM) return;
    gusts.forEach(gust => {
        if (gust.t < 1.45) {
            gust.t += dt / 1.9;
            gust.uniforms.uGo.value = gust.t;
            return;
        }
        gust.mesh.visible = false;
        gust.wait -= dt;
        if (gust.wait > 0) return;
        gust.wait = 1.5 + Math.random() * 4;
        gust.t = 0;
        gust.uniforms.uSeed.value = Math.random() * 6.283;
        const c = shared.uFocus.value;
        gust.mesh.position.set(c.x - 14 + Math.random() * 18, 0, c.y - 6 + Math.random() * 20);
        gust.mesh.rotation.y = -0.15 - Math.random() * 0.5;
        gust.mesh.visible = true;
    });
}

export function buildTraces() {
    buildRibbons();
    buildBits();
    for (let i = 0; i < 4; i += 1) fires.push(fireball());
    buildWind();
}
export function moveTraces(dt) {
    pullRibbons(dt);
    kick(dt);
    moveBits(dt);
    burnFires(dt);
    blow(dt);
}
