import { ALTERNATIVAS_EFECTO, DURACION_COMPAS, EFECTOS, sintetizarEfecto } from './diseno.js';
import { AJUSTES_AUDIO, crearMezcla, MAX_VOCES_EFECTOS } from './motor.js';

const SEMILLA = 10294;
const CAPAS = {
  ambiente: 'Ambiente',
  motivo: 'Motivo',
  pulso: 'Pulso',
  tension: 'Tensión',
};
const FASES = {
  preparacion: 'Preparación',
  combate: 'Invasión',
  recompensa: 'Recompensa',
  tarot: 'Tarot',
  pausa: 'Pausa',
  herbario: 'Herbario',
  mazo: 'Mazo',
  derrota: 'Derrota',
  contemplacion: 'Contemplación',
};
const ESCENAS = {
  efectos: 'Comparar efectos',
  musica: 'Jardín en calma',
  combate: 'Combate denso',
  tarot: 'Recompensas y tarot',
  final: 'Cierre de partida',
};
const TITULO_VARIANTES = 'Variantes de diseño';
const COMBATE = ['disparo', 'impacto', 'control', 'esporas', 'reflejo', 'coraza',
  'escarabajo', 'pulgon', 'oruga', 'atraccion'];

function efecto(tiempo, id, opciones = {}) {
  return { tiempo, id, opciones, tipo: 'sonar' };
}

function fase(tiempo, id, presion = 0) {
  return { tiempo, id, presion, tipo: 'fase' };
}

function compases(inicio, cantidad, id, presion, capas, indice = 0) {
  return Array.from({ length: cantidad }, (_, i) => ({
    tiempo: inicio + i * DURACION_COMPAS,
    indice: indice + i,
    id,
    presion,
    capas,
    tipo: 'compas',
  }));
}

function preparar(titulo, duracion, eventos) {
  return {
    titulo, duracion,
    eventos: eventos.toSorted((a, b) => a.tiempo - b.tiempo),
  };
}

function frase(id, capa, cantidad) {
  const presion = id === 'combate' ? .92 : 0;
  const capas = capa ? [capa] : undefined;
  return preparar([FASES[id], CAPAS[capa]].filter(Boolean).join(' · '),
    .6 + cantidad * DURACION_COMPAS,
    [fase(0, id, presion), ...compases(.12, cantidad, id, presion, capas)]);
}

function sucesion(titulo, ids, variantes = [0]) {
  const espacio = 1.4;
  let tiempo = .18;
  const eventos = [];
  const proxima = new Map();
  for (const id of ids) {
    const datos = EFECTOS[id];
    const familia = datos.familia ?? id;
    for (const variacion of variantes) {
      tiempo = Math.max(tiempo, proxima.get(familia) ?? 0);
      eventos.push(efecto(tiempo, id, { variacion }));
      proxima.set(familia, tiempo + datos.intervalo + .005);
      tiempo += espacio;
    }
  }
  return preparar(titulo, tiempo + .55, [fase(0, 'preparacion'), ...eventos]);
}

