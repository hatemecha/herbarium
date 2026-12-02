# Herbarium

Un jardín chico que crece en la oscuridad. Una planta en el centro genera energía y luz. Con esa energía podés extender el jardín con Cerbatanas, Espinos, Campanillas y Hongos. Escarabajos, pulgones y orugas intentan llegar al centro. Si la planta central muere, el jardín cae.

El proyecto es independiente. Más adelante va a vivir dentro de la web personal del autor. Ahora es una partida continua: jardín expansible, cuatro plantas comprables, tres insectos y oleadas procedurales. El [tarot](docs/tarot/BETA.md) incorpora los 22 arcanos mayores en ambas orientaciones, un mazo por partida, un registro local de descubrimientos y la contemplación del jardín final.

![Primera oleada, catálogo y contador de energía](docs/capturas/etapa083/primer-combate.png)

## Estado

**v1.0.0-rc.1**. La entrada muestra la planta central y espera que pulses «Comenzar». El reloj y las invasiones arrancan con esa acción. La indicación inicial desaparece al cultivar y se puede omitir o reactivar en Pausa → Cómo jugar. [Informe de la candidata](docs/RELEASE_CANDIDATE.md).

El Espino desvía insectos cercanos, la Campanilla prolonga su exposición al fuego y el Hongo limpia grupos. El escarabajo amortigua disparos en vuelo, el pulgón sobrevuela plantas comunes y la oruga intensifica sus mordidas cuando se afianza. Los puntos del borde anuncian la primera entrada de cada oleada.

Elegí o tocá una carta para leer su función, incluso si todavía te falta energía. Para plantar, elegí una casilla libre junto al jardín. En pantalla táctil, el primer toque en una casilla previsualiza y el segundo confirma.

También podés arrastrar la carta y soltarla en una casilla válida. Acercá el jardín con la rueda o con dos dedos. Arrastrá el jardín a cualquier escala para moverte. Con el jardín enfocado, elegí una casilla con las flechas y actuá con Enter. Escape cancela la selección de herramienta o planta. Usá `+` y `−` para el zoom y `0` para volver al centro. También podés usar el botón Centrar.

La pala se habilita en la tercera oleada y devuelve la mitad del coste pagado antes de los modificadores del mazo. En táctil, el primer toque muestra el reembolso y el segundo confirma. Al superar una invasión, el jardín se detiene brevemente para revelar el resultado antes de la preparación siguiente. El primer tarot llega a más tardar con la segunda invasión superada. El resumen final da acceso al mazo, al jardín congelado y a otra partida.

El [informe de la etapa 08.3](docs/ETAPA_083.md) reúne estadísticas, escenarios y evidencia de la calibración. Los valores jugables viven en `src/config.js`.

## Tecnología

HTML, CSS y módulos ES. Canvas 2D. Sin dependencias y sin bundler. Node 24 solo para el servidor estático de desarrollo y para `node --test`.

## Requisitos

- Node.js 24
- Un navegador con módulos ES y Canvas 2D

## Jugar

Versión publicada anterior en GitHub Pages: <https://hatemecha.github.io/herbarium/>

## Uso

```
npm start
```

Abre <http://localhost:4173/>. Otro puerto: `PORT=4180 npm start` (en PowerShell, `$env:PORT=4180; npm start`).

Los ajustes de sonido están en Pausa. El [laboratorio sonoro](lab-audio.html) se abre desde el mismo servidor.

```
npm test
```

Corre las pruebas de simulación, colocación, combate, oleadas, tarot, audio y raster. No abren el navegador.

Para un cambio visual, ejecutá `npm run audit:pixel` y revisá las capturas del juego. La instalación de PixelWright y el criterio de revisión están en la [auditoría local de pixel art](docs/ART_DIRECTION.md#auditoría-local-de-pixel-art).

## Documentación

- [AGENTS.md](AGENTS.md) — reglas para quien modifique el proyecto
- [docs/GAME_DESIGN.md](docs/GAME_DESIGN.md)
- [docs/ART_DIRECTION.md](docs/ART_DIRECTION.md)
- [docs/AUDIO.md](docs/AUDIO.md)
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
- [docs/BALANCE.md](docs/BALANCE.md)
- [docs/ROADMAP.md](docs/ROADMAP.md)
- [docs/PROPUESTA_OLEADAS.md](docs/PROPUESTA_OLEADAS.md)

## Créditos

Terminus TTF 4.49.3, bajo [SIL Open Font License 1.1](https://scripts.sil.org/OFL). Archivos en `assets/fonts/Terminus.ttf` y `assets/fonts/Terminus-LICENSE.txt`. [Fuente](https://files.ax86.net/terminus-ttf/).

La paleta de color sigue la de la web personal (`nicotinalex-web`).

## Licencia del juego

No definida. Publicar este repositorio no lo pone bajo una licencia open source. Terminus conserva su OFL.
