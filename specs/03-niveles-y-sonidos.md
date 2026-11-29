# SPEC 03 — Niveles y sonidos

> **Estado:** Aprobado
> **Depende de:** SPEC 01, SPEC 02
> **Fecha:** 2026-11-28
> **Objetivo:** Añadir 5 niveles con patrones de bloques distintos y velocidad de bola creciente, y reproducir los sonidos de rebote y de bloque roto.

---

## Alcance

**Dentro:**

- 5 niveles definidos como patrones en `game.js` sobre la rejilla existente de 10 columnas x 6 filas.
- Cada bloque sigue rompiéndose de 1 golpe y sumando `BLOCK_POINTS` (10).
- La velocidad de la bola sube 0,5 px/frame por nivel: 6; 6,5; 7; 7,5; 8 (nivel 1 a 5).
- Al romper todos los bloques del nivel se pasa al siguiente: se conservan puntaje y vidas, bola pegada al paddle (mismo flujo de SPEC 01).
- Al pasar el nivel 5 se vuelve al nivel 1 con puntaje y vidas conservados.
- Al perder la 3ª vida (`resetGame`) se vuelve al nivel 1, velocidad 6, puntaje 0 y vidas 3.
- El HUD muestra el nivel actual (`Nivel N`) dentro del canvas.
- Sonido `ball-bounce.mp3` en cada rebote de la bola contra pared izquierda, pared derecha, techo y paddle.
- Sonido `break-sound.mp3` al romper un bloque.
- El golpe a un bloque reproduce solo `break-sound.mp3`, no `ball-bounce.mp3`.
- Cada sonido usa una sola instancia de `Audio`; en cada evento se reinicia el clip (`currentTime = 0`) y se llama a `play()`. Los errores de `play()` se ignoran (política de autoplay del navegador).
- Cambios solo en `game.js` (y `index.html` solo si hiciera falta, no se prevé).

**Fuera de alcance (para specs futuras):**

- Bloques de varios golpes o bloques `gray`.
- Pantalla de victoria, de transición entre niveles, de Game Over o de inicio.
- Sonidos nuevos (vida perdida, nivel superado, lanzamiento) y cualquier archivo de audio nuevo.
- Pool de instancias de `Audio` para solapar sonidos.
- Silenciar, volumen o tecla M.
- Persistencia de nivel o high score.
- Power-ups, múltiples bolas, bloques indestructibles.
- Modificar `assets/spritesheet.js` o los archivos de `assets/sounds/`.

---

## Modelo de datos

```js
// Constantes nuevas
const SPEED_STEP = 0.5;                // px/frame añadidos por nivel
const BALL_SPEED = 6;                  // se mantiene: velocidad base del nivel 1
const SOUND_BOUNCE = new Audio('assets/sounds/ball-bounce.mp3');
const SOUND_BREAK = new Audio('assets/sounds/break-sound.mp3');

// Niveles: 6 cadenas de 10 caracteres por nivel (fila 0 arriba).
// '.' = sin bloque. Letra = color: r red, y yellow, c cyan, m magenta, h hotpink, g green.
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

// Estado nuevo
state.level = 1;        // 1..5
state.ballSpeed = 6;    // BALL_SPEED + (level - 1) * SPEED_STEP
```

Convenciones:

- `createBlocks()` pasa a leer `LEVELS[state.level - 1]` en lugar de `ROW_COLORS`; el objeto de cada bloque no cambia (`{ x, y, w, h, color, alive }`).
- `state.ballSpeed` reemplaza a `BALL_SPEED` en `launchBall` y `bouncePaddle`; `BALL_SPEED` queda como velocidad base.
- Siguiente nivel: `state.level = state.level % LEVELS.length + 1`.
- Un nivel termina cuando no queda ningún bloque con `alive = true`, igual que hoy.
- Los sonidos se disparan desde `bounceWalls` y `bouncePaddle` (rebote) y desde `bounceBlocks` (rotura).
- Un helper `playSound(audio)` hace `audio.currentTime = 0; audio.play().catch(() => {})`.

---

## Plan de implementación

1. Añadir `LEVELS`, `state.level`, `state.ballSpeed` y `SPEED_STEP`. Hacer que `createBlocks()` lea el patrón del nivel actual. Prueba: con `state.level = 1` la rejilla es idéntica a la actual; en la consola, cambiar `state.level` y llamar `state.blocks = createBlocks()` muestra cada patrón.
2. Usar `state.ballSpeed` en `launchBall` y `bouncePaddle`. Prueba: con `state.ballSpeed = 8` en la consola, la bola va más rápida y mantiene velocidad constante tras cada rebote.
3. Al vaciar la rejilla en `bounceBlocks`, avanzar el nivel, recalcular `state.ballSpeed` y regenerar bloques. En `resetGame`, volver a nivel 1 y velocidad base. Prueba: romper los bloques de un nivel carga el siguiente con velocidad mayor; tras el nivel 5 vuelve al 1 con velocidad 6; perder las 3 vidas vuelve al nivel 1.
4. Mostrar `Nivel N` en el HUD, centrado arriba, junto a puntaje y vidas. Prueba: el número cambia al pasar de nivel y al reiniciar.
5. Crear los `Audio`, el helper `playSound` y reproducir `ball-bounce.mp3` en rebotes de paredes, techo y paddle. Prueba: se oye el rebote en cada contacto, sin errores en consola.
6. Reproducir `break-sound.mp3` al romper un bloque. Prueba: cada bloque roto suena y no suena el rebote en ese golpe.

