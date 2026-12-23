/* Natureza e mobiliário: árvores, arbustos, pedras, lampiões, cercas, folhas ao vento */
import { THREE } from './vendor/libs.js';
import { BRIDGES, LANTERNS, POSTS, dice, grassAt, noise, shoreAt, trackGap } from './mapa.js';
import { CALM, COARSE, MAT, bake, block, cone, dress, lambert, scatter, scene, tube } from './base.js';
import { movable, solid } from './fisica.js';
import { lamps } from './ceu.js';

/* Lugares que precisam ficar livres: [x, z, raio] */
export const BUSY = [
    [28, -5, 6.2], [42, -10, 6.2], [58, -5, 6.2], [72, -10, 6.2], [-40, -8, 5.4], [-56, -13, 5.6], [-72, -8, 6.6], [-85, -13, 5], [30, 20, 5.4],
    [0, -45, 8], [10.8, -6.6, 3.4], [-9.6, -5, 3.6], [19.4, -3, 3.6], [35, -38, 8], [35, -52, 6], [-45.6, 21.4, 4.4], [-52.6, 20.6, 4.4], [-62.4, 26, 5.4], [-79, 25, 7.4],
    [81.6, -53, 5], [1, 51, 9], [-95.6, -33, 3.4], [-95.6, -15, 3.4], [79.4, -22, 3.6], [79.4, -48, 3.4], ...BRIDGES.map(([x, z, , long]) => [x, z, long / 2 + 1.2]),
    ...POSTS.map(([x, z]) => [x, z, 2.2]), ...LANTERNS.map(([x, z]) => [x, z, 1.5]), [-3.7, 2.3, 3]
];
const free = (x, z, extra = 0) => BUSY.every(([bx, bz, r]) => Math.hypot(x - bx, z - bz) > r + extra);

/* A câmera olha do sul: nada alto pode ficar logo abaixo de um caminho e tapá-lo */
const keepsView = (x, z, steps) => steps.every(d => grassAt(x - 0.24 * d, z - 0.97 * d) > -0.6);

function sow(seed, count, { deep, apart, steps, extra = 0 }) {
    const roll = dice(seed);
    const spots = [];
    for (let i = 0; i < 9000 && spots.length < count; i += 1) {
        const x = -122 + roll() * 228;
        const z = -92 + roll() * 184;
        if (grassAt(x, z) < deep || !free(x, z, extra) || !keepsView(x, z, steps)) continue;
        if (spots.some(s => Math.hypot(s.x - x, s.z - z) < apart)) continue;
        spots.push({ x, z, dice: roll() });
    }
    return spots;
}

