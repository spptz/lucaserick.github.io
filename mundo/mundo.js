/* Lucas Erick | Portfólio em 3D
   Uma ilha para explorar num carro de F1. Three.js desenha e cannon-es simula a
   física; os dois estão em vendor/libs.js, sem depender de CDN.

   mapa.js         forma da ilha, caminhos, pontes e pista (só contas)
   base.js         materiais, efeito de revelação e ajudantes de modelagem
   ceu.js          luz, névoa e a passagem do dia
   terreno.js      chão, água, grama, marcas de pneu e o vazio da entrada
   cenario.js      árvores, pedras, lampiões, cercas, bancos, folhas
   construcoes.js  pontes, quiosque, tendas, boneco de vento, farol, barco
   pista.js        asfalto, obstáculos e a corrida contra o relógio
   diversao.js     caixotes, TNT, boliche, café
   areas.js        nome, projetos, experiência, competências, educação, contato
   carro.js        modelo, piloto e física do carro
   pintura.js      pintura do carro, capacete e macacão
   controles.js    teclado, toque, mouse e controle de videogame
   direcional.js   o anel no chão que dirige o carro no celular
   pontos.js       rótulos de interação ("Mapa ⏎")
   rastros.js      turbo, poeira, explosões, vento
   som.js          motor, batidas, ambiente e música, tudo sintetizado
   efeitos.js      brilho e desfoque de miniatura (qualidade alta)
   menu.js         menu, opções, conquistas, avisos e mapa
   textos.js       traduções
   Eixos: x = direita, y = cima, z = na direção da câmera. Unidade ≈ 1 metro. */
import { THREE } from './vendor/libs.js';
import { AREA, ZONES, shoreAt } from './mapa.js';
import { CALM, COARSE, clamp, gather, lerp, scene, shared } from './base.js';
import { bringBack, displaced, freeSpot, loose, restore, world } from './fisica.js';
import { centerSky, hour, passTime, secondsNow, sun } from './ceu.js';
import { buildTerrain, intro, meadow, measureTerrain, openVoid, printMarks, thinMeadow, wipeMarks } from './terreno.js';
import { buildScenery } from './cenario.js';
import { buildPlaces, movePlaces } from './construcoes.js';
import { buildTrack, clock, forgetTimes, quitRace, race, refreshBoard, runRace, startRace, toCheckpoint, toRoad } from './pista.js';
import { buildFun, moveFun, refreshPins, setPins } from './diversao.js';
import { PICTURES, buildAreas, labels, nameBlocks, pads, skills, stirPads } from './areas.js';
import { buildCar, chassis, drive, heading, car, place, poseCar, ride, swim } from './carro.js';
import { drag, letGo, listen, wanted as readControls, wheel } from './controles.js';
import { aimAt, buildRing, hopRing, moveRing } from './direcional.js';
import { placeSpots, pressSpot, relabel, tapSpot } from './pontos.js';
import { buildTraces, cutRibbons, moveTraces, puff, shake } from './rastros.js';
import { breathe, playOn, runEngine, wakeSound } from './som.js';
import { draw, post, sizePost, turnPost } from './efeitos.js';
import { award, closePanel, mapOpen, openPanel, panelOpen, pickWay, drawOptions, setupMenu, toggleMap, toggleSound } from './menu.js';
import { memory, on, say, tell } from './estado.js';

const $ = id => document.getElementById(id);
const page = document.body;

/* ------------------------------------------------------------------
   Desenho e qualidade
   ------------------------------------------------------------------ */
const canvas = $('mundo');
function giveUp(error) {
    page.classList.add('has-failed');
    throw error;
}
let renderer;
try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
} catch (error) {
    giveUp(error);
}
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.setClearColor(0x000000, 0);
const camera = new THREE.PerspectiveCamera(35, 1, 1, 300);
const CAMERA_FROM = new THREE.Vector3(0.24, 0.8, 0.95).normalize();
const YAW = Math.atan2(CAMERA_FROM.x, CAMERA_FROM.z);
shared.uRight.value.set(Math.cos(YAW), -Math.sin(YAW));

