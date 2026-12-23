/* Chão, água, grama, marcas de pneu e o "vazio" que aparece antes de o mundo se revelar */
import { THREE } from './vendor/libs.js';
import { AREA, LANTERNS, POSTS, dice, grassAt, shoreAt, trackGap } from './mapa.js';
import { COARSE, dress, scene, shared } from './base.js';

const COLS = 640;
const ROWS = Math.round(COLS * AREA.h / AREA.w);
const glsl = hex => {
    const { r, g, b } = new THREE.Color(hex);
    return `vec3(${r.toFixed(4)}, ${g.toFixed(4)}, ${b.toFixed(4)})`;
};

/* Guarda numa imagem o que mapa.js calcula, para a placa de vídeo consultar:
   vermelho = metros para dentro da grama, verde = metros até a margem,
   azul = distância da pista, alfa = luz dos lampiões. */
export async function measureTerrain(pause) {
    const data = new Float32Array(COLS * ROWS * 4);
    const dx = AREA.w / COLS;
    const dz = AREA.h / ROWS;
    for (let j = 0; j < ROWS; j += 1) {
        for (let i = 0; i < COLS; i += 1) {
            const x = AREA.x + (i + 0.5) * dx;
            const z = AREA.z + (j + 0.5) * dz;
            const gap = trackGap(x, z);
            const shore = shoreAt(x, z, gap);
            const k = (j * COLS + i) * 4;
            data[k] = grassAt(x, z, gap, shore);
            data[k + 1] = shore;
            data[k + 2] = gap;
        }
        if (j % 40 === 39) await pause(j / ROWS);
    }
    [...POSTS.map(p => [...p, 8.5, 1]), ...LANTERNS.map(p => [...p, 5, 0.75])].forEach(([lx, lz, reach, power]) => {
        const i0 = Math.max(0, Math.floor((lx - reach - AREA.x) / dx));
        const i1 = Math.min(COLS - 1, Math.ceil((lx + reach - AREA.x) / dx));
        const j0 = Math.max(0, Math.floor((lz - reach - AREA.z) / dz));
        const j1 = Math.min(ROWS - 1, Math.ceil((lz + reach - AREA.z) / dz));
        for (let j = j0; j <= j1; j += 1) {
            for (let i = i0; i <= i1; i += 1) {
                const d = Math.hypot(AREA.x + (i + 0.5) * dx - lx, AREA.z + (j + 0.5) * dz - lz) / reach;
                if (d < 1) data[(j * COLS + i) * 4 + 3] += power * (1 - d) ** 2.2;
            }
        }
    });
    const half = new Uint16Array(data.length);
    for (let i = 0; i < data.length; i += 1) half[i] = THREE.DataUtils.toHalfFloat(data[i]);
    const map = new THREE.DataTexture(half, COLS, ROWS, THREE.RGBAFormat, THREE.HalfFloatType);
    map.minFilter = map.magFilter = THREE.LinearFilter;
    map.needsUpdate = true;
    shared.uTerrain.value = map;
}

/* ---------- Marcas de pneu ----------
   Um "carimbo" por roda e por quadro, numa imagem que cobre a ilha inteira:
   vermelho = chão amassado, verde = borracha no asfalto. Some aos poucos. */
const STAMPS = 8;
export const marks = { target: null, count: 0, fade: 0 };
let stampScene;
let stampLens;
let stampGeo;
let fadeSheet;
let stampMesh;

function openMarks() {
    const wide = COARSE ? 1024 : 1888;
    marks.target = new THREE.WebGLRenderTarget(wide, Math.round(wide * AREA.h / AREA.w), { depthBuffer: false });
    shared.uTrail.value = marks.target.texture;
    stampScene = new THREE.Scene();
    stampLens = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    stampGeo = new THREE.BufferGeometry();
    stampGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(STAMPS * 18), 3).setUsage(THREE.DynamicDrawUsage));
    stampGeo.setAttribute('mark', new THREE.BufferAttribute(new Float32Array(STAMPS * 18), 3).setUsage(THREE.DynamicDrawUsage));
    stampMesh = new THREE.Mesh(stampGeo, new THREE.ShaderMaterial({
        depthTest: false, depthWrite: false, transparent: true, side: THREE.DoubleSide,
        blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
        vertexShader: 'attribute vec3 mark;\nvarying vec3 vMark;\nvoid main() { vMark = mark; gl_Position = vec4(position.xy, 0.0, 1.0); }',
        fragmentShader: 'varying vec3 vMark;\nvoid main() { float a = 1.0 - smoothstep(0.45, 1.0, abs(vMark.x)); gl_FragColor = vec4(vMark.y * a, vMark.z * a, 0.0, 1.0); }'
    }));
    stampMesh.frustumCulled = false;
    fadeSheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
        depthTest: false, depthWrite: false, transparent: true,
        blending: THREE.CustomBlending, blendEquation: THREE.ReverseSubtractEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
        vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }',
        fragmentShader: 'void main() { gl_FragColor = vec4(vec3(1.0 / 255.0), 0.0); }'
    }));
    fadeSheet.frustumCulled = false;
    stampScene.add(fadeSheet, stampMesh);
}