---

## Criterios de aceptación

- [x] El juego carga sin errores en la consola.
- [x] El nivel 1 muestra 60 bloques con la misma distribución de colores que en SPEC 01.
- [x] Los niveles 2 a 5 muestran los patrones definidos en `LEVELS`, con huecos donde hay `.`.
- [x] El HUD muestra `Nivel 1` al iniciar y el número sube al pasar de nivel.
- [x] Al romper todos los bloques de un nivel se carga el siguiente, con la bola pegada al paddle.
- [x] El puntaje y las vidas se conservan al pasar de nivel.
- [x] La velocidad de la bola es 6; 6,5; 7; 7,5 y 8 px/frame en los niveles 1 a 5.
- [x] La velocidad de la bola es la misma antes y después de cada rebote dentro de un nivel.
- [x] Al completar el nivel 5 se vuelve al nivel 1 con velocidad 6 y puntaje y vidas conservados.
- [x] Al perder la 3ª vida se reinicia a nivel 1, velocidad 6, puntaje 0 y 3 vidas.
- [x] Perder una vida (con vidas restantes) no cambia el nivel ni la velocidad.
- [x] Cada rebote en pared izquierda, derecha, techo o paddle reproduce `ball-bounce.mp3`.
- [x] Romper un bloque reproduce `break-sound.mp3` y no `ball-bounce.mp3`.
- [x] Dos rebotes seguidos rápidos reinician el clip sin lanzar excepciones.
- [x] Si el navegador bloquea `play()`, el juego sigue sin errores no capturados en consola.
- [x] La animación de explosión de SPEC 02 sigue funcionando en todos los niveles.

---

## Decisiones

- **Sí:** una sola spec para niveles y sonidos. Ambos son cambios pequeños en `game.js`; decisión del usuario.
- **Sí:** niveles como patrones de bloques de 1 golpe con velocidad creciente. Decisión del usuario; no cambia colisiones ni el modelo de bloque.
- **No:** bloques `gray` de varios golpes. Cambiaría colisión y datos; va en otra spec.
- **No:** solo subir la velocidad con el mismo patrón. No hay diseño de niveles.
- **Sí:** 5 niveles y ciclo de vuelta al 1 conservando puntaje y vidas. Evita pantalla de victoria, que choca con el "sin pantallas" de SPEC 01.
- **No:** 3 niveles con reinicio total ni pantalla de victoria.
- **Sí:** +0,5 px/frame por nivel, 6 a 8. 8 px/frame sigue siendo menor que la altura de bloque (32) y no provoca tunneling.
- **No:** +1 por nivel (6 a 10). Más riesgo de errores de colisión por eje.
- **Sí:** Game Over vuelve a nivel 1 con velocidad base. Un reinicio completo, coherente con `resetGame` de SPEC 01.
- **Sí:** mostrar el nivel en el HUD. El jugador necesita saber en qué nivel está.
- **Sí:** `ball-bounce.mp3` en paredes, techo y paddle; `break-sound.mp3` al romper bloque. Decisión del usuario; el golpe a bloque suena solo como rotura.
- **No:** sonido de rebote también en bloques. Doble sonido en cada golpe.
- **No:** sonidos nuevos. No existen archivos de audio para ellos.
- **Sí:** una instancia de `Audio` por sonido, con reinicio de clip en cada evento. Simple; los sonidos de rotura seguidos se cortan entre sí, aceptado.
- **No:** pool de instancias ni botón de silencio. Amplían el alcance.
- **Sí:** patrones definidos como cadenas de 10 caracteres. Legibles y editables sin tocar la lógica.

---

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| El navegador bloquea `play()` antes de la primera interacción del usuario | El primer sonido llega tras el clic o Espacio que lanza la bola; `play().catch(() => {})` evita errores |
| `Audio` con ruta relativa falla si se abre con `file://` | Servir desde la raíz del proyecto, igual que el spritesheet |
| Velocidad 8 px/frame produce tunneling en bloques o paddle | 8 es menor que la altura de bloque (32) y del paddle más la bola; se mantiene la resolución por eje de SPEC 01 |
| Un patrón deja un bloque inalcanzable y el nivel no termina | Los 5 patrones tienen todos sus bloques expuestos por arriba o por los lados; verificar jugando cada nivel |
| Cortar el clip de rotura al romper bloques consecutivos | Aceptado: se reinicia el clip; pool queda fuera de alcance |

---

## Lo que **no** está en esta spec

- Bloques de varios golpes o `gray`.
- Pantallas de victoria, transición, Game Over o inicio.
- Sonidos nuevos, volumen, silencio o pool de audio.
- Persistencia de nivel o high score.
- Power-ups y múltiples bolas.

Cada uno, si se hace, va en su propia spec.
