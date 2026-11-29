# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Estado del proyecto

Arkanoid con HTML, CSS y JavaScript puros, cero dependencias (sin npm, sin bundler, sin framework). **Ya implementado** (specs 01-03): jugable, 5 niveles, explosiones, sonidos. No hay build, lint ni tests; no inventes comandos. Se abre `index.html` en el navegador, mejor con servidor estático desde la raíz (ej. `python -m http.server`), porque `loadSpritesheet` usa ruta relativa.

Fuera de alcance hoy (specs futuras): bloques multi-golpe/`gray`, pantallas de inicio/victoria/Game Over/transición, power-ups.

## Estructura

- `index.html`: canvas `#game` 800x600; carga `assets/spritesheet.js` y luego `game.js` (scripts globales, sin módulos ES; el orden importa).
- `style.css`: layout centrado, fondo oscuro, `image-rendering: pixelated`.
- `game.js` (único archivo de lógica):
  - Constantes ajustables arriba (`CANVAS_W/H`, `COLS`, `ROWS`, `BLOCK_*`, `BALL_SPEED`, `PADDLE_SPEED`, `SPEED_STEP`, `INITIAL_LIVES`, `BLOCK_POINTS`). No hardcodear números mágicos: añadir constante.
  - `LEVELS` + `LEVEL_COLORS`: 5 patrones de 6 cadenas x 10 chars (`.` vacío; `r y c m h g` colores). Nuevo nivel = nueva entrada, sin tocar la lógica.
  - `state`: único objeto de estado (`score`, `lives`, `level`, `ballSpeed`, `phase` `serving|playing`, `paddle`, `ball`, `blocks`, `explosions`, `now`, `keys`).
  - Loop `requestAnimationFrame` → `update()` (input, movimiento, `bounceWalls/Paddle/Blocks`, `checkBallLost`) y `draw()` (bloques, explosiones, paddle, bola, HUD). Arranca dentro del callback de `loadSpritesheet`.
  - Velocidad de bola: `BALL_SPEED + (level - 1) * SPEED_STEP`; tras nivel 5 vuelve al 1 conservando puntaje y vidas; `resetGame()` al perder la 3ª vida.
  - Sonidos: una instancia `Audio` por clip, `playSound()` reinicia `currentTime` e ignora errores de autoplay. Romper bloque = solo `break-sound`; paredes/techo/paddle = `ball-bounce`.
- `README.md`: descripción breve (desactualizada: dice "no implementado").

## Flujo de trabajo spec-driven

Skills en `.agents/skills/` (espejo en `.claude/skills/`; origen `Klerith/fernando-skills`, fijadas en `skills-lock.json`). Además `.claude/skills/gato` (skill personal, no parte del flujo spec).

- `/spec <descripción>`: genera `specs/NN-slug.md` (estado `Draft`). No escribe código.
- `/spec-impl NN-slug`: implementa solo si el estado es `Aprobado`/`Approved`. Crea rama `spec-NN-slug` y avanza paso a paso con pausas de revisión. Estado `Implementado` → se rechaza.
- Config en `specs/.spec-config.yml`: `AutoCreateBranch` (default `true`), `AutoCommitSteps` (default `false`, commits `spec-NN-step-MM`).
- Un humano cambia el estado a `Aprobado`; el agente nunca lo hace. Cambios fuera del alcance de una spec van a una spec nueva, no al código.
- Repo git activo, rama `main`, remoto `origin`.

### Formato de spec (`specs/NN-slug.md`, en español)

Título `# SPEC NN — Título` y cabecera con `Estado`, `Depende de`, `Fecha`, `Objetivo`. Secciones: Alcance (Dentro / Fuera de alcance), Modelo de datos, Plan de implementación (pasos), Criterios de aceptación, Decisiones, Riesgos, Lo que **no** está en esta spec. Plantilla: `.agents/skills/spec/template.md`.

Estados: `Draft` → `Aprobado` (humano) → `Implementado`.

### Specs existentes

| Spec | Contenido | Estado |
|---|---|---|
| `01-mvp-arkanoid-jugable` | paddle, bola, 60 bloques, puntaje, 3 vidas, mouse+teclado | Aprobado (código ya presente) |
| `02-animacion-destruccion-bloques` | explosión 4 frames, 150 ms | Implementado |
| `03-niveles-y-sonidos` | 5 niveles, velocidad creciente, sonidos | Aprobado (código ya presente) |

Specs 01 y 03 siguen en `Aprobado` aunque el código existe; no re-implementar. Actualizarlas a `Implementado` es decisión humana.

### Convenciones de commits

Estilo Conventional Commits con scope, en inglés: `feat(levels): ...`, `feat(audio): ...`, `refactor: ...`, `change status`.

## Assets (`assets/`)

- `spritesheet-breakout.png`: spritesheet único. Todas las coordenadas viven en `assets/spritesheet.js`.
- `spritesheet.js` (script global, no módulo ES): define `SPRITES` (paddle, ball, `blocks` por color: gray, red, yellow, cyan, magenta, hotpink, green), `EXPLOSION_FRAMES` (4 frames por color, `EXPLOSION_DURATION = 150` ms) y helpers `loadSpritesheet(cb)`, `drawFrame(ctx, frame, x, y, w, h)`, `drawSprite(ctx, name, ...)` (nombres de bloque con prefijo `block_<color>`).
- `loadSpritesheet` carga `assets/spritesheet-breakout.png` con ruta relativa → servir el HTML desde la raíz del proyecto. Copia la imagen a un canvas offscreen; los helpers no dibujan nada hasta que `ssLoaded` sea true, así que el game loop arranca dentro del callback.
- Los frames de explosión `gray` reutilizan los de `red` (mismas coordenadas).
- `assets/sounds/`: `ball-bounce.mp3` (rebote), `break-sound.mp3` (bloque roto).
