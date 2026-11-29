// Constantes (ajustables)
const CANVAS_W = 800;
const CANVAS_H = 600;
const COLS = 10;
const ROWS = 6;
const BLOCK_W = 64;            // sprite 32x16 escalado x2
const BLOCK_H = 32;
const BLOCK_OFFSET_X = 80;     // (800 - 10*64) / 2
const BLOCK_OFFSET_Y = 60;
const BLOCK_POINTS = 10;
const INITIAL_LIVES = 3;
const BALL_SPEED = 6;          // px/frame, constante
const PADDLE_SPEED = 8;        // px/frame con teclado
const SPEED_STEP = 0.5;        // px/frame añadidos por nivel
const SOUND_BOUNCE = new Audio('assets/sounds/ball-bounce.mp3');
const SOUND_BREAK = new Audio('assets/sounds/break-sound.mp3');

// Reinicia el clip y lo reproduce; ignora el bloqueo de autoplay del navegador
function playSound(audio) {
  audio.currentTime = 0;
  audio.play().catch(() => {});
}

// Niveles: 6 cadenas de 10 caracteres por nivel (fila 0 arriba).
// '.' = sin bloque. Letra = color: r red, y yellow, c cyan, m magenta, h hotpink, g green.
const LEVEL_COLORS = { r: 'red', y: 'yellow', c: 'cyan', m: 'magenta', h: 'hotpink', g: 'green' };
const LEVELS = [
  // 1: rejilla completa (igual que SPEC 01)
  ['rrrrrrrrrr', 'yyyyyyyyyy', 'cccccccccc', 'mmmmmmmmmm', 'hhhhhhhhhh', 'gggggggggg'],
  // 2: tablero de ajedrez
  ['r.r.r.r.r.', '.y.y.y.y.y', 'c.c.c.c.c.', '.m.m.m.m.m', 'h.h.h.h.h.', '.g.g.g.g.g'],
  // 3: pirámide
  ['....rr....', '...yyyy...', '..cccccc..', '.mmmmmmmm.', 'hhhhhhhhhh', 'gggggggggg'],
  // 4: columnas con huecos
  ['r.rr..rr.r', 'y.yy..yy.y', 'c.cc..cc.c', 'm.mm..mm.m', 'h.hh..hh.h', 'g.gg..gg.g'],
  // 5: marco con relleno central
  ['rrrrrrrrrr', 'y........y', 'c.mmmmmm.c', 'c.mmmmmm.c', 'y........y', 'gggggggggg'],
];

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;

// Estado del juego
const PADDLE_W = 162;          // tamaño nativo del sprite
const PADDLE_H = 14;
const PADDLE_Y = CANVAS_H - 40;

const BALL_SIZE = 16;
const MAX_BOUNCE_ANGLE = Math.PI / 3; // ±60° respecto a la vertical

const state = {
  score: 0,
  lives: INITIAL_LIVES,
  level: 1, // 1..5
  ballSpeed: BALL_SPEED, // BALL_SPEED + (level - 1) * SPEED_STEP
  phase: 'serving', // 'serving' (bola pegada) | 'playing'
  paddle: { x: (CANVAS_W - PADDLE_W) / 2, y: PADDLE_Y, w: PADDLE_W, h: PADDLE_H },
  ball: { x: 0, y: 0, w: BALL_SIZE, h: BALL_SIZE, vx: 0, vy: 0 },
  blocks: [], // { x, y, w, h, color, alive }
  explosions: [], // { x, y, w, h, color, start }
  now: performance.now(), // timestamp del rAF actual (ms)
  keys: { left: false, right: false },
};

function clampPaddle() {
  const p = state.paddle;
  p.x = Math.max(0, Math.min(CANVAS_W - p.w, p.x));
}

// Pega la bola al centro superior del paddle
function stickBallToPaddle() {
  const p = state.paddle;
  const b = state.ball;
  b.x = p.x + (p.w - b.w) / 2;
  b.y = p.y - b.h;
}

