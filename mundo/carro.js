/* O carro: um Fórmula 1 de desenho animado, curto, largo, de rodas grandes e com
   um piloto cabeçudo. Modelo e física (frente = +x); as pinturas estão em pintura.js.
   O modelo é feito em medidas próprias, com o chão em y = -0,48, e reduzido por K. */
import { THREE, CANNON } from './vendor/libs.js';
import { CALM, MAT, block, clamp, dress, extrude, lambert, lerp, rock, scene, settle, shared, shine, tube } from './base.js';
import { JUMP, grassAt, onBridge, shoreAt, trackGap } from './mapa.js';
import { shape, world } from './fisica.js';
import { stamp } from './terreno.js';
import { on, tell } from './estado.js';
import { split } from './direcional.js';
import { endPaint, flapPaint, helmetPaint, podPaint, sleevePaint, suitPaint, tubPaint, visorPaint, wingPaint } from './pintura.js';

const K = 0.88;
export const car = new THREE.Group();
const body = new THREE.Group();        // carroceria e piloto: inclinam nas curvas
const head = new THREE.Group();        // gira em volta do pescoço
const helm = new THREE.Group();        // volante
const arms = {};                       // 1 = direito, -1 = esquerdo; giram no ombro
let rain = null;                       // luz de chuva
const AXLES = [                        // [x, lado, raio, meia bitola, altura do encaixe]
    [1.12, 1, 0.45, 1.2, 0.112], [1.12, -1, 0.45, 1.2, 0.112], [-1, 1, 0.52, 1.16, 0.182], [-1, -1, 0.52, 1.16, 0.182]
].map(([x, side, ...rest]) => [x * K, side, ...rest.map(v => v * K)]);
const wheels = [];
const SIDES = [1, -1];

const painted = map => dress(new THREE.MeshLambertMaterial({ map }));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/* Pele lisa que passa por vários anéis de pontos [x, y, z]. A textura dá a volta em
   cada anel pelo comprimento real, para letras e números não deformarem.
   along(ponto) = posição da textura no sentido do casco; out = 1 se o anel gira para fora */
