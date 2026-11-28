# SPEC 02 — Animación de destrucción de bloques

> **Estado:** Implementado
> **Depende de:** SPEC 01
> **Fecha:** 2026-11-28
> **Objetivo:** Al romperse un bloque, reproducir su animación de explosión de 4 frames (150 ms totales) en su posición en lugar de desaparecer al instante.

---

## Alcance

**Dentro:**

- Al golpear un bloque, este deja de colisionar y puntúa en el acto (+10), igual que en SPEC 01.
- En su lugar se crea una explosión que dibuja los 4 frames de `EXPLOSION_FRAMES[color]` en la posición y tamaño del bloque (64x32).
- Duración total `EXPLOSION_DURATION` (150 ms), ~37,5 ms por frame, medida con el timestamp de `requestAnimationFrame` (independiente de los Hz del monitor).
- Las explosiones viven en una lista aparte (`state.explosions`) y terminan solas al cumplirse la duración.
- Regenerar la rejilla (todos los bloques rotos) o reiniciar la partida (0 vidas) **no** cancela las explosiones activas.
- Cambios solo en `game.js`.

**Fuera de alcance (para specs futuras):**

- Sonidos (`break-sound.mp3`, `ball-bounce.mp3` siguen sin usarse).
- Partículas, screen shake u otros efectos.
- Retrasar la regeneración de rejilla hasta que terminen las explosiones.
- Pausa del juego o de las animaciones.
- Cambios en colisiones, puntaje, vidas o ritmo del juego.
- Modificar `assets/spritesheet.js`.

---

## Modelo de datos

```js
// Nuevo estado
state.explosions = [/* { x, y, w, h, color, start } */];
// start: timestamp (ms) del rAF en que se creó la explosión

// Constantes: se reutiliza EXPLOSION_DURATION (150) de assets/spritesheet.js
// Frame actual = Math.min(3, Math.floor(elapsed / (EXPLOSION_DURATION / 4)))
```

Convenciones:

- `blk.alive = false` sigue significando "no se dibuja ni colisiona"; la apariencia de la explosión la maneja `state.explosions`.
- Una explosión se elimina cuando `now - start >= EXPLOSION_DURATION`.
- `loop` recibe el timestamp de `requestAnimationFrame` y lo pasa a `update` / `draw`; `bounceBlocks` necesita ese `now` para fijar `start`.
- Los frames `gray` reutilizan los de `red` (ya resuelto en `spritesheet.js`).

---

## Plan de implementación

1. Añadir `state.explosions = []` y que `loop(now)` guarde el timestamp actual en una variable accesible (p. ej. `state.now`). Prueba: el juego funciona igual que antes, sin errores en consola.
2. En `bounceBlocks`, al romper un bloque, hacer `state.explosions.push({ x, y, w, h, color, start: state.now })`. Prueba: inspeccionar `state.explosions` tras romper un bloque; el bloque sigue desapareciendo.
3. En `update`, filtrar las explosiones vencidas (`now - start >= EXPLOSION_DURATION`). Prueba: `state.explosions` vuelve a quedar vacío ~150 ms después de romper bloques.
4. En `draw`, dibujar cada explosión con `drawFrame(ctx, EXPLOSION_FRAMES[color][i], x, y, w, h)` según el tiempo transcurrido, antes del paddle y la bola. Prueba: se ve la animación de 4 frames en la posición del bloque roto.
5. Verificar casos borde: romper el último bloque y perder la última vida con explosiones activas (no se cortan, no hay errores) y romper varios bloques seguidos (varias explosiones simultáneas). Prueba: se completan todas las animaciones.

---

## Criterios de aceptación

- [x] Al romper un bloque se ve una animación de 4 frames en su posición, con el color del bloque.
- [x] La animación dura 150 ms (±1 frame de pantalla) y termina sola, sin dejar rastro del bloque.
- [x] El bloque deja de colisionar en el instante del golpe: la bola no vuelve a rebotar en él durante la animación.
- [x] El puntaje sube +10 en el momento del golpe, exactamente una vez por bloque.
- [x] La duración es la misma a 60 Hz y a 144 Hz (se mide por timestamp, no por frames).
- [x] Varias explosiones simultáneas se dibujan correctamente.
- [x] Al romper el último bloque, la rejilla se regenera y la explosión final se completa.
- [x] Al perder la última vida y reiniciar, las explosiones activas terminan sin errores.
- [x] `state.explosions` queda vacío tras terminar todas las animaciones.
- [x] No se carga ni reproduce ningún sonido; sin errores en consola.

---

## Decisiones

- **Sí:** el bloque deja de colisionar al instante del golpe y puntúa en ese momento. Evita dobles golpes y puntaje duplicado; mantiene el comportamiento de SPEC 01.
- **No:** bloque sólido hasta terminar la animación. Riesgo de dobles golpes.
- **Sí:** 150 ms totales (`EXPLOSION_DURATION`). Rápida, no estorba el ritmo y reutiliza la constante existente.
- **No:** 150 ms por frame (600 ms totales). Demasiado lenta.
- **Sí:** temporización por timestamp de rAF. Duración independiente de los Hz del monitor; el resto del juego sigue en px/frame.
- **No:** conteo de frames para la animación. Variaría entre monitores de 60 y 144 Hz.
- **Sí:** lista `state.explosions` separada de `state.blocks`. `createBlocks()` reemplaza `state.blocks` y no debe afectar animaciones en curso.
- **Sí:** las explosiones terminan aunque se regenere la rejilla o se reinicie la partida. Se ve la última explosión completa y no añade estados nuevos.
- **No:** retrasar la regeneración de rejilla. Añadiría un estado nuevo al flujo de SPEC 01.
- **No:** sonidos en esta spec.

---

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| `state.now` sin inicializar en el primer frame o al golpear antes del primer `loop` | Inicializar `state.now = performance.now()` y actualizarlo al inicio de cada `loop` |
| Timestamp de rAF y `performance.now()` mezclados producen duraciones erróneas | Usar solo el timestamp de rAF (`state.now`) para `start` y para el cálculo |
| Pestaña en segundo plano: rAF se detiene y la explosión queda "congelada" | Aceptable: al volver, `elapsed` supera la duración y se elimina en el siguiente frame |
| Explosión dibujada encima de la bola o el paddle | Dibujar explosiones después de los bloques y antes del paddle y la bola |
