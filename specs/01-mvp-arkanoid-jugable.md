# SPEC 01 — MVP jugable de Arkanoid

> **Estado:** Borrador
> **Depende de:** ninguna
> **Fecha:** 2026-11-28
> **Objetivo:** Un Arkanoid de una sola pantalla, jugable con mouse y teclado, con paddle, bola, 60 bloques, puntaje y 3 vidas.

---

## Alcance

**Dentro:**

- Canvas único de 800x600 con rejilla de 10 columnas x 6 filas de bloques.
- Paddle controlado a la vez por mouse y por teclado (←/→ y A/D).
- Bola pegada al paddle al inicio; clic o Espacio la lanza hacia arriba.
- Rebote predecible estilo Arkanoid: espejo en paredes/bloques, ángulo según el punto de impacto en el paddle, velocidad constante.
- Cada bloque se rompe de 1 golpe y suma 10 puntos.
- El bloque roto desaparece al instante, sin animación.
- 3 vidas; mostrar puntaje y vidas dentro del canvas.
- Al perder la 3ª vida: reinicio automático (bloques completos, puntaje 0, 3 vidas, bola pegada al paddle).
- Al romper todos los bloques: se regenera la rejilla, se conservan puntaje y vidas, bola pegada al paddle.
- Archivos: `index.html`, `style.css`, `game.js` (scripts clásicos, sin módulos ES).
- Uso de sprites de `assets/spritesheet.js`.

**Fuera de alcance (para specs futuras):**

- Sonidos (`assets/sounds/*.mp3` quedan sin usar).
- Animación de explosión de bloques (`EXPLOSION_FRAMES` queda sin usar).
- Persistencia / high score.
- Pantallas de inicio, pausa, Game Over o Victoria.
- Múltiples niveles, patrones de bloques distintos, bloques de varios golpes.
- Power-ups, múltiples bolas, aumento de velocidad.
- Controles táctiles y canvas responsive.

---

## Modelo de datos

```js
// Constantes (ajustables, definidas al inicio de game.js)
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
const ROW_COLORS = ['red', 'yellow', 'cyan', 'magenta', 'hotpink', 'green']; // fila 0 arriba

// Estado del juego
const state = {
  score: 0,
  lives: 3,
  phase: 'serving',            // 'serving' (bola pegada) | 'playing'
  paddle: { x, y, w, h },
  ball: { x, y, w: 16, h: 16, vx, vy },
  blocks: [/* { x, y, w, h, color, alive } */],
  keys: { left: false, right: false },
};
```

Convenciones:

- Origen arriba-izquierda; eje Y crece hacia abajo.
- Velocidades en px/frame; game loop con `requestAnimationFrame`.
- Un bloque con `alive = false` no se dibuja ni colisiona.
- Los bloques `gray` no se usan en este MVP.

---

## Plan de implementación

1. Crear `index.html` (canvas 800x600, carga `assets/spritesheet.js` y `game.js`), `style.css` (centrar canvas, fondo oscuro) y `game.js` con `loadSpritesheet` y un loop que limpia el canvas. Prueba: abrir con servidor estático, ver canvas vacío sin errores en consola.
2. Dibujar la rejilla de 60 bloques con `drawSprite`. Prueba: se ven 6 filas de colores x 10 columnas.
3. Dibujar el paddle y moverlo con teclado (←/→, A/D) y mouse, limitado a los bordes del canvas. Prueba: ambos controles mueven el paddle sin salirse.
4. Dibujar la bola pegada al paddle (`phase = 'serving'`) y lanzarla con clic o Espacio hacia arriba. Prueba: la bola sigue al paddle y sale al lanzar.
5. Rebote en paredes izquierda, derecha y techo, y en el paddle con ángulo según el punto de impacto (velocidad constante). Prueba: la bola rebota y el ángulo cambia según dónde toca el paddle.
6. Colisión bola-bloque: rompe el bloque, invierte el eje correcto, suma 10 puntos. Prueba: bloques desaparecen y el puntaje sube.
7. Vidas: al caer la bola por abajo se resta una vida y la bola vuelve al paddle; HUD de puntaje y vidas. Prueba: tras 3 caídas se reinicia la partida.
8. Regenerar la rejilla al romper todos los bloques conservando puntaje y vidas. Prueba: romper los 60 bloques y ver la rejilla completa de nuevo.

