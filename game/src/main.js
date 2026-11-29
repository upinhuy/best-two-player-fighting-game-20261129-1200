// main.js — bootstrap: creates the game and runs its 60 fps loop.
import { Game } from './game.js';

const canvas = document.getElementById('game');
const game = new Game(canvas);
canvas.focus();

let last = 0;
function loop(now) {
  requestAnimationFrame(loop);
  if (now - last < 1000 / 60) return;
  last = now;
  game.step();
}
requestAnimationFrame(loop);

// Expose the game for play-testing and screenshots.
window.__emberClash = game;
