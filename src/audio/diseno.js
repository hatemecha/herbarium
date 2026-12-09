import { crearAleatorio } from '../aleatorio.js';

const TAU = Math.PI * 2;
const PULSO = 60 / 64;
export const DURACION_COMPAS = 4 * PULSO;
export const VARIANTES_EFECTO = 3;

const hz = midi => 440 * 2 ** ((midi - 69) / 12);

// Osciladores con pocos parciales, sin el borde agresivo de un pulso ideal.
const TIMBRES = {
  redondo: fase => Math.sin(fase) + 0.10 * Math.sin(2 * fase),
  junco: fase => Math.sin(fase) - 0.13 * Math.sin(3 * fase) + 0.04 * Math.sin(5 * fase),
  corteza: fase => Math.sin(fase) + 0.23 * Math.sin(2 * fase) + 0.19 * Math.sin(3 * fase),
  cristal: (fase, u) => Math.sin(fase + 0.88 * (1 - u) * Math.sin(2 * fase)) +
    0.16 * (1 - u) * Math.sin(2.76 * fase),
  hilo: fase => Math.sin(fase) + 0.13 * Math.sin(2.012 * fase),
};

function tono(nota, duracion, { timbre = 'junco', hasta = nota, a = 0, nivel = .30,
  ataque = .014, caida = 1.6, modulacion = 0 } = {}) {
  return { a, duracion, frecuencia: hz(nota), hasta: hz(hasta), timbre, nivel, ataque, caida, modulacion };
}

function soplo(duracion, { grave = 150, agudo = 920, a = 0, nivel = .40,
  ataque = .016, caida = 2.4, modulacion = 0 } = {}) {
  return { a, duracion, grave, agudo, nivel, ataque, caida, modulacion };
}

function gesto(bus, etiqueta, prioridad, intervalo, voces) {
  const grupo = etiqueta.includes(' · ') ? etiqueta.split(' · ')[0]
    : bus === 'interfaz' ? 'Interfaz' : bus === 'ritual' ? 'Ritual y recompensas' : 'Jardín';
  return { bus, etiqueta, grupo, prioridad: Math.min(100, prioridad * 10), intervalo, variantes: VARIANTES_EFECTO, voces };
}
const organismo = (etiqueta, prioridad, intervalo, ...voces) => gesto('efectos', etiqueta, prioridad, intervalo, voces);
const interfaz = (etiqueta, ...voces) => gesto('interfaz', etiqueta, 6, .072, voces);
const ritual = (etiqueta, ...voces) => gesto('ritual', etiqueta, 8, .24, voces);

