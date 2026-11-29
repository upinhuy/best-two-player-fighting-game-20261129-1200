// stage.js — the arena backdrop: dusk sky, ember mountains, torches and a stone
// floor. Drawn in flat, muted tones so the fighters always read against it.
export function drawStage(ctx, W, H, t) {
  // Dusk sky gradient.
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#2b1a4a');
  sky.addColorStop(0.45, '#6b2d5c');
  sky.addColorStop(0.75, '#c65a3a');
  sky.addColorStop(1, '#3a1f33');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // Low sun.
  ctx.fillStyle = '#ffb347';
  ctx.beginPath();
  ctx.arc(480, 300, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 179, 71, 0.25)';
  ctx.beginPath();
  ctx.arc(480, 300, 70, 0, Math.PI * 2);
  ctx.fill();

  // Ember mountains, far then near.
  drawRidge(ctx, W, 470, 120, '#4a2b58', [[0, 330], [140, 250], [300, 330], [430, 230], [590, 330], [740, 260], [960, 330]]);
  drawRidge(ctx, W, 470, 80, '#38203f', [[0, 380], [180, 300], [360, 385], [560, 305], [760, 385], [960, 320]]);

  // Stone floor.
  ctx.fillStyle = '#4c3a5e';
  ctx.fillRect(0, 470, W, H - 470);
  ctx.fillStyle = '#5d4a72';
  ctx.fillRect(0, 470, W, 6);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  for (let x = 0; x < W; x += 96) ctx.fillRect(x + 48, 486, 3, H - 486);
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  for (let x = 0; x < W; x += 96) ctx.fillRect(x, 478, 48, 3);

  // Braziers at both edges, flames flickering with time t.
  drawBrazier(ctx, 34, 470, t);
  drawBrazier(ctx, 926, 470, t);

  // Centre emblem on the floor.
  ctx.strokeStyle = 'rgba(255, 210, 62, 0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(480, 505, 26, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(480, 485);
  ctx.lineTo(480, 525);
  ctx.moveTo(460, 505);
  ctx.lineTo(500, 505);
  ctx.stroke();
}

function drawRidge(ctx, W, baseY, _h, color, points) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, baseY);
  for (const [x, y] of points) ctx.lineTo(x, y);
  ctx.lineTo(W, baseY);
  ctx.closePath();
  ctx.fill();
}

function drawBrazier(ctx, x, groundY, t) {
  const flick = Math.sin(t * 0.18 + x) * 3;
  ctx.fillStyle = '#2c2138';
  ctx.fillRect(x - 14, groundY - 46, 28, 46);
  ctx.fillStyle = '#6b5433';
  ctx.fillRect(x - 20, groundY - 52, 40, 10);
  ctx.fillStyle = '#ff7a2e';
  ctx.beginPath();
  ctx.moveTo(x - 12, groundY - 52);
  ctx.quadraticCurveTo(x - 16, groundY - 76 + flick, x, groundY - 84 + flick);
  ctx.quadraticCurveTo(x + 16, groundY - 76 + flick, x + 12, groundY - 52);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath();
  ctx.moveTo(x - 6, groundY - 52);
  ctx.quadraticCurveTo(x - 8, groundY - 68 + flick, x, groundY - 72 + flick);
  ctx.quadraticCurveTo(x + 8, groundY - 68 + flick, x + 6, groundY - 52);
  ctx.closePath();
  ctx.fill();
}