export function prepararEscena(id) {
  if (id === 'efectos') {
    return sucesion(ESCENAS[id], ['energia', 'centralDanada', 'disparo', 'control', 'esporas',
      'reflejo', 'escarabajo', 'pulgon', 'oruga', 'plantar', 'pala', 'invalida', 'aviso'], [0, 1, 2]);
  }
  if (id === 'variantes') {
    const eventos = [];
    let tiempo = .18;
    for (const [idEfecto, alternativas] of Object.entries(ALTERNATIVAS_EFECTO)) {
      for (const variacion of [0, ...alternativas.map(alternativa => alternativa.variante)]) {
        eventos.push(efecto(tiempo, idEfecto, { variacion }));
        tiempo += 1.4;
      }
      tiempo += .5;
    }
    return preparar(TITULO_VARIANTES, tiempo, [fase(0, 'preparacion'), ...eventos]);
  }
  if (id === 'musica') return frase('preparacion', '', 12);
  if (id === 'combate') {
    const invasores = [];
    for (let paso = 0; paso < 180; paso++) {
      const tiempo = 5 + paso / 24;
      for (let i = 0; i < 7; i++) {
        const familia = COMBATE[(i * 3 + paso) % COMBATE.length];
        invasores.push(efecto(tiempo, familia, {
          pan: .6 * Math.sin(i * 1.37 + paso * .36),
          volumen: .65 + .3 * Math.cos(i + paso * .19) ** 2,
        }));
      }
    }
    return preparar(ESCENAS[id], 17, [
      fase(0, 'preparacion'), efecto(1.2, 'aviso'), ...compases(.12, 1, 'preparacion', .1),
      fase(3.7, 'combate', .52), efecto(3.72, 'oleada'), ...compases(3.8, 1, 'combate', .52),
      fase(7.4, 'combate', .92), ...compases(7.52, 1, 'combate', .92, undefined, 2),
      fase(11.2, 'combate', .79), ...compases(11.32, 1, 'combate', .79, undefined, 3),
      ...invasores, efecto(7.2, 'centralDanada'), efecto(10.4, 'centralDanada'),
      efecto(11.15, 'centralCritica'), fase(13, 'recompensa'), efecto(13.05, 'cierre'),
      efecto(14.5, 'recompensa'), efecto(15.2, 'premioEnergia'),
    ]);
  }
  if (id === 'tarot') {
    return preparar(ESCENAS[id], 24, [
      fase(0, 'preparacion'), ...compases(.05, 1, 'preparacion', 0), efecto(1.2, 'cierre'),
      fase(2, 'recompensa'), efecto(2.25, 'recompensa'), efecto(3.5, 'premioTarot'),
      fase(4, 'tarot'), efecto(4.05, 'ritualEntrada'), ...compases(4.12, 2, 'tarot', 0),
      efecto(7.8, 'respuesta'), efecto(8.36, 'arcano'), efecto(10.5, 'incorporar'),
      fase(11, 'recompensa'), efecto(11.2, 'recompensa'), efecto(12.05, 'premioTarot'),
      fase(12.75, 'tarot'), efecto(12.8, 'ritualEntrada'), ...compases(12.92, 2, 'tarot', 0, undefined, 4),
      efecto(16.7, 'respuesta'), efecto(17.26, 'arcanoInvertido'), efecto(19.5, 'incorporar'),
      fase(20, 'preparacion'), ...compases(20.12, 1, 'preparacion', 0, undefined, 5),
    ]);
  }
  if (id === 'final') {
    return preparar(ESCENAS[id], 14, [
      fase(0, 'combate', .85), ...compases(.1, 1, 'combate', .85),
      efecto(2.5, 'centralDanada'), efecto(3.8, 'centralDanada'), efecto(4.8, 'centralCritica'),
      fase(5.2, 'derrota'), efecto(5.25, 'derrota'), ...compases(5.32, 1, 'derrota', 0),
      fase(9, 'contemplacion'), ...compases(9.15, 1, 'contemplacion', 0),
    ]);
  }
  throw new RangeError(`Escena desconocida: ${id}`);
}

function programar(mezcla, evento, origen) {
  const t = origen + evento.tiempo;
  if (evento.tipo === 'sonar') mezcla.sonar(evento.id, evento.opciones, t);
  else if (evento.tipo === 'fase') mezcla.fase(evento.id, evento.presion, t);
  else mezcla.compas(evento.indice, evento.id, evento.presion, t, evento.capas);
}

function decibeles(valor) {
  return valor > 0 ? 20 * Math.log10(valor) : null;
}

function resumen(canales) {
  let pico = 0;
  let cuadrados = 0;
  let suma = 0;
  let noFinitas = 0;
  let clipping = 0;
  let muestras = 0;
  for (const canal of canales) {
    for (const muestra of canal) {
      muestras++;
      if (!Number.isFinite(muestra)) {
        noFinitas++;
        continue;
      }
      const absoluto = Math.abs(muestra);
      if (absoluto >= 1) clipping++;
      pico = Math.max(pico, absoluto);
      cuadrados += muestra * muestra;
      suma += muestra;
    }
  }
  return {
    pico,
    picoDbfs: decibeles(pico),
    rmsDbfs: decibeles(Math.sqrt(cuadrados / Math.max(1, muestras - noFinitas))),
    componenteContinua: suma / Math.max(1, muestras - noFinitas),
    noFinitas,
    clipping,
  };
}

