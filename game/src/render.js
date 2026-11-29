// render.js — everything drawn on screen: the two fighters (original vector art),
// hit sparks and effects, the HUD (health bars, timer, round pips, meter) and the
// title / round / K.O. / winner screens.
import { FIGHTERS, GROUND_Y } from './fighters.js';

// Draw one fighter at its current state. The fox is tall, lean and orange with big
// ears and a bushy tail; the badger is wide, low and grey with a pale stripe.
export function drawFighter(ctx, f, t) {
  const d = f.def;
  const crouch = f.state === 'crouch' || f.state === 'block';
  const hScale = crouch ? 0.74 : 1;
  const w = d.width;
  const h = d.height * hScale;
  const bob = f.state === 'idle' ? Math.sin(t * 0.08 + f.x) * 1.5 : 0;
  const top = f.y - h + bob;
  const dir = f.facing;

  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.scale(dir, 1);
  if (f.state === 'ko') ctx.rotate(-1.35); // knocked flat on the ground, head away from the winner
  if (f.flash > 0) ctx.globalAlpha = 0.55;

  // Tail (behind body).
  ctx.fillStyle = d.dark;
  ctx.beginPath();
  if (f.def.id === 'kira') {
    ctx.moveTo(-w * 0.3, -h * 0.45);
    ctx.quadraticCurveTo(-w * 1.05, -h * 0.55, -w * 0.95, -h * 0.1);
    ctx.quadraticCurveTo(-w * 0.6, -h * 0.05, -w * 0.3, -h * 0.2);
  } else {
    ctx.moveTo(-w * 0.4, -h * 0.5);
    ctx.quadraticCurveTo(-w * 0.85, -h * 0.4, -w * 0.7, -h * 0.12);
    ctx.quadraticCurveTo(-w * 0.5, -h * 0.08, -w * 0.4, -h * 0.25);
  }
  ctx.closePath();
  ctx.fill();
  if (f.def.id === 'kira') {
    ctx.fillStyle = d.accent;
    ctx.beginPath();
    ctx.moveTo(-w * 0.95, -h * 0.1);
    ctx.quadraticCurveTo(-w * 1.05, -h * 0.28, -w * 0.8, -h * 0.18);
    ctx.quadraticCurveTo(-w * 0.7, -h * 0.05, -w * 0.6, -h * 0.12);
    ctx.closePath();
    ctx.fill();
  }

  // Legs.
  const legSwing = f.state === 'walk' ? Math.sin(f.walkPhase) * 8 : 0;
  ctx.fillStyle = d.dark;
  ctx.fillRect(-w * 0.28 - 4 + legSwing * 0.4, -h * 0.28, 10, h * 0.28);
  ctx.fillRect(w * 0.12 - 4 - legSwing * 0.4, -h * 0.28, 10, h * 0.28);

  // Body.
  ctx.fillStyle = d.fur;
  ctx.beginPath();
  ctx.moveTo(-w * 0.42, -h * 0.18);
  ctx.quadraticCurveTo(-w * 0.5, -h * 0.75, -w * 0.2, -h * 0.82);
  ctx.quadraticCurveTo(w * 0.28, -h * 0.85, w * 0.38, -h * 0.5);
  ctx.quadraticCurveTo(w * 0.42, -h * 0.2, w * 0.3, -h * 0.16);
  ctx.closePath();
  ctx.fill();
  // Belly patch.
  ctx.fillStyle = d.belly;
  ctx.beginPath();
  ctx.ellipse(w * 0.08, -h * 0.42, w * 0.2, h * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();

  // Head.
  const hy = -h * 0.86;
  ctx.fillStyle = d.fur;
  ctx.beginPath();
  ctx.arc(w * 0.06, hy, w * 0.34, 0, Math.PI * 2);
  ctx.fill();
  // Ears: tall triangles for the fox, small rounded for the badger.
  if (f.def.id === 'kira') {
    ctx.beginPath();
    ctx.moveTo(-w * 0.12, hy - w * 0.2);
    ctx.lineTo(-w * 0.28, hy - w * 0.62);
    ctx.lineTo(w * 0.02, hy - w * 0.3);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(w * 0.16, hy - w * 0.24);
    ctx.lineTo(w * 0.3, hy - w * 0.62);
    ctx.lineTo(w * 0.4, hy - w * 0.22);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = d.accent;
    ctx.beginPath();
    ctx.moveTo(-w * 0.14, hy - w * 0.24);
    ctx.lineTo(-w * 0.24, hy - w * 0.5);
    ctx.lineTo(-w * 0.02, hy - w * 0.3);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(-w * 0.12, hy - w * 0.22, w * 0.13, 0, Math.PI * 2);
    ctx.arc(w * 0.26, hy - w * 0.22, w * 0.13, 0, Math.PI * 2);
    ctx.fill();
    // Badger's pale head stripe.
    ctx.fillStyle = d.belly;
    ctx.beginPath();
    ctx.ellipse(w * 0.06, hy - w * 0.08, w * 0.1, w * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Eye.
  ctx.fillStyle = '#1a1210';
  ctx.beginPath();
  ctx.arc(w * 0.2, hy - w * 0.04, 4, 0, Math.PI * 2);
  ctx.fill();
  // Snout.
  ctx.fillStyle = d.belly;
  ctx.beginPath();
  ctx.ellipse(w * 0.32, hy + w * 0.1, w * 0.14, w * 0.09, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1a1210';
  ctx.beginPath();
  ctx.arc(w * 0.44, hy + w * 0.08, 3.5, 0, Math.PI * 2);
  ctx.fill();

  // Arms and the attack limb.
  drawArms(ctx, f, w, h, top);

  // Block shield.
  if (f.state === 'block' || f.state === 'blockstun') {
    ctx.strokeStyle = 'rgba(140, 200, 255, 0.9)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(w * 0.55, -h * 0.5, 34, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.stroke();
    ctx.fillStyle = 'rgba(140, 200, 255, 0.18)';
    ctx.beginPath();
    ctx.moveTo(w * 0.55, -h * 0.5);
    ctx.arc(w * 0.55, -h * 0.5, 34, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Special-move aura.
  if (f.attack && f.attack.kind === 'special' && f.state === 'attack') {
    ctx.save();
    ctx.globalAlpha = 0.5 + Math.sin(t * 0.5) * 0.2;
    ctx.strokeStyle = d.accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(f.x, f.y - h * 0.5, w * 0.9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  void top;
}

function drawArms(ctx, f, w, h, _top) {
  const d = f.def;
  const atk = f.attack;
  const attacking = f.state === 'attack' && atk;
  ctx.fillStyle = d.fur;
  if (!attacking) {
    // Guard pose: one arm forward, one back.
    ctx.beginPath();
    ctx.ellipse(w * 0.3, -h * 0.55, 9, 16, -0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(-w * 0.28, -h * 0.5, 9, 16, 0.5, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  const m = atk.move;
  const phase = f.stateFrame / (m.startup + m.active + m.recovery);
  const reach = atk.kind === 'jab' ? 26 : atk.kind === 'kick' ? 44 : 58;
  const ext = Math.sin(Math.min(1, phase * 2.2) * Math.PI * 0.5) * reach;
  if (atk.kind === 'kick') {
    // Extended leg.
    ctx.fillStyle = d.dark;
    ctx.fillRect(w * 0.2, -h * 0.3, ext + 18, 12);
    ctx.fillStyle = d.accent;
    ctx.fillRect(w * 0.2 + ext + 8, -h * 0.32, 12, 16);
    ctx.beginPath();
    ctx.ellipse(w * 0.28, -h * 0.55, 9, 16, -0.6, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Extended arm (jab or special lunge).
    ctx.fillStyle = d.fur;
    ctx.beginPath();
    ctx.ellipse(w * 0.3 + ext * 0.5, -h * 0.58, 14 + ext * 0.5, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = d.accent;
    ctx.beginPath();
    ctx.arc(w * 0.3 + ext + 6, -h * 0.58, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(-w * 0.28, -h * 0.5, 9, 16, 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ---- Effects ----

export function drawEffects(ctx, effects) {
  for (const e of effects) {
    const p = 1 - e.life / e.max;
    if (e.kind === 'spark') {
      const n = e.big ? 14 : 9;
      ctx.save();
      ctx.globalAlpha = 1 - p;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + p * 1.2;
        const r = 8 + p * (e.big ? 64 : 44);
        const x = e.x + Math.cos(a) * r;
        const y = e.y + Math.sin(a) * r * 0.7;
        ctx.strokeStyle = i % 2 ? '#ffd23e' : '#ff7a2e';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(e.x + Math.cos(a) * r * 0.4, e.y + Math.sin(a) * r * 0.4 * 0.7);
        ctx.lineTo(x, y);
        ctx.stroke();
      }
      ctx.fillStyle = '#fff6c9';
      ctx.beginPath();
      ctx.arc(e.x, e.y, 10 * (1 - p) + 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (e.kind === 'block') {
      ctx.save();
      ctx.globalAlpha = 1 - p;
      ctx.strokeStyle = '#8cc8ff';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(e.x, e.y, 12 + p * 26, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    } else if (e.kind === 'damage') {
      ctx.save();
      ctx.globalAlpha = 1 - p * p;
      ctx.font = 'bold 26px "Trebuchet MS", Verdana, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffe14d';
      ctx.strokeStyle = '#7a1e00';
      ctx.lineWidth = 4;
      const y = e.y - p * 46;
      ctx.strokeText(e.text, e.x, y);
      ctx.fillText(e.text, e.x, y);
      ctx.restore();
    } else if (e.kind === 'dust') {
      ctx.save();
      ctx.globalAlpha = 0.5 * (1 - p);
      ctx.fillStyle = '#c9b8d9';
      ctx.beginPath();
      ctx.arc(e.x, e.y - p * 10, 5 + p * 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}

// ---- HUD ----

function healthBar(ctx, x, y, w, hp, flip, color) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x - 2, y - 2, w + 4, 20);
  ctx.fillStyle = '#3a2b52';
  ctx.fillRect(x, y, w, 16);
  const frac = Math.max(0, hp / 100);
  const bw = w * frac;
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  if (flip) {
    grad.addColorStop(0, '#ff5a3c');
    grad.addColorStop(1, '#ffd23e');
  } else {
    grad.addColorStop(0, '#ffd23e');
    grad.addColorStop(1, '#ff5a3c');
  }
  ctx.fillStyle = grad;
  if (flip) ctx.fillRect(x + w - bw, y, bw, 16);
  else ctx.fillRect(x, y, bw, 16);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 15px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = flip ? 'right' : 'left';
  ctx.fillText(String(Math.ceil(hp)), flip ? x + w - 6 : x + 6, y + 13);
}

export function drawHUD(ctx, game) {
  const W = 960;
  const p1 = game.p1;
  const p2 = game.p2;
  ctx.textAlign = 'left';
  // Names + health.
  ctx.font = 'bold 18px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = FIGHTERS.kira.accent;
  ctx.fillText('P1 · KIRA the Ember Fox', 24, 30);
  ctx.fillStyle = FIGHTERS.bram.accent;
  ctx.textAlign = 'right';
  ctx.fillText('BRAM the Stone Badger · P2', W - 24, 30);
  ctx.textAlign = 'left';
  healthBar(ctx, 24, 40, 380, p1.hp, false, FIGHTERS.kira.color);
  healthBar(ctx, W - 24 - 380, 40, 380, p2.hp, true, FIGHTERS.bram.color);

  // Round pips.
  drawPips(ctx, 24, 66, p1.roundsWon, FIGHTERS.kira.accent);
  drawPips(ctx, W - 24, 66, p2.roundsWon, FIGHTERS.bram.accent, true);

  // Timer.
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath();
  ctx.arc(480, 52, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd23e';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 28px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.max(0, Math.ceil(game.timer / 60))), 480, 62);

  // Meter bars.
  drawMeter(ctx, 24, 86, 200, p1.meter, FIGHTERS.kira.accent, false);
  drawMeter(ctx, W - 24 - 200, 86, 200, p2.meter, FIGHTERS.bram.accent, true);
  ctx.font = 'bold 12px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#d9c8ef';
  ctx.textAlign = 'left';
  ctx.fillText('METER — H for Ember Rush', 24, 116);
  ctx.textAlign = 'right';
  ctx.fillText('METER — / for Stone Slam', W - 24, 116);
  ctx.textAlign = 'left';

  // CPU tag.
  if (game.cpu) {
    ctx.fillStyle = '#8cc8ff';
    ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('CPU controls P2 — press C to switch to 2 players', 24, 138);
  }
}

function drawPips(ctx, x, y, won, color, right = false) {
  for (let i = 0; i < 2; i++) {
    const px = right ? x - i * 26 : x + i * 26;
    ctx.beginPath();
    ctx.arc(px - (right ? 10 : -10), y, 8, 0, Math.PI * 2);
    ctx.fillStyle = i < won ? color : 'rgba(255,255,255,0.18)';
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function drawMeter(ctx, x, y, w, meter, color, flip) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x - 2, y - 2, w + 4, 12);
  ctx.fillStyle = '#2c2138';
  ctx.fillRect(x, y, w, 8);
  const mw = w * Math.min(1, meter / 100);
  ctx.fillStyle = meter >= 50 ? color : '#7a6a92';
  if (flip) ctx.fillRect(x + w - mw, y, mw, 8);
  else ctx.fillRect(x, y, mw, 8);
}

// ---- Screens ----

export function drawTitle(ctx, game, t) {
  ctx.fillStyle = 'rgba(12, 6, 20, 0.55)';
  ctx.fillRect(0, 0, 960, 540);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 64px "Trebuchet MS", Verdana, sans-serif';
  ctx.strokeStyle = '#7a1e00';
  ctx.lineWidth = 8;
  ctx.strokeText('EMBER CLASH', 480, 120);
  ctx.fillText('EMBER CLASH', 480, 120);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 26px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('KIRA the Ember Fox  vs  BRAM the Stone Badger', 480, 160);
  ctx.fillStyle = '#d9c8ef';
  ctx.font = '16px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('A two-player fighting game — best of 3 rounds, 60 seconds a round.', 480, 188);
  ctx.fillText('Jab, kick and a meter-powered special. Block to survive. Read your rival.', 480, 212);

  // Menu buttons (clickable).
  const buttons = game.menuButtons;
  for (const b of buttons) {
    const hover = game.mouse.x >= b.x && game.mouse.x <= b.x + b.w && game.mouse.y >= b.y && game.mouse.y <= b.y + b.h;
    ctx.fillStyle = hover ? '#ffd23e' : '#3a2b52';
    ctx.strokeStyle = '#ffd23e';
    ctx.lineWidth = 2;
    roundRect(ctx, b.x, b.y, b.w, b.h, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = hover ? '#2b1a4a' : '#fff';
    ctx.font = 'bold 20px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(b.label, b.x + b.w / 2, b.y + 30);
  }
  ctx.fillStyle = '#b9a8d6';
  ctx.font = '15px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('P1: A/D move · W jump · S block · F jab · G kick · H special', 480, 452);
  ctx.fillText('P2: Arrow keys · ↓ block · , jab · . kick · / special', 480, 476);
  ctx.fillText('Click START or press Enter. C toggles the CPU opponent.', 480, 500);
  void t;
}

export function drawHowTo(ctx) {
  ctx.fillStyle = 'rgba(12, 6, 20, 0.8)';
  ctx.fillRect(0, 0, 960, 540);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 40px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('HOW TO PLAY', 480, 80);
  ctx.fillStyle = '#fff';
  ctx.font = '18px "Trebuchet MS", Verdana, sans-serif';
  const lines = [
    'JAB (F / ,) — fast, short reach, little recovery. Poke and pressure.',
    'KICK (G / .) — mid reach, more damage, slower to recover.',
    'SPECIAL (H / /) — long reach, big damage, costs 50 meter. Meter grows as you hit.',
    'BLOCK (hold S / ↓) — blocks mid attacks, takes only 1 chip damage. Watch the shield.',
    'JUMP (W / ↑) and DASH (double-tap toward) — cross up and close distance.',
    'First to win 2 rounds takes the match. 60 seconds a round — timeout goes to more health.',
    'K.O. ends the round in slow motion. Press R to rematch.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, 480, 140 + i * 34));
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 20px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('Press Enter or click anywhere to go back', 480, 420);
}

export function drawBanner(ctx, text, sub, color) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 84px "Trebuchet MS", Verdana, sans-serif';
  ctx.strokeStyle = 'rgba(0,0,0,0.7)';
  ctx.lineWidth = 12;
  ctx.strokeText(text, 480, 250);
  ctx.fillStyle = color;
  ctx.fillText(text, 480, 250);
  if (sub) {
    ctx.font = 'bold 26px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = '#fff';
    ctx.strokeText(sub, 480, 296);
    ctx.fillText(sub, 480, 296);
  }
  ctx.restore();
}

export function drawWinner(ctx, winner) {
  ctx.fillStyle = 'rgba(12, 6, 20, 0.6)';
  ctx.fillRect(0, 0, 960, 540);
  ctx.textAlign = 'center';
  ctx.fillStyle = winner.def.accent;
  ctx.font = 'bold 56px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(`${winner.def.name} WINS!`, 480, 200);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 24px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(`${winner.def.title} takes the match — ${winner.roundsWon} rounds to ${winner.roundsWon === 2 ? 0 : 1}.`, 480, 244);
  ctx.fillStyle = '#d9c8ef';
  ctx.font = '18px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('Press R or click REMATCH to fight again', 480, 300);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
