// fighters.js — the two original fighters: their look, reach and move data.
// Kira, the ember fox: fast, light, short reach, quick recovery.
// Bram, the stone badger: slow, heavy, long reach, big damage, slow recovery.
export const FIGHTERS = {
  kira: {
    id: 'kira',
    name: 'KIRA',
    title: 'the Ember Fox',
    color: '#ff7a2e',
    dark: '#c94f12',
    accent: '#ffd23e',
    fur: '#ff8c3b',
    belly: '#ffe3c2',
    speed: 3.4,
    jumpVel: -11.5,
    width: 52,
    height: 108,
    hp: 100,
    moves: {
      jab:     { damage: 5,  range: 62,  startup: 4,  active: 3, recovery: 8,  hitstop: 3, knockback: 2, meter: 6,  height: 'mid' },
      kick:    { damage: 9,  range: 92,  startup: 8,  active: 4, recovery: 14, hitstop: 5, knockback: 5, meter: 10, height: 'mid' },
      special: { damage: 17, range: 128, startup: 13, active: 5, recovery: 24, hitstop: 9, knockback: 12, meter: -50, height: 'mid', name: 'Ember Rush' },
    },
  },
  bram: {
    id: 'bram',
    name: 'BRAM',
    title: 'the Stone Badger',
    color: '#8d9bb5',
    dark: '#5a6a86',
    accent: '#d8e2f2',
    fur: '#7c8aa5',
    belly: '#e8eef7',
    speed: 2.6,
    jumpVel: -10.5,
    width: 66,
    height: 112,
    hp: 100,
    moves: {
      jab:     { damage: 6,  range: 66,  startup: 6,  active: 3, recovery: 11, hitstop: 4, knockback: 3, meter: 6,  height: 'mid' },
      kick:    { damage: 11, range: 100, startup: 10, active: 4, recovery: 18, hitstop: 6, knockback: 7, meter: 10, height: 'mid' },
      special: { damage: 20, range: 138, startup: 16, active: 6, recovery: 30, hitstop: 10, knockback: 16, meter: -50, height: 'mid', name: 'Stone Slam' },
    },
  },
};

export const GROUND_Y = 470;
export const ARENA_LEFT = 60;
export const ARENA_RIGHT = 900;

export function makeFighter(def, x, facing) {
  return {
    def,
    x, y: GROUND_Y,
    vx: 0, vy: 0,
    facing, // 1 = faces right, -1 = faces left
    hp: def.hp,
    meter: 0,
    roundsWon: 0,
    state: 'idle', // idle | walk | jump | crouch | block | attack | hitstun | blockstun | ko | win
    stateFrame: 0,
    attack: null, // { move, kind }
    attackHasHit: false,
    blocking: false,
    onGround: true,
    flash: 0, // white hit flash frames
    dashCooldown: 0,
    walkPhase: 0,
  };
}

export function resetFighter(f, x, facing) {
  f.x = x; f.y = GROUND_Y; f.vx = 0; f.vy = 0;
  f.facing = facing; f.hp = f.def.hp; f.meter = 0;
  f.state = 'idle'; f.stateFrame = 0; f.attack = null;
  f.attackHasHit = false; f.blocking = false; f.onGround = true; f.flash = 0;
}

// Start an attack: returns false when the fighter cannot act (busy, airborne, no meter).
export function startAttack(f, kind) {
  if (f.state === 'attack' || f.state === 'hitstun' || f.state === 'blockstun' || f.state === 'ko') return false;
  if (!f.onGround) return false;
  const move = f.def.moves[kind];
  if (!move) return false;
  if (kind === 'special' && f.meter < 50) return false;
  if (kind === 'special') f.meter -= 50;
  f.attack = { move, kind };
  f.attackHasHit = false;
  f.state = 'attack';
  f.stateFrame = 0;
  return true;
}

export function attackTotalFrames(f) {
  if (!f.attack) return 0;
  return f.attack.move.startup + f.attack.move.active + f.attack.move.recovery;
}

// The horizontal reach of the attack's hitbox, measured from the fighter's centre.
export function attackHitbox(f) {
  if (!f.attack) return null;
  const m = f.attack.move;
  const inActive = f.stateFrame >= m.startup && f.stateFrame < m.startup + m.active;
  if (!inActive) return null;
  const reach = m.range + f.def.width / 2;
  const x0 = f.facing === 1 ? f.x : f.x - reach;
  return { x: x0, y: f.y - f.def.height + 18, w: reach, h: 70 };
}
