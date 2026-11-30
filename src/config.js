export const DISTANCIA_ENTRADA = 4.5;

export const TABLERO = {
  columnas: 11,
  filas: 11,
  celda: 16,
};

export const SPRITE = {
  lado: 16,
};

export const ENERGIA = {
  inicial: 0,
  porSegundo: 1,
};

export const SIMULACION = {
  paso: 1 / 60,
  tiempoMaximo: 0.1,
};

export const LUZ = {
  niveles: 6,
  levantarPenumbra: 0.06,
  nucleo: { radio: 3.2, intensidad: 1 },
  brillo: { radio: 15, intensidad: 0.5 },
  ambiente: { radio: 56, intensidad: 0.26 },
  organica: 0.07,
  pulso: { velocidad: 0.9, amplitud: 0.035 },
  impulso: { caida: 1.6 },
  resplandor: { nucleo: 0.16, ambiente: 0.04 },
  propia: 0.55,
};

export const BALANCE = {
  aparicionEscarabajo: 20,
  central: { vida: 30 },
  cerbatana: {
    vida: 12,
    alcance: 3,
    dano: 4,
    intervalo: 1,
    velocidadProyectil: 6,
    alcanceMaximo: 4.5,
    coste: 10,
  },
  espino: {
    vida: 42,
    coste: 10,
    reflejo: 2,
    atraccion: 2.25,
  },
  campanilla: { coste: 12, vida: 16, alcance: 2.5, reduccion: 0.4 },
  hongo: { coste: 16, vida: 16, alcance: 2, dano: 4, intervalo: 1.65 },
  escarabajo: {
    vida: 12,
    velocidad: 0.5,
    dano: 2,
    intervalo: 1,
    radio: 0.4,
    amenaza: 3,
    corazaEnVuelo: 1,
  },
  pulgon: {
    vida: 4,
    velocidad: 1.05,
    dano: 1,
    intervalo: 0.65,
    radio: 0.28,
    amenaza: 2,
    sobrevuela: true,
  },
  oruga: {
    vida: 28,
    velocidad: 0.28,
    preparacionAtaque: 0.45,
    danoSostenido: 2,
    corazaFrontal: 2,
    frenteMinimo: 0.65,
    trasMordidas: 2,
    dano: 3,
    intervalo: 1.25,
    radio: 0.42,
    amenaza: 8,
  },
  visual: {
    destello: 0.2,
    disparo: 0.25,
    retroceso: 0.12,
    desintegracion: 0.7,
    marchitez: 1.2,
    aterrizaje: 0.3,
    despegue: 0.25,
    mordisco: 0.2,
    esporas: 0.75,
  },
};

export const INSECTO = {
  altura: 3,
  balanceo: 0.9,
  antenas: { periodo: 1.6, duracion: 0.25 },
  sombra: { base: 0.12, porAltura: 0.06 },
  contorno: 0.18,
  destello: 0.9,
  empuje: 2,
  resplandor: { radio: 12, alfa: 0.12 },
};

export const PULGON = {
  altura: 2,
  balanceo: 0.45,
  aleteo: 0.04,
  marcha: { base: 0.94, variacion: 0.24 },
};

export const ORUGA = {
  ciclo: 0.36,
};

// `creciente: false` deja todos los costes en su base, para comparar economías.
export const ECONOMIA = {
  creciente: true,
  incremento: 2,
  grupo: 4,
  escalada: 6,
};

// Valores de experimentación. El tramo cuadrático llega hasta la oleada 12; después suma `continuacion` por oleada.
export const OLEADAS = {
  preparacionInicial: 20,
  preparacion: 17,
  aviso: 4,
  base: 34,
  lineal: 27,
  cuadratica: 5,
  cuadraticaHasta: 12,
  continuacion: 90,
  grupoMax: 4,
  grupoMaxInicial: 2,
  ventanaBase: 45,
  ventanaPorK: 14,
  ventanaMax: 109,
  cambioFrente: 14,
  concentracion: 0.43,
  ausenciaReferencia: 31,
  frenteSimultaneo: 0.23,
  margenEnergia: 24,
  maxAmenazaOruga: 0.45,
  pesosEspecies: { pulgon: 1.15, escarabajo: 1, oruga: 0.6 },
  simultaneosBase: 6,
  simultaneosPorK: 3,
  simultaneosMax: 48,
  orugaDesde: 3,
};

export const PALA = { reembolso: 0.5, rearme: 2.5, desdeOleada: 3 };