function transformar(real, imaginaria) {
  const n = real.length;
  let j = 0;
  for (let i = 1; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) [real[i], real[j]] = [real[j], real[i]];
  }
  for (let bloque = 2; bloque <= n; bloque *= 2) {
    for (let k = 0; k < bloque / 2; k++) {
      const angulo = -2 * Math.PI * k / bloque;
      const coseno = Math.cos(angulo);
      const seno = Math.sin(angulo);
      for (let i = k; i < n; i += bloque) {
        const otro = i + bloque / 2;
        const r = real[otro] * coseno - imaginaria[otro] * seno;
        const m = real[otro] * seno + imaginaria[otro] * coseno;
        real[otro] = real[i] - r;
        imaginaria[otro] = imaginaria[i] - m;
        real[i] += r;
        imaginaria[i] += m;
      }
    }
  }
}

// FFT sobre ventanas cortas distribuidas en la toma. Las bandas son comparativas.
function espectro(muestras, tasa) {
  const n = 2 ** Math.floor(Math.log2(Math.min(1024, muestras.length)));
  const potencias = [0, 0, 0, 0];
  let centro = 0;
  let total = 0;
  if (n < 2) return { centroHz: null, bandasPct: potencias };
  const ventana = Float64Array.from({ length: n }, (_, i) => .5 - .5 * Math.cos(2 * Math.PI * i / (n - 1)));
  const real = new Float64Array(n);
  const imaginaria = new Float64Array(n);
  for (let j = 0; j < 12; j++) {
    const inicio = Math.floor((muestras.length - n) * (j + .5) / 12);
    for (let i = 0; i < n; i++) real[i] = muestras[inicio + i] * ventana[i];
    imaginaria.fill(0);
    transformar(real, imaginaria);
    for (let bin = 1; bin <= n / 2; bin++) {
      const potencia = real[bin] ** 2 + imaginaria[bin] ** 2;
      if (!Number.isFinite(potencia)) continue;
      const hz = bin * tasa / n;
      const banda = hz < 200 ? 0 : hz < 1500 ? 1 : hz < 5000 ? 2 : 3;
      potencias[banda] += potencia;
      centro += potencia * hz;
      total += potencia;
    }
  }
  return {
    centroHz: total > 0 ? Math.round(centro / total) : null,
    bandasPct: potencias.map(valor => total > 0 ? Math.round(1000 * valor / total) / 10 : 0),
  };
}

function wav(audio) {
  const canales = Array.from({ length: audio.numberOfChannels }, (_, i) => audio.getChannelData(i));
  const bytesMarco = canales.length * 2;
  const bytesDatos = audio.length * bytesMarco;
  const salida = new DataView(new ArrayBuffer(44 + bytesDatos));
  const ascii = (offset, texto) => {
    for (let i = 0; i < texto.length; i++) salida.setUint8(offset + i, texto.charCodeAt(i));
  };
  ascii(0, 'RIFF');
  salida.setUint32(4, 36 + bytesDatos, true);
  ascii(8, 'WAVE');
  ascii(12, 'fmt ');
  salida.setUint32(16, 16, true);
  salida.setUint16(20, 1, true);
  salida.setUint16(22, canales.length, true);
  salida.setUint32(24, audio.sampleRate, true);
  salida.setUint32(28, audio.sampleRate * bytesMarco, true);
  salida.setUint16(32, bytesMarco, true);
  salida.setUint16(34, 16, true);
  ascii(36, 'data');
  salida.setUint32(40, bytesDatos, true);
  let offset = 44;
  for (let i = 0; i < audio.length; i++) {
    for (const canal of canales) {
      const valor = Math.max(-1, Math.min(1, canal[i]));
      salida.setInt16(offset, Math.round(valor < 0 ? 32768 * valor : 32767 * valor), true);
      offset += 2;
    }
  }
  return new Blob([salida.buffer], { type: 'audio/wav' });
}

