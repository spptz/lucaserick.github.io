/* As áreas do portfólio: nome, projetos, experiência, competências, educação e contato.
   Os textos vêm das fichas em index.html, já no idioma escolhido. */
import { THREE, CANNON } from './vendor/libs.js';
import { CAP, GLYPHS } from './letras.js';
import { MAT, basic, block, brandShape, dress, extrude, lerp, scene, settle, texture, tube } from './base.js';
import { movable, restore, shape, solid, world } from './fisica.js';
import { portrait } from './construcoes.js';
import { say } from './estado.js';
import { spot } from './pontos.js';

const $ = id => document.getElementById(id);

/* ---------- Pinturas no chão ---------- */
function decal(map, sx, sz, x, z, order = 2) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(sx, sz), basic(0xffffff, { map, transparent: true, depthWrite: false }));
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, 0.03, z);
    mesh.renderOrder = order;
    scene.add(mesh);
    return mesh;
}

/* Texto pintado no chão. read() devolve o texto no idioma atual. */
export const labels = [];
function floorText(read, height, x, z, { max = 11, turn = 0 } = {}) {
    const mesh = decal(null, 1, 1, x, z);
    mesh.rotation.z = turn;
    const redraw = () => {
        const text = read().trim();
        const c = document.createElement('canvas');
        const g = c.getContext('2d');
        const font = '800 110px Archivo, Arial, sans-serif';
        g.font = font;
        c.width = Math.ceil(g.measureText(text).width) + 16;
        c.height = 150;
        g.font = font;
        g.fillStyle = '#fff';
        g.textBaseline = 'middle';
        g.fillText(text, 8, 78);
        if (mesh.material.map) mesh.material.map.dispose();
        mesh.material.map = texture(c);
        mesh.material.needsUpdate = true;
        const w = Math.min(max, height * c.width / 110);
        mesh.scale.set(w, w * c.height / c.width, 1);
    };
    labels.push(redraw);
    redraw();
}
const said = selector => () => document.querySelector(selector).textContent;
const menu = zone => said(`#zones [data-zone="${zone}"]`);

/* Área onde o carro para. focus = ponto que a câmera também enquadra. */
export const pads = [];
const diamond = new THREE.OctahedronGeometry(0.34, 0);
let padMap = null;
function pad(id, x, z, focus, action) {
    if (!padMap) {
        const c = document.createElement('canvas');
        c.width = c.height = 256;
        const g = c.getContext('2d');
        g.strokeStyle = '#fff';
        g.lineWidth = 12;
        g.setLineDash([46, 22]);
        g.strokeRect(12, 12, 232, 232);
        g.fillStyle = 'rgba(255,255,255,0.12)';
        g.fillRect(12, 12, 232, 232);
        padMap = texture(c);
    }
    const marker = new THREE.Mesh(diamond, basic(0xffffff));
    marker.position.set(x, 1.7, z);
    scene.add(marker);
    pads.push({ id, x, z, focus, action, mesh: decal(padMap, 5, 5, x, z), marker, card: $('card-' + id) });
}

/* Destaca a área ocupada e faz os losangos flutuarem */
export function stirPads(active, time, dt) {
    pads.forEach((p, i) => {
        const on = p === active;
        const k = 1 - Math.exp(-dt * 10);
        p.mesh.material.color.set(on ? 0x4ce6f2 : 0xffffff);
        p.mesh.scale.setScalar(lerp(p.mesh.scale.x, on ? 1.12 : 1, k));
        p.marker.position.y = 1.7 + Math.sin(time * 2 + i) * 0.14;
        p.marker.rotation.y = time * 1.4 + i;
        p.marker.scale.setScalar(lerp(p.marker.scale.x, on ? 0.001 : 1, k));
    });
}