/* Um punhado de folhas recortadas: cada plaquinha da copa mostra várias */
function leafTexture() {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    const roll = dice(12);
    g.fillStyle = '#fff';
    const leaf = (x, y, turn, size) => {
        g.save();
        g.translate(x, y);
        g.rotate(turn);
        g.beginPath();
        g.moveTo(-size, 0);
        g.quadraticCurveTo(-size * 0.2, -size * 0.78, size, 0);
        g.quadraticCurveTo(-size * 0.2, size * 0.78, -size, 0);
        g.fill();
        g.restore();
    };
    leaf(64, 64, 0.4, 34);
    for (let i = 0; i < 7; i += 1) {
        const a = i * 0.9 + roll() * 0.3;
        leaf(64 + Math.cos(a) * 35, 64 + Math.sin(a) * 35, a + (roll() - 0.5) * 1.6, 27 + roll() * 5);
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
}

/* Copa: muitas plaquinhas em volta de uma bola, com a luz calculada como se fosse lisa */
function foliage(count) {
    const roll = dice(31);
    const position = [];
    const normal = [];
    const uv = [];
    const v = () => new THREE.Vector3(roll() - 0.5, roll() - 0.5, roll() - 0.5);
    for (let i = 0; i < count; i += 1) {
        const y = 1 - 2 * (i + 0.5) / count;
        const a = i * 2.39996;
        const q = Math.sqrt(1 - y * y);
        const n = new THREE.Vector3(Math.cos(a) * q, y, Math.sin(a) * q);
        const at = n.clone().multiplyScalar(0.7 + roll() ** 1.3 * 0.4);
        const face = n.clone().add(v().multiplyScalar(1.25)).normalize();
        const s = 0.2 + roll() * 0.08;
        const u = v().cross(face).normalize().multiplyScalar(s);
        const w = face.clone().cross(u).normalize().multiplyScalar(s);
        const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([p, r]) => at.clone().addScaledVector(u, p).addScaledVector(w, r));
        [0, 1, 2, 0, 2, 3].forEach(k => {
            position.push(...corners[k].toArray());
            normal.push(...n.toArray());
            uv.push(k === 0 || k === 3 ? 0 : 1, k < 2 ? 0 : 1);
        });
    }
    // miolo, para não enxergar o outro lado
    const core = new THREE.IcosahedronGeometry(0.64, 1);
    const p = core.attributes.position.array;
    for (let i = 0; i < p.length; i += 3) {
        position.push(p[i], p[i + 1], p[i + 2]);
        normal.push(p[i] / 0.64, p[i + 1] / 0.64, p[i + 2] / 0.64);
        uv.push(0.5, 0.5);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    return geo;
}

const LEAVES = ['#7d52ff', '#b04cf0', '#e35cc8', '#ff6a9c', '#ff7650', '#ffab45'].map(c => new THREE.Color(c));
const MOSS = ['#8d8a4a', '#a98f4c', '#7f8f62'].map(c => new THREE.Color(c));

function plants() {
    const blobs = [];
    const trunks = [];
    const roll = dice(9);
    const shade = (color, amount) => color.clone().multiplyScalar(1 - amount + roll() * amount * 2);

    const tree = (x, z, size, color) => {
        const high = (2.3 + roll() * 0.9) * size;
        const turn = roll() * 6.28;
        trunks.push({ x, z, turn, size: [size, high / 2.6, size] });
        const count = 5 + Math.floor(roll() * 3);
        for (let i = 0; i < count; i += 1) {
            const a = turn + i / count * 6.28;
            const out = i ? (0.7 + roll() * 0.6) * size : 0;
            const r = (i ? 0.72 + roll() * 0.5 : 1.25) * size;
            blobs.push({ x: x + Math.cos(a) * out, z: z + Math.sin(a) * out, y: high + (i ? (roll() - 0.32) * 1.5 : 0.8) * size, size: [r, r * 0.88, r], turn: roll() * 6, color: shade(color, 0.09) });
        }
        solid(x, z, 0.7, 4, 0.7);
    };
    const bush = (x, z, size, color) => {
        const count = 1 + Math.floor(roll() * 3);
        for (let i = 0; i < count; i += 1) {
            const r = (0.55 + roll() * 0.4) * size;
            blobs.push({ x: x + (roll() - 0.5) * 1.5, z: z + (roll() - 0.5) * 1.2, y: r * 0.6, size: [r, r * 0.85, r], turn: roll() * 6, color: shade(color, 0.1) });
        }
    };

    // a árvore da entrada fica na beira do círculo de luz
    tree(-3.7, 2.3, 0.86, LEAVES[0]);
    sow(17, COARSE ? 74 : 112, { deep: 1.5, apart: 4.4, steps: [1.5, 3, 5, 7] }).forEach(({ x, z, dice: d }) => {
        const pick = Math.floor(noise(x * 0.035 + 20, z * 0.035) * 7.5 + d * 1.6) % LEAVES.length;
        tree(x, z, 0.9 + d * 0.45, LEAVES[pick]);
    });
    sow(23, COARSE ? 80 : 150, { deep: 0.5, apart: 3, steps: [1.2, 2.2], extra: -1.2 }).forEach(({ x, z, dice: d }) => {
        bush(x, z, 0.9 + d * 0.5, d > 0.72 ? LEAVES[Math.floor(d * 60) % LEAVES.length] : MOSS[Math.floor(d * 40) % MOSS.length]);
    });

    const leaf = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, map: leafTexture(), alphaTest: 0.4, alphaToCoverage: true });
    leaf.userData.leafy = true;
    dress(leaf, {
        vertex: 'transformed += normal * 0.05 * sin(uTime * 1.8 + position.x * 3.0 + instanceMatrix[3].x + instanceMatrix[3].z);',
        // entre a câmera e o carro a folhagem se abre, para ninguém dirigir às cegas
        color: /* glsl */`
            vec3 line_ = vec3(uCar.x, 0.7, uCar.y) - cameraPosition;
            float far_ = length(line_);
            float along = dot(vW - cameraPosition, line_ / far_);
            float aside = length(vW - cameraPosition - line_ / far_ * along);
            float open = (1.0 - smoothstep(1.5, 3.1, aside)) * step(along, far_ - 0.9);
            if (fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715)))) < open * 0.86) discard;`
    });
    scatter([{ geometry: foliage(COARSE ? 84 : 150), material: leaf }], blobs, { receive: false, crowd: true });

    const g = new THREE.Group();
    const bark = lambert(0x5a3350);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.24, 2.9, 7), bark);
    stem.position.y = 1.4;
    g.add(stem);
    tube(g, bark, 0.08, 1.1, 0.32, 2.15, 0, [0, 0, -0.75], 6);
    tube(g, bark, 0.07, 0.9, -0.24, 2.3, 0.12, [0.3, 0, 0.7], 6);
    scatter(bake(g), trunks);
}

