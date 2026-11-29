// combat.js — hit resolution: ranges, blocking, chip damage, hitstop, knockback,
// meter gain, and the round-end / KO bookkeeping. Pure logic, no drawing.
import { attackHitbox } from './fighters.js';

export const CHIP_DAMAGE = 1;
export const BLOCKSTUN_FRAMES = 8;

export function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

// Defender's body box, from centre x and feet y.
export function bodyBox(f) {
  const crouched = f.state === 'crouch' || f.state === 'block';
  const h = crouched ? f.def.height * 0.72 : f.def.height;
  return { x: f.x - f.def.width / 2, y: f.y - h, w: f.def.width, h };
}

// Resolve one attacker's active hitbox against the defender. Returns an event object
// or null. Mutates both fighters and the shared effects list.
export function resolveHit(attacker, defender, effects, onEvent) {
  if (!attacker.attack || attacker.attackHasHit) return null;
  const box = attackHitbox(attacker);
  if (!box) return null;
  const body = bodyBox(defender);
  if (!rectsOverlap(box, body)) return null;

  const move = attacker.attack.move;
  attacker.attackHasHit = true;
  const isBlock = defender.blocking && defender.state === 'block' && defender.onGround
    && Math.sign(defender.facing) === -Math.sign(attacker.facing);
  const hitX = defender.x - Math.sign(attacker.facing) * defender.def.width / 2;
  const hitY = defender.y - defender.def.height * 0.55;

  if (isBlock) {
    defender.hp = Math.max(1, defender.hp - CHIP_DAMAGE);
    defender.state = 'blockstun';
    defender.stateFrame = 0;
    defender.vx = Math.sign(attacker.facing) * 2;
    effects.push({ kind: 'block', x: hitX, y: hitY, life: 14, max: 14 });
    onEvent({ type: 'block', attacker, defender, damage: CHIP_DAMAGE, hitstop: 3 });
    return { type: 'block', damage: CHIP_DAMAGE };
  }

  defender.hp = Math.max(0, defender.hp - move.damage);
  defender.state = 'hitstun';
  defender.stateFrame = 0;
  defender.vx = Math.sign(attacker.facing) * move.knockback;
  defender.flash = 5;
  attacker.meter = Math.min(100, attacker.meter + move.meter);
  defender.meter = Math.min(100, defender.meter + 4);
  effects.push({ kind: 'spark', x: hitX, y: hitY, life: 16, max: 16, big: move.damage >= 16 });
  effects.push({ kind: 'damage', x: hitX, y: hitY - 14, life: 30, max: 30, text: String(move.damage) });
  onEvent({ type: 'hit', attacker, defender, damage: move.damage, hitstop: move.hitstop, ko: defender.hp <= 0 });
  return { type: 'hit', damage: move.damage, ko: defender.hp <= 0 };
}

// Frames of hitstun a hit of this damage causes (heavier hits stun longer).
export function hitstunFrames(damage) {
  return damage >= 16 ? 26 : damage >= 9 ? 18 : 12;
}