const LOOKS = {
    high: { ratio: 2, finish: true, grass: 1, shadows: true },
    medium: { ratio: COARSE ? 2 : 1.5, finish: false, grass: COARSE ? 1 : 0.5, shadows: true },
    low: { ratio: COARSE ? 1.2 : 0.85, finish: false, grass: COARSE ? 0.45 : 0.18, shadows: false }
};
let quality = memory.get('qualidade', COARSE ? 'medium' : 'high');
let chosen = memory.get('qualidade', null) !== null;     // escolhida pela pessoa: não mexer
let ratio = 1;
let trim = 1;            // aparelho lento: primeiro perde um pouco de nitidez
const canFinish = renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float');

function setQuality(name) {
    quality = name;
    const look = LOOKS[name];
    const dpr = window.devicePixelRatio || 1;
    ratio = (look.ratio < 1 ? Math.min(dpr, 1) * look.ratio : Math.min(dpr, look.ratio)) * trim;
    turnPost(look.finish && canFinish);
    if (meadow.mesh) thinMeadow(look.grass);
    if (renderer.shadowMap.enabled !== look.shadows) {
        renderer.shadowMap.enabled = look.shadows;
        scene.traverse(o => { if (o.material) [].concat(o.material).forEach(m => { m.needsUpdate = true; }); });
    }
    resize();
}

function resize() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    sizePost(Math.round(w * ratio), Math.round(h * ratio));
    intro.uSize.value.set(w * ratio, h * ratio);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    // em pé, a tela é estreita e funda: a grama se concentra ali
    shared.uField.value.set(w < h ? 40 : 68, w < h ? 64 : 68);
    if (stage < 2) layInvite();
}

/* Aparelho lento: perde nitidez e depois desce de qualidade, se a pessoa não escolheu uma */
let slow = 0;
let counted = 0;
let warnings = 0;
function adapt(seconds) {
    if (seconds > 0.25 || stage < 3 || document.hidden || chosen) return;
    slow += seconds;
    counted += 1;
    if (counted < 70) return;
    warnings = slow / counted > 0.026 ? warnings + 1 : 0;
    if (warnings >= 2 && quality !== 'low') {
        warnings = 0;
        if (trim === 1 && ratio > 1.2) {
            trim = 0.75;
            setQuality(quality);
        } else {
            trim = 1;
            setQuality(quality === 'high' ? 'medium' : 'low');
        }
        drawOptions();
    }
    slow = counted = 0;
}

/* ------------------------------------------------------------------
   Entrada e controles
   ------------------------------------------------------------------ */
let stage = 0;          // 0 desenhando o anel, 1 esperando o clique, 2 abrindo o mundo, 3 aberto
let stageTime = 0;
let taught = false;     // já dirigiu alguma vez nesta visita
const busy = () => panelOpen() || mapOpen();

function begin() {
    if (stage !== 1) return false;
    stage = 2;
    stageTime = 0;
    from = intro.uRing.value;
    page.classList.remove('is-waiting');
    page.classList.add('is-open');
    $('start').blur();
    wakeSound();
    tell('ui', true);
    return true;
}
$('start').addEventListener('click', begin);

listen(canvas, () => stage >= 2, {
    begin,
    any: () => {
        taught = true;
        $('hint').classList.add('is-gone');
        if (!$('lang-menu').hidden) $('lang-btn').click();
    },
    // toque rápido na tela: usa o rótulo aberto ou, em cima do carro, pula
    tap: (x, y) => {
        if (busy() || tapSpot(x, y) || aimAt(x, y).push > 0) return false;
        hopRing();
        return true;
    },
    close: () => { if (panelOpen()) closePanel(); else toggleMap(false); },
    map: () => toggleMap(),
    menu: () => (panelOpen() ? closePanel() : openPanel()),
    mute: toggleSound,
    respawn: () => { if (!busy()) rescue(); },
    horn: () => { if (!busy()) tell('honk'); },
    enter: () => {
        if (busy() || pressSpot()) return;
        const link = active && active.card && active.card.querySelector('.go');
        if (link) link.click();
    }
});

/* ------------------------------------------------------------------
   Áreas: menu, fichas e atalhos
   ------------------------------------------------------------------ */
let zone = 'inicio';
let active = null;
let snap = false;