function stones() {
    const roll = dice(41);
    const spots = [];
    const tint = ['#a58be0', '#8f74d0', '#c09ae8'].map(c => new THREE.Color(c));
    for (let i = 0; i < 14000 && spots.length < 190; i += 1) {
        const x = -122 + roll() * 228;
        const z = -92 + roll() * 184;
        const g = grassAt(x, z);
        const s = shoreAt(x, z);
        if (!((g > -1.1 && g < 0.3 && s > 1.4) || (s > 0.2 && s < 1.2)) || trackGap(x, z) < 8.6 || !free(x, z, -0.6)) continue;
        const size = 0.12 + roll() ** 3 * 0.55;
        spots.push({ x, z, y: size * 0.25, turn: roll() * 6, tilt: roll(), size: [size * 1.35, size * 0.8, size], color: tint[i % 3] });
    }
    scatter([{ geometry: new THREE.IcosahedronGeometry(1, 0), material: dress(new THREE.MeshLambertMaterial({ flatShading: true })) }], spots);
}

/* ---------- Luzes ---------- */
function halo() {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    const fill = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    fill.addColorStop(0, 'rgba(255, 190, 90, 0.85)');
    fill.addColorStop(0.18, 'rgba(255, 140, 50, 0.38)');
    fill.addColorStop(0.5, 'rgba(255, 100, 40, 0.1)');
    fill.addColorStop(1, 'rgba(255, 90, 40, 0)');
    g.fillStyle = fill;
    g.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
}

function lights() {
    const glass = new THREE.MeshBasicMaterial({ vertexColors: true });
    dress(glass, { lit: false });
    lamps.push({ material: glass, on: 3, off: 0.55 });
    const flame = new THREE.MeshBasicMaterial({ color: 0xffa436 });
    const iron = lambert(0x4b34a0);
    const dark = lambert(0x37257c);

    const post = new THREE.Group();
    block(post, dark, 0.74, 0.34, 0.74, 0, 0.17, 0);
    block(post, iron, 0.54, 0.5, 0.54, 0, 0.55, 0);
    block(post, dark, 0.62, 0.12, 0.62, 0, 0.84, 0);
    tube(post, iron, 0.1, 1.7, 0, 1.7, 0, null, 8);
    block(post, dark, 0.5, 0.1, 0.5, 0, 2.55, 0);
    block(post, flame, 0.44, 0.62, 0.44, 0, 2.92, 0);
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => block(post, iron, 0.08, 0.68, 0.08, a * 0.24, 2.92, b * 0.24));
    cone(post, dark, 0.52, 0.4, 0, 3.46, 0, [0, Math.PI / 4, 0]);
    block(post, iron, 0.09, 0.16, 0.09, 0, 3.7, 0);
    scatter(bake(post, glass), POSTS.map(([x, z], i) => ({ x, z, turn: (i % 5) * 0.21 })));
    POSTS.forEach(([x, z]) => solid(x, z, 0.6, 3, 0.6));

    const small = new THREE.Group();
    block(small, dark, 0.62, 0.12, 0.62, 0, 0.06, 0);
    block(small, flame, 0.42, 0.56, 0.42, 0, 0.4, 0);
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => block(small, iron, 0.09, 0.62, 0.09, a * 0.23, 0.42, b * 0.23));
    block(small, dark, 0.62, 0.1, 0.62, 0, 0.74, 0);
    block(small, iron, 0.34, 0.12, 0.34, 0, 0.84, 0);
    scatter(bake(small, glass), LANTERNS.map(([x, z], i) => ({ x, z, turn: 0.4 + i * 0.7, size: 1.1 })));
    LANTERNS.forEach(([x, z]) => solid(x, z, 0.6, 0.9, 0.6));

    // o brilho no ar em volta de cada lâmpada
    const glow = (list, y, size) => {
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(list.flatMap(([x, z]) => [x, y, z]), 3));
        const material = dress(new THREE.PointsMaterial({
            map: halo(), size, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false
        }), { lit: false });
        lamps.push({ material, on: 0.9 });
        const points = new THREE.Points(geo, material);
        points.frustumCulled = false;
        points.renderOrder = 5;
        scene.add(points);
    };
    glow(POSTS, 2.95, 6.2);
    glow(LANTERNS, 0.45, 3.6);
}

