/* Peças comuns do cenário: valores que todos os materiais compartilham, o
   efeito de "revelar" o mundo a partir de um círculo e ajudantes de modelagem. */
import { THREE } from './vendor/libs.js';
import { AREA } from './mapa.js';

export const COARSE = window.matchMedia('(pointer: coarse)').matches;
export const CALM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, k) => a + (b - a) * k;

export const scene = new THREE.Scene();

/* Lidos por todos os materiais a cada quadro */
export const shared = {
    uTime: { value: 0 },
    uReveal: { value: 0 },                           // raio já revelado
    uCenter: { value: new THREE.Vector2(0, 5) },     // centro do círculo de luz
    uNight: { value: 1 },                            // 1 = noite, 0 = dia
    uCar: { value: new THREE.Vector4(0, 5, 1, 0) },  // x, z e direção do carro
    uFocus: { value: new THREE.Vector2() },          // centro do campo de grama
    uRight: { value: new THREE.Vector2(1, 0) },      // direita da câmera no chão
    uField: { value: new THREE.Vector2(68, 68) },    // tamanho do campo de grama, no rumo da câmera
    uTerrain: { value: null },                       // grama, margem, distância da pista, luz dos lampiões
    uTrail: { value: null },                         // marcas de pneu: amassado, borracha
    uBlast: { value: new THREE.Vector4(0, 0, 0, 0) },// clarão de explosão: x, z, -, força
    uLinear: { value: 0 }                            // 1 quando a imagem ainda passa pelo acabamento
};

export const GLSL = /* glsl */`
    uniform float uTime, uReveal, uNight, uLinear;
    uniform vec2 uCenter, uFocus, uRight, uField;
    uniform vec4 uCar, uBlast;
    uniform sampler2D uTerrain, uTrail;
    varying vec3 vW;
    vec4 terrain(vec2 p) {
        return texture2D(uTerrain, (p - vec2(${AREA.x.toFixed(1)}, ${AREA.z.toFixed(1)})) / vec2(${AREA.w.toFixed(1)}, ${AREA.h.toFixed(1)}));
    }
    vec4 trail(vec2 p) {
        return texture2D(uTrail, (p - vec2(${AREA.x.toFixed(1)}, ${AREA.z.toFixed(1)})) / vec2(${AREA.w.toFixed(1)}, ${AREA.h.toFixed(1)}));
    }
    // cores escolhidas "de olho" valem tanto na tela quanto na imagem intermediária
    vec3 eye(vec3 c) { return mix(c, pow(c, vec3(2.2)), uLinear); }
    float dot21(vec2 p) {
        vec3 q = fract(vec3(p.xyx) * 0.1031);
        q += dot(q, q.yzx + 33.33);
        return fract((q.x + q.y) * q.z);
    }
    float grain(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(dot21(i), dot21(i + vec2(1.0, 0.0)), f.x), mix(dot21(i + vec2(0.0, 1.0)), dot21(i + 1.0), f.x), f.y);
    }
`;

/* Luz quente dos lampiões, farol e brilho sob o carro: contas baratas no lugar de luzes de verdade */
const NIGHT_LIGHTS = /* glsl */`
    {
        float low = exp(-max(vW.y, 0.0) * 0.3);
        vec2 off = vW.xz - uCar.xy;
        float ahead = dot(off, uCar.zw);
        float side = abs(dot(off, vec2(-uCar.w, uCar.z)));
        float beam = smoothstep(1.2, 3.4, ahead) * (1.0 - smoothstep(4.0, 15.0, ahead)) * (1.0 - smoothstep(0.35, 1.0, side / (0.6 + ahead * 0.34)));
        float under = exp(-dot(off, off) * 0.34);
        vec3 extra = vec3(1.0, 0.47, 0.1) * terrain(vW.xz).a * 0.85 * low
            + vec3(1.0, 0.78, 0.5) * beam * 0.3 * low + vec3(0.62, 0.55, 0.85) * under * 0.42;
        extra *= uNight;
        vec2 burst = vW.xz - uBlast.xy;
        extra += vec3(1.0, 0.42, 0.1) * uBlast.w * exp(-dot(burst, burst) * 0.045) * low;
        gl_FragColor.rgb += diffuseColor.rgb * extra;
    }
`;

const RIM = /* glsl */`
    {
        float rough = grain(vW.xz * 3.1 + vec2(vW.y * 4.0, uTime * 1.5));
        float line = smoothstep(-0.1 - rough * 0.55 * min(max(vW.y, 0.0), 1.0), -0.04, rim);
        gl_FragColor.rgb += eye(vec3(0.5, 0.24, 1.0) * exp(rim * 1.5) * 0.4);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, eye(vec3(0.96, 0.9, 1.0)) * (1.0 + uLinear * 0.45), line);
    }
`;