function whichZone(x, z, here) {
    if (race.state !== 'idle' || (x < -33 && z > 15 && z < 48)) return 'pista';
    if (here.d < 6.4 && (Math.abs(z - 4) > 5 || x < -30)) return 'pista';
    if (x > 28 && x < 45 && z < -15) return 'boliche';
    if (z < -20 && x > -16 && x < 22) return 'competencias';
    if (z > 45) return 'contacto';
    if (x > 13 && z > 17) return 'educacao';
    if (x > 15.5) return 'projetos';
    return x < -27 ? 'experiencia' : 'inicio';
}

function setZone(id) {
    if (id === zone) return;
    zone = id;
    document.querySelectorAll('#zones [data-zone]').forEach(b => {
        if (b.dataset.zone !== id) { b.removeAttribute('aria-current'); return; }
        b.setAttribute('aria-current', 'true');
        const bar = b.parentElement;
        bar.scrollTo({ left: b.offsetLeft - (bar.clientWidth - b.offsetWidth) / 2, behavior: CALM ? 'auto' : 'smooth' });
    });
}

/* Põe o carro no ponto pedido ou, se houver algo ali, no lugar livre mais perto */
function putDown(x, z, angle, height = 0.9) {
    const spot = freeSpot(x, z, chassis, (px, pz) => shoreAt(px, pz) > 2, 1.7) || { x, z };
    place(spot.x, spot.z, angle, height);
}
function goTo(id) {
    quitRace();
    if (id === 'competencias') restore(skills);
    if (id === 'inicio') restore(nameBlocks);
    if (id === 'pista') restore(race.items);
    if (id === 'boliche') setPins();
    putDown(...ZONES[id].at, 1.1);
    cutRibbons();
    setZone(id);
    snap = true;
}

/* Preso, na água ou tecla R: volta para um lugar bom por perto */
function rescue() {
    cutRibbons();
    if (!toCheckpoint(putDown)) {
        if (zone === 'pista') toRoad(putDown);
        else goTo(zone);
    }
    land();
}
/* Preso de verdade (empinado, tombado, em cima de algo): volta ao chão ali por perto */
on('jammed', () => {
    if (stage < 2) return;
    cutRibbons();
    if (!toCheckpoint(putDown)) {
        const { x, z } = chassis.position;
        const spot = freeSpot(x, z, chassis, (px, pz) => shoreAt(px, pz) > 2.2);
        if (spot) place(spot.x, spot.z, heading(), 0.8);
        else goTo(zone);
    }
    land();
});
/* Nuvenzinha e som ao reposicionar */
function land() {
    const { x, z } = chassis.position;
    tell('respawn');
    if (CALM) return;
    for (let i = 0; i < 14; i += 1) {
        const a = i / 14 * Math.PI * 2;
        puff({ x: x + Math.cos(a) * 1.2, y: 0.25, z: z + Math.sin(a) * 1.2, vx: Math.cos(a) * 3, vz: Math.sin(a) * 3, vy: 0.8, size: 0.22, grow: 1.8, life: 0.6, color: '#f4ecff', drag: 2.4 });
    }
}
document.querySelectorAll('[data-respawn]').forEach(button => button.addEventListener('click', event => {
    if (stage < 2 || busy()) return;
    rescue();
    if (event.detail) button.blur();
}));
function drySpot() {
    cutRibbons();
    return toCheckpoint(putDown);      // fora da corrida, carro.js usa o último ponto seco
}

document.addEventListener('click', event => {
    const button = event.target.closest('[data-zone]');
    if (!button || stage < 2) return;
    toggleMap(false);
    goTo(button.dataset.zone);
    if (event.detail) button.blur();   // clique: devolve o teclado para o carro
});

function watchPads(here) {
    const { x, z } = chassis.position;
    const found = stage < 2 || busy() || race.state !== 'idle' ? null : pads.find(p => Math.abs(p.x - x) < 2.7 && Math.abs(p.z - z) < 2.7) || null;
    if (found !== active) {
        if (active && active.card) active.card.hidden = true;
        active = found;
        if (found && found.card) { found.card.hidden = false; found.card.scrollTop = 0; tell('ui', true); }
        if (found && found.action) found.action();
        if (found && PROJECT_CARDS.includes(found.id)) award('curioso', found.id);
    }
    if (stage >= 2) setZone(whichZone(x, z, here));
}
const PROJECT_CARDS = ['vintem', 'reservasja', 'financeiro', 'pitstop'];

