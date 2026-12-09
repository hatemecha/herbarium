import { ESTRATEGIAS } from '../src/estrategias.js';
import { simularPartida } from '../src/simular.js';
import { RECOMPENSAS, TAROT_ARCANOS } from '../src/config.js';
import { percentil } from '../src/metricas.js';

const corridas = Number(process.argv[2] ?? 100);
const semillaBase = Number(process.argv[3] ?? 94057);
const sumar = (datos, clave) => datos.reduce((total, partida) => total + partida[clave], 0);
const min = 60;
const seleccion = process.argv[4] ?? 'todas';
const experimental = process.argv[5] === 'orientaciones';
const experimento = process.argv[5];
const limitePrimerTarot = Number(process.argv[7] ?? RECOMPENSAS.limitePrimerTarot);
const individuales = experimento?.startsWith('individuales');
const completo = experimento === 'estres-completo';
const estres = completo || experimento === 'estres';
const horizonte = process.argv[6] === undefined && estres ? 3680 : Number(process.argv[6] ?? 30) * min;

function sintetica(sentido) {
  return ({ pregunta, ritual }) => [...pregunta.respuestas].sort((a, b) => {
    const direccion = sentido === 'alternante' ? (pregunta.id.endsWith('-01') || ritual % 2 === 0 ? -1 : 1) : sentido;
    return direccion * ((b.pesos[pregunta.familia] ?? 0) - (a.pesos[pregunta.familia] ?? 0));
  })[0].id;
}

const politicas = [
  ['compacta', ESTRATEGIAS.compacta, sintetica(-1)],
  ['cerbatanas', ESTRATEGIAS.soloCerbatanas, sintetica(1)],
  ['mixta', ESTRATEGIAS.reactivo, sintetica('alternante')],
  ['especializada', ESTRATEGIAS.especializado],
  ['pala', ctx => {
    const danada = ctx.jardin.plantas.find(p => p.tipo.comprable && !p.muerta && p.vida < .36 * p.vidaMax);
    return danada && ctx.t > 160 ? { retirar: danada.celda } : ESTRATEGIAS.reactivo(ctx);
  }, sintetica('alternante')],
];

// La política elige especie con reglas comunes y adapta dónde la cultiva.
for (const nombre of ['principiante', 'avanzada']) {
  if (seleccion === nombre) politicas.push([nombre, ESTRATEGIAS[nombre], sintetica('alternante')]);
}
const geometrias = {
  expandida: ({ x, y }) => Math.hypot(x, y),
  ramificada: ({ x, y }) => Math.abs(x) + Math.abs(y) - 2 * Math.min(Math.abs(x), Math.abs(y)),
};
for (const [nombre, puntuar] of Object.entries(geometrias)) {
  if (seleccion !== nombre) continue;
  politicas.push([nombre, ctx => {
    const accion = ESTRATEGIAS.reactivo(ctx);
    if (!accion) return null;
    const opciones = ctx.jardin.candidatas(accion.id);
    return opciones.reduce((mejor, celda) => {
      const merito = lugar => puntuar(lugar) - ctx.jardin.coste(accion.id, lugar) * .25;
      return merito(celda) > merito(mejor) ? { id: accion.id, ...celda } : mejor;
    }, accion);
  }, sintetica('alternante')]);
}
if (seleccion === 'ahorro') politicas.push(['ahorro', ESTRATEGIAS.ahorrar]);
if (seleccion === 'explotadora') politicas.push(['explotadora', ctx => {
  const retirada = ctx.t > 180 && ctx.jardin.plantas.find(p => p.tipo.comprable && p.costePagado && !p.muerta
    && ctx.jardin.reembolso(p.celda) >= ctx.jardin.coste(p.id, p.celda) * .7);
  return retirada ? { retirar: retirada.celda } : ESTRATEGIAS.reactivo(ctx);
}]);