/* Marca o trecho de (ax, az) a (bx, bz) */
export function stamp(ax, az, bx, bz, wide, press, rubber) {
    if (marks.count >= STAMPS) return;
    const len = Math.hypot(bx - ax, bz - az);
    if (len < 0.004 || len > 3) return;
    const ux = (bx - ax) / len;
    const uz = (bz - az) / len;
    const px = -uz * wide;
    const pz = ux * wide;
    const over = 0.12;
    const sx = 2 / AREA.w;
    const sz = 2 / AREA.h;
    const at = (x, z) => [(x - AREA.x) * sx - 1, (z - AREA.z) * sz - 1, 0];
    const a = at(ax - ux * over + px, az - uz * over + pz);
    const b = at(ax - ux * over - px, az - uz * over - pz);
    const c = at(bx + ux * over + px, bz + uz * over + pz);
    const d = at(bx + ux * over - px, bz + uz * over - pz);
    stampGeo.attributes.position.array.set([...a, ...b, ...c, ...b, ...d, ...c], marks.count * 18);
    const l = [1, press, rubber];
    const r = [-1, press, rubber];
    stampGeo.attributes.mark.array.set([...l, ...r, ...l, ...r, ...r, ...l], marks.count * 18);
    marks.count += 1;
}

export function printMarks(renderer, dt) {
    marks.fade += dt;
    const fading = marks.fade > 0.45;
    if (!marks.count && !fading) return;
    if (fading) marks.fade = 0;
    fadeSheet.visible = fading;
    stampMesh.visible = marks.count > 0;
    stampGeo.setDrawRange(0, marks.count * 6);
    stampGeo.attributes.position.needsUpdate = stampGeo.attributes.mark.needsUpdate = true;
    renderer.autoClear = false;
    renderer.setRenderTarget(marks.target);
    renderer.render(stampScene, stampLens);
    renderer.setRenderTarget(null);
    renderer.autoClear = true;
    marks.count = 0;
}

export function wipeMarks(renderer) {
    renderer.setRenderTarget(marks.target);
    renderer.clear();
    renderer.setRenderTarget(null);
}

/* ---------- Chão e água ---------- */
const TURF = `mix(${glsl('#8c8a3e')}, ${glsl('#b0963f')}, grain(vW.xz * 0.35))`;
const SAND = `mix(${glsl('#ffbe92')}, ${glsl('#f4a382')}, grain(vW.xz * 0.3))`;
const GROUND = /* glsl */`
    vec4 here = terrain(vW.xz);
    vec4 mark = trail(vW.xz);
    float soft = grain(vW.xz * 0.3);
    float fine = grain(vW.xz * 1.9);

    vec3 sand = ${SAND};
    vec2 tile = abs(fract(mat2(0.8, 0.6, -0.6, 0.8) * vW.xz / 1.9) - 0.5);
    float joint = smoothstep(0.465, 0.49, max(tile.x, tile.y)) * smoothstep(0.42, 0.62, grain(vW.xz * 0.14 + 7.0));
    sand *= (1.0 - joint * 0.13) * (0.95 + fine * 0.08) * (1.0 - mark.r * 0.2);

    float inTurf = smoothstep(-0.2, 0.3, here.r + (fine - 0.5) * 0.7);
    vec3 land = mix(sand, mix(${TURF} * 0.74, sand * 0.92, mark.r * 0.7), inTurf);
    land *= mix(0.6, 1.0, smoothstep(0.0, 1.3, here.g + (fine - 0.5) * 0.5));

    float deep = -here.g + sin(uTime * 0.8 + soft * 7.0) * 0.1;
    vec3 water = mix(${glsl('#79e0d0')}, ${glsl('#3f9fc0')}, smoothstep(0.0, 2.6, deep));
    water = mix(water, ${glsl('#1b4a7c')}, smoothstep(1.6, 9.0, deep));
    float wave = fract((deep + grain(vW.xz * 0.2 + uTime * 0.09) * 3.2) / 3.3 - uTime * 0.09);
    float stroke = smoothstep(0.5, 0.72, grain(vW.xz * 0.36 + vec2(uTime * 0.06, 3.0)));
    float crest = 1.0 - smoothstep(0.01, 0.016, abs(wave - 0.5) - stroke * 0.035);
    crest *= step(0.001, stroke) * (1.0 - smoothstep(3.0, 12.0, deep));
    crest = max(crest, 1.0 - smoothstep(0.12, 0.3, deep + (fine - 0.5) * 0.24));
    water = mix(water, vec3(1.0), crest * 0.88);

    diffuseColor.rgb = mix(land, water, smoothstep(-0.05, 0.05, deep));
`;