export async function renderizarMuestra(id, tasa = 44100) {
  const programa = prepararEscena(id);
  const inicio = performance.now();
  const contexto = new OfflineAudioContext(2, Math.ceil(tasa * programa.duracion), tasa);
  const mezcla = crearMezcla(contexto, { semilla: SEMILLA });
  for (const evento of programa.eventos) programar(mezcla, evento, 0);
  const antes = mezcla.diagnostico();
  const programacionMs = performance.now() - inicio;
  const inicioRender = performance.now();
  const audio = await contexto.startRendering();
  const renderMs = performance.now() - inicioRender;
  const despues = mezcla.diagnostico();
  mezcla.destruir();
  const canales = [audio.getChannelData(0), audio.getChannelData(1)];
  const mono = Float32Array.from(canales[0], (izquierda, i) => (izquierda + canales[1][i]) / 2);
  const eventosSonoros = programa.eventos.filter(e => e.tipo === 'sonar');
  return {
    archivo: wav(audio),
    mediciones: {
      duracion: audio.duration,
      tasa,
      canales: audio.numberOfChannels,
      ajustes: AJUSTES_AUDIO,
      limiteVocesEfectos: MAX_VOCES_EFECTOS,
      solicitudes: eventosSonoros.length,
      ...(id === 'combate' ? {} : {
        marcas: eventosSonoros.map(evento => {
          const variante = evento.opciones.variacion;
          const alternativa = ALTERNATIVAS_EFECTO[evento.id]?.find(opcion => opcion.variante === variante);
          return { tiempo: evento.tiempo, id: evento.id, etiqueta: EFECTOS[evento.id].etiqueta,
            variante, alternativa: alternativa?.etiqueta };
        }),
      }),
      programacionMs,
      renderMs,
      bytesPcmFlotante: canales.reduce((suma, canal) => suma + canal.byteLength, 0),
      antes,
      despues,
      liberado: mezcla.diagnostico(),
      ...resumen(canales),
      mono: resumen([mono]),
      espectroIzquierdo: espectro(canales[0], tasa),
    },
  };
}

export function medirEfectos(tasa = 44100) {
  return Object.fromEntries(Object.keys(EFECTOS).map(id => [
    id, [0, 1, 2, ...(ALTERNATIVAS_EFECTO[id]?.map(opcion => opcion.variante) ?? [])].map(variante => {
      const inicio = performance.now();
      const muestras = sintetizarEfecto(id, tasa, variante);
      const sintesisMs = performance.now() - inicio;
      return {
        variante,
        duracion: muestras.length / tasa,
        sintesisMs,
        ...resumen([muestras]),
        espectro: espectro(muestras, tasa),
      };
    }),
  ]));
}

