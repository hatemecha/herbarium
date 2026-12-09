import { crearAleatorio } from '../src/aleatorio.js';
import { ARCANOS } from '../src/efectosTarot.js';
import { ANALOGIAS_TAROT, crearTarot, PREGUNTAS_TAROT, tensionComparable } from '../src/tarot.js';

const banco = new Map(PREGUNTAS_TAROT.map(pregunta => [pregunta.id, pregunta]));
const relaciones = Object.fromEntries([...banco].map(([id, pregunta]) => [
  id, [
    ...PREGUNTAS_TAROT.filter(otra => otra !== pregunta && pregunta.contextoComparable && otra.contextoComparable === pregunta.contextoComparable).map(otra => otra.id),
    ...ANALOGIAS_TAROT.flatMap(([a, b]) => id === a ? [b] : id === b ? [a] : []),
  ],
]));
const ids = Object.keys(ARCANOS).map(Number);
const importe = (r, eje) => r.pesos[eje] ?? 0;
const por = (respuestas, puntuar) => [...respuestas].sort((a, b) => puntuar(b) - puntuar(a))[0];
const perfiles = {
  consistente: ({ opciones, eje }) => por(opciones, r => -importe(r, eje)),
  moderado: ({ opciones, eje }) => por(opciones, r => -Math.abs(importe(r, eje))),
  extremo: ({ opciones, eje }) => por(opciones, r => Math.abs(importe(r, eje))),
  cambiante: ({ opciones, eje, i }) => por(opciones, r => (i < 4 ? -1 : 1) * importe(r, eje)),
  contextual: ({ opciones, eje, vista }) => por(opciones, r => (vista.id.endsWith('01') ? 1 : -1) * importe(r, eje)),
  opuesto: ({ opciones, eje, previa }) => por(opciones, r => (previa > 0 ? -1 : 1) * importe(r, eje)),
  aleatorio: ({ opciones, rng }) => opciones[Math.floor(rng() * opciones.length)],
};

for (const [perfil, responder] of Object.entries(perfiles)) {
  const preguntas = {};
  const cartas = {};
  let pares = 0;
  let tensiones = 0;
  let invertidas = 0;
  let inversionesConTension = 0;
  for (let semilla = 170100; semilla < 171100; semilla++) {
    const tarot = crearTarot(semilla, ids);
    const rng = crearAleatorio(semilla ^ 0xbdb76cad);
    const respuestas = new Map();
    for (let i = 0; i < 8; i++) {
      const vista = tarot.abrir();
      const { respuestas: opciones, familia: eje } = banco.get(vista.id);
      const comparables = relaciones[vista.id].filter(id => respuestas.has(id));
      const previa = respuestas.get(comparables[0])?.peso;
      const respuesta = responder({ opciones, eje, i, vista, previa, rng });
      const obtenida = tarot.responder(vista, respuesta.id);
      tarot.cerrar(vista);
      preguntas[vista.id] = (preguntas[vista.id] ?? 0) + 1;
      cartas[obtenida.id] = (cartas[obtenida.id] ?? 0) + 1;
      if (comparables.length) pares++;
      const tension = comparables.some(id => {
        const antecedente = respuestas.get(id);
        return tensionComparable(importe(respuesta, eje), antecedente.peso, i - antecedente.turno) > 0;
      });
      if (tension) tensiones++;
      if (obtenida.invertida) {
        invertidas++;
        if (tension) inversionesConTension++;
      }
      respuestas.set(vista.id, { turno: i, peso: importe(respuesta, eje) });
    }
  }
  console.log(JSON.stringify({ perfil, rituales: 8000, pares, tensiones, invertidas, inversionesConTension, preguntas, cartas }));
}
