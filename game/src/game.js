// game.js — the match loop: rounds, timer, physics, hit resolution, hitstop and
// slow-motion K.O., the CPU opponent, and the ?shot= hooks used for screenshots.
import { FIGHTERS, GROUND_Y, ARENA_LEFT, ARENA_RIGHT, makeFighter, resetFighter, startAttack, attackTotalFrames } from './fighters.js';
import { resolveHit, hitstunFrames } from './combat.js';
import { drawStage } from './stage.js';
import { drawFighter, drawEffects, drawHUD, drawTitle, drawHowTo, drawBanner, drawWinner } from './render.js';
import { SoundBank } from './audio.js';
import { Input, P1_KEYS, P2_KEYS, readPlayerInput } from './input.js';

export const ROUND_TIME_FRAMES = 60 * 60;
export const ROUNDS_TO_WIN = 2;
const GRAVITY = 0.55;
const WALK_ACCEL = 0.6;

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.input = new Input(canvas);
    this.sounds = new SoundBank();
    this.p1 = makeFighter(FIGHTERS.kira, 320, 1);
    this.p2 = makeFighter(FIGHTERS.bram, 640, -1);
    this.state = 'title'; // title | howto | intro | fight | roundEnd | matchEnd
    this.stateFrame = 0;
    this.timer = ROUND_TIME_FRAMES;
    this.round = 1;
    this.effects = [];
    this.hitstop = 0;
    this.shake = 0;
    this.slowmo = 0;
    this.cpu = true;
    this.koWinner = null;
    this.frame = 0;
    this.mouse = this.input.mouse;
    this.menuButtons = [
      { id: 'start', label: 'START FIGHT', x: 330, y: 240, w: 300, h: 46 },
      { id: 'cpu', label: 'CPU OPPONENT: ON', x: 330, y: 296, w: 300, h: 46 },
      { id: 'howto', label: 'HOW TO PLAY', x: 330, y: 352, w: 300, h: 46 },
    ];
    this.input.onKey = (code) => this.handleMenuKey(code);
    this.shot = null; // ?shot= hook name, or null in normal play
    this.applyShotParam();
  }

  // Deterministic states for screenshots: ?shot=title|fight|special|ko.
  // Still a real render of the game's own code — it only sets up the match state.
  applyShotParam() {
    const q = new URLSearchParams(window.location.search);
    const shot = q.get('shot');
    if (!shot) return;
    this.shot = shot;
    if (shot === 'title') {
      this.state = 'title';
      return;
    }
    this.startMatch();
    this.state = 'fight';
    if (shot === 'fight') {
      this.p1.x = 400; this.p2.x = 540;
      this.p2.hp = 62; this.p1.hp = 84;
      this.p1.meter = 40; this.p2.meter = 55;
      this.p2.roundsWon = 1;
      this.p2.state = 'hitstun'; this.p2.stateFrame = 2; this.p2.flash = 4;
      this.effects.push({ kind: 'spark', x: 520, y: 380, life: 10, max: 16, big: false });
      this.effects.push({ kind: 'damage', x: 520, y: 350, life: 20, max: 30, text: '9' });
    } else if (shot === 'special') {
      this.p1.x = 380; this.p2.x = 560;
      this.p2.hp = 40; this.p1.hp = 71;
      this.p1.meter = 20; this.p2.meter = 80;
      this.p1.roundsWon = 1;
      this.p1.state = 'attack';
      this.p1.attack = { move: FIGHTERS.kira.moves.special, kind: 'special' };
      this.p1.stateFrame = 15;
      this.effects.push({ kind: 'spark', x: 545, y: 380, life: 8, max: 16, big: true });
      this.effects.push({ kind: 'damage', x: 545, y: 344, life: 22, max: 30, text: '17' });
    } else if (shot === 'ko') {
      this.p1.x = 400; this.p2.x = 560;
      this.p2.hp = 0; this.p1.hp = 58;
      this.p1.roundsWon = 1; this.p2.roundsWon = 1;
      this.p2.state = 'ko'; this.p2.stateFrame = 0;
      this.p2.vx = -6;
      this.state = 'roundEnd';
      this.stateFrame = 40;
      this.koWinner = this.p1;
      this.slowmo = 0;
    }
  }

  handleMenuKey(code) {
    this.sounds.ensure();
    if (code === 'KeyM') { this.sounds.setMuted(!this.sounds.muted); return; }
    if (this.state === 'title') {
      if (code === 'Enter' || code === 'Space') this.startMatch();
      else if (code === 'KeyC') this.toggleCpu();
      else if (code === 'KeyH') this.state = 'howto';
    } else if (this.state === 'howto') {
      if (code === 'Enter' || code === 'Space' || code === 'Escape') this.state = 'title';
    } else if (this.state === 'matchEnd') {
      if (code === 'KeyR' || code === 'Enter') this.startMatch();
    } else if (this.state === 'fight' || this.state === 'roundEnd') {
      if (code === 'KeyR') this.startMatch();
      else if (code === 'KeyC') this.toggleCpu();
    }
  }

  toggleCpu() {
    this.cpu = !this.cpu;
    const btn = this.menuButtons.find((b) => b.id === 'cpu');
    if (btn) btn.label = `CPU OPPONENT: ${this.cpu ? 'ON' : 'OFF'}`;
    this.sounds.ui();
  }

  startMatch() {
    this.p1.roundsWon = 0;
    this.p2.roundsWon = 0;
    this.round = 1;
    this.startRound();
    this.state = 'intro';
    this.stateFrame = 0;
    this.sounds.round();
  }

  startRound() {
    resetFighter(this.p1, 320, 1);
    resetFighter(this.p2, 640, -1);
    this.timer = ROUND_TIME_FRAMES;
    this.effects = [];
    this.hitstop = 0;
    this.shake = 0;
    this.slowmo = 0;
    this.koWinner = null;
  }

  handleClick() {
    if (!this.input.mouse.clicked) return;
    const { x, y } = this.input.mouse;
    if (this.state === 'title') {
      for (const b of this.menuButtons) {
        if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
          this.sounds.ensure();
          this.sounds.ui();
          if (b.id === 'start') this.startMatch();
          else if (b.id === 'cpu') this.toggleCpu();
          else if (b.id === 'howto') this.state = 'howto';
          return;
        }
      }
    } else if (this.state === 'howto') {
      this.state = 'title';
    } else if (this.state === 'matchEnd') {
      this.startMatch();
    }
  }

  step() {
    this.frame++;
    this.handleClick();
    if (this.hitstop > 0) { this.hitstop--; this.input.endFrame(); return; }
    const advance = this.slowmo > 0 ? (this.frame % 3 === 0) : true;
    if (advance) this.update();
    this.render();
    this.input.endFrame();
  }

  update() {
    this.stateFrame++;
    if (this.state === 'intro') {
      if (this.stateFrame >= 90) { this.state = 'fight'; this.stateFrame = 0; }
      return;
    }
    if (this.state === 'roundEnd') {
      this.updateFighterPhysics(this.p1);
      this.updateFighterPhysics(this.p2);
      if (this.stateFrame >= 150) {
        if (this.koWinner && this.koWinner.roundsWon >= ROUNDS_TO_WIN) {
          this.state = 'matchEnd';
          this.stateFrame = 0;
          this.sounds.win();
        } else {
          this.round++;
          this.startRound();
          this.state = 'intro';
          this.stateFrame = 0;
          this.sounds.round();
        }
      }
      return;
    }
    if (this.state !== 'fight') return;

    // Screenshot hooks: keep the staged hit / special visible while the page sits
    // open, so the captured frame shows the sparks and the attack pose.
    if (this.shot === 'fight') {
      this.p1.x = 400; this.p2.x = 540;
      this.p2.state = 'hitstun'; this.p2.stateFrame = 2;
      this.p2.flash = 4;
      if (!this.effects.some((e) => e.kind === 'spark')) {
        this.effects.push({ kind: 'spark', x: 520, y: 380, life: 16, max: 16, big: false });
        this.effects.push({ kind: 'damage', x: 520, y: 350, life: 30, max: 30, text: '9' });
      }
    } else if (this.shot === 'special') {
      this.p1.x = 380; this.p2.x = 560;
      if (this.p1.state !== 'attack') {
        this.p1.state = 'attack';
        this.p1.stateFrame = 15;
        this.p1.attack = { move: FIGHTERS.kira.moves.special, kind: 'special' };
      }
      if (this.p1.stateFrame > 19) this.p1.stateFrame = 15; // hold the active pose
      this.p2.state = 'hitstun'; this.p2.stateFrame = 2;
      this.p2.flash = 4;
      if (!this.effects.some((e) => e.kind === 'spark')) {
        this.effects.push({ kind: 'spark', x: 545, y: 380, life: 16, max: 16, big: true });
        this.effects.push({ kind: 'damage', x: 545, y: 344, life: 30, max: 30, text: '17' });
      }
    }

    // Timer.
    this.timer--;
    if (this.timer <= 0) {
      this.endRoundByTimeout();
      return;
    }

    // Facing: fighters always face each other.
    this.p1.facing = this.p1.x <= this.p2.x ? 1 : -1;
    this.p2.facing = -this.p1.facing;

    const in1 = readPlayerInput(this.input, P1_KEYS);
    const in2 = this.cpu ? this.cpuInput() : readPlayerInput(this.input, P2_KEYS);
    this.updateFighter(this.p1, in1);
    this.updateFighter(this.p2, in2);

    // Hit resolution, both directions.
    const onEvent = (ev) => this.onCombatEvent(ev);
    resolveHit(this.p1, this.p2, this.effects, onEvent);
    resolveHit(this.p2, this.p1, this.effects, onEvent);

    // Separation: fighters cannot pass through each other.
    const minDist = (this.p1.def.width + this.p2.def.width) / 2 - 6;
    const dx = this.p2.x - this.p1.x;
    if (Math.abs(dx) < minDist) {
      const push = (minDist - Math.abs(dx)) / 2;
      const s = dx >= 0 ? 1 : -1;
      this.p1.x = Math.max(ARENA_LEFT, Math.min(ARENA_RIGHT, this.p1.x - push * s));
      this.p2.x = Math.max(ARENA_LEFT, Math.min(ARENA_RIGHT, this.p2.x + push * s));
    }

    // Effects age.
    for (const e of this.effects) e.life--;
    this.effects = this.effects.filter((e) => e.life > 0);
    if (this.shake > 0) this.shake--;
    if (this.slowmo > 0) this.slowmo--;
  }

  onCombatEvent(ev) {
    if (ev.type === 'hit') {
      this.hitstop = ev.hitstop;
      this.shake = ev.damage >= 16 ? 10 : ev.damage >= 9 ? 6 : 3;
      if (ev.damage >= 16) this.sounds.special();
      else if (ev.damage >= 9) this.sounds.kick();
      else this.sounds.jab();
      if (ev.ko) this.endRoundByKO(ev.defender === this.p1 ? this.p2 : this.p1, ev.defender);
    } else if (ev.type === 'block') {
      this.hitstop = ev.hitstop;
      this.sounds.block();
    }
  }

  endRoundByKO(winner, loser) {
    loser.state = 'ko';
    loser.stateFrame = 0;
    winner.state = 'win';
    winner.roundsWon++;
    this.koWinner = winner;
    this.state = 'roundEnd';
    this.stateFrame = 0;
    this.slowmo = 90;
    this.shake = 12;
    this.sounds.ko();
  }

  endRoundByTimeout() {
    const winner = this.p1.hp === this.p2.hp ? null : (this.p1.hp > this.p2.hp ? this.p1 : this.p2);
    if (!winner) {
      // Draw round: replay it.
      this.startRound();
      this.state = 'intro';
      this.stateFrame = 0;
      return;
    }
    const loser = winner === this.p1 ? this.p2 : this.p1;
    loser.state = 'ko';
    loser.stateFrame = 0;
    winner.state = 'win';
    winner.roundsWon++;
    this.koWinner = winner;
    this.state = 'roundEnd';
    this.stateFrame = 0;
    this.sounds.ko();
  }

  // --- Fighter update ---

  updateFighter(f, inp) {
    f.stateFrame++;
    if (f.flash > 0) f.flash--;
    if (f.dashCooldown > 0) f.dashCooldown--;

    if (f.state === 'ko') { this.updateFighterPhysics(f); return; }
    if (f.state === 'hitstun') {
      const stun = hitstunFrames(9);
      if (f.stateFrame >= stun) { f.state = 'idle'; f.stateFrame = 0; }
      this.updateFighterPhysics(f);
      return;
    }
    if (f.state === 'blockstun') {
      if (f.stateFrame >= 8) { f.state = 'idle'; f.stateFrame = 0; }
      this.updateFighterPhysics(f);
      return;
    }
    if (f.state === 'attack') {
      if (f.stateFrame >= attackTotalFrames(f)) {
        f.attack = null;
        f.state = 'idle';
        f.stateFrame = 0;
      }
      this.updateFighterPhysics(f);
      return;
    }

    // Blocking.
    const wantBlock = inp.block && f.onGround;
    f.blocking = wantBlock;
    if (wantBlock) {
      f.state = 'block';
      f.vx *= 0.7;
      this.updateFighterPhysics(f);
      return;
    }

    // Attacks (buffered input keeps them responsive).
    if (inp.special && startAttack(f, 'special')) { this.sounds.special(); this.updateFighterPhysics(f); return; }
    if (inp.kick && startAttack(f, 'kick')) { this.updateFighterPhysics(f); return; }
    if (inp.jab && startAttack(f, 'jab')) { this.updateFighterPhysics(f); return; }

    // Jump.
    if (inp.jump && f.onGround) {
      f.vy = f.def.jumpVel;
      f.onGround = false;
      f.state = 'jump';
      f.stateFrame = 0;
      this.sounds.jump();
      this.effects.push({ kind: 'dust', x: f.x, y: GROUND_Y, life: 12, max: 12 });
    }

    // Walk.
    const dir = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
    if (dir !== 0 && f.onGround) {
      f.vx += dir * WALK_ACCEL;
      f.vx = Math.max(-f.def.speed, Math.min(f.def.speed, f.vx));
      f.state = 'walk';
      f.walkPhase += 0.35;
    } else if (f.onGround) {
      f.vx *= 0.7;
      if (Math.abs(f.vx) < 0.1) f.vx = 0;
      f.state = inp.crouch ? 'crouch' : 'idle';
    }
    this.updateFighterPhysics(f);
  }

  updateFighterPhysics(f) {
    if (!f.onGround) f.vy += GRAVITY;
    f.x += f.vx;
    f.y += f.vy;
    f.x = Math.max(ARENA_LEFT, Math.min(ARENA_RIGHT, f.x));
    if (f.y >= GROUND_Y) {
      if (!f.onGround && f.vy > 4) this.effects.push({ kind: 'dust', x: f.x, y: GROUND_Y, life: 12, max: 12 });
      f.y = GROUND_Y;
      f.vy = 0;
      if (!f.onGround) { f.onGround = true; if (f.state === 'jump') { f.state = 'idle'; f.stateFrame = 0; } }
    }
    if (f.onGround) f.vx *= 0.86;
  }

  // --- Simple CPU opponent for P2 ---

  cpuInput() {
    const me = this.p2;
    const foe = this.p1;
    const dist = Math.abs(foe.x - me.x);
    const toward = foe.x > me.x;
    const inp = { left: false, right: false, jump: false, block: false, crouch: false, jab: false, kick: false, special: false };
    if (me.state === 'attack' || me.state === 'hitstun' || me.state === 'blockstun' || me.state === 'ko') return inp;
    // React to an incoming attack: block sometimes.
    if (foe.state === 'attack' && foe.attack && foe.stateFrame < foe.attack.move.startup && dist < 140 && Math.random() < 0.45) {
      inp.block = true;
      return inp;
    }
    if (dist > 110) {
      inp.left = !toward;
      inp.right = toward;
      if (dist > 260 && Math.random() < 0.01) inp.jump = true;
    } else if (dist > 80) {
      inp.left = !toward;
      inp.right = toward;
      if (Math.random() < 0.05) inp.kick = true;
    } else {
      const r = Math.random();
      if (r < 0.35) inp.jab = true;
      else if (r < 0.55) inp.kick = true;
      else if (r < 0.62 && me.meter >= 50) inp.special = true;
      else if (r < 0.7) inp.block = true;
      else if (r < 0.8) inp.jump = true;
    }
    return inp;
  }

  // --- Render ---

  render() {
    const ctx = this.ctx;
    ctx.save();
    if (this.shake > 0) {
      ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    }
    drawStage(ctx, 960, 540, this.frame);
    // Ground shadows.
    for (const f of [this.p1, this.p2]) {
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.ellipse(f.x, GROUND_Y + 4, 42, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Back fighter first so the front one overlaps.
    const order = this.p1.x < this.p2.x ? [this.p1, this.p2] : [this.p2, this.p1];
    drawFighter(ctx, order[0], this.frame);
    drawFighter(ctx, order[1], this.frame);
    drawEffects(ctx, this.effects);
    ctx.restore();

    if (this.state === 'title') {
      drawTitle(ctx, this, this.frame);
    } else if (this.state === 'howto') {
      drawHowTo(ctx);
    } else {
      drawHUD(ctx, this);
      if (this.state === 'intro') {
        drawBanner(ctx, this.round === 1 ? 'ROUND 1' : this.round === 2 ? 'ROUND 2' : 'FINAL ROUND', this.stateFrame < 45 ? 'FIGHT!' : '', '#ffd23e');
      } else if (this.state === 'roundEnd') {
        const loser = this.koWinner === this.p1 ? this.p2 : this.p1;
        const timedOut = this.timer <= 0;
        drawBanner(ctx, 'K.O.!', timedOut ? 'TIME UP' : `${this.koWinner.def.name} takes the round`, '#ff5a3c');
        void loser;
      } else if (this.state === 'matchEnd') {
        drawWinner(ctx, this.koWinner);
      }
    }
  }
}