for (const [politica, estrategia, responderTarot] of politicas) {
  if (seleccion !== 'todas' && seleccion !== politica) continue;
  const modos = individuales ? Object.keys(TAROT_ARCANOS).map(id => 'arcano-' + id)
    : estres ? [experimento] : experimental ? ['derechas', 'invertidas', 'mezcla'] : experimento === 'solo-mazo' ? ['mezcla'] : experimento === 'ablacion' ? ['mezcla', 'sin-economia', 'sin-resistencia', 'sin-posicion'] : ['base', 'ocho', 'mezcla'];
  for (const modo of modos) {
    const tarot = modo !== 'base' && !completo;
    const invertirTarot = modo === 'derechas' || experimento === 'individuales-derechas' ? false
      : modo === 'invertidas' || experimento === 'individuales-invertidas' ? true : undefined;
    const partidas = Array.from({ length: corridas }, (_, i) => simularPartida({
      semilla: semillaBase + i,
      estrategia,
      horizonte,
      cada: estres ? 2 : undefined,
      ajustes: {
        responderTarot: estres ? undefined : responderTarot,
        invertirTarot,
        omitirEfectos: {
          'sin-economia': [0, 3, 11, 13, 15],
          'sin-resistencia': [4, 6, 8, 12, 17, 20],
          'sin-posicion': [5, 7, 9, 14, 19, 21],
        }[modo],
        mazo: modo === 'ocho' ? [1, 3, 4, 9, 13, 14, 15, 17]
          : modo.startsWith('arcano-') ? [Number(modo.slice(7))] : undefined,
        arcanosIniciales: completo ? Object.keys(TAROT_ARCANOS).flatMap(id => [false, true]
          .map(invertida => ({ id: Number(id), invertida, nivel: 10000 }))) : undefined,
        oleadas: estres ? { base: 23, lineal: 14, cuadratica: 1, continuacion: 18 } : undefined,
        recompensas: { ...RECOMPENSAS, tarot, limitePrimerTarot, limiteTarot: estres ? 1 : RECOMPENSAS.limiteTarot },
      },
    }));
    const cartas = partidas.flatMap(p => p.arcanos);
    const mediana = percentil(partidas.map(p => p.tiempoActivo), .5);
    const primeros = partidas.flatMap(p => p.arcanos.slice(0, 1).map(c => c.tiempoActivo));
    const percentiles = valores => valores.length ? [.1, .5, .9].map(p => percentil(valores, p)) : null;
    console.log(JSON.stringify({
      politica, modo, horizonte, corridas, semillaBase, mediana, limitePrimerTarot, invertirTarot,
      muertes: partidas.filter(p => p.derrota).length,
      censuradas: partidas.filter(p => !p.derrota).length,
      p5: partidas.filter(p => p.tiempo >= 5 * min).length,
      p10: partidas.filter(p => p.tiempo >= 10 * min).length,
      compra: percentiles(partidas.flatMap(p => p.primeraCompra == null ? [] : [p.primeraCompra])),
      primerTarot: { partidas: primeros.length, activo: percentiles(primeros),
        derrotasSinTarot: partidas.filter(p => p.derrota && !p.arcanos.length).length },
      perdidas: sumar(partidas, 'plantasPerdidas') / corridas,
      ocupacion: percentiles(partidas.map(p => p.ocupacion)),
      intervaloCompraMaximo: percentiles(partidas.map(p => p.intervaloCompraMaximo)),
      p10Activo: percentil(partidas.map(p => p.tiempoActivo), .1),
      p90Activo: percentil(partidas.map(p => p.tiempoActivo), .9),
      p15: partidas.filter(p => p.tiempo >= 15 * min).length,
      p30: partidas.filter(p => p.tiempo >= 30 * min).length,
      p60: partidas.filter(p => p.tiempo >= 60 * min).length,
      invasiones: sumar(partidas, 'oleadasCompletas') / corridas,
      energiaGenerada: sumar(partidas, 'energiaGenerada') / corridas,
      dano: sumar(partidas, 'danoAplicado') / corridas,
      retiradas: sumar(partidas, 'retiradas'),
      cartas: cartas.length,
      invertidas: cartas.filter(c => c.invertida).length,
      duplicados: cartas.filter(c => c.nivel > 1).length,
      preguntas: new Set(cartas.map(c => c.pregunta)).size,
      nivelMaximo: cartas.reduce((maximo, carta) => Math.max(maximo, carta.nivel), 0),
      frecuencia: Object.fromEntries([...new Set(cartas.map(c => c.id))].sort((a, b) => a - b)
        .map(id => [id, cartas.filter(c => c.id === id).length])),
    }));
  }
}
