# Hoja de ruta

Orientativa. No autoriza a implementar la etapa siguiente. El estado de abajo reúne las verificaciones registradas en cada etapa.

Ninguna etapa está aceptada formalmente por el propietario en esta consolidación.

## Etapas

| # | Etapa | Estado |
| --- | --- | --- |
| 1 | Tablero, planta central, iluminación y energía | Implementada en código. La matriz de viewports de la etapa 1 sigue sin repetirse en esta consolidación; ver “Compatibilidad” abajo. |
| 2 | Hover, selección y hormigas | Implementada. La selección solo cae en casillas ocupadas. Sigue sin efecto de juego. |
| 3 | Catálogo, cerbatana y expansión por adyacencia | Implementada. Tarjeta en canvas, no un control web genérico. |
| 4 | Primer escarabajo y combate básico | Implementada. Lógica y pruebas en verde. |
| 5 | Consolidación artística y jugable del combate | Implementada en código y verificada en navegador (ver abajo). Pendiente de aceptación del propietario. |
| 6 | Oleadas, especies, espino y director | Implementada en código. Valores experimentales, medidos en [BALANCE.md](BALANCE.md). Pendiente de aceptación. |
| 7 | Profundidad estratégica, diversidad y balance | Campanilla, Hongo, Espino revisado, director y políticas de evaluación implementados. Configuración experimental para evaluación del propietario. |
| 8 | Game feel, HUD y claridad de estados | Implementados pulsos de interfaz y tablero, lectura de ralentización, alcance diferenciado y destellos por fuente. Ver la revisión visual en [ART_DIRECTION.md](ART_DIRECTION.md). [Etapa 08.5](ETAPA_085.md) incorpora mundo expansible y entradas según el jardín vivo. |
| 8.2 | Dirección artística, composición y game feel | Implementada: Pliego refinado, cartas, partículas y señales; evaluación comparativa y regresiones en [ART_DIRECTION.md](ART_DIRECTION.md). Aceptación subjetiva del propietario pendiente. |
| 8.3 | Consolidación estratégica y beta jugable | Implementada en el juego principal y medida con 100 semillas por política. Ver [ETAPA_083.md](ETAPA_083.md). |
| 9 | Tarot, decisiones y evolución del jardín | 120 preguntas, 22 arcanos en ambas orientaciones, mazo, catálogo, derrota y contemplación. Ver [configuración beta](tarot/BETA.md). |
| 10 | Identidad sonora, música adaptativa y diseño de audio | Ver la implementación y su evidencia en [AUDIO.md](AUDIO.md). |
| 11 | Experiencia y aprendizaje | Entrada, ayuda contextual, controles de teclado y contemplación. |
| 12 | Balance de una partida completa | Garantía inicial de tarot y validación de políticas. |
| 13 | Pulido y preparación de entrega | Ver [informe RC1](RELEASE_CANDIDATE.md) para el alcance verificado y la integración futura. |

Quedan pendientes las sesiones con jugadores en escritorio y teléfono. Las notas por etapa que siguen son históricas.

## Etapa 05: lo hecho y lo verificado

- **Escarabajo rediseñado** desde cero, de perfil, con siete cuadros de pixel art. Ver [ART_DIRECTION.md](ART_DIRECTION.md).
- **Familia cromática de insectos** derivada de los colores activos (`rolesInsecto`), no de hex nuevos.
- **Vuelo, despegue, aterrizaje, alimentación y caída** como estados visuales derivados de temporizadores que no tocan la simulación.
- **Derrota** con economía y combate detenidos, marchitez y desintegración terminadas, luz de la central apagada de forma continua y aviso retardado.
- **Pruebas**: 46 en verde, en `tests/`. Incluyen escenarios de balance deterministas (`tests/escenario.mjs`, `tests/escenarios.test.mjs`) y pruebas del sprite, los estados visuales y la paleta (`tests/insecto.test.mjs`).
- **Navegador (Chromium headless, reloj falso y semilla fija)**: partidas con cerbatana y sin defensa, derrota, reinicio en dos rondas (energía a 0 y los mismos tiempos de aparición), movimiento reducido, viewport 390×844 a dpr 3, horizontal 844×390 y marca distinta. Sin errores de página ni de consola. El único 404 es `/favicon.ico`, que el proyecto no incluye.

## Problemas conocidos

- **Sin dispositivo físico.** No hay prueba en un teléfono, ni en Safari iOS, ni en Android. Los toques sintéticos no sustituyen eso.
- **Pausa al ocultar la pestaña.** Verificada la lógica: con `document.hidden` forzado y `visibilitychange`, la energía se congela y se reanuda sin saltos. No verificada con una pestaña oculta de verdad: en headless no se puede ocultar una pestaña.
- **Selección.** Marca la planta y, desde la etapa 06, muestra vida y el dato principal. No abre mejoras.
- **Escarabajo que sobrevive a la derrota.** Si la central cae con un escarabajo vivo, queda congelado en su último cuadro debajo del aviso. Es una decisión visual, no un error: el combate se detiene. Confirmar con el propietario si debe posarse, irse o desaparecer.
- **Derrota y el primer encuentro.** El balance del primer escarabajo está medido, no ajustado. Una cerbatana bien colocada basta. Ver [BALANCE.md](BALANCE.md).
- **Movimiento reducido.** Cubierto para pulso, idle, hormigas, emisión ambiente, ráfaga de energía, ráfagas de combate, retroceso de la cerbatana y aleteo del escarabajo. Los fundidos (muerte y marchitez) se mantienen porque son opacidad, no desplazamiento.
- **Compatibilidad con la web personal.** `--mono` de `nicotinalex-web` no incluye Terminus; hay que decidir la pila al integrar. `touch-action: none` en el canvas; hay que revisar el scroll al embeberlo.
- **Git.** No hay commit de esta etapa. Ver el estado en la respuesta de consolidación.

## Etapa 06: lo hecho

- Director de oleadas con semilla, cuatro patrones y presupuesto. La primera oleada es fija: dos escarabajos y tres pulgones.
- Pulgón alado y oruga, sin duplicar el combate. El escarabajo no se rediseñó.
- Espino: no dispara, devuelve 1 de daño por mordida.
- Coste `base + 2 × floor(vivas / 4)`, desactivable con `ECONOMIA.creciente`.
- Indicadores de oleada, preparación y enemigos, y ficha al seleccionar una planta.
- Simulador sin interfaz en `src/simular.js`. Resultados de 100 semillas en [BALANCE.md](BALANCE.md) y `docs/simulacion.json`.

## Fuera de alcance hasta nuevo pedido

Guardado de partida, progresión de poder entre partidas, monetización e integración en `nicotinalex-web`.
