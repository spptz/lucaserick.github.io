/* O desenho da ilha: onde há terra, água, caminho, grama, pista, pontes e lampiões.
   Só contas, sem nada de 3D, para o cenário, a física e o mapa usarem a mesma
   fonte. x = direita, z = na direção da câmera, em metros. */

export const AREA = { x: -126, z: -96, w: 236, h: 192 };

/* Áreas do menu: onde o carro aparece (x, z, ângulo) e o ponto no mapa */
export const ZONES = {
    inicio: { at: [0, 5, 0.35], mark: [0, -2] },
    projetos: { at: [18.5, 5, -0.1], mark: [50, 0] },
    experiencia: { at: [-29, 3.6, Math.PI], mark: [-60, -5] },
    competencias: { at: [0, -23.6, Math.PI / 2], mark: [0, -40] },
    educacao: { at: [20.5, 27.4, -0.1], mark: [29, 27] },
    contacto: { at: [0, 63, Math.PI / 2], mark: [0, 57] },
    pista: { at: [-46, 34, Math.PI], mark: [-56, 36] },
    boliche: { at: [35, -20.6, Math.PI / 2], mark: [35, -36] }
};

/* ---------- Ruído suave, sempre igual ---------- */
const hash = (x, z) => {
    const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
    return s - Math.floor(s);
};
export function noise(x, z) {
    const i = Math.floor(x);
    const j = Math.floor(z);
    let u = x - i;
    let v = z - j;
    u = u * u * (3 - 2 * u);
    v = v * v * (3 - 2 * v);
    const a = hash(i, j);
    const b = hash(i + 1, j);
    const c = hash(i, j + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + hash(i + 1, j + 1)) * u * v;
}

/* Sorteio com semente: o mundo nasce igual em toda visita */
export function dice(seed) {
    return () => {
        seed = (seed * 16807) % 2147483647;
        return seed / 2147483647;
    };
}

/* ---------- Pista ---------- */
export const TRACK_HALF = 5;        // meia largura do asfalto
export const KERB = 1.15;           // largura da zebra
export const JUMP = { x: -104, z: -24 };   // onde o canal corta a pista
const START = [-52, 36];
const CORNERS = [
    [-32, 36], [-44, 36], [-56, 36], [-68, 36], [-80, 36.4], [-94, 33], [-103, 22], [-104, 8], [-104, -4], [-104, -16], [-104, -28], [-104, -40],
    [-101, -54], [-89, -62], [-76, -57], [-65, -48], [-52, -49], [-45, -61], [-39, -74], [-26, -79], [-16, -71], [-17, -57], [-25, -45], [-25, -31],
    [-19, -20], [-19, -6], [-20, 8], [-19.5, 20], [-21, 31]
];