/* ---------- Início: o nome em blocos, com o "L" da marca ---------- */
export const nameBlocks = [];
function letterGeometry(char, scale, depth) {
    const { d, box } = GLYPHS[char];
    const contours = [];
    let path;
    const cx = (box[0] + box[2]) / 2;
    const cy = (box[1] + box[3]) / 2;
    const X = v => (v - cx) * scale;
    const Y = v => (v - cy) * scale;
    let x = 0;
    let y = 0;
    for (const [, cmd, args] of d.matchAll(/([MLHVQCZ])([^MLHVQCZ]*)/g)) {
        const n = (args.match(/-?\d+/g) || []).map(Number);
        if (cmd === 'M') {
            // os pares depois do primeiro são linhas implícitas
            path = new THREE.Shape();
            contours.push(path);
            path.moveTo(X(n[0]), Y(n[1]));
            for (let i = 2; i < n.length; i += 2) path.lineTo(X(n[i]), Y(n[i + 1]));
            [x, y] = n.slice(-2);
        }
        else if (cmd === 'H') { x = n[0]; path.lineTo(X(x), Y(y)); }
        else if (cmd === 'V') { y = n[0]; path.lineTo(X(x), Y(y)); }
        else if (cmd === 'L') { for (let i = 0; i < n.length; i += 2) { x = n[i]; y = n[i + 1]; path.lineTo(X(x), Y(y)); } }
        else if (cmd === 'Q') { for (let i = 0; i < n.length; i += 4) { x = n[i + 2]; y = n[i + 3]; path.quadraticCurveTo(X(n[i]), Y(n[i + 1]), X(x), Y(y)); } }
    }
    // na fonte, contorno externo e furo giram em sentidos opostos
    const area = q => q.getPoints(6).reduce((sum, a, i, all) => {
        const b = all[(i + 1) % all.length];
        return sum + a.x * b.y - b.x * a.y;
    }, 0);
    const areas = contours.map(area);
    const sign = Math.sign(areas.reduce((a, b) => (Math.abs(b) > Math.abs(a) ? b : a)));
    const outer = contours.filter((q, i) => areas[i] * sign > 0);
    outer[0].holes = contours.filter((q, i) => areas[i] * sign < 0);
    const geo = new THREE.ExtrudeGeometry(outer, {
        depth, curveSegments: 6, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 1
    });
    geo.translate(0, 0, -depth / 2);
    return geo;
}

function brandBlock(high) {
    const g = new THREE.Group();
    const wide = high * 70 / 88;
    const back = extrude(g, MAT.brandBack, brandShape(high), 0.5, { curveSegments: 8 });
    back.position.set(-wide / 2 + high * 15 / 88, -high / 2, 0);
    const front = extrude(g, MAT.brand, brandShape(high), 0.84, { curveSegments: 8 });
    front.position.set(-wide / 2, -high / 2, 0);
    return { mesh: g, wide };
}

function writeName(word, z) {
    const high = 2.1;
    const scale = high / CAP;
    const depth = 0.8;
    const gap = 0.14;
    const pieces = [...word].map(ch => {
        if (ch === 'L') return { ...brandBlock(high), high };
        const [x0, y0, x1, y1] = GLYPHS[ch].box;
        const mesh = new THREE.Mesh(letterGeometry(ch, scale, depth), MAT.white);
        mesh.receiveShadow = true;
        return { mesh, wide: (x1 - x0) * scale, high: (y1 - y0) * scale };
    });
    let x = -(pieces.reduce((sum, p) => sum + p.wide, 0) + gap * (word.length - 1)) / 2;
    pieces.forEach(({ mesh, wide, high: h }) => {
        nameBlocks.push(movable(mesh, [wide, h, depth], [x + wide / 2, h / 2 + 0.03, z], 9, null, 0, 'stone'));
        x += wide + gap;
    });
}

function arrowKeys(x, z) {
    [[0, -1.35, 0], [-1.35, 0, Math.PI / 2], [0, 0, Math.PI], [1.35, 0, -Math.PI / 2]].forEach(([dx, dz, turn]) => {
        const c = document.createElement('canvas');
        c.width = c.height = 128;
        const g = c.getContext('2d');
        g.fillStyle = '#f6f1ff';
        g.fillRect(0, 0, 128, 128);
        g.translate(64, 64);
        g.rotate(-turn);
        g.fillStyle = '#5a1fc0';
        g.beginPath();
        g.moveTo(0, -30);
        g.lineTo(30, 22);
        g.lineTo(-30, 22);
        g.fill();
        const top = dress(new THREE.MeshLambertMaterial({ map: texture(c), emissive: 0x55407a }));
        const side = MAT.white;
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.6, 1.2), [side, side, top, side, side, side]);
        mesh.receiveShadow = true;
        movable(mesh, [1.2, 0.6, 1.2], [x + dx, 0.3, z + dz], 4, null, 0, 'plastic');
    });
}