/* ------------------------------------------------------------------
   Corrida: cronômetro e resultado
   ------------------------------------------------------------------ */
const lapBox = $('lap');
let lapNote = '';
function showLap() {
    const show = stage >= 2 && !busy() && (race.state !== 'idle' || zone === 'pista');
    if (lapBox.hidden === show) lapBox.hidden = !show;
    if (!show) return;
    $('lap-time').textContent = clock(race.state === 'run' ? race.time : race.state === 'idle' && race.result ? race.result.time : 0);
    const note = race.state === 'run' ? `${race.gate}/8` : `${say('race.best')} ${race.times.length ? clock(race.times[0]) : '-:--.--'}`;
    if (note !== lapNote) { lapNote = note; $('lap-note').textContent = note; }
}
let resultTimer = 0;
on('race', what => {
    page.classList.toggle('is-racing', race.state !== 'idle');
    const box = $('result');
    window.clearTimeout(resultTimer);
    if (what === 'count') { box.hidden = true; snap = true; cutRibbons(); return; }
    const { time, record, medal } = race.result || {};
    box.className = 'result';
    if (what === 'go') { box.textContent = say('race.go'); box.classList.add('is-go'); }
    else if (what === 'quit') { box.textContent = say('race.quit'); }
    else {
        const lines = [[say(record ? 'race.new' : 'race.done')], [clock(time), 'result__time'], medal && [say(`race.${medal[0]}`), 'result__medal', medal[2]]].filter(Boolean);
        box.replaceChildren(...lines.map(([text, name, color]) => {
            const p = document.createElement('p');
            p.textContent = text;
            if (name) p.className = name;
            if (color) p.style.color = color;
            return p;
        }));
        award('volta');
        if (medal && medal[0] === 'gold') award('ouro');
        tell('fanfare');
    }
    box.hidden = false;
    resultTimer = window.setTimeout(() => { box.hidden = true; }, what === 'finish' ? 6500 : 1300);
});

/* ------------------------------------------------------------------
   Conquistas que dependem do que está acontecendo
   ------------------------------------------------------------------ */
on('strike', () => award('strike'));
on('boom', () => { if (stage >= 2) award('boom'); });
on('splash', () => award('banho'));
on('coffee', count => award('cafe', count));
let checkClock = 0;
function checkTrophies(dt) {
    if (stage < 2) return;
    if (ride.air > 1) award('voo');
    checkClock += dt;
    if (checkClock < 0.4) return;
    checkClock = 0;
    bringBack();
    const { x, z } = chassis.position;
    if (Math.hypot(x, z - 5) > 7.5) award('largada');
    award('turista', zone);
    if (Math.hypot(x - 81, z + 49) < 7) award('farol');
    if (zone === 'competencias') award('faxina', displaced(skills));
}

/* ------------------------------------------------------------------
   Mapa: uma foto da ilha de verdade, vista de cima, na hora em que ele abre
   ------------------------------------------------------------------ */
