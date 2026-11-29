# Arkanoid

Juego de Arkanoid hecho con HTML, CSS y JavaScript puros. Cero dependencias: sin npm, sin bundler, sin framework.

## Cómo jugar

El spritesheet se carga con ruta relativa, así que sirve el proyecto desde su raíz con un servidor estático:

```bash
python -m http.server 8000
```

Abre `http://localhost:8000`.

### Controles

| Acción | Input |
|---|---|
| Mover paddle | Mouse, flechas `←` `→` o `A` / `D` |
| Lanzar bola | `Espacio` o clic en el canvas |

## Reglas

- 3 vidas. Si la bola cae, pierdes una vida y la bola vuelve pegada al paddle.
- Sin vidas: la partida se reinicia (nivel 1, puntaje 0, 3 vidas).
- Cada bloque se rompe de un golpe y suma 10 puntos.
- El ángulo del rebote en el paddle depende del punto de impacto (±60°).
- 5 niveles con patrones distintos: rejilla completa, ajedrez, pirámide, columnas con huecos, marco.
- La velocidad de la bola sube 0,5 px/frame por nivel (6 → 8).
- Al limpiar el nivel 5 se vuelve al nivel 1 conservando puntaje y vidas.
- Al romper un bloque se reproduce una animación de explosión de 4 frames (150 ms).
- Sonidos de rebote (paredes, techo, paddle) y de bloque roto.
- HUD en el canvas: puntaje, nivel y vidas.

## Estructura

```
index.html            canvas 800x600 y carga de scripts
style.css             layout y estilo del canvas
game.js               lógica del juego (estado, loop, colisiones, niveles, HUD)
assets/
  spritesheet-breakout.png
  spritesheet.js      coordenadas de sprites y helpers de dibujo
  sounds/             ball-bounce.mp3, break-sound.mp3
specs/                especificaciones del proyecto
```

Constantes ajustables al inicio de `game.js` (velocidades, vidas, puntos, dimensiones). Los niveles se definen en `LEVELS` como patrones de texto; añadir uno no requiere cambiar la lógica.

## Desarrollo spec-driven

El proyecto se construye con specs en `specs/` usando las skills `/spec` y `/spec-impl` (origen `Klerith/fernando-skills`).

| Spec | Contenido |
|---|---|
| `01-mvp-arkanoid-jugable` | paddle, bola, 60 bloques, puntaje, 3 vidas |
| `02-animacion-destruccion-bloques` | animación de explosión |
| `03-niveles-y-sonidos` | 5 niveles, velocidad creciente, sonidos |

Flujo: `/spec <descripción>` genera la spec en estado `Draft`; una persona la aprueba; `/spec-impl NN-slug` la implementa. Detalles en `CLAUDE.md`.

## Pendiente

- Bloques de varios golpes y bloques `gray`.
- Pantallas de inicio, victoria, Game Over y transición entre niveles.