/* ---------- Projetos: painéis com a imagem de cada um ---------- */
const PROJECTS = [
    ['vintem', '../img/projeto-vintem.webp'],
    ['reservasja', '../img/projeto-reservasja.webp'],
    ['financeiro', '../img/projeto-financeiro.webp'],
    ['pitstop', '../img/projeto-pitstop.webp']
];
export const PICTURES = PROJECTS.map(([, src]) => src);

function billboard(id, map, x, z) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    block(g, MAT.ink, 0.4, 2.4, 0.4, -2.8, 1.2, -0.3);
    block(g, MAT.ink, 0.4, 2.4, 0.4, 2.8, 1.2, -0.3);
    block(g, MAT.white, 8.5, 4.95, 0.35, 0, 3.7, 0, [-0.12, 0, 0]);
    settle(g);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(8, 4.5), basic(map ? 0xf2eefc : 0x1a1426, map ? { map } : {}));
    face.position.set(0, 3.72, 0.2);
    face.rotation.x = -0.12;
    g.add(face);
    scene.add(g);
    solid(x, z - 0.2, 8.5, 6, 0.9);
    pad(id, x, z + 6, [x, z + 1.5]);
    floorText(said(`#card-${id} h2`), 0.8, x, z + 2.5, { max: 8.4 });
}

/* ---------- Experiência: um marco para cada empresa ---------- */
const MARKS = {
    // bobinas de aço
    usiminas(g) {
        const coil = (x, y, z) => {
            const ring = new THREE.Shape();
            ring.absarc(0, 0, 1.15, 0, Math.PI * 2);
            const hole = new THREE.Path();
            hole.absarc(0, 0, 0.45, 0, Math.PI * 2, true);
            ring.holes.push(hole);
            extrude(g, MAT.white, ring, 1.9, { curveSegments: 20 }).position.set(x, y, z);
            tube(g, MAT.cyan, 1.17, 0.22, x, y, z, [Math.PI / 2, 0, 0], 28);
        };
        coil(-1.25, 1.2, 0);
        coil(1.25, 1.2, 0);
        coil(0, 3.3, 0);
        solid(g.position.x, g.position.z, 5, 4, 2.2);
    },
    // prédio com guindaste
    strata(g) {
        block(g, MAT.white, 3.2, 4.4, 2.4, -0.9, 2.2, 0);
        block(g, MAT.lilac, 3.5, 0.25, 2.7, -0.9, 4.5, 0);
        for (let row = 0; row < 3; row += 1) {
            for (let col = 0; col < 3; col += 1) {
                block(g, (row + col) % 3 ? MAT.ink : MAT.glow, 0.6, 0.7, 0.08, -1.85 + col * 0.95, 1.2 + row * 1.2, 1.22);
            }
        }
        block(g, MAT.cyan, 0.35, 6.6, 0.35, 1.9, 3.3, 0);
        block(g, MAT.cyan, 4.6, 0.3, 0.3, 0.9, 6.5, 0);
        block(g, MAT.ink, 0.7, 0.6, 0.5, 2.9, 6.3, 0);
        block(g, MAT.ink, 0.05, 1.1, 0.05, -0.9, 5.85, 0);
        solid(g.position.x, g.position.z, 5, 5, 2.6);
    },
    // escavadeira
    sotreq(g) {
        [-0.95, 0.95].forEach(z => {
            block(g, MAT.ink, 3.4, 0.8, 0.7, 0, 0.42, z);
            [-1.2, -0.4, 0.4, 1.2].forEach(x => tube(g, MAT.grey, 0.26, 0.74, x, 0.42, z, [Math.PI / 2, 0, 0], 12));
        });
        block(g, MAT.cyan, 3, 1, 2.1, -0.2, 1.5, 0);
        block(g, MAT.white, 1.2, 1.4, 1, 0.55, 2.6, 0.5);
        block(g, MAT.glow, 0.95, 0.8, 1.06, 0.72, 2.75, 0.5);
        block(g, MAT.ink, 0.8, 0.7, 1.9, -1.55, 1.7, 0);
        block(g, MAT.cyan, 3, 0.42, 0.42, 2.2, 3.2, -0.4, [0, 0, 0.75]);
        block(g, MAT.cyan, 2.7, 0.36, 0.36, 3.95, 3.1, -0.4, [0, 0, -1.05]);
        extrude(g, MAT.white, [[4.1, 2], [5, 1.9], [5.2, 0.9], [4.5, 0.55], [4, 1.1]], 1.2);
        solid(g.position.x, g.position.z, 3.6, 3, 2.7);
        solid(g.position.x + 4.4, g.position.z, 1.2, 2, 1.3);
    },
    // servidores
    arcelor(g) {
        [-1.7, 0, 1.7].forEach((x, i) => {
            block(g, MAT.ink, 1.5, 3.6, 1.5, x, 1.8, 0);
            for (let row = 0; row < 6; row += 1) {
                block(g, MAT.grey, 1.2, 0.34, 0.06, x, 0.7 + row * 0.5, 0.77);
                block(g, (row + i) % 3 ? MAT.glow : MAT.neon, 0.16, 0.12, 0.05, x + 0.42, 0.7 + row * 0.5, 0.82);
            }
        });
        block(g, MAT.white, 5.2, 0.2, 1.8, 0, 3.7, 0);
        solid(g.position.x, g.position.z, 5.2, 4, 1.8);
    }
};