/* ---------- Cercas e bancos ---------- */
function furniture() {
    const paint = lambert(0x6a55c8);
    const plank = lambert(0x9b86dc);
    const g = new THREE.Group();
    [-1.35, 1.35].forEach(x => block(g, paint, 0.2, 1.5, 0.2, x, 0, 0));
    [-0.32, 0.08, 0.48].forEach(y => block(g, plank, 2.9, 0.24, 0.1, 0, y, 0.08));
    const parts = bake(g);
    // esta cai se levar uma batida
    const gate = new THREE.Group();
    parts.forEach(({ geometry, material }) => gate.add(new THREE.Mesh(geometry, material)));
    movable(gate, [2.9, 1.5, 0.3], [0.9, 0.75, 1.1], 3, null, -0.1);

    const FENCES = [[15.6, -10.4, -0.5], [89.6, 6.6, 1.3], [-90.8, -3.4, 1.5], [7.2, 37.4, 1.5], [-12.6, 56.6, 1.5], [39.4, 27.8, 1.4], [13, -40, 1.5], [-12.6, -37.6, 1.55], [16, 57, 1.5], [22.8, 32.2, 0.3]];
    scatter(parts, FENCES.map(([x, z, turn]) => ({ x, z, turn, y: 0.75 })));
    FENCES.forEach(([x, z, turn]) => solid(x, z, 2.9, 1.3, 0.3, turn));

    const bench = new THREE.Group();
    const slat = lambert(0xc07a94);
    [-0.85, 0.85].forEach(x => { block(bench, paint, 0.14, 0.5, 0.6, x, 0.25, 0); block(bench, paint, 0.14, 0.6, 0.12, x, 0.8, -0.28, [-0.15, 0, 0]); });
    [-0.2, 0.02, 0.24].forEach(z => block(bench, slat, 2.1, 0.08, 0.19, 0, 0.53, z));
    [0.75, 0.98].forEach((y, i) => block(bench, slat, 2.1, 0.18, 0.07, 0, y, -0.28 - i * 0.04, [-0.15, 0, 0]));
    const BENCHES = [[-13.2, -8, 0.7], [50, -7.6, 0], [-48, -9.4, 0.1], [35.6, 31.4, -1.2], [-13.4, 60, 1.4], [13.6, -34, -1.4], [-65, 18.6, 0], [84.6, -50, -1.2], [24.6, -4.6, 0]];
    scatter(bake(bench), BENCHES.map(([x, z, turn]) => ({ x, z, turn, size: 1.15 })));
    BENCHES.forEach(([x, z, turn]) => solid(x, z, 2.3, 1, 0.8, turn));

    // banquinhos do café e das tendas
    const stool = new THREE.Group();
    tube(stool, paint, 0.38, 0.12, 0, 0.34, 0, null, 16);
    tube(stool, MAT.ink, 0.06, 0.7, 0, 0, 0, null, 8);
    tube(stool, MAT.ink, 0.28, 0.06, 0, -0.37, 0, null, 14);
    const stoolParts = bake(stool);
    [[17, -0.7], [22.2, -0.9], [-44, 23.8], [-47.4, 24.2], [-51, 23.6], [-54.6, 23.4]].forEach(([x, z]) => {
        const s = new THREE.Group();
        stoolParts.forEach(({ geometry, material }) => s.add(new THREE.Mesh(geometry, material)));
        movable(s, [0.62, 0.82, 0.62], [x, 0.42, z], 1.8);
    });
}

/* Folhas soltas que o vento leva; giram num espaço que acompanha a câmera */
function drifting() {
    if (CALM) return;
    const count = COARSE ? 26 : 44;
    const roll = dice(63);
    const position = [];
    const normal = [];
    const seedling = [];
    const color = [];
    for (let i = 0; i < count; i += 1) {
        const home = [roll() * 48, roll() * 7, roll() * 48];
        const kind = roll();
        const tint = LEAVES[Math.floor(roll() * LEAVES.length)];
        [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => {
            position.push(...home);
            normal.push(0, 1, 0);
            seedling.push(a, b, kind);
            color.push(tint.r, tint.g, tint.b);
        });
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
    geo.setAttribute('seedling', new THREE.Float32BufferAttribute(seedling, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
    const material = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    material.userData.leafy = true;
    dress(material, {
        head: '#ifndef IN_FRAGMENT\nattribute vec3 seedling;\n#endif\n',
        vertex: /* glsl */`
            float t = uTime * (0.7 + seedling.z * 0.6);
            vec3 at = position + vec3(t * 1.7, 0.0, t * 0.5);
            at.xz = mod(at.xz - uFocus + 24.0, 48.0) - 24.0 + uFocus;
            at.y = mod(position.y - t * 0.55, 7.0) + 0.06;
            at.x += sin(t * 2.0 + seedling.z * 20.0) * 0.6;
            float a = t * 3.0 + seedling.z * 40.0;
            float s = 0.06 + seedling.z * 0.045;
            transformed = at + s * (seedling.x * vec3(cos(a), sin(a * 0.7) * 0.8, sin(a)) + seedling.y * vec3(-sin(a), 0.5, cos(a)));
        `
    });
    const mesh = new THREE.Mesh(geo, material);
    mesh.frustumCulled = false;
    scene.add(mesh);
}

export function buildScenery() {
    plants();
    stones();
    lights();
    furniture();
    drifting();
}