function sampleTrack(count) {
    const at = i => CORNERS[(i + CORNERS.length) % CORNERS.length];
    const dense = [];
    CORNERS.forEach((_, i) => {
        const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
        for (let k = 0; k < 40; k += 1) {
            const t = k / 40;
            dense.push([0, 1].map(a => 0.5 * (2 * p1[a] + (p2[a] - p0[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t * t
                + (3 * p1[a] - p0[a] - 3 * p2[a] + p3[a]) * t * t * t)));
        }
    });
    // começa na linha de chegada
    const first = dense.reduce((best, p, i) => {
        const d = Math.hypot(p[0] - START[0], p[1] - START[1]);
        return d < best[0] ? [d, i] : best;
    }, [Infinity, 0])[1];
    const loop = [...dense.slice(first), ...dense.slice(0, first), dense[first]];
    const run = [0];
    for (let i = 1; i < loop.length; i += 1) run.push(run[i - 1] + Math.hypot(loop[i][0] - loop[i - 1][0], loop[i][1] - loop[i - 1][1]));
    const total = run[run.length - 1];
    const points = [];
    for (let i = 0, j = 0; i < count; i += 1) {
        const s = i / count * total;
        while (run[j + 1] < s) j += 1;
        const t = (s - run[j]) / (run[j + 1] - run[j]);
        points.push({ x: loop[j][0] + (loop[j + 1][0] - loop[j][0]) * t, z: loop[j][1] + (loop[j + 1][1] - loop[j][1]) * t, s });
    }
    const near = (i, d) => points[(i + d + count) % count];
    // arredonda as curvas; as retas quase não mudam
    for (let pass = 0; pass < 80; pass += 1) {
        const soft = points.map((p, i) => [(near(i, -1).x + 2 * p.x + near(i, 1).x) / 4, (near(i, -1).z + 2 * p.z + near(i, 1).z) / 4]);
        points.forEach((p, i) => { [p.x, p.z] = soft[i]; });
    }
    let length = 0;
    points.forEach((p, i) => {
        p.s = length;
        length += Math.hypot(near(i, 1).x - p.x, near(i, 1).z - p.z);
        const dx = near(i, 1).x - near(i, -1).x;
        const dz = near(i, 1).z - near(i, -1).z;
        const len = Math.hypot(dx, dz);
        p.tx = dx / len;
        p.tz = dz / len;
    });
    points.forEach((p, i) => {
        const a = near(i, -4);
        const b = near(i, 4);
        p.turn = (a.tx * b.tz - a.tz * b.tx) / (8 * length / count);   // curvatura com sinal (1 / raio)
        p.bend = Math.abs(p.turn);
    });
    return { points, total: length };
}
export const track = sampleTrack(440);
const COUNT = track.points.length;

/* Ponto a uma fração da volta (0 a 1), com deslocamento lateral em metros */
export function alongTrack(lap, side = 0) {
    const p = track.points[((Math.round(lap * COUNT) % COUNT) + COUNT) % COUNT];
    return { x: p.x - p.tz * side, z: p.z + p.tx * side, angle: Math.atan2(-p.tz, p.tx), point: p };
}

/* Ponto da pista mais próximo: distância ao centro, lado e posição na volta */
export function onTrack(x, z, from = 0, to = COUNT, step = 1) {
    let best = Infinity;
    let index = 0;
    for (let k = from; k < to; k += step) {
        const i = k < 0 ? k + COUNT : k >= COUNT ? k - COUNT : k;
        const p = track.points[i];
        const d = (p.x - x) * (p.x - x) + (p.z - z) * (p.z - z);
        if (d < best) { best = d; index = i; }
    }
    const point = track.points[index];
    return { d: Math.sqrt(best), lap: index / COUNT, index, point, side: (z - point.z) * point.tx - (x - point.x) * point.tz };
}

/* Distância até a pista. Uma grade grossa, montada uma vez, evita comparar com a volta toda. */
const CELL = 4;
const COARSE_COLS = Math.ceil(AREA.w / CELL) + 1;
const COARSE_ROWS = Math.ceil(AREA.h / CELL) + 1;
let coarse = null;
export function trackGap(x, z) {
    if (!coarse) {
        coarse = { gap: new Float32Array(COARSE_COLS * COARSE_ROWS), index: new Int16Array(COARSE_COLS * COARSE_ROWS) };
        for (let j = 0; j < COARSE_ROWS; j += 1) {
            for (let i = 0; i < COARSE_COLS; i += 1) {
                const near = onTrack(AREA.x + i * CELL, AREA.z + j * CELL, 0, COUNT, 2);
                coarse.gap[j * COARSE_COLS + i] = near.d;
                coarse.index[j * COARSE_COLS + i] = near.index;
            }
        }
    }
    const u = (x - AREA.x) / CELL;
    const v = (z - AREA.z) / CELL;
    const i = Math.round(u);
    const j = Math.round(v);
    if (i < 0 || j < 0 || i >= COARSE_COLS || j >= COARSE_ROWS) return 60;
    const k = j * COARSE_COLS + i;
    if (coarse.gap[k] > 19) {
        // longe da pista basta a média entre os quatro cantos da grade
        const a = Math.max(0, Math.min(COARSE_COLS - 2, Math.floor(u)));
        const b = Math.max(0, Math.min(COARSE_ROWS - 2, Math.floor(v)));
        const fu = u - a;
        const fv = v - b;
        const c = b * COARSE_COLS + a;
        const { gap } = coarse;
        return (gap[c] * (1 - fu) + gap[c + 1] * fu) * (1 - fv) + (gap[c + COARSE_COLS] * (1 - fu) + gap[c + COARSE_COLS + 1] * fu) * fv;
    }
    return onTrack(x, z, coarse.index[k] - 12, coarse.index[k] + 13).d;
}

/* ---------- Terra, água e caminhos: trechos [x0, z0, x1, z1, raio] ---------- */
const LAND = [
    [-84, 2, 72, 2, 17], [0, -58, 0, 62, 13], [-2, 0, 6, 0, 23], [0, -44, 0, -34, 20], [24, 24, 40, 28, 15], [-6, 56, 10, 57, 20],
    [35, -50, 35, -22, 13], [58, -14, 76, -10, 15], [84, 6, 88, 10, 10], [4, 24, 24, 27, 8], [-60, 20, -40, 20, 12], [-70, -36, -40, -30, 12], [-46, 52, -34, 50, 9],
    // ilhotas
    [79, -52, 82, -52, 9.5], [98, -34, 100, -32, 5], [62, 58, 72, 56, 9], [96, 40, 98, 44, 7], [-88, 62, -78, 66, 7.5], [-112, -78, -108, -76, 6], [14, -84, 20, -84, 6]
];
const WATER = [
    // canal que corta a pista, lago do norte e o braço que o alimenta
    [-122, -24, -82, -24, 2.5], [-82, -24, -70, -27, 3], [-66, -29, -56, -28, 6.6],
    // lago da experiência, riacho das competências, canal do contato
    [-78, 12.6, -58, 13, 3.4], [30, -14.5, 12, -17.6, 2.6], [12, -17.6, -7, -16.4, 2.3], [52, 41, 26, 43, 4], [26, 43, -7, 41.6, 2.5],
    // enseadas
    [52, 14, 62, 20, 4.4], [-50, -66, -62, -76, 8], [22, -62, 18, -70, 6], [-36, 62, -28, 66, 4]
];
const PATHS = [
    // casa, projetos
    [-4, -2.5, 6, -2.5, 9.6], [6, 4, 26, 3.4, 5], [26, 3.4, 42, -1.6, 5], [42, -1.6, 58, 3.4, 5], [58, 3.4, 74, -1.6, 5], [74, -1.6, 82, 4, 5.4],
    // experiência
    [-8, 4, -30, 4, 4.6], [-30, 4, -40, 0.4, 5.2], [-40, 0.4, -56, -4.6, 5.2], [-56, -4.6, -72, 0.4, 5.2], [-72, 0.4, -85, -4.6, 5.6],
    // paddock
    [-34, 4, -38, 18, 3.4], [-38, 21.5, -80, 23, 5.6],
    // competências, boliche
    [0, -8, 0, -26, 4.4], [0, -52, 0, -30, 11.6], [8, -31, 26, -24, 3.6], [26, -23, 44, -23, 5.4], [35, -52, 35, -24, 5.4],
    // educação, contato
    [5, 6, 13, 24, 3.8], [13, 25, 24, 27.6, 4], [27, 27, 31, 27, 7], [1, 10, 1, 56, 4], [-9, 57, 11, 57, 9.4], [1, 60, 1, 76, 4],
    // farol
    [82, 0, 79.6, -30, 3.6], [79, -46, 81, -50, 5.4]
];
/* Canteiros de grama no meio dos caminhos: [x, z, raio] */
const BEDS = [[-5, 3.2, 2.7], [11, -5.6, 2.6], [-10.5, -6, 2.6], [6.4, 12.4, 1.9], [-1.6, 30, 1.4], [20, 8.4, 1.6], [-60, 21, 1.8]];

/* Pontes: [x, z, ângulo, comprimento, largura]. Em cima delas não se afunda. */
export const BRIDGES = [
    [0, -16.8, Math.PI / 2, 10, 6], [1, 41.9, Math.PI / 2, 10.4, 6], [-95.3, -24, Math.PI / 2, 10.4, 4.6], [79, -36, Math.PI / 2, 21, 5],
    // píer: só tem rampa do lado da terra
    [1, 80.4, -Math.PI / 2, 14, 4.4, true]
];
export function onBridge(x, z) {
    return BRIDGES.some(([bx, bz, turn, long, wide]) => {
        const dx = x - bx;
        const dz = z - bz;
        const along = dx * Math.cos(turn) - dz * Math.sin(turn);
        const across = dx * Math.sin(turn) + dz * Math.cos(turn);
        return Math.abs(along) < long / 2 + 0.6 && Math.abs(across) < wide / 2 + 0.5;
    });
}

/* Metros para dentro da união dos trechos (negativo fora) */
const pack = list => Float64Array.from(list.flatMap(([x0, z0, x1, z1, r]) => {
    const dx = x1 - x0;
    const dz = z1 - z0;
    return [x0, z0, dx, dz, r, dx * dx + dz * dz ? 1 / (dx * dx + dz * dz) : 0];
}));
const land = pack(LAND);
const water = pack(WATER);
const paths = pack(PATHS);
function inside(list, x, z) {
    let best = -Infinity;
    for (let i = 0; i < list.length; i += 6) {
        const px = x - list[i];
        const pz = z - list[i + 1];
        let t = (px * list[i + 2] + pz * list[i + 3]) * list[i + 5];
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        const ex = px - list[i + 2] * t;
        const ez = pz - list[i + 3] * t;
        const d = list[i + 4] - Math.sqrt(ex * ex + ez * ez);
        if (d > best) best = d;
    }
    return best;
}

/* Metros até a margem: positivo em terra, negativo na água */
export function shoreAt(x, z, gap = trackGap(x, z)) {
    const solid = inside(land, x, z);
    if (solid < -13 && gap > 32) return solid;      // alto-mar: não precisa de detalhe
    const wave = (noise(x * 0.085 + 9, z * 0.085) - 0.5) * 9 + (noise(x * 0.31, z * 0.31 + 5) - 0.5) * 1.6;
    const ground = Math.max(solid + wave, 12.5 - gap + wave * 0.55);
    let wet = inside(water, x, z);
    if (wet < -14) return ground;
    // perto da pista a água respeita o asfalto, menos onde o canal passa de propósito
    const canal = Math.abs(z - JUMP.z) < 6 && x < -80;
    wet += (noise(x * 0.24 + 60, z * 0.24) - 0.5) * (canal ? 0.8 : 2.2);
    if (!canal) wet = Math.min(wet, gap - TRACK_HALF - KERB - 1.6);
    return Math.min(ground, -wet);
}

/* Metros para dentro da grama: positivo onde ela cresce */
export function grassAt(x, z, gap = trackGap(x, z), shore = shoreAt(x, z, gap)) {
    const room = Math.min(shore - 2, gap - TRACK_HALF - KERB - 1);
    if (room < -3) return room;
    let turf = -inside(paths, x, z) - (noise(x * 0.4 + 3, z * 0.4) - 0.5) * 1.6 - (noise(x * 0.12, z * 0.12 + 40) - 0.5) * 3.2;
    for (let i = 0; i < BEDS.length; i += 1) {
        const [bx, bz, r] = BEDS[i];
        const d = r - Math.sqrt((x - bx) * (x - bx) + (z - bz) * (z - bz));
        if (d + 0.55 > turf) turf = Math.max(turf, d + (noise(x * 0.8, z * 0.8) - 0.5) * 1.1);
    }
    return Math.min(turf, room);
}

/* ---------- Lampiões: [x, z] ---------- */
export const POSTS = [
    [-4, 6.8], [14.6, -2.2], [-13, -3.4], [35, -4.6], [49.6, -9.6], [65, -4.6], [80, -7], [-31.4, -4.4], [-46.6, -9], [-63, -10.6], [-78.4, -9],
    [5.6, 18.4], [-3.6, 34], [6, 49.6], [6, -13], [-10.6, -28], [11, -51], [18, 22], [36.4, 23], [-9, 50.6], [17.4, 51], [27.6, -20], [42.6, -29], [84, -21.6],
    [-37, 25.6], [-82.4, 16]
];
export const LANTERNS = [
    [7, -9.4], [-7.4, -10], [-8, 11.6], [21, 9.4], [36, 6.6], [50.4, 2.8], [66.4, 7.8], [-34, 9.6], [-49, 3.4], [-64, 4.6], [-79, 5.4], [-10.4, -44], [9.8, -28],
    [22, 32.6], [-10.6, 65], [14, 65], [-4.4, 24], [28.4, -36], [74, -14], [75.4, -47], [-1.4, 73]
];