export const EFECTOS = {
  energia: organismo('Central · energía', 2, 7.5,
    tono(57, .40, { ataque: .048, nivel: .22 }), tono(69, .30, { a: .094, nivel: .11, timbre: 'cristal' })),
  centralDanada: organismo('Central · daño', 10, .27,
    tono(50, .27, { hasta: 45, timbre: 'corteza', nivel: .46 }),
    tono(62, .24, { a: .050, hasta: 57, nivel: .17 }),
    soplo(.19, { grave: 95, agudo: 480, nivel: .32 })),
  centralCritica: organismo('Central · umbral crítico', 10, 6,
    tono(45, .66, { ataque: .065, timbre: 'hilo', nivel: .26 }),
    tono(50, .52, { a: .13, ataque: .075, nivel: .19, modulacion: 5 })),
  derrota: gesto('ritual', 'Raíz apagada', 11, 1, [
    tono(50, 2.00, { timbre: 'hilo', hasta: 38, ataque: .09, nivel: .27, caida: 1.4 }),
    tono(57, 1.42, { a: .28, hasta: 52, ataque: .14, nivel: .22, timbre: 'redondo' }),
    soplo(1.30, { grave: 70, agudo: 400, ataque: .12, nivel: .31 }),
  ]),
  disparo: organismo('Cerbatana · soplido', 3, .145,
    soplo(.105, { grave: 310, agudo: 1780, ataque: .007, nivel: .63 }),
    tono(67, .070, { hasta: 59, ataque: .005, nivel: .17, caida: 2.6 })),
  impacto: organismo('Cerbatana · contacto', 3, .12,
    soplo(.075, { grave: 155, agudo: 965, ataque: .005, nivel: .50 }),
    tono(46, .095, { timbre: 'corteza', hasta: 42, ataque: .006, nivel: .20 })),
  coraza: organismo('Escarabajo · coraza', 4, .20,
    tono(55, .13, { hasta: 52, ataque: .004, timbre: 'cristal', nivel: .32, caida: 3.0 }),
    tono(72, .12, { ataque: .006, timbre: 'redondo', nivel: .11, caida: 3.2 }),
    soplo(.082, { grave: 330, agudo: 1460, nivel: .35 })),
  reflejo: organismo('Espino · rama firme', 4, .21,
    tono(50, .14, { hasta: 47, timbre: 'corteza', ataque: .005, nivel: .38 }),
    tono(65, .14, { a: .040, hasta: 63, timbre: 'cristal', nivel: .18 }),
    soplo(.105, { grave: 140, agudo: 860, nivel: .35 })),
  atraccion: organismo('Espino · atracción', 2, .65,
    soplo(.18, { grave: 160, agudo: 740, ataque: .038, nivel: .34 }),
    tono(57, .22, { hasta: 59, ataque: .027, nivel: .15 })),
  control: organismo('Campanilla · ralentización', 4, .90,
    tono(69, .44, { timbre: 'cristal', ataque: .031, nivel: .24 }),
    tono(64, .37, { a: .086, nivel: .18, timbre: 'hilo' })),
  esporas: organismo('Hongo · esporas', 4, .35,
    soplo(.53, { grave: 100, agudo: 1380, ataque: .10, nivel: .65, modulacion: 12 }),
    tono(43, .27, { hasta: 40, ataque: .035, nivel: .17, timbre: 'redondo' })),
  escarabajo: organismo('Escarabajo · roce grave', 3, .34,
    tono(42, .22, { hasta: 46, ataque: .031, timbre: 'corteza', nivel: .24, modulacion: 23 }),
    soplo(.16, { grave: 105, agudo: 570, nivel: .38, modulacion: 18 })),
  pulgon: organismo('Pulgón · aleteo', 2, .32,
    soplo(.14, { grave: 480, agudo: 1610, ataque: .019, nivel: .35, modulacion: 37 }),
    tono(66, .12, { hasta: 71, ataque: .023, nivel: .12, modulacion: 38 })),
  oruga: organismo('Oruga · mordida', 3, .28,
    tono(41, .21, { hasta: 38, timbre: 'corteza', ataque: .011, nivel: .27 }),
    soplo(.13, { grave: 82, agudo: 725, nivel: .54, modulacion: 13 })),
  perdida: organismo('Planta · marchitez', 5, .46,
    soplo(.32, { grave: 160, agudo: 820, ataque: .039, nivel: .34 }),
    tono(55, .38, { hasta: 47, ataque: .040, nivel: .31, timbre: 'hilo' })),
  curacion: organismo('Jardín · recuperación', 5, .80,
    tono(62, .35, { hasta: 64, ataque: .045, nivel: .23 }),
    tono(69, .38, { a: .10, timbre: 'cristal', nivel: .18 })),
  seleccionar: interfaz('Seleccionar', tono(62, .112, { timbre: 'corteza', nivel: .26 }),
    soplo(.07, { grave: 380, agudo: 1000, nivel: .22 })),
  plantar: interfaz('Brote', tono(50, .20, { hasta: 53, nivel: .30 }),
    tono(65, .27, { a: .067, timbre: 'cristal', nivel: .24 }),
    soplo(.14, { grave: 225, agudo: 980, nivel: .38 })),
  pala: interfaz('Pala · tierra', soplo(.29, { grave: 120, agudo: 1240, ataque: .057, modulacion: 11, nivel: .61 }),
    tono(47, .14, { a: .089, hasta: 44, timbre: 'corteza', nivel: .22 })),
  recuperar: interfaz('Pala · energía recuperada',
    soplo(.20, { grave: 130, agudo: 1080, ataque: .036, modulacion: 11, nivel: .41 }),
    tono(64, .19, { a: .084, nivel: .24 }), tono(69, .22, { a: .15, timbre: 'cristal', nivel: .20 })),
  invalida: interfaz('Acción inválida', tono(49, .14, { hasta: 47, timbre: 'corteza', nivel: .29 }),
    soplo(.102, { grave: 130, agudo: 515, nivel: .24 })),
  herbarioAbrir: interfaz('Abrir herbario', soplo(.19, { grave: 414, agudo: 1420, ataque: .038, nivel: .33 }),
    tono(62, .29, { a: .055, nivel: .21 }), tono(69, .25, { a: .12, nivel: .15 })),
  herbarioCerrar: interfaz('Cerrar herbario', soplo(.14, { grave: 300, agudo: 1050, nivel: .35 }),
    tono(57, .18, { hasta: 55, nivel: .20 })),
  pausaAbrir: interfaz('Abrir pausa', tono(62, .19, { nivel: .23 }),
    tono(57, .23, { a: .066, timbre: 'hilo', nivel: .17 })),
  pausaCerrar: interfaz('Cerrar pausa', tono(57, .16, { nivel: .21 }),
    tono(62, .25, { a: .068, timbre: 'hilo', nivel: .19 })),
  mazo: interfaz('Consultar mazo', soplo(.22, { grave: 540, agudo: 1520, ataque: .05, nivel: .33 }),
    tono(57, .34, { a: .043, timbre: 'hilo', nivel: .24 })),
  respuesta: ritual('Elegir respuesta', tono(64, .19, { nivel: .23 }),
    soplo(.14, { grave: 450, agudo: 1350, ataque: .033, nivel: .29 })),
  confirmar: ritual('Ver resultado', tono(62, .19, { nivel: .22 }),
    tono(67, .23, { a: .060, timbre: 'hilo', nivel: .15 })),
  reinicio: interfaz('Volver a sembrar', tono(50, .38, { ataque: .057, nivel: .22 }),
    tono(57, .36, { a: .145, ataque: .040, nivel: .24 })),
  aviso: ritual('Invasión · aviso', tono(45, .68, { ataque: .065, nivel: .24, timbre: 'hilo' }),
    tono(64, .67, { a: .155, ataque: .090, nivel: .21, timbre: 'redondo' })),
  oleada: ritual('Invasión · entrada', tono(38, .51, { ataque: .046, nivel: .35, timbre: 'corteza' }),
    soplo(.41, { grave: 99, agudo: 900, ataque: .095, nivel: .31 })),
  cierre: ritual('Invasión · cierre', tono(57, .57, { ataque: .038, nivel: .24 }),
    tono(62, .65, { a: .11, ataque: .065, nivel: .23, timbre: 'hilo' })),
  recompensa: ritual('Presentación de recompensa', soplo(.40, { grave: 275, agudo: 1280, ataque: .078, nivel: .32 }),
    tono(52, .46, { a: .092, ataque: .065, nivel: .21, timbre: 'hilo' })),
  premioEnergia: ritual('Premio · energía', tono(62, .53, { ataque: .031, nivel: .30 }),
    tono(69, .51, { a: .120, ataque: .035, nivel: .25, timbre: 'cristal' }),
    tono(76, .36, { a: .275, nivel: .12, timbre: 'redondo' })),
  premioTarot: ritual('Premio · tarot', tono(50, .55, { ataque: .065, nivel: .26, timbre: 'hilo' }),
    tono(64, .475, { a: .140, nivel: .18, timbre: 'cristal' })),
  premioVacio: ritual('Premio · sin bonificación', soplo(.36, { grave: 195, agudo: 830, ataque: .080, nivel: .32 }),
    tono(57, .41, { a: .060, ataque: .060, nivel: .18, timbre: 'redondo' })),
  ritualEntrada: ritual('Tarot · entrada', tono(45, .93, { ataque: .12, nivel: .21, timbre: 'hilo' }),
    tono(64, .76, { a: .20, ataque: .080, nivel: .19, timbre: 'cristal' })),
  arcano: ritual('Tarot · arcano', tono(62, .83, { ataque: .039, nivel: .33, timbre: 'cristal' }),
    tono(69, .78, { a: .13, ataque: .066, nivel: .25, timbre: 'hilo' }),
    tono(76, .54, { a: .27, ataque: .092, nivel: .14, timbre: 'redondo' })),
  arcanoInvertido: ritual('Tarot · arcano invertido', tono(64, .70, { ataque: .080, nivel: .24, timbre: 'hilo' }),
    tono(57, .84, { a: .12, ataque: .080, nivel: .30, timbre: 'redondo' }),
    tono(62, .71, { a: .26, ataque: .061, nivel: .23, timbre: 'cristal' })),
  incorporar: ritual('Tarot · incorporación', soplo(.27, { grave: 250, agudo: 1150, ataque: .048, nivel: .39 }),
    tono(50, .45, { a: .067, ataque: .056, nivel: .24, timbre: 'hilo' })),
};