/* ---------- Grama ---------- */
const HEAD = '#ifndef IN_FRAGMENT\nattribute vec2 blade;\n#endif\nvarying float vTip;\nvarying float vKind;\n';
const BLADE = /* glsl */`
    // cada folha tem lugar fixo; as que saem de um lado do campo voltam pelo outro
    mat2 view = mat2(uRight, vec2(-uRight.y, uRight.x));
    vec2 cell = mod(position.xz * uField - uFocus * view + uField * 0.5, uField) - uField * 0.5;
    vec2 foot = uFocus + view * cell;
    vec2 edge = abs(cell) / uField * 2.0;
    vec4 here = terrain(foot);
    float flat_ = trail(foot).r;
    float grow = smoothstep(0.0, 1.2, here.r) * (1.0 - smoothstep(0.84, 1.0, mix(length(edge), max(edge.x, edge.y), step(uField.x + 1.0, uField.y))));
    float tall = grow * (0.55 + 0.75 * blade.y) * (0.72 + 0.62 * grain(foot * 0.27)) * (1.0 - flat_ * 0.86);
    float breeze = sin(uTime * 1.6 + foot.x * 0.33 + foot.y * 0.21) * 0.6 + sin(uTime * 2.9 + foot.x * 0.9 - foot.y * 0.5) * 0.25;
    vec2 push = foot - uCar.xy;
    float near = 1.0 - smoothstep(0.8, 2.1, length(push));
    vec2 lean = vec2(0.2, 0.09) * breeze + (vec2(blade.y, fract(blade.y * 7.31)) - 0.5) * 0.6 + normalize(push + 0.001) * near * 0.9;
    transformed = vec3(foot.x, position.y * tall * (1.0 - near * 0.6), foot.y);
    transformed.xz += uRight * blade.x * step(0.02, grow) * (0.05 + tall * 0.075) + position.y * tall * lean;
    vTip = position.y;
    vKind = fract(blade.y * 13.7);
`;

export const meadow = { mesh: null, count: COARSE ? 24000 : 62000 };
export function thinMeadow(share) { meadow.mesh.geometry.setDrawRange(0, Math.floor(meadow.count * share) * 3); }