/* Veste um material do three com a revelação, as luzes da noite e, se
   houver, trechos próprios: vertex (posição), normal, color (cor) e head. */
export function dress(material, { vertex = '', normal = '', color = '', head = '', lit = true, reveal = true } = {}) {
    const flat = '#include <normal_fragment_begin>';
    material.onBeforeCompile = shader => {
        Object.assign(shader.uniforms, shared);
        shader.vertexShader = shader.vertexShader
            .replace('#include <common>', `#include <common>\n${GLSL}${head}`)
            .replace('#include <beginnormal_vertex>', normal || '#include <beginnormal_vertex>')
            .replace('#include <begin_vertex>', `#include <begin_vertex>\n${vertex}`)
            .replace('#include <project_vertex>', `
                vec4 inWorld = vec4(transformed, 1.0);
                #ifdef USE_INSTANCING
                    inWorld = instanceMatrix * inWorld;
                #endif
                vW = (modelMatrix * inWorld).xyz;
                #include <project_vertex>`);
        shader.fragmentShader = shader.fragmentShader
            .replace('#include <common>', `#define IN_FRAGMENT\n#include <common>\n${GLSL}${head}`)
            .replace('void main() {', reveal ? 'void main() {\nfloat rim = distance(vW.xz, uCenter) - uReveal;\nif (rim > 0.0) discard;' : 'void main() {')
            .replace('#include <color_fragment>', `#include <color_fragment>\n${color}`)
            .replace('#include <opaque_fragment>', `#include <opaque_fragment>\n${lit ? NIGHT_LIGHTS : ''}`)
            .replace('#include <dithering_fragment>', `#include <dithering_fragment>\n${reveal ? RIM : ''}`);
        // folhas: a normal vem da copa, não do lado da folha que está à vista
        if (material.userData.leafy) shader.fragmentShader = shader.fragmentShader.replace(flat, 'vec3 normal = normalize(vNormal);\nvec3 nonPerturbedNormal = normal;');
    };
    material.customProgramCacheKey = () => vertex + normal + color + head + lit + reveal + !!material.userData.leafy;
    return material;
}

export const lambert = (color, extra) => dress(new THREE.MeshLambertMaterial({ color, ...extra }));
export const basic = (color, extra) => dress(new THREE.MeshBasicMaterial({ color, ...extra }), { lit: false });
/* Cor que emite luz: acima de 1 ela transborda e brilha na qualidade alta */
export const shine = (color, power = 1.8, extra) => {
    const material = basic(color, extra);
    material.color.multiplyScalar(power);
    return material;
};

export const MAT = {
    white: lambert(0xf6f1ff),
    cyan: lambert(0x4ce6f2),
    ink: lambert(0x1a1426),
    grey: lambert(0x8f84ab),
    violet: lambert(0x5a1fc0),
    lilac: lambert(0xb98aff),
    wood: lambert(0x7a4a5c),
    red: lambert(0xff3d5c),
    glow: shine(0x9df6ff, 1.5),
    neon: shine(0x4ce6f2, 1.7),
    brand: lambert(0x9b49f5, { emissive: 0x3a1470 }),
    brandBack: lambert(0x4ce6f2, { emissive: 0x0d4a55 })
};

/* ---------- Modelagem ---------- */
function add(parent, geometry, material, x, y, z, rot) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    if (rot) mesh.rotation.set(...rot);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
}
export const block = (parent, mat, sx, sy, sz, x, y, z, rot) => add(parent, new THREE.BoxGeometry(sx, sy, sz), mat, x, y, z, rot);
export const tube = (parent, mat, r, len, x, y, z, rot, seg = 20) => add(parent, new THREE.CylinderGeometry(r, r, len, seg), mat, x, y, z, rot);
export const cone = (parent, mat, r, len, x, y, z, rot, seg = 4) => add(parent, new THREE.ConeGeometry(r, len, seg), mat, x, y, z, rot);
export const rock = (parent, mat, r, x, y, z, rot, detail = 0) => add(parent, new THREE.IcosahedronGeometry(r, detail), mat, x, y, z, rot);

/* Forma 2D (x, y) com espessura em z, centralizada */
export function extrude(parent, mat, shape, depth, options = {}) {
    const outline = Array.isArray(shape) ? new THREE.Shape(shape.map(p => new THREE.Vector2(...p))) : shape;
    const geo = new THREE.ExtrudeGeometry(outline, { depth, bevelEnabled: false, ...options });
    geo.translate(0, 0, -depth / 2);
    return add(parent, geo, mat, 0, 0, 0);
}