// Prototipos para comparación en el laboratorio. En partida se usan las
// variantes pequeñas del diseño elegido, nunca estos cambios de material.
export const ALTERNATIVAS_EFECTO = {
  centralDanada: [
    { etiqueta: 'Fibra grave', variante: 3, voces: [tono(44, .36, { timbre: 'corteza', hasta: 41, nivel: .47 }),
      soplo(.29, { grave: 72, agudo: 360, nivel: .34 })] },
    { etiqueta: 'Resonancia abierta', variante: 4, voces: [tono(50, .48, { timbre: 'redondo', nivel: .37 }),
      tono(69, .34, { a: .078, timbre: 'cristal', nivel: .22 })] },
  ],
  disparo: [
    { etiqueta: 'Saliva y hoja', variante: 3, voces: [soplo(.083, { grave: 490, agudo: 2300, nivel: .68 }),
      tono(72, .064, { hasta: 81, nivel: .13 })] },
    { etiqueta: 'Resorte de tallo', variante: 4, voces: [tono(72, .16, { timbre: 'corteza', hasta: 60, nivel: .39, caida: 2.5 })] },
  ],
  plantar: [
    { etiqueta: 'Semilla en tierra', variante: 3, voces: [soplo(.21, { grave: 122, agudo: 810, nivel: .55 }),
      tono(50, .12, { timbre: 'corteza', nivel: .35 })] },
    { etiqueta: 'Cristal de savia', variante: 4, voces: [tono(62, .22, { nivel: .23 }),
      tono(69, .32, { a: .07, timbre: 'cristal', nivel: .26 }), tono(74, .30, { a: .16, nivel: .14 })] },
  ],
  esporas: [
    { etiqueta: 'Polvo seco', variante: 3, voces: [soplo(.44, { grave: 440, agudo: 1750, nivel: .56, modulacion: 22 })] },
    { etiqueta: 'Colonia porosa', variante: 4, voces: [soplo(.66, { grave: 80, agudo: 695, ataque: .17, nivel: .65 }),
      tono(38, .36, { a: .095, ataque: .048, nivel: .30 })] },
  ],
  arcano: [
    { etiqueta: 'Pedal y quinta', variante: 3, voces: [tono(50, 1.12, { ataque: .18, nivel: .33, timbre: 'hilo' }),
      tono(57, .92, { a: .27, ataque: .13, nivel: .26, timbre: 'redondo' })] },
    { etiqueta: 'Papel y arpegio', variante: 4, voces: [soplo(.50, { grave: 200, agudo: 1400, ataque: .10, nivel: .39 }),
      tono(64, .85, { a: .08, timbre: 'cristal', nivel: .24 }), tono(69, .62, { a: .29, nivel: .23 })] },
  ],
};