function milestone(id, x, z) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    MARKS[id](g);
    scene.add(settle(g));
    pad(id, x, z + 6, [x, z + 1.5]);
    floorText(said(`#card-${id} h2`), 0.8, x, z + 2.7, { max: 8.4 });
}

/* ---------- Competências: pilha de caixas e rampa ---------- */
export const skills = [];
function skillWall(x, z) {
    const names = [['HTML / CSS', 'Java', 'React', 'Spring Boot'], ['C# / .NET', 'Power BI', 'Power Apps'], ['Excel', 'Active Directory']];
    const size = 2;
    const group = [];
    names.forEach((row, r) => row.forEach((name, i) => {
        const cyan = (r + i) % 3 === 1;
        const c = document.createElement('canvas');
        c.width = c.height = 256;
        const g = c.getContext('2d');
        g.fillStyle = cyan ? '#4ce6f2' : '#f6f1ff';
        g.fillRect(0, 0, 256, 256);
        g.fillStyle = '#1a1426';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        const lines = name.length > 9 ? name.split(/ (?!\/)(?=[A-Z.])/) : [name];
        let px = 72;
        g.font = `800 ${px}px Archivo, Arial, sans-serif`;
        px = Math.min(px, px * 216 / Math.max(...lines.map(l => g.measureText(l).width)));
        g.font = `800 ${px}px Archivo, Arial, sans-serif`;
        lines.forEach((l, k) => g.fillText(l, 128, 132 + (k - (lines.length - 1) / 2) * px * 1.05));
        const map = texture(c);
        const material = dress(new THREE.MeshLambertMaterial({ map, emissive: 0x3a3060, emissiveMap: map }));
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(size, size, size), material);
        mesh.receiveShadow = true;
        const left = x + (i - (row.length - 1) / 2) * (size + 0.12);
        skills.push(movable(mesh, [size, size, size], [left, size / 2 + r * (size + 0.005), z], 5, group));
    }));
}

function ramp(x, z) {
    const WIDE = 7.4;
    const len = 7;
    const high = 1.7;
    const angle = Math.atan2(high, len);
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = Math.PI / 2;
    extrude(g, MAT.white, [[-len / 2, 0], [len / 2, 0], [len / 2, high]], WIDE);
    [-2.3, 0, 2.3].forEach(d => block(g, MAT.neon, 1.6, 0.04, 0.35, 0.6, high * 0.585 + 0.03, d, [0, 0, angle]));
    scene.add(settle(g));
    // colisão: uma placa inclinada cuja face de cima coincide com a rampa
    const thick = 0.6;
    const body = new CANNON.Body({ type: CANNON.Body.STATIC, shape: shape(WIDE, thick, Math.hypot(high, len)) });
    body.quaternion.setFromEuler(angle, 0, 0);
    body.position.set(x, high / 2 - Math.cos(angle) * thick / 2, z - Math.sin(angle) * thick / 2);
    body.updateAABB();
    world.addBody(body);
}