/* O "L" da marca: a mesma forma do img/logo.svg, com "high" metros de altura */
export function brandShape(high) {
    const k = high / 88;
    const s = new THREE.Shape();
    s.moveTo(0, 88 * k);
    s.lineTo(25 * k, 88 * k);
    s.lineTo(25 * k, 33 * k);
    s.absarc(33 * k, 33 * k, 8 * k, Math.PI, Math.PI * 1.5, false);
    s.lineTo(55 * k, 25 * k);
    s.lineTo(55 * k, 0);
    s.lineTo(29 * k, 0);
    s.absarc(29 * k, 29 * k, 29 * k, -Math.PI / 2, -Math.PI, true);
    s.closePath();
    return s;
}

export function texture(canvas) {
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
}

/* Junta todas as malhas de um grupo em no máximo duas (uma iluminada e uma
   que brilha), com a cor gravada nos vértices: muito menos trabalho por quadro. */
const packed = dress(new THREE.MeshLambertMaterial({ vertexColors: true }));
const packedGlow = dress(new THREE.MeshBasicMaterial({ vertexColors: true }), { lit: false });
export function bake(group, glowMaterial = packedGlow) {
    group.updateMatrixWorld(true);
    const home = group.matrixWorld.clone().invert();
    const piles = [packed, glowMaterial].map(material => ({ material, position: [], normal: [], color: [] }));
    group.traverse(o => {
        if (!o.isMesh || Array.isArray(o.material) || o.material.map) return;
        const pile = piles[o.material.isMeshBasicMaterial ? 1 : 0];
        const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
        geo.applyMatrix4(home.clone().multiply(o.matrixWorld));
        const { position, normal } = geo.attributes;
        const { r, g, b } = o.material.color;
        for (let i = 0; i < position.array.length; i += 1) {
            pile.position.push(position.array[i]);
            pile.normal.push(normal.array[i]);
        }
        for (let i = 0; i < position.count; i += 1) pile.color.push(r, g, b);
    });
    return piles.filter(p => p.position.length).map(({ material, ...data }) => {
        const geometry = new THREE.BufferGeometry();
        Object.entries(data).forEach(([name, values]) => geometry.setAttribute(name, new THREE.Float32BufferAttribute(values, 3)));
        return { geometry, material };
    });
}

/* Troca o conteúdo de um grupo parado pela versão compacta; o que tem imagem continua como está */
export function settle(group) {
    const parts = bake(group);
    const keep = [];
    group.traverse(o => { if (o.isMesh && (Array.isArray(o.material) || o.material.map)) keep.push(o); });
    const loose = keep.filter(o => o.parent === group);
    group.clear();
    loose.forEach(o => group.add(o));
    parts.forEach(({ geometry, material }) => add(group, geometry, material, 0, 0, 0));
    return group;
}

/* Só entram no desenho as copas perto da câmera; a lista é refeita quando ela anda */
const crowds = [];
const gathered = { x: Infinity, z: Infinity, reach: 0 };
export function gather(x, z, reach) {
    if (Math.hypot(x - gathered.x, z - gathered.z) < 5 && Math.abs(reach - gathered.reach) < 6) return;
    Object.assign(gathered, { x, z, reach });
    crowds.forEach(({ mesh, spots, matrix, tint }) => {
        let n = 0;
        spots.forEach((s, i) => {
            if ((s.x - x) ** 2 + (s.z - z) ** 2 > reach * reach) return;
            mesh.instanceMatrix.array.set(matrix.subarray(i * 16, i * 16 + 16), n * 16);
            if (tint) mesh.instanceColor.array.set(tint.subarray(i * 3, i * 3 + 3), n * 3);
            n += 1;
        });
        mesh.count = n;
        mesh.instanceMatrix.needsUpdate = true;
        if (tint) mesh.instanceColor.needsUpdate = true;
    });
}

/* Repete um modelo em vários lugares: [{ x, z, y, turn, size, color }] */
const dummy = new THREE.Object3D();
export function scatter(parts, spots, { cast = true, receive = true, crowd = false } = {}) {
    return parts.map(({ geometry, material }) => {
        const mesh = new THREE.InstancedMesh(geometry, material, spots.length);
        spots.forEach((s, i) => {
            dummy.position.set(s.x, s.y || 0, s.z);
            dummy.rotation.set(s.tilt || 0, s.turn || 0, 0);
            if (Array.isArray(s.size)) dummy.scale.set(...s.size);
            else dummy.scale.setScalar(s.size || 1);
            dummy.updateMatrix();
            mesh.setMatrixAt(i, dummy.matrix);
            if (s.color) mesh.setColorAt(i, s.color);
        });
        mesh.castShadow = cast;
        mesh.receiveShadow = receive;
        mesh.frustumCulled = false;
        scene.add(mesh);
        if (crowd) crowds.push({ mesh, spots, matrix: mesh.instanceMatrix.array.slice(), tint: mesh.instanceColor && mesh.instanceColor.array.slice() });
        return mesh;
    });
}
