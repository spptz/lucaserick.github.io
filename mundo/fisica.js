/* Física (cannon-es): o que é parede, o que dá para empurrar */
import { CANNON } from './vendor/libs.js';
import { scene } from './base.js';
import { tell } from './estado.js';

export const world = new CANNON.World({ gravity: new CANNON.Vec3(0, -18, 0) });
world.allowSleep = true;
world.defaultContactMaterial.friction = 0.35;
world.defaultContactMaterial.restitution = 0.1;

const ground = new CANNON.Body({ type: CANNON.Body.STATIC, shape: new CANNON.Plane() });
ground.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
ground.updateAABB();   // sem isto as rodas não enxergam metade do chão
world.addBody(ground);

export const loose = [];   // tudo o que dá para empurrar: { body, mesh, pos, turn, kind }

export function shape(x, y, z) { return new CANNON.Box(new CANNON.Vec3(x / 2, y / 2, z / 2)); }

/* Caixa de colisão parada (o visual é feito à parte) */
export function solid(x, z, sx, sy, sz, turn = 0) {
    const body = new CANNON.Body({ type: CANNON.Body.STATIC, shape: shape(sx, sy, sz), position: new CANNON.Vec3(x, sy / 2, z) });
    body.quaternion.setFromEuler(0, turn, 0);
    body.updateAABB();
    world.addBody(body);
}

/* Objeto solto: nasce dormindo e acorda quando é tocado. Os do mesmo grupo
   acordam juntos, para uma pilha não ficar flutuando sem a base. */
export function movable(mesh, size, pos, mass, group, turn = 0, kind = 'wood') {
    mesh.traverse(o => { if (o.isMesh) o.castShadow = true; });
    scene.add(mesh);
    const body = new CANNON.Body({
        mass, shape: Array.isArray(size) ? shape(...size) : new CANNON.Sphere(size), position: new CANNON.Vec3(...pos),
        allowSleep: true, sleepSpeedLimit: 0.25, sleepTimeLimit: 0.6,
        linearDamping: 0.08, angularDamping: 0.12
    });
    body.quaternion.setFromEuler(0, turn, 0);
    body.updateAABB();
    world.addBody(body);
    body.sleep();
    if (group) {
        group.push(body);
        body.addEventListener('wakeup', () => group.forEach(other => other.wakeUp()));
    }
    const item = { body, mesh, pos, turn, kind, home: true };
    body.item = item;
    body.addEventListener('collide', event => {
        const force = Math.abs(event.contact.getImpactVelocityAlongNormal());
        if (force > 1.6) tell('knock', { force, kind, item, by: event.body });
    });
    body.interpolatedPosition.copy(body.position);
    body.interpolatedQuaternion.copy(body.quaternion);
    loose.push(item);
    return item;
}

/* Devolve os objetos ao lugar de origem */
export function restore(items) {
    items.forEach(item => {
        const { body, pos, turn, mesh } = item;
        mesh.visible = true;
        mesh.userData.still = false;
        body.collisionResponse = true;
        body.position.set(...pos);
        body.quaternion.setFromEuler(0, turn, 0);
        body.velocity.setZero();
        body.angularVelocity.setZero();
        body.interpolatedPosition.copy(body.position);
        body.interpolatedQuaternion.copy(body.quaternion);
        body.updateAABB();
    });
    items.forEach(({ body }) => body.sleep());
}

/* Tira um objeto de cena até ser devolvido por restore() */
export function vanish(item) {
    item.mesh.visible = false;
    item.body.collisionResponse = false;
    item.body.velocity.setZero();
    item.body.angularVelocity.setZero();
    item.body.position.set(item.pos[0], -40, item.pos[2]);
    item.body.updateAABB();
    item.body.sleep();
}

/* Explosão: empurra tudo o que está por perto, o carro inclusive */
export function blast(x, y, z, reach, power, extra = []) {
    [...loose.map(item => item.body), ...extra].forEach(body => {
        const dx = body.position.x - x;
        const dy = body.position.y - y + 0.6;
        const dz = body.position.z - z;
        const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (d > reach || body.position.y < -10) return;
        const push = power * (1 - d / reach) / Math.max(d, 0.6);
        body.wakeUp();
        body.velocity.x += dx * push;
        body.velocity.y += Math.abs(dy) * push * 0.7 + power * (1 - d / reach) * 0.45;
        body.velocity.z += dz * push;
        body.angularVelocity.x += dz * push * 0.35;
        body.angularVelocity.z -= dx * push * 0.35;
    });
}

/* Lugar livre mais perto de (x, z), em anéis cada vez maiores. dry(x, z) diz se é chão firme. */
export function freeSpot(x, z, self, dry, room = 2) {
    const blocks = world.bodies.filter(b => b !== self && b !== ground && b.position.y > -10);
    blocks.forEach(b => b.updateAABB());
    for (let r = 0; r < 18; r += 1.3) {
        const steps = r ? Math.ceil(r * 3.4) : 1;
        for (let i = 0; i < steps; i += 1) {
            const a = i / steps * Math.PI * 2 + r;
            const px = x + Math.cos(a) * r;
            const pz = z + Math.sin(a) * r;
            const free = dry(px, pz) && blocks.every(({ aabb: { lowerBound: lo, upperBound: hi } }) => lo.y > 2.4 || hi.y < 0.08
                || px + room < lo.x || px - room > hi.x || pz + room < lo.z || pz - room > hi.z);
            if (free) return { x: px, z: pz };
        }
    }
    return null;
}

/* Objeto que sumiu do mapa (caiu, voou longe ou ficou com posição inválida) volta para casa */
export function bringBack() {
    restore(loose.filter(({ body, mesh }) => mesh.visible && !(body.position.y > -12 && Math.abs(body.position.x) < 200 && Math.abs(body.position.z) < 200)));
}

/* Quantos saíram do lugar */
export const displaced = items => items.filter(({ body, pos }) => Math.hypot(body.position.x - pos[0], body.position.z - pos[2]) > 0.35 || Math.abs(body.position.y - pos[1]) > 0.35).length;