export const TAROT_ARCANOS = {
  0: { nombre: 'El Loco', simbolismo: 'El viajero, la rosa y el perro avanzan al borde del precipicio.', efectos: [{ expansion: .14 }, { expansion: .30, broteFragil: .24 }] },
  1: { nombre: 'El Mago', simbolismo: 'La figura alza la vara sobre los cuatro instrumentos. La mesa reúne los recursos sobre los que actúa su voluntad.', efectos: [{ dano: .12 }, { dano: .35, intervalo: .15 }] },
  2: { nombre: 'La Sacerdotisa', simbolismo: 'Sentada entre dos pilares, guarda un rollo ante el velo y la luna.', efectos: [{ aviso: 2 }, { aviso: 5, alcance: -.09 }] },
  3: { nombre: 'La Emperatriz', simbolismo: 'La corona estrellada y el trigo rodean a la figura sentada. El paisaje cultivado representa fertilidad y abundancia.', efectos: [{ generacion: .15 }, { generacion: .35, coste: .12 }] },
  4: { nombre: 'El Emperador', simbolismo: 'El cetro y el trono de carneros se recortan contra las montañas. El trono y la piedra hablan de autoridad y estabilidad.', efectos: [{ agrupacion: .12 }, { agrupacion: .24, costeAgrupado: .15, intervaloAgrupado: .11 }] },
  5: { nombre: 'El Hierofante', simbolismo: 'Ante sus discípulos, transmite una enseñanza custodiada por llaves cruzadas.', efectos: [{ misma: .08 }, { misma: .19, costeMisma: .15 }] },
  6: { nombre: 'Los Enamorados', simbolismo: 'Dos figuras se encuentran bajo un ángel, al pie de una montaña.', efectos: [{ vinculo: .08 }, { vinculo: .20, sinVinculo: -.12 }] },
  7: { nombre: 'El Carro', simbolismo: 'El auriga dirige dos esfinges bajo un dosel estrellado.', efectos: [{ avanzada: .14 }, { avanzada: .28, vidaAvanzada: -.16 }] },
  8: { nombre: 'La Fuerza', simbolismo: 'La mujer domina al león con suavidad. El infinito corona el gesto.', efectos: [{ defensa: .13 }, { defensa: .34, vida: -.17 }] },
  9: { nombre: 'El Ermitaño', simbolismo: 'El caminante sostiene una linterna y un bastón. Su luz ofrece una guía en la oscuridad.', efectos: [{ sola: .25, una: .15 }, { sola: .60, una: .30, junta: -.15 }] },
  10: { nombre: 'La Rueda de la Fortuna', simbolismo: 'La rueda gira entre guardianes. La esfinge corona el ciclo.', efectos: [{ rueda: .09 }, { ruedaFuerte: .19, ruedaCoste: .10 }] },
  11: { nombre: 'La Justicia', simbolismo: 'La balanza y la espada representan juicio y consecuencia.', efectos: [{ recuperar: .08 }, { recuperar: .20, rearmePala: .70 }] },
  12: { nombre: 'El Colgado', simbolismo: 'La figura suspendida conserva un halo y la serenidad.', efectos: [{ freno: .22, frenoDuracion: 2 }, { freno: .40, frenoDuracion: 3, mordidaFragil: .17 }] },
  13: { nombre: 'La Muerte', simbolismo: 'Un jinete esquelético alza el estandarte. El sol entre las torres acompaña una imagen de tránsito y renovación.', efectos: [{ reposicion: .25 }, { reposicion: .50, rearme: 4 }] },
  14: { nombre: 'La Templanza', simbolismo: 'Un ángel vierte agua entre dos copas, con un pie en tierra y otro en el agua. El gesto representa mesura y combinación.', efectos: [{ diversa: .06 }, { diversa: .14, uniforme: -.10 }] },
  15: { nombre: 'El Diablo', simbolismo: 'Dos figuras encadenadas están al pie de un pedestal. Las cadenas figuran la sujeción a lo material.', efectos: [{ reserva: .30 }, { reserva: .80, consumo: .5 }] },
  16: { nombre: 'La Torre', simbolismo: 'El rayo arranca la corona de la torre y precipita a sus ocupantes.', efectos: [{ explosion: 4 }, { explosion: 9, explosionAliada: 3 }] },
  17: { nombre: 'La Estrella', simbolismo: 'Una figura arrodillada vierte dos vasijas bajo las estrellas. El agua que vuelve a la tierra y al estanque sugiere renovación.', efectos: [{ cura: .08 }, { cura: .25, mordida: .10 }] },
  18: { nombre: 'La Luna', simbolismo: 'El camino pasa entre dos torres. Dos animales miran la luna y el crustáceo emerge del agua.', efectos: [{ desvio: .10 }, { desvioFuerte: .24, carrera: .20 }] },
  19: { nombre: 'El Sol', simbolismo: 'Un niño a caballo porta un estandarte ante los girasoles.', efectos: [{ nucleo: .09 }, { nucleo: .20, danoLejos: -.12 }] },
  20: { nombre: 'El Juicio', simbolismo: 'El ángel toca la trompeta y los durmientes se levantan.', efectos: [{ renacer: .16 }, { renacerFuerte: .32 }] },
  21: { nombre: 'El Mundo', simbolismo: 'La figura baila dentro de una guirnalda rodeada por cuatro guardianes.', efectos: [{ mundo: .035 }, { mundo: .065, concentracion: -.12 }] },
};

export const RECOMPENSAS = {
  pesos: { energia: 50, tarot: 30, vacia: 20 },
  tarot: true,
  limitePrimerTarot: 2,
  limiteTarot: 4,
  baseEnergia: 10,
  incrementoEnergia: 4,
  topeEnergia: 40,
  duracion: 2.5,
  reducida: 0.45,
};

export const FEEDBACK = {
  gesto: 0.36,
  oleada: 0.65,
  critico: 1 / 3,
  pausaCampana: 0.18,
};

export const MARCADORES = {
  velocidad: 5,
  desvanecimiento: 9,
  seleccion: { alfa: 0.75, resplandor: 0.05 },
  sobrevuelo: { alfa: 0.45, resplandor: 0.025 },
};

export const COLOCACION = {
  alfaCandidata: 0.16,
  alfaPuntero: 0.6,
  alfaFantasmaValido: 0.42,
  alfaFantasmaInvalido: 0.14,
  desvanecimiento: 8,
};

export const PARTICULAS = {
  maximo: 80,
  ambienteMaximo: 12,
  tasa: 2.6,
  vidaMin: 2.6,
  vidaMax: 4.8,
  rafaga: 2,
};