function photograph(target) {
    const w = 1180;
    const h = Math.round(w * AREA.h / AREA.w);
    const mid = { x: AREA.x + AREA.w / 2, z: AREA.z + AREA.h / 2 };
    const top = new THREE.OrthographicCamera(-AREA.w / 2, AREA.w / 2, AREA.h / 2, -AREA.h / 2, 1, 260);
    top.position.set(mid.x, 130, mid.z);
    top.up.set(0, 0, -1);
    top.lookAt(mid.x, 0, mid.z);
    const box = sun.shadow.camera;
    const reach = box.right;
    const blur = post.blur.value;
    Object.assign(box, { left: -125, right: 125, top: 125, bottom: -125, far: 260 });
    box.updateProjectionMatrix();
    centerSky(mid, 900);
    sun.position.multiplyScalar(2.6);
    gather(mid.x, mid.z, 999);
    meadow.mesh.visible = false;
    car.visible = false;
    post.blur.value = 0;
    renderer.setPixelRatio(1);
    renderer.setSize(w, h, false);
    sizePost(w, h);
    draw(renderer, scene, top);
    target.width = w;
    target.height = h;
    target.getContext('2d').drawImage(renderer.domElement, 0, 0);
    // tudo de volta como estava, já com um quadro novo na tela
    Object.assign(box, { left: -reach, right: reach, top: reach, bottom: -reach, far: 100 });
    box.updateProjectionMatrix();
    meadow.mesh.visible = true;
    car.visible = true;
    post.blur.value = blur;
    resize();
    follow(0.001);
    draw(renderer, scene, camera);
    document.querySelectorAll('#map [data-zone]').forEach(b => {
        const [x, z] = ZONES[b.dataset.zone].mark;
        b.style.left = `${(x - AREA.x) / AREA.w * 100}%`;
        b.style.top = `${(z - AREA.z) / AREA.h * 100}%`;
    });
}
function moveMarker() {
    if (!mapOpen()) return;
    const mark = $('map-car');
    mark.style.left = `${(chassis.position.x - AREA.x) / AREA.w * 100}%`;
    mark.style.top = `${(chassis.position.z - AREA.z) / AREA.h * 100}%`;
    mark.style.transform = `translate(-50%, -50%) rotate(${-heading()}rad)`;
}

/* ------------------------------------------------------------------
   Entrada: o anel se desenha enquanto carrega; depois o mundo se abre
   ------------------------------------------------------------------ */
const RING = 5;
const WIDE = 6.7;        // enquanto carrega, o anel é maior
const load = { target: 0, ready: false };
let dayTime = 0;
let built = false;
let from = RING;

/* O convite fica ao lado do anel, seja qual for o formato da tela */
function layInvite() {
    const reach = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect;
    const { style } = page;
    style.setProperty('--ring', `${(RING / (reach * entryDistance(reach)) * canvas.clientWidth).toFixed(1)}px`);
}
const entryDistance = reach => Math.max(17, 14.6 / reach);

function reveal(dt) {
    stageTime += dt;
    if (stage === 0) {
        const line = intro.uDraw;
        line.value = CALM ? load.target : Math.min(load.target, line.value + dt * 0.75);
        if (load.ready && line.value >= 1) {
            stage = 1;
            stageTime = 0;
            page.classList.add('is-waiting');
            tell('welcome');
            $('start').focus({ preventScroll: true });
        }
    } else if (stage === 1) {
        // o anel fecha até quase um ponto e reabre, já com o carro dentro
        const shut = CALM ? 1 : clamp((stageTime - 0.1) / 0.42, 0, 1);
        const k = CALM ? 1 : clamp((stageTime - 0.52) / 0.95, 0, 1) - 1;
        const open = 1.1 + (RING - 1.1) * (1 + 2.9 * k ** 3 + 1.9 * k ** 2);
        intro.uRing.value = shut < 1 ? lerp(WIDE, 1.1, shut * shut * (3 - 2 * shut)) : open;
        shared.uReveal.value = shut < 1 ? 0 : open;
    } else if (stage === 2) {
        // toma impulso e se abre para o mundo inteiro
        const back = clamp(stageTime / 0.3, 0, 1);
        const go = Math.max(0, stageTime - 0.24);
        const r = CALM ? 999 : lerp(from, 2.7, back * back * (3 - 2 * back)) + 6 * go + 19 * go ** 2.6;
        shared.uReveal.value = r;
        intro.uRing.value = r;
        if (r > 280) {
            stage = 3;
            shared.uReveal.value = 1e4;
            intro.mesh.visible = false;
        }
    }
    if (stage >= 2) dayTime += dt;
    passTime(dayTime, dt);
}

/* ------------------------------------------------------------------
   Câmera: segue o carro e, numa área, enquadra também o painel
   ------------------------------------------------------------------ */
