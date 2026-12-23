/* Acabamento da imagem (qualidade alta): brilho nas luzes e desfoque de
   miniatura em cima e embaixo. A cena é desenhada numa imagem intermediária
   com cores acima do branco, e o que passa do branco é o que brilha. */
import { THREE } from './vendor/libs.js';
import { shared } from './base.js';

const stage = new THREE.Scene();
const lens = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
sheet.frustumCulled = false;
stage.add(sheet);

const VERTEX = 'varying vec2 vUv;\nvoid main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const filter = (fragmentShader, uniforms, extra) => new THREE.ShaderMaterial({
    vertexShader: VERTEX, fragmentShader: `varying vec2 vUv;\n${fragmentShader}`, uniforms,
    depthTest: false, depthWrite: false, ...extra
});

const shrink = filter(/* glsl */`
    uniform sampler2D tMap; uniform vec2 uTexel; uniform float uCut;
    void main() {
        vec3 c = texture2D(tMap, vUv + uTexel * vec2(-1.0, -1.0)).rgb + texture2D(tMap, vUv + uTexel * vec2(1.0, -1.0)).rgb
            + texture2D(tMap, vUv + uTexel * vec2(-1.0, 1.0)).rgb + texture2D(tMap, vUv + uTexel * vec2(1.0, 1.0)).rgb;
        c *= 0.25;
        if (uCut > 0.0) {
            float top = max(c.r, max(c.g, c.b));
            c *= smoothstep(uCut, uCut + 0.9, top);
            c = min(c, vec3(6.0));
        }
        gl_FragColor = vec4(c, 1.0);
    }`, { tMap: { value: null }, uTexel: { value: new THREE.Vector2() }, uCut: { value: 0 } });

const grow = extra => filter(/* glsl */`
    uniform sampler2D tMap; uniform vec2 uTexel; uniform float uGain;
    void main() {
        vec4 d = uTexel.xyxy * vec4(1.0, 1.0, -1.0, 0.0);
        vec3 c = texture2D(tMap, vUv - d.xy).rgb + texture2D(tMap, vUv - d.wy).rgb * 2.0 + texture2D(tMap, vUv - d.zy).rgb
            + texture2D(tMap, vUv + d.zw).rgb * 2.0 + texture2D(tMap, vUv).rgb * 4.0 + texture2D(tMap, vUv + d.xw).rgb * 2.0
            + texture2D(tMap, vUv + d.zy).rgb + texture2D(tMap, vUv + d.wy).rgb * 2.0 + texture2D(tMap, vUv + d.xy).rgb;
        gl_FragColor = vec4(c * uGain / 16.0, 1.0);
    }`, { tMap: { value: null }, uTexel: { value: new THREE.Vector2() }, uGain: { value: 1 } }, extra);
const growAdd = grow({ blending: THREE.AdditiveBlending, transparent: true });
const growPlain = grow({});

const finish = filter(/* glsl */`
    uniform sampler2D tMap, tGlow, tSoft; uniform float uTime, uBlur;
    void main() {
        vec3 c = texture2D(tMap, vUv).rgb;
        float edge = max(smoothstep(0.8, 1.08, vUv.y) * 0.9, (1.0 - smoothstep(-0.08, 0.12, vUv.y)) * 0.8);
        c = mix(c, texture2D(tSoft, vUv).rgb, edge * uBlur);
        c += texture2D(tGlow, vUv).rgb * 0.5;
        vec2 q = (vUv - 0.5) * vec2(1.15, 1.0);
        c *= 1.0 - 0.42 * dot(q, q);
        c = clamp(c, 0.0, 1.0);
        c = mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
        // um grão quase invisível desfaz as faixas dos degradês escuros
        c += (fract(sin(dot(gl_FragCoord.xy + fract(uTime) * 61.0, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 200.0;
        gl_FragColor = vec4(c, 1.0);
    }`, { tMap: { value: null }, tGlow: { value: null }, tSoft: { value: null }, uTime: shared.uTime, uBlur: { value: 1 } });

const LEVELS = 5;
export const post = { on: false, main: null, glow: [], soft: [], blur: finish.uniforms.uBlur };

const sheetOf = (w, h, options) => new THREE.WebGLRenderTarget(Math.max(2, Math.round(w)), Math.max(2, Math.round(h)), {
    type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, ...options
});

export function sizePost(w, h) {
    if (!post.on) return;
    if (!post.main) {
        post.main = sheetOf(w, h, { depthBuffer: true, samples: 4 });
        for (let i = 1; i <= LEVELS; i += 1) post.glow.push(sheetOf(w / 2 ** i, h / 2 ** i));
        for (let i = 1; i <= 3; i += 1) post.soft.push(sheetOf(w / 2 ** i, h / 2 ** i));
        return;
    }
    if (post.main.width === Math.round(w) && post.main.height === Math.round(h)) return;
    post.main.setSize(Math.round(w), Math.round(h));
    [post.glow, post.soft].forEach(list => list.forEach((t, i) => t.setSize(Math.max(2, Math.round(w / 2 ** (i + 1))), Math.max(2, Math.round(h / 2 ** (i + 1))))));
}

export function turnPost(on) {
    post.on = on;
    if (on || !post.main) return;
    [post.main, ...post.glow, ...post.soft].forEach(t => t.dispose());
    post.main = null;
    post.glow = [];
    post.soft = [];
}

export function draw(renderer, scene, camera) {
    shared.uLinear.value = post.on ? 1 : 0;
    if (!post.on) {
        renderer.setRenderTarget(null);
        renderer.render(scene, camera);
        return;
    }
    const run = (material, from, to) => {
        const u = material.uniforms;
        if (u.tMap) u.tMap.value = from.texture;
        if (u.uTexel) u.uTexel.value.set(1 / from.width, 1 / from.height);
        sheet.material = material;
        renderer.setRenderTarget(to);
        renderer.render(stage, lens);
    };
    renderer.setRenderTarget(post.main);
    renderer.render(scene, camera);

    const { glow, soft } = post;
    shrink.uniforms.uCut.value = 1.05;
    run(shrink, post.main, glow[0]);
    shrink.uniforms.uCut.value = 0;
    for (let i = 1; i < LEVELS; i += 1) run(shrink, glow[i - 1], glow[i]);
    renderer.autoClear = false;
    for (let i = LEVELS - 1; i > 0; i -= 1) run(growAdd, glow[i], glow[i - 1]);
    renderer.autoClear = true;

    run(shrink, post.main, soft[0]);
    run(shrink, soft[0], soft[1]);
    run(shrink, soft[1], soft[2]);
    run(growPlain, soft[2], soft[1]);

    finish.uniforms.tGlow.value = glow[0].texture;
    finish.uniforms.tSoft.value = soft[1].texture;
    run(finish, post.main, null);
}