/* ---------- Educação e contato ---------- */
function graduation(x, z) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    block(g, MAT.cyan, 4.4, 0.7, 3, 0, 0.35, 0);
    block(g, MAT.white, 4, 0.7, 2.8, 0.15, 1.05, 0, [0, 0.12, 0]);
    block(g, MAT.lilac, 4.2, 0.7, 2.7, -0.1, 1.75, 0, [0, -0.1, 0]);
    const cap = new THREE.Group();
    cap.position.y = 2.6;
    cap.rotation.set(0.12, 0.5, 0.05);
    g.add(cap);
    tube(cap, MAT.ink, 1.05, 0.9, 0, 0, 0);
    block(cap, MAT.ink, 3.3, 0.16, 3.3, 0, 0.52, 0);
    tube(cap, MAT.neon, 0.13, 0.14, 0, 0.66, 0);
    block(cap, MAT.neon, 0.07, 0.05, 1.65, 0, 0.63, 0.82);
    block(cap, MAT.neon, 0.07, 1.1, 0.07, 0, 0.1, 1.68);
    block(cap, MAT.neon, 0.24, 0.4, 0.24, 0, -0.55, 1.68);
    scene.add(settle(g));
    solid(x, z, 4.6, 3, 3.2);
    pad('educacao', x, z + 6.4, [x, z + 1.5]);
}

function contactTile(id, icon, x, z) {
    const symbol = $(icon);
    const [, , vw, vh] = symbol.getAttribute('viewBox').split(' ').map(Number);
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = '#f6f1ff';
    g.fillRect(0, 0, 256, 256);
    const k = 130 / Math.max(vw, vh);
    g.translate(128 - vw * k / 2, 128 - vh * k / 2);
    g.scale(k, k);
    g.fillStyle = '#5a1fc0';
    g.fill(new Path2D(symbol.querySelector('path').getAttribute('d')));
    const map = texture(c);
    const face = dress(new THREE.MeshLambertMaterial({ map, emissive: 0x8a7ab0, emissiveMap: map }));
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(3, 3, 0.8), [MAT.cyan, MAT.cyan, MAT.cyan, MAT.cyan, face, MAT.cyan]);
    mesh.position.set(x, 1.5, z);
    mesh.castShadow = mesh.receiveShadow = true;
    scene.add(mesh);
    solid(x, z, 3, 3, 0.8);
    pad(id, x, z + 5.4, [x, z + 1.5]);
    floorText(said(`#card-${id} h2`), 0.7, x, z + 1.8, { max: 5 });
}

/* actions: o que acontece nos pontos de interação da entrada */
export function buildAreas(pictures, face, actions) {
    writeName('LUCAS', -8.2);
    writeName('ERICK', -4);
    arrowKeys(8.4, 6.8);
    spot({ x: 8.4, y: 1.9, z: 6.4, reach: 3.6, text: () => say('spot.controls'), act: actions.controls });
    spot({ x: 10.6, y: 3.9, z: -4.6, reach: 3.4, text: () => say('spot.map'), act: actions.map });
    portrait(-9.6, -5.4, 0.3, face);
    pad('sobre', -8.6, 0.6, [-9.2, -3.4]);

    PROJECTS.forEach(([id], i) => billboard(id, pictures[i], [28, 42, 58, 72][i], i % 2 ? -9.4 : -4.4));
    [['usiminas', -40, -7.4], ['strata', -56, -12.4], ['sotreq', -72, -7.4], ['arcelor', -85, -12.4]].forEach(([id, x, z]) => milestone(id, x, z));
    floorText(menu('projetos'), 1.4, 17.4, 7.2, { max: 7 });
    floorText(menu('experiencia'), 1.4, -31, 8.4, { max: 8 });

    floorText(menu('competencias'), 1.4, 0, -11.9, { max: 9 });
    ramp(0, -31.5);
    skillWall(0, -45);
    floorText(said('#t-knock'), 0.7, -6.6, -40.4, { max: 6 });
    pad('restack', 8, -38, null, () => restore(skills));
    floorText(said('#t-restack'), 0.6, 8, -34.6, { max: 6 });

    graduation(30, 20.4);
    floorText(menu('educacao'), 1.1, 20.6, 31.2, { max: 6 });
    ['email:i-envelope', 'linkedin:i-linkedin-in', 'whatsapp:i-whatsapp', 'github:i-github'].forEach((entry, i) => {
        const [id, icon] = entry.split(':');
        contactTile(id, icon, -9.5 + i * 7, 50.6);
    });
    floorText(menu('contacto'), 1.4, 1, 67.6);
    floorText(menu('boliche'), 1.2, 35, -18.2, { max: 6 });
    spot({ x: actions.grid[0] + 1.2, y: 3, z: 36, reach: 3.6, text: () => say('spot.race'), act: actions.race, when: actions.canRace });
}
