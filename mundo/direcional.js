/* Direcional de toque: um anel no chão em volta do carro, no lugar de botões na tela.
   Do anel de dentro até o de fora, a distância do dedo é a força. A fatia acesa vai
   da frente do carro até onde o dedo aponta; nos 90 graus de trás, ele dá ré.
   A ideia vem do portfólio de Bruno Simon; o desenho e as contas são daqui. */
import { THREE } from './vendor/libs.js';
import { CALM, clamp, lerp, scene, shared } from './base.js';

const INNER = 2.5;
const OUTER = 5.2;
const WHITE = new THREE.Color('#ffffff');
const CYAN = new THREE.Color('#4ce6f2');

const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

/* Frente ou ré? "off" é quanto falta girar para o carro ficar alinhado com o dedo. */
export function split(angle, heading) {
    const diff = wrap(angle - heading);
    const back = Math.abs(diff) > Math.PI * 0.75;
    return { back, off: back ? wrap(diff - Math.PI) : diff };
}

const uniforms = {
    uPush: { value: 0 }, uAim: { value: 0 }, uBack: { value: 0 }, uShow: { value: 0 },
    uTint: { value: new THREE.Color(1, 1, 1) }, uLinear: shared.uLinear
};
let ring = null;
let lens = null;
let screen = null;

export function buildRing(camera, canvas) {
    lens = camera;
    screen = canvas;
    const geometry = new THREE.LatheGeometry([new THREE.Vector2(INNER - 0.7, 0), new THREE.Vector2(OUTER + 0.9, 0)], 56);
    ring = new THREE.Mesh(geometry, new THREE.ShaderMaterial({
        uniforms,
        transparent: true,
        premultipliedAlpha: true,       // numa passada só: sombra que escurece e luz que soma
        depthWrite: false,
        side: THREE.DoubleSide,
        vertexShader: 'varying vec2 vP;\nvoid main() { vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: /* glsl */`
            varying vec2 vP;
            uniform float uPush, uAim, uBack, uShow, uLinear;
            uniform vec3 uTint;
            const float INNER = ${INNER.toFixed(2)}, OUTER = ${OUTER.toFixed(2)};
            void main() {
                float r = length(vP);
                float px = fwidth(r) * 0.8;
                vec2 q = uBack > 0.5 ? -vP : vP;
                float a = atan(-q.y, q.x);              // zero no meio do lado aceso
                float open = (uBack > 0.5 ? 0.7854 : 2.3562) - abs(a);
                float sector = smoothstep(-px, px, open * r);
                float inner = abs(r - INNER);
                float outer = abs(r - OUTER);

                // os dois anéis: o de fora só acende no lado escolhido
                float line = 1.0 - smoothstep(0.05 - px, 0.05 + px, inner);
                line = max(line, (1.0 - smoothstep(0.05 - px, 0.05 + px, outer)) * sector);

                // a fatia nunca some de todo, nem com o carro alinhado
                float reach = mix(INNER + 0.1, OUTER - 0.13, uPush);
                float side = min(a - min(uAim, 0.0), max(uAim, 0.0) - a) * r + 0.06;
                float slice = smoothstep(-px, px, side) * smoothstep(-px, px, reach - r) * smoothstep(-px, px, r - INNER - 0.11) * step(0.001, uPush);

                float lit = max(line, slice * 0.96);
                float rail = 1.0 - smoothstep(0.1, 0.1 + px * 2.0, min(inner, outer));
                float floor_ = sector * smoothstep(-px, px, r - INNER) * smoothstep(-px, px, OUTER - r) * mix(0.55, 1.0, smoothstep(-px, px, reach - r));
                float dark = max(rail, floor_) * 0.36;
                float glow = (exp(-inner * 4.5) + exp(-outer * 4.5) * sector + slice) * 0.2 * (0.7 + uPush * 0.5);

                vec3 tint = mix(uTint, pow(uTint, vec3(2.2)) * 1.35, uLinear);
                float cover = lit + (1.0 - lit) * dark;
                gl_FragColor = vec4(tint * (lit + (1.0 - lit) * glow), cover) * uShow;
            }`
    }));
    ring.renderOrder = 3;
    ring.visible = false;
    scene.add(ring);
}

/* Para onde o dedo (em pixels) aponta no chão, visto do carro */
const near = new THREE.Vector3();
const far = new THREE.Vector3();
export function aimAt(x, y) {
    const box = screen.getBoundingClientRect();
    const across = (x - box.left) / box.width * 2 - 1;
    const up = 1 - (y - box.top) / box.height * 2;
    near.set(across, up, -1).unproject(lens);
    far.set(across, up, 1).unproject(lens).sub(near);
    const at = ring.position;
    const reach = (at.y - near.y) / far.y;          // onde a linha que sai do olho cruza o chão
    const dx = near.x + far.x * reach - at.x;
    const dz = near.z + far.z * reach - at.z;
    if (!(reach > 0)) return { angle: 0, push: 0 };
    return { angle: Math.atan2(-dz, dx), push: clamp((Math.hypot(dx, dz) - INNER) / (OUTER - INNER), 0, 1) };
}

let hop = 0;
export function hopRing() { hop = 1; }

/* on: há um dedo na tela. teach: mostra sozinho como funciona, até a primeira vez */
export function moveRing(dt, at, heading, { on, aim, boost, teach }) {
    const time = shared.uTime.value;
    const show = uniforms.uShow;
    if (!on && teach) aim = { angle: heading + Math.sin(time * 1.5) * 0.8, push: 0.8 + Math.sin(time * 3) * 0.2 };
    const goal = on || hop > 0 ? 1 : teach ? 0.85 : 0;
    show.value = CALM ? goal : lerp(show.value, goal, 1 - Math.exp(-dt * (goal ? 22 : 13)));
    hop = Math.max(0, hop - dt / 0.5);
    ring.visible = show.value > 0.01;

    // acompanha o carro em pontes e rampas; num pulo, dá um pulinho junto
    const ground = clamp(at.y - 0.25, 0.14, 1.5);
    ring.position.set(at.x, lerp(ring.position.y, ground, 1 - Math.exp(-dt * 16)), at.z);
    ring.rotation.y = heading;
    ring.scale.setScalar(0.93 + show.value * 0.07 + Math.sin(hop * Math.PI) * 0.07);
    if (aim) {
        const { back, off } = split(aim.angle, heading);
        uniforms.uAim.value = off;
        uniforms.uBack.value = back ? 1 : 0;
    }
    if (aim || on) uniforms.uPush.value = aim ? aim.push : 0;
    uniforms.uTint.value.lerp(boost ? CYAN : WHITE, 1 - Math.exp(-dt * 14));
}