function renderizar(voces, sampleRate, semilla, microvariar = false) {
  if (!voces.length) return new Float32Array(0);
  const duracion = Math.max(...voces.map(voz => voz.a + voz.duracion));
  const salida = new Float32Array(Math.ceil(duracion * sampleRate) + 1);
  const azar = crearAleatorio(semilla);
  for (const voz of voces) {
    const inicio = Math.round(voz.a * sampleRate);
    const conteo = Math.floor(voz.duracion * sampleRate);
    const peso = voz.nivel * (microvariar ? .94 + .11 * azar() : 1);
    const afinacion = microvariar ? .975 + .05 * azar() : 1;
    const filtroAgudo = 1 - Math.exp(-TAU * (voz.agudo ?? 0) * afinacion / sampleRate);
    const filtroGrave = 1 - Math.exp(-TAU * (voz.grave ?? 0) * afinacion / sampleRate);
    const onda = TIMBRES[voz.timbre];
    const ataque = voz.ataque * sampleRate;
    const liberacion = Math.min(.09, voz.duracion * .24) * sampleRate;
    const amortiguacion = Math.exp(-voz.caida / conteo);
    const deslizamiento = onda ? (voz.hasta / voz.frecuencia) ** (1 / conteo) : 1;
    const pasoTrino = TAU * voz.modulacion / sampleRate;
    let paso = onda ? TAU * voz.frecuencia * afinacion / sampleRate : 0;
    let caida = 1;
    let fase = 0;
    let grave = 0;
    let agudo = 0;
    for (let i = 0; i < conteo; i++) {
      let muestra;
      if (onda) {
        fase += paso;
        paso *= deslizamiento;
        muestra = onda(fase, i / conteo);
      } else {
        const ruido = 2 * azar() - 1;
        agudo += filtroAgudo * (ruido - agudo);
        grave += filtroGrave * (ruido - grave);
        muestra = (agudo - grave) * 2.5;
      }
      const entrada = Math.min(1, i / ataque);
      const salidaSuave = Math.min(1, (conteo - 1 - i) / liberacion);
      const rampa = entrada * salidaSuave;
      const trino = pasoTrino ? .74 + .26 * Math.cos(pasoTrino * i) : 1;
      salida[inicio + i] += muestra * trino * peso * rampa * rampa * caida;
      caida *= amortiguacion;
    }
  }
  // Techo por recurso. La mezcla conserva margen adicional en los buses.
  let pico = 0;
  for (const muestra of salida) pico = Math.max(pico, Math.abs(muestra));
  const limite = .67;
  if (pico > limite) for (let i = 0; i < salida.length; i++) salida[i] *= limite / pico;
  return salida;
}