---

## Criterios de aceptación

- [ ] `index.html` servido desde la raíz del proyecto carga sin errores en la consola.
- [ ] Se ven 60 bloques (10 columnas x 6 filas) usando los sprites del spritesheet.
- [ ] El paddle se mueve con mouse y con ←/→ y A/D, sin salirse del canvas.
- [ ] Mouse y teclado funcionan en la misma sesión sin cambiar de modo.
- [ ] Al inicio la bola está pegada al paddle y lo sigue.
- [ ] Clic o Espacio lanzan la bola hacia arriba solo si está pegada.
- [ ] La bola rebota en paredes izquierda, derecha y techo.
- [ ] Al tocar el centro del paddle la bola sale casi vertical; al tocar los extremos sale con ángulo marcado hacia ese lado.
- [ ] La velocidad de la bola es la misma antes y después de cada rebote.
- [ ] Romper un bloque suma exactamente 10 puntos y lo elimina al instante, sin animación.
- [ ] La bola que pasa el borde inferior resta 1 vida y vuelve pegada al paddle.
- [ ] Puntaje y vidas se muestran dentro del canvas y se actualizan.
- [ ] Al perder la 3ª vida se reinician bloques, puntaje (0) y vidas (3).
- [ ] Al romper los 60 bloques reaparece la rejilla completa con el mismo puntaje y las mismas vidas.
- [ ] No se carga ni reproduce ningún sonido.

---

## Decisiones

- **Sí:** scripts clásicos (`index.html`, `style.css`, `game.js`), sin módulos ES. `spritesheet.js` es un script global y los módulos requerirían adaptarlo.
- **No:** módulos ES `src/*.js`. Sobreingeniería para un MVP.
- **Sí:** control simultáneo de mouse y teclado. Decisión del usuario; el último input activo mueve el paddle.
- **Sí:** reinicio automático al perder y regeneración de rejilla al ganar. No hay pantallas de Game Over/Victoria; mantiene el juego continuo.
- **No:** pantalla de inicio ni pausa. Fuera del MVP por decisión del usuario.
- **Sí:** ángulo de rebote según el punto de impacto en el paddle y velocidad constante. Es el comportamiento clásico y predecible.
- **No:** aceleración de la bola. Se evalúa en otra spec.
- **Sí:** filas de colores `red, yellow, cyan, magenta, hotpink, green` (de arriba a abajo). Son 6 colores para 6 filas; `gray` queda sin usar. Orden ajustable en `ROW_COLORS`.
- **Sí:** bloques a escala x2 (64x32). Mantiene la proporción del sprite 32x16 y cabe en 800 px con margen.
- **No:** sonidos ni persistencia en esta spec.
- **No:** animación de explosión. El bloque desaparece al instante; decisión del usuario, no es necesaria para el MVP y se puede añadir en otra spec con `EXPLOSION_FRAMES`.

---

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| Abrir `index.html` con doble clic (`file://`) puede fallar al leer píxeles del spritesheet (canvas contaminado) | Servir con un servidor estático desde la raíz; `loadSpritesheet` usa ruta relativa |
| Bola que atraviesa bloques o paddle a alta velocidad (tunneling) | Velocidad constante baja (6 px/frame) menor que la altura de bloque; resolver colisión por eje |
| Rebote lateral en bloque que elige mal el eje | Comparar solapamiento en X e Y y invertir el eje de menor penetración |
| Bola atascada en horizontal puro tras rebote | Limitar el ángulo máximo de salida del paddle (p. ej. ±60° respecto a la vertical) |
| El loop arranca antes de cargar el spritesheet | Iniciar el loop dentro del callback de `loadSpritesheet` |

---

## Lo que **no** está en esta spec

- Sonidos.
- Animación de explosión de bloques.
- Persistencia y high scores.
- Pantallas de inicio, pausa, Game Over y Victoria.
- Niveles múltiples, bloques resistentes, power-ups.
- Controles táctiles y diseño responsive.

Cada uno, si se hace, va en su propia spec.
