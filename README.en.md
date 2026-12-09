# Herbarium

[Español](README.md)

A web tower-defense game: plants against pests. A central plant generates energy and light; you spend that energy on defenses to stop whatever tries to reach the center. If the central plant dies, the run ends.

**Play:** <https://hatemecha.github.io/herbarium/>

## Status

Playable beta. Four purchasable plants, three pest types, procedural waves, and a 22-card tarot deck that changes each run. Numbers are still being tuned.

## Run

Requires Node.js 24.

```bash
npm start
```

Opens <http://localhost:4173/>. Another port: `PORT=4180 npm start`.

```bash
npm test
```

Runs the simulation, combat, wave, tarot, and audio checks. It does not open a browser.

## Stack

HTML, CSS, and ES modules. Canvas 2D. No dependencies and no bundler.

## Documentation

The in-repo docs are written in Spanish:

- [Game design](docs/GAME_DESIGN.md)
- [Art direction](docs/ART_DIRECTION.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Balance](docs/BALANCE.md)
- [Roadmap](docs/ROADMAP.md)

## License

MIT. The Terminus typeface keeps its SIL Open Font License 1.1.
