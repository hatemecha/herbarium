# Herbarium

[English](README.en.md)

Juego web de defensa de plantas contra plagas. Una planta en el centro genera energía y luz; con esa energía plantás defensas para frenar lo que intenta llegar al centro. Si la planta muere, termina la partida.

**Jugar:** <https://hatemecha.github.io/herbarium/>

## Estado

Beta jugable. Cuatro plantas comprables, tres tipos de plaga, oleadas procedurales y un tarot de 22 arcanos que cambia cada partida. Los valores siguen en ajuste.

## Correr

Requiere Node.js 24.

```bash
npm start
```

Abre <http://localhost:4173/>. Otro puerto: `PORT=4180 npm start`.

```bash
npm test
```

Corre las pruebas de simulación, combate, oleadas, tarot y audio. No abre el navegador.

## Stack

HTML, CSS y módulos ES. Canvas 2D. Sin dependencias ni bundler.

## Documentación

- [Diseño de juego](docs/GAME_DESIGN.md)
- [Dirección de arte](docs/ART_DIRECTION.md)
- [Arquitectura](docs/ARCHITECTURE.md)
- [Balance](docs/BALANCE.md)
- [Roadmap](docs/ROADMAP.md)

## Licencia

MIT. La tipografía Terminus conserva su SIL Open Font License 1.1.