function plantMeadow() {
    const { count } = meadow;
    const position = new Float32Array(count * 9);
    const normal = new Float32Array(count * 9);
    const blade = new Float32Array(count * 6);
    const roll = dice(77);
    for (let i = 0; i < count; i += 1) {
        const x = roll();
        const z = roll();
        const kind = roll();
        for (let v = 0; v < 3; v += 1) {
            const k = (i * 3 + v) * 3;
            position[k] = x;
            position[k + 1] = v === 2 ? 1 : 0;
            position[k + 2] = z;
            normal[k + 1] = 1;
            blade[(i * 3 + v) * 2] = v === 0 ? -1 : v === 1 ? 1 : 0;
            blade[(i * 3 + v) * 2 + 1] = kind;
        }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(position, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
    geo.setAttribute('blade', new THREE.BufferAttribute(blade, 2));
    const material = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
    material.userData.leafy = true;
    dress(material, {
        head: HEAD,
        vertex: BLADE,
        color: `vec3 turf = ${TURF};\ndiffuseColor.rgb = mix(turf * 0.62, turf * (1.16 + vKind * 0.3) + 0.03, vTip * vTip);`
    });
    meadow.mesh = new THREE.Mesh(geo, material);
    meadow.mesh.frustumCulled = false;
    meadow.mesh.receiveShadow = true;
    scene.add(meadow.mesh);
}

/* ---------- O vazio: grade de cruzes e o círculo de luz ---------- */
export const intro = { uSize: { value: new THREE.Vector2(1, 1) }, uRing: { value: 5 }, uDraw: { value: 0 }, mesh: null };

export function openVoid() {
    openMarks();
    const material = new THREE.ShaderMaterial({
        uniforms: { ...shared, uSize: intro.uSize, uRing: intro.uRing, uDraw: intro.uDraw },
        depthWrite: false,
        vertexShader: 'varying vec3 vP;\nvoid main() { vP = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }',
        fragmentShader: /* glsl */`
            varying vec3 vP;
            uniform vec2 uCenter, uSize, uRight;
            uniform float uRing, uDraw, uLinear;
            float bar(vec2 d, float arm, float thick, float px) {
                float a = max(d.x - arm, d.y - thick);
                float b = max(d.y - arm, d.x - thick);
                return 1.0 - smoothstep(-px, px, min(a, b));
            }
            void main() {
                vec2 s = gl_FragCoord.xy / uSize;
                vec3 high = mix(vec3(0.03, 0.10, 0.34), vec3(0.24, 0.03, 0.25), smoothstep(0.05, 0.95, s.x));
                vec3 color = mix(vec3(0.085, 0.015, 0.21), high, smoothstep(0.35, 1.15, s.y + abs(s.x - 0.5) * 0.5));

                // a grade fica simétrica para quem olha: 45 graus em relação à câmera
                vec2 r = vP.xz - uCenter;
                vec2 view = vec2(dot(r, uRight), dot(r, vec2(-uRight.y, uRight.x)));
                vec2 q = vec2(view.x + view.y, view.x - view.y) * 0.7071;
                float px = fwidth(q.x) + fwidth(q.y);
                vec2 cell = abs(fract(q / 1.7 + 0.5) - 0.5) * 1.7;
                color = mix(color, vec3(0.24, 0.14, 1.0), bar(cell, 0.17, 0.028, px * 0.5) * 0.9);
                vec2 far = abs(fract(q / 17.0 + 0.5) - 0.5) * 17.0;
                color = mix(color, vec3(0.24, 0.14, 1.0), (1.0 - smoothstep(0.0, px, min(far.x, far.y))) * 0.4);

                // distância até o arco já desenhado (ou até uma das pontas dele)
                float px2 = fwidth(length(r));
                float turn = fract(atan(view.y, view.x) / 6.28318 - 0.36);
                vec2 tail = uRing * vec2(cos(0.36 * 6.28318), sin(0.36 * 6.28318));
                vec2 tip = uRing * vec2(cos((0.36 + uDraw) * 6.28318), sin((0.36 + uDraw) * 6.28318));
                float d = turn <= uDraw || uDraw >= 1.0 ? abs(length(r) - uRing) : min(length(view - tail), length(view - tip));
                float begun = smoothstep(0.0, 0.02, uDraw);
                color += vec3(0.42, 0.2, 0.95) * (exp(-d * 1.7) * 0.62 + exp(-d * 0.5) * 0.2) * begun;
                float line = (1.0 - smoothstep(px2 * 0.9, px2 * 1.9, d)) * begun;
                color = mix(color, vec3(1.0, 0.97, 1.0), line);
                gl_FragColor = vec4(mix(color, pow(max(color, 0.0), vec3(2.2)) * (1.0 + line * 0.5), uLinear), 1.0);
            }`
    });
    intro.mesh = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), material);
    intro.mesh.rotation.x = -Math.PI / 2;
    intro.mesh.position.y = -0.012;
    intro.mesh.renderOrder = -2;
    scene.add(intro.mesh);
}

export function buildTerrain() {
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), dress(new THREE.MeshLambertMaterial(), { color: GROUND }));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    floor.renderOrder = -1;
    scene.add(floor);
    plantMeadow();
}