const look = new THREE.Vector3(0, 0.6, 5);
const goal = new THREE.Vector3();
const pan = { x: 0, z: 0 };
let shiftX = 0;
let shiftY = 0;
let closeness = 0;       // 0 na entrada, 1 dirigindo
let pull = 0;
function follow(dt) {
    const p = car.position;
    const v = chassis.velocity;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    const speed = Math.hypot(v.x, v.z);
    const tall = w < h;        // celular em pé: o carro fica no meio, com o anel em volta
    goal.set(p.x + clamp(v.x * 0.18, -4, 4), 0.8 + Math.max(0, p.y - 1) * 0.4, p.z - (tall ? 0.5 : 1.6) + clamp(v.z * 0.18, -4, 4));
    const focus = active && active.focus;
    // num celular deitado, a tela baixa pede o carro mais perto do meio
    const lean = COARSE && h < 520 ? 0.35 : 0.6;
    if (focus) goal.set(lerp(p.x, focus[0], lean), 1.4, lerp(p.z, focus[1], lean));
    if (stage < 2) goal.set(0, 0.6, 5);
    if (snap) { look.copy(goal); pan.x = pan.z = 0; snap = false; }
    look.lerp(goal, 1 - Math.exp(-dt * 4.5));

    const reach = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * (w / h);
    if (stage >= 2) closeness = CALM ? 1 : Math.min(1, closeness + dt / 2.6);
    const ease = closeness * closeness * (3 - 2 * closeness);
    pull = lerp(pull, clamp((speed - 14) / 15, 0, 1), 1 - Math.exp(-dt * 1.5));
    const distance = lerp(entryDistance(reach), Math.max(23.5, 17 / reach) * wheel.zoom * (1 + pull * 0.16), ease);

    // arrastar com o mouse passeia a câmera; ela volta quando o carro anda
    const step = distance / h * 0.75;
    pan.x = clamp(pan.x - drag.dx * step, -22, 22);
    pan.z = clamp(pan.z - drag.dy * step * 1.5, -22, 22);
    drag.dx = drag.dy = 0;
    if (drag.id === null && speed > 1.5) {
        const back = Math.exp(-dt * 2.4);
        pan.x *= back;
        pan.z *= back;
    }
    const cx = look.x + pan.x * Math.cos(YAW) + pan.z * Math.sin(YAW);
    const cz = look.z - pan.x * Math.sin(YAW) + pan.z * Math.cos(YAW);
    const tremble = shake.power * shake.power * 0.5;
    camera.position.set(cx, look.y, cz).addScaledVector(CAMERA_FROM, distance);
    camera.lookAt(cx, look.y, cz);
    camera.position.x += (Math.random() - 0.5) * tremble;
    camera.position.y += (Math.random() - 0.5) * tremble;

    // com a ficha aberta, a cena desliza para a parte livre da tela
    const open = active && active.card;
    const k = 1 - Math.exp(-dt * 5);
    const beside = COARSE ? !tall : w > 720;      // a ficha está ao lado ou em cima?
    shiftX = lerp(shiftX, open && beside ? 0.13 : 0, k);
    shiftY = lerp(shiftY, open && !beside ? -0.15 : 0, k);
    camera.setViewOffset(w, h, w * shiftX, h * shiftY, w, h);
    camera.updateMatrixWorld();

    goal.set(cx, look.y, cz);
    if (built) gather(cx, cz - 14, tall ? 34 + distance * 0.42 : 36 + distance * 0.95);
    centerSky(goal, distance);
    const ahead = tall ? 10 : 6;
    shared.uFocus.value.set(cx - ahead * Math.sin(YAW), cz - ahead * Math.cos(YAW));
}

/* ------------------------------------------------------------------
   Quadro a quadro
   ------------------------------------------------------------------ */
function poseLoose() {
    loose.forEach(({ body, mesh }) => {
        if (body.sleepState === 2 && mesh.userData.still) return;
        mesh.position.copy(body.interpolatedPosition);
        mesh.quaternion.copy(body.interpolatedQuaternion);
        mesh.userData.still = body.sleepState === 2;
    });
}