// Lanza la bola hacia arriba, solo si está pegada
function launchBall() {
  if (state.phase !== 'serving') return;
  state.phase = 'playing';
  state.ball.vx = 0;
  state.ball.vy = -state.ballSpeed;
}

stickBallToPaddle();

canvas.addEventListener('click', launchBall);

window.addEventListener('keydown', (e) => {
  if (e.code === 'Space') {
    e.preventDefault();
    launchBall();
  }
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') state.keys.left = true;
  if (e.code === 'ArrowRight' || e.code === 'KeyD') state.keys.right = true;
});

window.addEventListener('keyup', (e) => {
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') state.keys.left = false;
  if (e.code === 'ArrowRight' || e.code === 'KeyD') state.keys.right = false;
});

// El mouse centra el paddle bajo el cursor (último input activo manda)
canvas.addEventListener('mousemove', (e) => {
  const rect = canvas.getBoundingClientRect();
  const scale = CANVAS_W / canvas.clientWidth;
  const mouseX = (e.clientX - rect.left - canvas.clientLeft) * scale;
  state.paddle.x = mouseX - state.paddle.w / 2;
  clampPaddle();
});

function createBlocks() {
  const blocks = [];
  const pattern = LEVELS[state.level - 1];
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const color = LEVEL_COLORS[pattern[row][col]];
      if (!color) continue; // '.' = sin bloque
      blocks.push({
        x: BLOCK_OFFSET_X + col * BLOCK_W,
        y: BLOCK_OFFSET_Y + row * BLOCK_H,
        w: BLOCK_W,
        h: BLOCK_H,
        color,
        alive: true,
      });
    }
  }
  return blocks;
}

state.blocks = createBlocks();

function update() {
  const p = state.paddle;
  if (state.keys.left) p.x -= PADDLE_SPEED;
  if (state.keys.right) p.x += PADDLE_SPEED;
  clampPaddle();

  const b = state.ball;
  if (state.phase === 'serving') {
    stickBallToPaddle();
  } else {
    b.x += b.vx;
    b.y += b.vy;
    bounceWalls();
    bouncePaddle();
    bounceBlocks();
    checkBallLost();
  }

  // Descarta explosiones cuya animación ya terminó
  state.explosions = state.explosions.filter((e) => state.now - e.start < EXPLOSION_DURATION);
}

// Bola bajo el borde inferior: resta vida; sin vidas reinicia la partida
function checkBallLost() {
  const b = state.ball;
  if (b.y <= CANVAS_H) return;
  state.lives--;
  if (state.lives <= 0) {
    resetGame();
  } else {
    state.phase = 'serving';
    stickBallToPaddle();
  }
}

function resetGame() {
  state.score = 0;
  state.lives = INITIAL_LIVES;
  state.level = 1;
  state.ballSpeed = BALL_SPEED;
  state.blocks = createBlocks();
  state.phase = 'serving';
  stickBallToPaddle();
}

// Rompe un bloque por frame, invierte el eje de menor penetración, suma puntos
function bounceBlocks() {
  const b = state.ball;
  for (const blk of state.blocks) {
    if (!blk.alive) continue;
    const overlaps =
      b.x < blk.x + blk.w && b.x + b.w > blk.x &&
      b.y < blk.y + blk.h && b.y + b.h > blk.y;
    if (!overlaps) continue;

    const overlapX = Math.min(b.x + b.w - blk.x, blk.x + blk.w - b.x);
    const overlapY = Math.min(b.y + b.h - blk.y, blk.y + blk.h - b.y);
    const ballCx = b.x + b.w / 2;
    const ballCy = b.y + b.h / 2;
    const blkCx = blk.x + blk.w / 2;
    const blkCy = blk.y + blk.h / 2;

    // Sin vx no hay rebote lateral posible: se resuelve por Y
    if (overlapX < overlapY && b.vx !== 0) {
      b.vx = ballCx < blkCx ? -Math.abs(b.vx) : Math.abs(b.vx);
      b.x += ballCx < blkCx ? -overlapX : overlapX;
    } else {
      b.vy = ballCy < blkCy ? -Math.abs(b.vy) : Math.abs(b.vy);
      b.y += ballCy < blkCy ? -overlapY : overlapY;
    }

    blk.alive = false;
    playSound(SOUND_BREAK);
    state.score += BLOCK_POINTS;
    state.explosions.push({
      x: blk.x, y: blk.y, w: blk.w, h: blk.h, color: blk.color, start: state.now,
    });

    // Sin bloques vivos: siguiente nivel (tras el 5 vuelve al 1), conserva puntaje y vidas
    if (state.blocks.every((k) => !k.alive)) {
      state.level = state.level % LEVELS.length + 1;
      state.ballSpeed = BALL_SPEED + (state.level - 1) * SPEED_STEP;
      state.blocks = createBlocks();
      state.phase = 'serving';
      stickBallToPaddle();
    }
    return;
  }
}

