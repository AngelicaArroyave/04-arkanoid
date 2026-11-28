# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Estado del proyecto

Objetivo: juego de Arkanoid con HTML, CSS y JavaScript puros, cero dependencias (sin npm, sin bundler, sin framework). **Aún no está implementado**: solo existen los assets y la configuración de skills. No hay `index.html`, ni build, ni lint, ni tests. No inventes comandos de build/test; el juego se abrirá directamente en el navegador (o con un servidor estático simple).

## Flujo de trabajo spec-driven

El proyecto usa dos skills (`.agents/skills/spec`, `.agents/skills/spec-impl`, origen `Klerith/fernando-skills`, fijadas en `skills-lock.json`):

- `/spec <descripción>`: genera `specs/NN-slug.md` (estado `Draft`). No escribe código.
- `/spec-impl NN-slug`: implementa una spec solo si su estado es "Aprobado/Approved". Crea la rama `spec-NN-slug` y avanza paso a paso con pausas de revisión.
- Config en `specs/.spec-config.yml`: `AutoCreateBranch` (default `true`), `AutoCommitSteps` (default `false`, commits `spec-NN-step-MM`).
- Un humano cambia el estado a `Approved`; el agente nunca lo hace. Cambios fuera del alcance de una spec van a una spec nueva, no al código.
- El directorio no es un repo git todavía; `/spec-impl` requiere `git init`.

## Assets (`assets/`)

- `spritesheet-breakout.png`: spritesheet único. Todas las coordenadas viven en `assets/spritesheet.js`.
- `spritesheet.js` (script global, no módulo ES): define `SPRITES` (paddle, ball, `blocks` por color: gray, red, yellow, cyan, magenta, hotpink, green), `EXPLOSION_FRAMES` (4 frames por color, `EXPLOSION_DURATION = 150` ms) y helpers `loadSpritesheet(cb)`, `drawFrame(ctx, frame, x, y, w, h)`, `drawSprite(ctx, name, ...)` (nombres de bloque con prefijo `block_<color>`).
- `loadSpritesheet` carga `assets/spritesheet-breakout.png` con ruta relativa → el HTML debe servirse desde la raíz del proyecto. Copia la imagen a un canvas offscreen; los helpers no dibujan nada hasta que `ssLoaded` sea true, así que el game loop debe arrancar dentro del callback.
- Los frames de explosión `gray` reutilizan los de `red` (mismas coordenadas).
- `assets/sounds/`: `ball-bounce.mp3` (rebote), `break-sound.mp3` (bloque roto).