export function sintetizarEfecto(id, sampleRate, variante = 0) {
  const recurso = EFECTOS[id];
  if (!recurso) return new Float32Array(0);
  const clave = [...id].reduce((hash, letra) => Math.imul(hash, 31) + letra.codePointAt(0), 0x617564);
  const prototipo = ALTERNATIVAS_EFECTO[id]?.find(opcion => opcion.variante === variante);
  const voces = prototipo?.voces ?? recurso.voces;
  return renderizar(voces, sampleRate, clave ^ Math.imul(variante + 1, 0x9e3779b9), variante !== 0 && !prototipo);
}

const INSTRUMENTOS = {
  niebla: { timbre: 'hilo', ataque: .50, caida: .62 },
  junco: { timbre: 'junco', ataque: .034, caida: 2.1 },
  madera: { timbre: 'corteza', ataque: .016, caida: 3.2 },
  cristal: { timbre: 'cristal', ataque: .17, caida: 1.75 },
};

export function sintetizarNota(instrumento, nota, duracion, sampleRate) {
  return renderizar([tono(nota, duracion, { ...INSTRUMENTOS[instrumento], nivel: .61 })], sampleRate, 0);
}

// Dos frases de cuatro compases. El Si natural sobre Re menor abre el modo dórico.
const ARMONIA = [
  [38, 57, 64, 65, 69, 76], // Dm(add9)
  [43, 55, 62, 67, 71, 74], // G
  [41, 57, 60, 64, 65, 72], // Fmaj7
  [45, 57, 64, 67, 72, 76], // Am7
  [38, 57, 64, 65, 69, 76], // Dm(add9)
  [36, 55, 59, 64, 67, 71], // Cmaj7
  [43, 55, 62, 67, 69, 74], // Gsus2
  [38, 57, 62, 64, 69, 74], // Dsus2
];

// Figuras expresadas como grados del voicing y tiempos en pulsos. Los huecos
// quedan en la partitura para que cada cambio de densidad conserve respiración.
const FIGURAS = [
  [[.5, 4, .87], [2, 5, 1.25]],
  [[1, 3, .65], [2.75, 4, .95]],
  [[.75, 5, .70], [2.5, 3, .95]],
  [[1.75, 2, 1.10]],
];

export function notasCompas(indice, fase, intensidad, semilla) {
  const notas = [];
  const azar = crearAleatorio(semilla ^ Math.imul(indice + 1, 0x45d9f3b));
  const acorde = ARMONIA[indice % ARMONIA.length];
  const presion = fase === 'combate' ? Math.max(0, Math.min(1, intensidad)) : 0;
  const nota = (capa, instrumento, sonido, pulso, duracion, volumen) => notas.push({
    capa, instrumento, nota: sonido, tiempo: pulso * PULSO, duracion: duracion * PULSO, volumen,
  });

  if (fase === 'derrota' || fase === 'pausa' || fase === 'herbario') return notas;
  if (fase === 'tarot' || fase === 'recompensa' || fase === 'mazo' || fase === 'contemplacion') {
    if (indice % 2 === 0) nota('ambiente', 'niebla', fase === 'tarot' ? 50 : 45, .25, 3.7, .075);
    return notas;
  }

  nota('ambiente', 'niebla', acorde[0], 0, 4.25, .18);
  nota('ambiente', 'niebla', acorde[1], .34, 3.85, .10);
  const frase = Math.floor(indice / 4);
  const variacion = crearAleatorio(semilla ^ Math.imul(frase + 1, 0x2c1b3c6d))();
  const figura = FIGURAS[(indice % 4 + (variacion > .70 ? 1 : 0)) % FIGURAS.length];
  if (indice % 8 !== 7 || presion > .50) {
    for (const [pulso, grado, duracion] of figura) {
      nota('motivo', 'junco', acorde[grado], pulso, duracion, .145 + azar() * .025);
    }
  }

  if (presion > .24) {
    nota('pulso', 'madera', acorde[0] + 12, .5, .45, .105);
    if (presion > .49) nota('pulso', 'madera', acorde[1] - 12, 2.5, .51, .092);
    if (presion > .76 && indice % 2) nota('pulso', 'madera', acorde[0] + 12, 3.42, .36, .074);
  }
  if (presion > .56) {
    nota('tension', 'cristal', acorde[2], 1.5, 2.10, .103);
    if (presion > .80) nota('tension', 'niebla', acorde[3], .4, 2.55, .070);
  }
  return notas;
}