// Espejo en paredes izquierda, derecha y techo
function bounceWalls() {
  const b = state.ball;
  if (b.x < 0) {
    b.x = 0;
    b.vx = Math.abs(b.vx);
    playSound(SOUND_BOUNCE);
  } else if (b.x + b.w > CANVAS_W) {
    b.x = CANVAS_W - b.w;
    b.vx = -Math.abs(b.vx);
    playSound(SOUND_BOUNCE);
  }
  if (b.y < 0) {
    b.y = 0;
    b.vy = Math.abs(b.vy);
    playSound(SOUND_BOUNCE);
  }
}

// Rebote en el paddle: ángulo según el punto de impacto, velocidad constante
function bouncePaddle() {
  const b = state.ball;
  const p = state.paddle;
  if (b.vy <= 0) return; // solo cuando la bola baja
  const overlaps =
    b.x < p.x + p.w && b.x + b.w > p.x &&
    b.y < p.y + p.h && b.y + b.h > p.y;
  if (!overlaps) return;

  const ballCenter = b.x + b.w / 2;
  const paddleCenter = p.x + p.w / 2;
  const hit = Math.max(-1, Math.min(1, (ballCenter - paddleCenter) / (p.w / 2)));
  const angle = hit * MAX_BOUNCE_ANGLE; // respecto a la vertical
  b.vx = state.ballSpeed * Math.sin(angle);
  b.vy = -state.ballSpeed * Math.cos(angle);
  b.y = p.y - b.h;
  playSound(SOUND_BOUNCE);
}

function draw() {
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
  for (const b of state.blocks) {
    if (!b.alive) continue;
    drawSprite(ctx, 'block_' + b.color, b.x, b.y, b.w, b.h);
  }
  // Explosiones: frame según tiempo transcurrido, tras los bloques y antes del paddle/bola
  for (const e of state.explosions) {
    const i = Math.min(3, Math.floor((state.now - e.start) / (EXPLOSION_DURATION / 4)));
    drawFrame(ctx, EXPLOSION_FRAMES[e.color][i], e.x, e.y, e.w, e.h);
  }
  const p = state.paddle;
  drawSprite(ctx, 'paddle', p.x, p.y, p.w, p.h);
  const b = state.ball;
  drawSprite(ctx, 'ball', b.x, b.y, b.w, b.h);

  // HUD
  ctx.fillStyle = '#fff';
  ctx.font = '20px monospace';
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.fillText('Puntaje: ' + state.score, 16, 16);
  ctx.textAlign = 'center';
  ctx.fillText('Nivel ' + state.level, CANVAS_W / 2, 16);
  ctx.textAlign = 'left';
  const LIFE_GAP = 6;
  for (let i = 0; i < state.lives; i++) {
    const x = CANVAS_W - 16 - (i + 1) * BALL_SIZE - i * LIFE_GAP;
    drawSprite(ctx, 'ball', x, 18, BALL_SIZE, BALL_SIZE);
  }
}

function loop(now) {
  state.now = now;
  update();
  draw();
  requestAnimationFrame(loop);
}

// El loop arranca solo cuando el spritesheet está cargado
loadSpritesheet(() => {
  requestAnimationFrame(loop);
});