function montarLaboratorio(raiz) {
  const buscar = selector => raiz.querySelector(selector);
  const sonido = buscar('[data-efecto]');
  const familia = buscar('[data-familia]');
  const faseActual = buscar('[data-fase]');
  const capa = buscar('[data-capa]');
  const volumen = buscar('[data-volumen]');
  const porcentaje = buscar('[data-porcentaje]');
  const detener = buscar('[data-detener]');
  const estado = buscar('[data-estado]');
  const medicion = buscar('[data-medicion]');
  const escenas = buscar('[data-escenas]');
  const alternativas = buscar('[data-alternativas]');
  const grupos = new Map();
  volumen.value = Math.round(AJUSTES_AUDIO.general * 100);
  porcentaje.value = `${volumen.value} %`;
  for (const [id, datos] of Object.entries(EFECTOS)) {
    const grupo = datos.grupo ?? datos.bus;
    sonido.append(new Option(datos.etiqueta ?? id, id));
    if (!grupos.has(grupo)) grupos.set(grupo, []);
    grupos.get(grupo).push(id);
  }
  for (const grupo of grupos.keys()) familia.append(new Option(grupo, grupo));
  for (const [id, etiqueta] of Object.entries(FASES)) faseActual.append(new Option(etiqueta, id));
  capa.append(new Option('Mezcla completa', ''));
  for (const [id, etiqueta] of Object.entries(CAPAS)) capa.append(new Option(etiqueta, id));

  let contexto;
  let mezcla;
  let cuadro = 0;
  let solicitud = 0;
  let pico = 0;
  let omitidas = 0;

  function nivel(valor) {
    return valor > 0 ? `${Math.round(decibeles(valor))} dBFS` : '—';
  }

  function actualizarMedicion(rms = 0, voces = 0) {
    medicion.value = `Pico ${nivel(pico)} · RMS ${nivel(rms)} · Voces ${voces} · Omitidas ${omitidas}`;
  }

  function parar() {
    solicitud++;
    cancelAnimationFrame(cuadro);
    cuadro = 0;
    mezcla?.limpiar(contexto.currentTime);
    detener.disabled = true;
    estado.textContent = 'En silencio';
    actualizarMedicion();
  }

  async function reproducir(programa) {
    parar();
    const vigente = solicitud;
    try {
      contexto ??= new AudioContext();
      mezcla ??= crearMezcla(contexto, { semilla: SEMILLA });
      if (contexto.state !== 'running') await contexto.resume();
      if (vigente !== solicitud) return;
      mezcla.configurar({ general: Number(volumen.value) / 100 }, contexto.currentTime);
    } catch {
      if (vigente === solicitud) estado.textContent = 'El navegador no pudo iniciar el audio';
      return;
    }
    const origen = contexto.currentTime + .03;
    const descartesPrevios = mezcla.diagnostico().descartadas;
    pico = 0;
    omitidas = 0;
    actualizarMedicion();
    let indice = 0;
    let ultimaLectura = 0;
    estado.textContent = programa.titulo;
    detener.disabled = false;
    function avanzar() {
      const tiempo = contexto.currentTime - origen;
      while (programa.eventos[indice]?.tiempo <= tiempo + .075) {
        programar(mezcla, programa.eventos[indice++], origen);
      }
      const { pico: actual, rms } = mezcla.medir();
      pico = Math.max(pico, actual);
      if (tiempo - ultimaLectura > .12) {
        ultimaLectura = tiempo;
        const { voces, descartadas } = mezcla.diagnostico();
        omitidas = descartadas - descartesPrevios;
        actualizarMedicion(rms, voces);
      }
      if (tiempo < programa.duracion) cuadro = requestAnimationFrame(avanzar);
      else parar();
    }
    avanzar();
  }

  function mostrarAlternativas() {
    alternativas.replaceChildren();
    for (const opcion of ALTERNATIVAS_EFECTO[sonido.value] ?? []) {
      const boton = document.createElement('button');
      boton.type = 'button';
      boton.textContent = opcion.etiqueta;
      boton.addEventListener('click', () => {
        reproducir(sucesion(opcion.etiqueta, [sonido.value], [opcion.variante]));
      });
      alternativas.append(boton);
    }
  }
  sonido.addEventListener('change', mostrarAlternativas);
  mostrarAlternativas();
  for (const boton of raiz.querySelectorAll('[data-variante]')) {
    boton.addEventListener('click', () => {
      const id = sonido.value;
      reproducir(sucesion(`${sonido.selectedOptions[0].text} · ${boton.textContent}`,
        [id], [Number(boton.dataset.variante)]));
    });
  }
  buscar('[data-escuchar-familia]').addEventListener('click', () => {
    reproducir(sucesion(familia.value, grupos.get(familia.value)));
  });
  buscar('[data-musica]').addEventListener('click', () => {
    reproducir(frase(faseActual.value, capa.value, 3));
  });
  for (const [id, etiqueta] of Object.entries({ ...ESCENAS, variantes: TITULO_VARIANTES })) {
    const boton = document.createElement('button');
    boton.type = 'button';
    boton.textContent = etiqueta;
    boton.addEventListener('click', () => reproducir(prepararEscena(id)));
    escenas.append(boton);
  }
  detener.addEventListener('click', parar);
  volumen.addEventListener('input', () => {
    porcentaje.value = `${volumen.value} %`;
    mezcla?.configurar({ general: Number(volumen.value) / 100 }, contexto.currentTime);
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) return;
    parar();
    contexto?.suspend().catch(() => {});
  });
  window.addEventListener('pagehide', evento => {
    parar();
    if (evento.persisted) return;
    mezcla?.destruir();
    contexto?.close().catch(() => {});
  });
}

const raiz = globalThis.document?.querySelector('.lab');
if (raiz) montarLaboratorio(raiz);