let last = 0;
let boosted = false;
let jammed = false;
function frame(now) {
    const real = (now - last) / 1000 || 0.016;
    const dt = clamp(real, 0.001, 0.1);
    last = now;
    const time = shared.uTime.value += dt;
    if (built) {
        const want = readControls(stage < 2 || busy(), aimAt);
        drive(dt, want);
        world.step(1 / 60, dt, 6);
        swim(dt, drySpot);
        poseCar(dt);
        moveRing(dt, car.position, heading(), { on: want.touch, aim: want.aim, boost: ride.boosting, teach: COARSE && !taught && closeness >= 1 && !busy() });
        poseLoose();
        moveTraces(dt);
        moveFun(dt);
        movePlaces(time);
        const here = runRace(dt, time);
        watchPads(here);
        stirPads(active, time, dt);
        showLap();
        moveMarker();
        checkTrophies(dt);
        printMarks(renderer, dt);
        // preso: o botão de reposicionar se destaca
        if (ride.jammed !== jammed) { jammed = ride.jammed; page.classList.toggle('is-jammed', jammed); }
        if (ride.boosting && !boosted) tell('boost');
        boosted = ride.boosting;
        runEngine(ride, stage >= 2 && !busy());
        breathe(shared.uNight.value, clamp(1 - Math.abs(ride.wet - 0.5), 0, 1) * (ride.wet > 0.05 ? 1 : 0.3));
        playOn();
    }
    reveal(dt);
    follow(dt);
    if (built) placeSpots(camera, canvas.clientWidth, canvas.clientHeight, chassis.position.x, chassis.position.z, stage >= 2 && !busy() && race.state === 'idle' && closeness > 0.6);
    draw(renderer, scene, camera);
    adapt(real);
}

/* ------------------------------------------------------------------
   Montagem, um pedaço por quadro para o anel nunca travar
   ------------------------------------------------------------------ */
const pause = () => new Promise(done => { window.setTimeout(done, 0); });
const loader = new THREE.TextureLoader();
const picture = src => new Promise(done => {
    loader.load(src, map => {
        map.colorSpace = THREE.SRGBColorSpace;
        map.anisotropy = 8;
        done(map);
    }, undefined, () => done(null));   // sem a imagem, o painel fica liso
});

async function assemble() {
    openVoid();
    window.addEventListener('resize', resize);
    setQuality(quality);
    wipeMarks(renderer);
    renderer.setAnimationLoop(frame);

    const letters = ['800 100px Archivo', '400 90px "Covered By Your Grace"'];
    const fonts = document.fonts ? Promise.all(letters.map(f => document.fonts.load(f, 'Lçé'))).catch(() => null) : null;
    const files = Promise.all([fonts, picture('../img/logo.png'), picture('../img/avatar.jpg'), ...PICTURES.map(picture)]);
    await measureTerrain(async k => { load.target = 0.04 + k * 0.34; await pause(); });
    const [, logo, face, ...pictures] = await files;
    const actions = {
        controls: () => openPanel('controls'), map: () => toggleMap(true), race: startRace,
        canRace: () => race.state === 'idle', grid: ZONES.pista.at
    };
    const steps = [
        buildTerrain,
        buildScenery,
        () => buildPlaces(logo),
        () => buildAreas(pictures, face, actions),
        () => buildCar(logo),
        () => { buildTraces(); buildFun(logo); buildRing(camera, canvas); },
        buildTrack,
        () => { thinMeadow(LOOKS[quality].grass); place(...ZONES.inicio.at, 0.7); }
    ];
    for (let i = 0; i < steps.length; i += 1) {
        steps[i]();
        load.target = 0.42 + (i + 1) * 0.06;
        await pause();
    }
    built = true;
    setupMenu({
        quality: () => quality,
        setQuality: name => { chosen = true; trim = 1; memory.set('qualidade', name); setQuality(name); },
        time: () => hour.mode,
        setTime: name => {
            if (name === 'auto') dayTime = secondsNow();
            hour.mode = name;
        },
        respawn: rescue,
        forget: forgetTimes,
        photograph,
        change: letGo
    });
    pickWay(COARSE ? 'touch' : 'keyboard');
    document.addEventListener('i18n:change', () => {
        labels.forEach(redraw => redraw());
        relabel();
        refreshBoard();
        refreshPins();
        tell('language');
    });
    if (renderer.compileAsync) {
        renderer.setRenderTarget(post.on ? post.main : null);
        const compiling = renderer.compileAsync(scene, camera);
        renderer.setRenderTarget(null);
        await compiling;
    }
    load.target = 1;
    load.ready = true;
}
assemble().catch(giveUp);