function skin(parent, mat, rings, along, out, turned = false) {
    const position = [];
    const uv = [];
    const index = [];
    const seg = rings[0].length - 1;
    const lay = points => {
        const first = position.length / 3;
        let run = 0;
        const runs = points.map((p, i) => (run += i ? Math.hypot(...p.map((v, k) => v - points[i - 1][k])) : 0));
        points.forEach((p, i) => {
            position.push(...p);
            const round = run ? runs[i] / run : 0;
            uv.push(...(turned ? [round, along(p)] : [along(p), round]));
        });
        return first;
    };
    const face = (a, b, c) => index.push(...(out > 0 ? [a, b, c] : [a, c, b]));
    const firsts = rings.map(lay);
    for (let r = 0; r < firsts.length - 1; r += 1) {
        for (let i = 0; i < seg; i += 1) {
            face(firsts[r] + i, firsts[r] + i + 1, firsts[r + 1] + i);
            face(firsts[r] + i + 1, firsts[r + 1] + i + 1, firsts[r + 1] + i);
        }
    }
    // tampas, com vértices próprios para a quina ficar viva
    [[0, 1], [rings.length - 1, -1]].forEach(([r, way]) => {
        const first = lay(rings[r]);
        const mid = position.length / 3;
        const ring = rings[r].slice(0, seg);
        position.push(...[0, 1, 2].map(k => ring.reduce((sum, p) => sum + p[k], 0) / seg));
        uv.push(uv[first * 2], uv[first * 2 + 1]);
        for (let i = 0; i < seg; i += 1) {
            if (way > 0) face(mid, first + i + 1, first + i);
            else face(mid, first + i, first + i + 1);
        }
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(index);
    geo.computeVertexNormals();
    // a emenda não pode aparecer: as duas pontas do anel dividem a mesma normal
    const normal = geo.attributes.normal;
    firsts.forEach(first => {
        const sum = new THREE.Vector3().fromBufferAttribute(normal, first).add(new THREE.Vector3().fromBufferAttribute(normal, first + seg)).normalize();
        [first, first + seg].forEach(i => normal.setXYZ(i, sum.x, sum.y, sum.z));
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
}
const curve = (v, square) => Math.sign(v) * Math.abs(v) ** (2 / square);

/* Casco ao longo de x. Seção = [x, y de baixo, y de cima, meia largura, quina (2 = elipse,
   4 = quase caixa), centro em z]. seam = ângulo da emenda; way = sentido da volta. */
function hull(parent, mat, sections, { seg = 22, seam = -Math.PI / 2, way = 1 } = {}) {
    const xs = sections.map(s => s[0]);
    const lo = Math.min(...xs);
    const span = Math.max(...xs) - lo || 1;
    const rings = sections.map(([x, y0, y1, half, square = 2.6, mid = 0]) => Array.from({ length: seg + 1 }, (_, i) => {
        const a = seam + way * i / seg * Math.PI * 2;
        return [x, (y0 + y1) / 2 + curve(Math.sin(a), square) * (y1 - y0) / 2, mid + curve(Math.cos(a), square) * half];
    }));
    const forward = sections[1][0] > sections[0][0] ? 1 : -1;
    return skin(parent, mat, rings, p => (p[0] - lo) / span, -forward * way);
}
/* Tronco ao longo de y. Seção = [y, meia espessura em x, meia largura em z, quina, centro em x] */
function trunk(parent, mat, sections, seg = 26) {
    const lo = sections[0][0];
    const span = sections[sections.length - 1][0] - lo;
    const rings = sections.map(([y, deep, wide, square = 2.6, mid = 0]) => Array.from({ length: seg + 1 }, (_, i) => {
        const a = i / seg * Math.PI * 2;
        return [mid - curve(Math.cos(a), square) * deep, y, curve(Math.sin(a), square) * wide];
    }));
    return skin(parent, mat, rings, p => (p[1] - lo) / span, 1, true);
}
/* Cano entre dois pontos */
function pipe(parent, mat, r, a, b, seg = 8) {
    const from = new THREE.Vector3(...a);
    const to = new THREE.Vector3(...b);
    const mesh = tube(parent, mat, r, from.distanceTo(to), 0, 0, 0, null, seg);
    mesh.position.copy(from).lerp(to, 0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.sub(from).normalize());
    return mesh;
}
/* Chapa horizontal: contorno em (x, z) com espessura em y */
function sheet(parent, mat, outline, thick, y) {
    const mesh = extrude(parent, mat, outline.map(([x, z]) => [x, -z]), thick);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = y;
    return mesh;
}
const mirrored = outline => [...outline, ...outline.map(([x, z]) => [x, -z]).reverse()];
/* Placa com pintura: contorno num quadrado de 0 a 1, depois esticado para wide x high */
function panel(parent, mat, outline, wide, high, thick, at, turn, back = WHITE) {
    const geo = new THREE.ExtrudeGeometry(new THREE.Shape(outline.map(p => new THREE.Vector2(...p))), { depth: thick, bevelEnabled: false });
    geo.translate(-0.5, -0.5, -thick / 2);
    // o primeiro grupo traz o verso e depois a frente: só a frente leva a pintura
    const [caps, sides] = geo.groups;
    geo.clearGroups();
    geo.addGroup(0, caps.count / 2, 1);
    geo.addGroup(caps.count / 2, caps.count / 2, 0);
    geo.addGroup(sides.start, sides.count, 1);
    const mesh = new THREE.Mesh(geo, [mat, back]);
    mesh.scale.set(wide, high, 1);
    mesh.position.set(...at);
    mesh.rotation.set(...turn, 'YXZ');
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
}
const SQUARE = [[0, 0], [1, 0], [1, 1], [0, 1]];

const WHITE = lambert(0xe6e7ec);
const RED = lambert(0xdd2229);
const BLUE = lambert(0x1b62c4);
const STEEL = lambert(0xc9ccd6);
const YELLOW = shine(0xffd21f, 1.05);

function buildBody(logo) {
    const g = new THREE.Group();
    // assoalho e monocoque com o bico
    sheet(g, MAT.ink, mirrored([[1, 0.34], [0.56, 1.02], [-0.3, 1], [-0.62, 0.66], [-1.5, 0.6]]), 0.05, -0.33);
    hull(g, painted(tubPaint()), [
        [1.74, -0.1, 0, 0.15, 3], [1.67, -0.15, 0.06, 0.21, 3.4], [1.36, -0.22, 0.22, 0.27, 3.6], [1.04, -0.27, 0.34, 0.33, 3.6], [0.93, -0.28, 0.43, 0.35, 3.6],
        [0.62, -0.32, 0.5, 0.42, 3.6], [0.1, -0.34, 0.52, 0.47, 3.4], [-0.5, -0.34, 0.5, 0.45, 3], [-0.95, -0.32, 0.38, 0.43, 3], [-1.42, -0.28, 0.18, 0.42, 3.6]
    ], { seg: 28 });
    // boca do cockpit
    hull(g, MAT.ink, [[0.6, 0.4, 0.51, 0.2], [0.46, 0.4, 0.56, 0.34], [-0.1, 0.4, 0.57, 0.42], [-0.52, 0.4, 0.56, 0.36]]);
    // tampa do motor com a tomada de ar e a barbatana
    hull(g, WHITE, [[-0.58, 0.3, 0.93, 0.17, 2.5], [-0.72, 0.26, 0.98, 0.21, 2.5], [-1.04, 0.16, 0.76, 0.18, 2.4], [-1.5, 0.1, 0.4, 0.09, 2.2]]);
    hull(g, MAT.ink, [[-0.55, 0.62, 0.9, 0.12, 2.5], [-0.6, 0.6, 0.92, 0.14, 2.5]]);
    extrude(g, RED, [[-0.9, 0.82], [-1.1, 0.68], [-1.5, 0.36], [-1.58, 0.66], [-1.3, 0.88]], 0.03);
    // traseira preta: dois escapes com aro claro e a luz de chuva no meio
    hull(g, MAT.ink, [[-1.4, -0.27, 0.17, 0.41, 3.6], [-1.47, -0.24, 0.14, 0.38, 3.6]]);

    const flap = painted(flapPaint());
    const end = painted(endPaint(logo));
    SIDES.forEach(s => {
        tube(g, STEEL, 0.115, 0.14, -1.5, -0.04, s * 0.22, [0, 0, Math.PI / 2], 20);
        tube(g, MAT.ink, 0.08, 0.15, -1.51, -0.04, s * 0.22, [0, 0, Math.PI / 2], 18);
        // laterais largas, com a boca de ar preta embaixo do retrovisor
        hull(g, painted(podPaint(s)), [
            [0.5, -0.16, 0.34, 0.31, 3.8, s * 0.72], [0.42, -0.24, 0.4, 0.35, 3.6, s * 0.71], [-0.05, -0.28, 0.4, 0.35, 3.4, s * 0.69],
            [-0.42, -0.28, 0.34, 0.27, 3.2, s * 0.56], [-0.85, -0.27, 0.2, 0.2, 3, s * 0.4], [-1.35, -0.26, 0.02, 0.14, 2.8, s * 0.28]
        ], { seg: 26, seam: s > 0 ? Math.PI : 0, way: s });
        hull(g, MAT.ink, [[0.515, -0.1, 0.27, 0.24, 3.8, s * 0.75], [0.48, -0.1, 0.27, 0.24, 3.8, s * 0.75]]);
        block(g, MAT.ink, 0.34, 0.26, 0.03, 0.78, -0.16, s * 0.5, [0, -s * 0.4, 0]);
        pipe(g, MAT.ink, 0.02, [0.36, 0.46, s * 0.4], [0.42, 0.56, s * 0.66], 6);
        hull(g, RED, [[0.33, 0.5, 0.65, 0.12, 3, s * 0.72], [0.42, 0.49, 0.66, 0.14, 3, s * 0.72], [0.5, 0.53, 0.62, 0.07, 2.4, s * 0.72]], { seg: 14 });
        // suspensão: braços vermelhos e mola azul, como no kart
        [[1.4, -0.06], [0.84, -0.04], [1.12, 0.14]].forEach(([x, y]) => pipe(g, RED, 0.03, [x, y, s * 0.24], [1.12, y * 0.5 - 0.05, s * 0.98], 6));
        [[-0.7, -0.02], [-1.25, 0], [-0.98, 0.14]].forEach(([x, y]) => pipe(g, MAT.ink, 0.032, [x, y, s * 0.36], [-1, y * 0.5, s * 0.88], 6));
        [0, 1, 2].forEach(i => tube(g, BLUE, 0.07, 0.035, 1.12, -0.05, s * (0.84 + i * 0.055), [Math.PI / 2, 0, 0], 12));
        // asa dianteira: flaps inclinados com os prédios, placas vermelhas e as colunas do bico
        panel(g, flap, [[0, 0], [1, 0], [1, 1], [0, 1]].map(([x, y]) => (s > 0 ? [x - (x === 1 && y === 1 ? 0.3 : 0), y] : [x + (x === 0 && y === 1 ? 0.3 : 0), y])), 0.66, 0.46, 0.04, [1.58, -0.21, s * 0.82], [-(Math.PI / 2 - 0.52), Math.PI / 2, 0]);
        const tip = extrude(g, RED, [[1.24, -0.42], [1.94, -0.42], [1.95, -0.32], [1.74, -0.1], [1.22, 0.06]], 0.05);
        tip.position.z = s * 1.17;
        tip.rotation.x = s * 0.1;
        block(g, WHITE, 0.2, 0.3, 0.04, 1.66, -0.23, s * 0.15, [0, 0, 0.12]);
        rock(g, shine(0xfff2cc, 1.8), 0.045, 1.64, -0.01, s * 0.19, null, 2);
        // asa traseira: placas com o "L"
        panel(g, end, [[0, 0], [0.8, 0], [1, 0.32], [1, 0.94], [0, 1]].map(([x, y]) => [s > 0 ? x : 1 - x, y]), 0.62, 0.9, 0.045, [-1.52, 0.42, s * 0.73], [0, s > 0 ? 0 : Math.PI, 0]);
        block(g, MAT.ink, 0.16, 0.6, 0.035, -1.5, 0.34, s * 0.13);
    });
    sheet(g, MAT.ink, mirrored([[1.96, 0.02], [1.95, 0.5], [1.86, 1.16], [1.4, 1.16], [1.5, 0.5], [1.5, 0.02]]), 0.045, -0.37);
    // o nome fica na aleta, quase em pé: é o que a câmera vê quando o carro se afasta
    block(g, MAT.ink, 0.5, 0.06, 1.42, -1.46, 0.63, 0, [0, 0, -0.1]);
    panel(g, painted(wingPaint(224, 0.66, 0.48)), SQUARE, 1.42, 0.31, 0.045, [-1.72, 0.76, 0], [0.16, -Math.PI / 2, 0], MAT.ink);
    block(g, MAT.ink, 0.24, 0.05, 1.42, -1.56, 0.08, 0);
    // antena na frente do cockpit
    pipe(g, MAT.ink, 0.013, [0.86, 0.42, 0], [0.82, 0.76, 0], 6);
    block(g, MAT.ink, 0.04, 0.03, 0.09, 0.82, 0.77, 0);

    // tronco do piloto: macacão pintado e gola preta com friso vermelho
    trunk(g, painted(suitPaint(logo)), [
        [0.36, 0.2, 0.27, 2.8, -0.12], [0.52, 0.22, 0.31, 2.8, -0.12], [0.72, 0.23, 0.36, 2.8, -0.12], [0.82, 0.21, 0.34, 2.6, -0.12], [0.89, 0.15, 0.22, 2.4, -0.12]
    ]);
    trunk(g, MAT.ink, [[0.85, 0.17, 0.2, 2.3, -0.1], [0.98, 0.16, 0.18, 2.3, -0.1]], 18);
    trunk(g, RED, [[0.965, 0.166, 0.186, 2.3, -0.1], [0.985, 0.166, 0.186, 2.3, -0.1]], 18);
    return g;
}

/* Braço, com a origem no ombro: manga pintada, punho preto e luva */
const SHOULDER = [-0.1, 0.78, 0.33];
function buildArm(s, sleeve) {
    const g = new THREE.Group();
    const elbow = [0.26, -0.18, s * 0.25];
    const wrist = [0.52, -0.16, s * -0.08];
    rock(g, WHITE, 0.13, 0, 0, 0, null, 2);
    pipe(g, sleeve, 0.11, [0.02, -0.02, s * 0.03], elbow, 14);
    rock(g, RED, 0.108, ...elbow, null, 2);
    pipe(g, sleeve, 0.098, elbow, wrist, 14);
    pipe(g, MAT.ink, 0.104, [0.455, -0.165, s * 0.002], [0.54, -0.158, s * -0.104], 14);
    rock(g, MAT.ink, 0.105, 0.6, -0.15, s * -0.15, null, 2);
    block(g, RED, 0.05, 0.03, 0.12, 0.65, -0.08, s * -0.15, [0, 0, -0.5]);
    settle(g);
    g.position.set(SHOULDER[0], SHOULDER[1], s * SHOULDER[2]);
    return g;
}

/* ---------- Capacete ---------- */
const NECK = [-0.1, 0.9, 0];
const SKULL = 1.13;
/* Bola de raio 1 vira capacete: mais alto que largo, queixo para a frente e base reta */
function helmetForm(v) {
    const low = smooth(-0.05, -0.62, v.y);
    const flat = v.y * 0.6 < -0.47 ? -0.47 + (v.y * 0.6 + 0.47) * 0.3 : v.y * 0.6;
    v.set(v.x * 0.57 + Math.max(0, v.x) * low * 0.1, flat, v.z * 0.5 * (1 - 0.1 * smooth(-0.2, -1, v.y)));
}
function gore(parent, mat, r, phi0, phi1, top, low, seg = 44, rows = 30) {
    const geo = new THREE.SphereGeometry(1, seg, rows, phi0, phi1 - phi0, top, low - top);
    const { position, normal } = geo.attributes;
    const v = new THREE.Vector3();
    for (let i = 0; i < position.count; i += 1) {
        v.fromBufferAttribute(position, i);
        helmetForm(v);
        position.setXYZ(i, v.x * r, v.y * r, v.z * r);
        v.set(v.x / 0.325, v.y / 0.36, v.z / 0.25).normalize();
        normal.setXYZ(i, v.x, v.y, v.z);
    }
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
}
function buildHelmet() {
    const g = new THREE.Group();
    const up = 0.52;
    const trim = new THREE.Group();
    // entrada de ar no topo, aerofólio na nuca, respiros do queixo e a almofada da base
    hull(trim, MAT.ink, [[0.26, 0.5, 0.575, 0.07, 2.6], [0.12, 0.54, 0.63, 0.12, 2.6], [-0.12, 0.56, 0.62, 0.1, 2.6]], { seg: 14 });
    extrude(trim, STEEL, [[-0.46, 0.17], [-0.7, 0.0], [-0.67, -0.04], [-0.5, -0.03]], 0.34);
    extrude(trim, RED, [[-0.5, -0.02], [-0.67, -0.035], [-0.655, -0.06], [-0.5, -0.065]], 0.36);
    trunk(trim, MAT.ink, [[-0.56, 0.3, 0.3, 2.4, 0.02], [-0.48, 0.38, 0.38, 2.4, 0.02]], 22);
    trim.position.y = up;
    trim.scale.setScalar(SKULL);
    g.add(trim);
    settle(g);
    gore(g, painted(helmetPaint()), SKULL, 0, Math.PI * 2, 0, Math.PI, 60, 36).position.y = up;
    const visor = new THREE.MeshBasicMaterial({ map: visorPaint(), alphaTest: 0.5 });
    gore(g, dress(visor, { lit: false }), SKULL * 1.03, Math.PI - 1.66, Math.PI + 1.66, 1.12, 1.88, 40, 12).position.y = up;
    return g;
}

function buildWheel(r, wide) {
    const spin = new THREE.Group();
    const w = wide / 2;
    const tyre = new THREE.LatheGeometry([[r * 0.56, -w], [r * 0.84, -w], [r * 0.95, -w * 0.84], [r, -w * 0.55], [r, w * 0.55], [r * 0.95, w * 0.84], [r * 0.84, w], [r * 0.56, w]].map(p => new THREE.Vector2(...p)), 30);
    const rubber = new THREE.Mesh(tyre, MAT.ink);
    rubber.rotation.x = Math.PI / 2;
    spin.add(rubber);
    const flat = [Math.PI / 2, 0, 0];
    tube(spin, STEEL, r * 0.6, wide - 0.02, 0, 0, 0, flat, 26);
    tube(spin, MAT.ink, r * 0.52, wide - 0.012, 0, 0, 0, flat, 26);
    for (let i = 0; i < 5; i += 1) {
        const a = i / 5 * Math.PI * 2;
        block(spin, STEEL, r * 0.54, r * 0.13, wide - 0.004, Math.cos(a) * r * 0.27, Math.sin(a) * r * 0.27, 0, [0, 0, a]);
    }
    tube(spin, BLUE, r * 0.14, wide + 0.02, 0, 0, 0, flat, 12);
    // faixa amarela no flanco: um aro fino e dois arcos, que deixam ver a roda girar
    SIDES.forEach(s => {
        const ring = (radius, thick, turn, sweep) => {
            const arc = new THREE.Mesh(new THREE.TorusGeometry(r * radius, r * thick, 5, sweep > 3 ? 32 : 14, sweep), YELLOW);
            arc.position.z = s * (w - 0.004);
            arc.rotation.z = turn;
            spin.add(arc);
        };
        ring(0.65, 0.02, 0, Math.PI * 2);
        ring(0.79, 0.045, 0.5, 1.35);
        ring(0.79, 0.045, 0.5 + Math.PI, 1.35);
    });
    return settle(spin);
}

export function buildCar(logo) {
    const image = logo ? logo.image : null;
    body.add(settle(buildBody(image)));
    const sleeve = painted(sleevePaint());
    SIDES.forEach(s => { arms[s] = buildArm(s, sleeve); body.add(arms[s]); });
    const leds = new THREE.Group();
    rain = shine(0xff2436, 1);
    for (let i = 0; i < 12; i += 1) block(leds, rain, 0.03, 0.045, 0.045, -1.48, -0.13 + Math.floor(i / 3) * 0.06, (i % 3 - 1) * 0.06);
    body.add(leds);
    head.add(buildHelmet());
    head.position.set(...NECK);
    body.add(head);

    const rim = new THREE.Group();
    block(rim, MAT.ink, 0.42, 0.22, 0.05, 0, 0, 0);
    block(rim, MAT.neon, 0.2, 0.05, 0.03, 0, 0.04, -0.02);
    helm.add(settle(rim));
    helm.position.set(0.56, 0.62, 0);
    helm.rotation.set(0, -Math.PI / 2, 0);
    body.add(helm);
    body.scale.setScalar(K);
    car.add(body);

    AXLES.forEach(([x, side, r, half]) => {
        const steer = new THREE.Group();
        const spin = buildWheel(r, (x < 0 ? 0.62 : 0.5) * K);
        steer.position.set(x, 0, side * half);
        steer.add(spin);
        car.add(steer);
        wheels.push({ steer, spin, x: 0, z: 0, down: false });
    });
    scene.add(car);
}

/* ------------------------------------------------------------------
   Física
   ------------------------------------------------------------------ */
const slippery = new CANNON.Material('carro');
export const chassis = new CANNON.Body({ mass: 150, material: slippery, allowSleep: false, angularDamping: 0.45, linearDamping: 0.02 });
chassis.addShape(shape(2.95, 0.36, 2.1), new CANNON.Vec3(0.06, 0.03, 0));
chassis.addShape(shape(0.85, 1.3, 0.85), new CANNON.Vec3(-0.1, 0.92, 0));
chassis.addShape(shape(0.4, 0.62, 1.9), new CANNON.Vec3(1.32, 0.3, 0));     // para-choque alto: empurra em vez de passar por cima
world.addContactMaterial(new CANNON.ContactMaterial(slippery, world.defaultMaterial, { friction: 0.05, restitution: 0.18 }));

const vehicle = new CANNON.RaycastVehicle({ chassisBody: chassis });
AXLES.forEach(([x, side, r, half, y]) => vehicle.addWheel({
    radius: r,
    directionLocal: new CANNON.Vec3(0, -1, 0),
    axleLocal: new CANNON.Vec3(0, 0, 1),
    chassisConnectionPointLocal: new CANNON.Vec3(x, y, side * half),
    suspensionStiffness: 60,
    suspensionRestLength: 0.2,
    maxSuspensionTravel: 0.22,
    maxSuspensionForce: 1e5,
    dampingRelaxation: 3.4,
    dampingCompression: 5,
    frictionSlip: 2.5,
    rollInfluence: 0.01,
    useCustomSlidingRotationalSpeed: true,
    customSlidingRotationalSpeed: -30
}));
vehicle.addToWorld(world);
/* Barris, cones, caixotes e pneus voam para o lado quando o carro bate; o carro segue.
   Pinos, bola e letras ficam com a física normal. */
const PUNT = { plastic: 1, wood: 0.85, tyre: 0.8 };
chassis.addEventListener('collide', event => {
    const force = Math.abs(event.contact.getImpactVelocityAlongNormal());
    if (force > 2) tell('hit', { force, body: event.body });
    const { item } = event.body;
    const kick = item && PUNT[item.kind];
    const { velocity: v, position: p } = chassis;
    const speed = Math.hypot(v.x, v.z);
    if (!kick || speed < 5 || force < 1.5) return;
    const aside = (event.body.position.z - p.z) * front.x - (event.body.position.x - p.x) * front.z;
    const side = Math.abs(aside) > 0.08 ? Math.sign(aside) : Math.sign(item.pos[0] % 1 - 0.5) || 1;
    const out = (2.5 + speed * 0.24) * kick * side;
    event.body.velocity.set(v.x * 1.18 - front.z * out, (2.4 + speed * 0.17) * kick, v.z * 1.18 + front.x * out);
    event.body.angularVelocity.set(front.z * speed * 0.3, side * 3, -front.x * speed * 0.3);
});

const FRONT = new CANNON.Vec3(1, 0, 0);
const UP = new CANNON.Vec3(0, 1, 0);
export const front = new CANNON.Vec3(1, 0, 0);
export const upward = new CANNON.Vec3(0, 1, 0);
export const heading = () => Math.atan2(-front.z, front.x);

/* O que o resto do mundo pode querer saber sobre o carro */
export const ride = {
    speed: 0, gas: 0, rev: 0, boosting: false, wet: 0, air: 0, slide: 0, ground: 'sand', charge: 0, grounded: false, locked: false, soaked: 0, jammed: false
};
const safe = { x: 0, z: 5, angle: 0, clock: 0 };
let steer = 0;
let stuck = 0;
let backing = 0;
let jam = 0;            // há quanto tempo está preso
const spin = { x: 0, z: 0, clock: 0 };      // há quanto tempo tenta sair do mesmo lugar
let pop = 1;            // 0 a 1: o carro "brota" ao ser reposicionado
let rest = 0;           // espera até poder pular de novo
let lean = 0;
let dip = 0;
let bounce = 0;
let bounceSpeed = 0;
const nod = { x: 0, z: 0, vx: 0, vz: 0 };   // a cabeça balança como num boneco de mola
let lastSpeed = 0;

/* Zera tudo o que o carro lembra: rodas, direção, balanços. Sem isto, um valor inválido ficaria para sempre. */
function forget() {
    steer = lean = dip = bounce = bounceSpeed = lastSpeed = 0;
    Object.assign(nod, { x: 0, z: 0, vx: 0, vz: 0 });
    Object.assign(ride, { speed: 0, gas: 0, slide: 0, boosting: false });
    chassis.force.setZero();
    chassis.torque.setZero();
    vehicle.currentVehicleSpeedKmHour = 0;
    vehicle.wheelInfos.forEach(info => Object.assign(info, {
        engineForce: 0, brake: 0, steering: 0, rotation: 0, deltaRotation: 0, suspensionForce: 0, suspensionRelativeVelocity: 0,
        suspensionLength: info.suspensionRestLength, sideImpulse: 0, forwardImpulse: 0, slipInfo: 1, skidInfo: 0
    }));
}
/* O carro está num estado possível? */
const sound = () => [chassis.position, chassis.velocity, chassis.angularVelocity].every(v => Number.isFinite(v.x + v.y + v.z))
    && Number.isFinite(chassis.quaternion.w + ride.wet + steer) && Math.abs(chassis.position.x) < 260 && Math.abs(chassis.position.z) < 260;

/* Coloca o carro num ponto, um pouco acima do chão, virado para "angle" */
export function place(x, z, angle, height = 1.5) {
    forget();
    chassis.position.set(x, height, z);
    chassis.quaternion.setFromEuler(0, angle, 0);
    chassis.velocity.setZero();
    chassis.angularVelocity.setZero();
    chassis.previousPosition.copy(chassis.position);
    chassis.interpolatedPosition.copy(chassis.position);
    chassis.interpolatedQuaternion.copy(chassis.quaternion);
    Object.assign(safe, { x, z, angle, clock: 0 });
    Object.assign(ride, { charge: 0, air: 0, wet: 0, soaked: 0 });
    stuck = backing = jam = spin.clock = 0;
    ride.jammed = false;
    pop = CALM ? 1 : 0;
    wheels.forEach(w => { w.down = false; });
}

/* Turbo extra: café e faixas de aceleração */
export function charge(seconds) { ride.charge = Math.max(ride.charge, seconds); }

/* want: { gas, turn, boost, brake, jump, aim: { angle, push } } */
export function drive(dt, want) {
    if (!sound()) {
        place(safe.x, safe.z, safe.angle);
        tell('rescued');
    }
    chassis.quaternion.vmult(FRONT, front);
    chassis.quaternion.vmult(UP, upward);
    const { x, z } = chassis.position;
    const speed = chassis.velocity.dot(front);
    const onGrass = grassAt(x, z) > 0.4;
    ride.ground = trackGap(x, z) < 6.2 ? 'road' : onGrass ? 'grass' : 'sand';
    ride.charge = Math.max(0, ride.charge - dt);
    let { gas, turn } = want;
    const boost = ride.charge > 0 || (want.boost && !ride.locked);
    let top = ride.charge > 0 ? 29 : boost ? 26 : 17.5;
    if (ride.ground === 'grass' && ride.charge <= 0) top *= 0.84;
    let astern = 8;

    if (want.aim) {
        // o carro vai para onde o dedo aponta, de frente ou de ré, e vira até se alinhar
        const { back, off } = split(want.aim.angle, heading());
        const { push } = want.aim;
        const rolling = Math.abs(speed) > 1 ? Math.sign(speed) : back ? -1 : 1;
        gas = (0.35 + push * 0.65) * (back ? -1 : 1);
        turn = clamp(off * 1.8, -1, 1) * rolling;
        top *= push * (Math.abs(off) > 1.2 ? 0.5 : 1);
        astern *= push;
        // encostou em algo: dá ré sozinho por um instante
        stuck = Math.abs(speed) < 0.6 && !back && push > 0.4 ? stuck + dt : 0;
        if (stuck > 0.9) { backing = 0.8; stuck = 0; }
        if (backing > 0) { backing -= dt; gas = -1; turn = -turn; }
    } else {
        stuck = backing = 0;
    }
    if (boost && ride.charge > 0 && !gas) gas = 1;
    if (ride.locked) { gas = 0; turn = 0; }

    // freio de mão com o volante virado: a traseira solta e o carro derrapa
    const drifting = want.brake && Math.abs(turn) > 0.3 && speed > 7;
    vehicle.wheelInfos[2].frictionSlip = vehicle.wheelInfos[3].frictionSlip = drifting ? 0.85 : 2.5;
    const limit = lerp(0.56, drifting ? 0.34 : 0.19, clamp(Math.abs(speed) / 24, 0, 1));
    steer = lerp(steer, turn * limit, 1 - Math.exp(-dt * 10));
    const turningBack = gas && Math.sign(gas) !== Math.sign(speed) && Math.abs(speed) > 1.5;
    const over = gas > 0 ? speed > top : speed < -astern;
    const force = over || turningBack ? 0 : gas * (boost ? 1150 : 660) * (1 - ride.wet * 0.45);
    // com o dedo, chegar mais perto do carro também freia
    const ease = want.aim && over ? clamp(Math.abs(speed) - (gas > 0 ? top : astern), 0, 9) : 0;
    const brake = ride.locked ? 30 : turningBack ? 18 : gas ? (over ? 3 + ease : 0) : 5;
    for (let i = 0; i < 4; i += 1) {
        vehicle.applyEngineForce(force, i);
        vehicle.setBrake(want.brake ? (drifting ? (i > 1 ? 7 : 0) : 24) : brake, i);
        if (i < 2) vehicle.setSteeringValue(steer, i);
    }

    // pulo
    ride.grounded = vehicle.numWheelsOnGround > 1;
    rest -= dt;
    if (want.jump && ride.grounded && rest <= 0 && !ride.locked && ride.wet < 0.5) {
        chassis.velocity.y = Math.max(chassis.velocity.y, 0) + 6.6;
        rest = 0.35;
        tell('jump');
    }
    if (ride.grounded) {
        if (ride.air > 0.25) {
            bounceSpeed -= Math.min(3.4, ride.air * 3.6);
            tell('land', ride.air);
        }
        ride.air = 0;
    } else ride.air += dt;

    // preso: torto, com as rodas no ar ou acelerando sem sair do lugar
    const crooked = upward.y < 0.82 || vehicle.numWheelsOnGround < 2;
    const wish = gas > 0 ? top : gas < 0 ? astern : 0;       // com o dedo perto do carro, andar devagar é o que se quer
    const trying = wish > 2 && !ride.locked;
    const pace = chassis.velocity.length();
    jam = pace < 1.4 && (crooked || (trying && pace < wish * 0.5)) ? jam + dt : Math.max(0, jam - dt * 3);
    // indo e voltando sem sair do lugar também conta. O aviso fica até ele andar de novo
    const away = Math.hypot(x - spin.x, z - spin.z) > 2.4;
    if (trying && !away) spin.clock += dt;
    else {
        if (away) ride.jammed = false;
        Object.assign(spin, { x, z, clock: 0 });
    }
    if (jam > 1.2 || spin.clock > 3) ride.jammed = true;
    // torto ou empoleirado em alguma coisa: solta sozinho; encostado numa parede, só mostra o botão
    if ((crooked && jam > 1.1) || (jam > 2.2 && chassis.position.y > 0.75)) {
        jam = 0;
        ride.jammed = false;
        tell('jammed');
    }

    const right = { x: -front.z, z: front.x };
    const slip = chassis.velocity.x * right.x + chassis.velocity.z * right.z;
    ride.slide = ride.grounded ? clamp((Math.abs(slip) - 1.6) / 5, 0, 1) : 0;
    if (want.brake && ride.grounded && speed > 6) ride.slide = Math.max(ride.slide, 0.6);
    ride.speed = speed;
    ride.gas = gas;
    ride.boosting = boost && gas > 0 && speed > 4;
}

/* Na água o carro afunda um pouco e perde força; longe demais, volta para a terra */
export function swim(dt, rescue) {
    const { x, y, z } = chassis.position;
    const dry = y > 1.05 || (onBridge(x, z) && y > 0.5);
    const shore = dry ? 3 : shoreAt(x, z);
    const target = dry ? 0 : clamp(-shore / 1.4, 0, 1);
    if (ride.wet < 0.12 && target > 0.35) tell('splash', chassis.velocity.length());
    ride.wet = lerp(ride.wet, target, 1 - Math.exp(-dt * 8));
    if (ride.wet > 0.02) {
        const drag = Math.exp(-dt * 1.7 * ride.wet);
        chassis.velocity.x *= drag;
        chassis.velocity.z *= drag;
    }
    // errou o salto da pista: entre as duas rampas não há por onde sair
    const pit = Math.abs(x - JUMP.x) < 4.6 && Math.abs(z - JUMP.z) < 3.6 && y < 0.95;
    ride.soaked = pit || (!dry && shore < -1.7) ? ride.soaked + dt : 0;
    if (ride.soaked > 0.9 || (!dry && shore < -9) || y < -5) {
        ride.soaked = 0;
        if (!rescue()) {
            if (pit) place(JUMP.x, JUMP.z + 23, Math.PI / 2);     // com espaço para tentar de novo
            else place(safe.x, safe.z, safe.angle);
        }
        tell('rescued');
        return;
    }
    safe.clock += dt;
    if (safe.clock > 0.5 && !dry && shore > 2.5 && upward.y > 0.9 && y < 0.9) Object.assign(safe, { x, z, angle: heading(), clock: 0 });
}

/* ------------------------------------------------------------------
   Desenho a cada quadro
   ------------------------------------------------------------------ */
/* Parado: o motor treme e o piloto olha em volta, acena, faz que sim e dá uma acelerada */
const idle = { still: 0, wait: 2.6, act: '', t: 0, turn: 0, way: 1, arm: 1, viewer: 0, yaw: 0, pitch: 0, wave: 0 };
const ACTS = { aceno: 2.7, olha: 1.8, acelera: 1.5, camera: 2, sim: 1.2 };
const ORDER = ['aceno', 'olha', 'acelera', 'camera', 'sim', 'olha', 'acelera'];
on('welcome', () => Object.assign(idle, { still: 1, wait: 1, act: '', turn: 0 }));

function liven(dt, time) {
    const parked = Math.abs(ride.speed) < 0.4 && !ride.gas && ride.grounded;
    const goal = { yaw: 0, pitch: 0, wave: 0, rev: 0 };
    // de que lado está quem olha: a câmera fica sempre na mesma direção
    const { x, y } = shared.uRight.value;
    let viewer = Math.atan2(-x, -y) - heading();
    viewer = Math.atan2(Math.sin(viewer), Math.cos(viewer));
    idle.viewer = viewer;
    if (ride.locked) goal.rev = Math.sin(time * 7) > 0.1 ? 0.8 : 0.1;       // no grid, esperando a luz
    else if (!parked) Object.assign(idle, { still: 0, wait: 2.6, act: '' });
    else if (!CALM) {
        idle.still += dt;
        if (!idle.act) {
            idle.wait -= dt;
            if (idle.wait <= 0) {
                idle.act = ORDER[idle.turn % ORDER.length];
                idle.turn += 1;
                idle.t = 0;
                if (idle.act === 'aceno') idle.arm = viewer < 0 ? 1 : -1;       // o braço do lado de quem olha
                else idle.way = -idle.way;
            }
        } else {
            idle.t += dt;
            const { act, t, way } = idle;
            if (act === 'olha') Object.assign(goal, { yaw: way * 0.85, pitch: 0.06 });
            if (act === 'camera' || act === 'aceno') Object.assign(goal, { yaw: clamp(viewer, -1.3, 1.3), pitch: 0.24 });
            if (act === 'aceno') goal.wave = 1;
            if (act === 'sim') goal.pitch = Math.sin(t * 13) * 0.2;
            if (act === 'acelera') goal.rev = t % 0.75 < 0.42 ? 1 : 0.15;
            if (t > ACTS[act]) Object.assign(idle, { act: '', wait: 0.7 + Math.random() * 1.8 });
        }
    }
    const k = 1 - Math.exp(-dt * 7);
    ['yaw', 'pitch', 'wave'].forEach(name => { idle[name] = lerp(idle[name], goal[name], k); });
    ride.rev = lerp(ride.rev, goal.rev, 1 - Math.exp(-dt * 11));
    ride.idle = parked;
}

/* O braço que acena sobe ao lado do capacete e estica, como em desenho animado */
const hand = new THREE.Vector3();
const goalHand = new THREE.Vector3();
const axis = new THREE.Vector3();
const raised = new THREE.Quaternion();
const sway = new THREE.Quaternion();
function moveArms(time) {
    const { viewer, wave } = idle;
    const px = Math.sin(viewer);
    const pz = Math.cos(viewer);
    SIDES.forEach(s => {
        const arm = arms[s];
        const up = s === idle.arm ? wave : 0;
        arm.quaternion.setFromAxisAngle(axis.set(0, 0, 1), s * steer * 0.45);
        arm.scale.setScalar(1 + up * 0.95);
        if (up < 0.01) return;
        const way = px * 0.6 + pz * s > 0 ? 1 : -1;
        hand.set(0.6, -0.15, -0.15 * s).normalize();
        raised.setFromUnitVectors(hand, goalHand.set(px * way, 1.45, pz * way).normalize());
        raised.premultiply(sway.setFromAxisAngle(axis.set(Math.cos(viewer), 0, -Math.sin(viewer)), Math.sin(time * 13) * 0.27));
        arm.quaternion.slerp(raised, up);
    });
}

const spot = new THREE.Vector3();
export function poseCar(dt) {
    const time = shared.uTime.value;
    car.position.copy(chassis.interpolatedPosition);
    car.position.y -= ride.wet * 0.34 - Math.sin(time * 3) * 0.03 * ride.wet;
    car.quaternion.copy(chassis.interpolatedQuaternion);
    const flat = Math.hypot(front.x, front.z) || 1;
    shared.uCar.value.set(car.position.x, car.position.z, front.x / flat, front.z / flat);

    // a carroceria inclina pouco, mergulha na freada e amortece as quedas
    const k = 1 - Math.exp(-dt * 8);
    const push = clamp((ride.speed - lastSpeed) / dt / 40, -1, 1);
    lastSpeed = ride.speed;
    lean = lerp(lean, clamp(steer * ride.speed * 0.022, -0.055, 0.055), k);
    dip = lerp(dip, push * 0.03, k * 0.6);
    bounceSpeed += (-bounce * 190 - bounceSpeed * 15) * dt;
    bounce = clamp(bounce + bounceSpeed * dt, -0.09, 0.1);
    // reposicionado: cresce num pulinho
    pop = Math.min(1, pop + dt / 0.38);
    car.scale.setScalar(pop < 1 ? Math.max(0.02, 1 + 2.4 * (pop - 1) ** 3 + 1.4 * (pop - 1) ** 2) : 1);
    liven(dt, time);
    // motor ligado: treme sempre, mais ainda parado e quando acelera em ponto morto
    const buzz = CALM ? 0 : (ride.idle ? 0.007 : 0.003) * (1 + ride.rev * 2.4);
    const hum = ride.grounded ? Math.sin(time * 71) * buzz + (ride.idle && !CALM ? Math.sin(time * 2.4) * 0.007 : 0) : 0;
    body.position.y = bounce + hum;
    body.rotation.set(lean + Math.sin(time * 53) * buzz * 0.55, 0, dip + ride.rev * 0.022 + Math.sin(time * 47) * buzz * 0.4);

    // o cabeção vai para fora da curva, para trás na arrancada e para a frente na freada
    const spring = dt > 0.05 ? 0.05 : dt;
    nod.vx += ((clamp(steer * ride.speed * 0.055, -0.24, 0.24) - nod.x) * 150 - nod.vx * 9) * spring;
    nod.vz += ((clamp(push * 0.5, -0.26, 0.26) - nod.z) * 150 - nod.vz * 9 + bounceSpeed * 6) * spring;
    nod.x = clamp(nod.x + nod.vx * spring, -0.34, 0.34);
    nod.z = clamp(nod.z + nod.vz * spring, -0.34, 0.34);
    head.rotation.set(nod.x + Math.sin(time * 61) * buzz * 1.4, steer * 1.1 + idle.yaw, nod.z + idle.pitch + ride.rev * 0.05);
    helm.rotation.z = steer * 3.2;
    moveArms(time);
    rain.color.setRGB(1, 0.018, 0.035).multiplyScalar(!ride.idle || Math.sin(time * 8) > -0.2 ? 2.4 : 0.25);

    vehicle.wheelInfos.forEach((info, i) => {
        const w = wheels[i];
        const connect = AXLES[i][4];
        w.steer.position.y = lerp(w.steer.position.y, connect - info.suspensionLength, 1 - Math.exp(-dt * 40));
        w.steer.rotation.y = info.steering;
        w.spin.rotation.z = info.rotation;

        // marca no chão
        w.steer.getWorldPosition(spot);
        const down = info.isInContact && car.position.y < 0.95 && pop >= 1;
        if (down && w.down) {
            const road = ride.ground === 'road';
            const rubber = road ? Math.max(ride.slide, ride.boosting && i > 1 ? 0.35 : 0) : 0;
            const press = road ? 0 : ride.ground === 'grass' ? 1 : 0.34 + ride.slide * 0.5;
            if (press > 0 || rubber > 0.05) stamp(w.x, w.z, spot.x, spot.z, i > 1 ? 0.31 : 0.25, press, rubber);
        }
        w.x = spot.x;
        w.z = spot.z;
        w.down = down;
    });
}

/* Ponta dos escapamentos, para o rastro do turbo */
export function exhausts() {
    return [0.22, -0.22].map(z => car.localToWorld(new THREE.Vector3(-1.56 * K, -0.04 * K, z * K)));
}

/* Uma cópia parada do carro, translúcida: o fantasma da melhor volta */
export function ghostOf(material) {
    const copy = new THREE.Group();
    car.updateMatrixWorld(true);
    const home = car.matrixWorld.clone().invert();
    car.traverse(o => {
        if (!o.isMesh || o.material.transparent) return;
        const mesh = new THREE.Mesh(o.geometry, material);
        mesh.applyMatrix4(home.clone().multiply(o.matrixWorld));
        copy.add(mesh);
    });
    return copy;
}
