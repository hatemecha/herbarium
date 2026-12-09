import { ALTERNATIVAS_EFECTO, DURACION_COMPAS, EFECTOS, notasCompas, sintetizarEfecto, sintetizarNota } from './diseno.js';
import { crearAleatorio } from '../aleatorio.js';

export const CLAVE_AUDIO = 'herbarium:audio';
export const AJUSTES_AUDIO = Object.freeze({ activo: true, general: 0.65, musica: 0.55, efectos: 0.70 });
export const MAX_VOCES_EFECTOS = 16;
const MAX_VOCES_MUSICA = 18;
const RESERVA_CRITICA = 2;
const PRIORIDAD_CRITICA = 70;
const SALIDA_VOZ = 0.022;
const MIRADA = 0.16;
const CAPAS = {
  preparacion: [1, 1],
  combate: [1, 0.85],
  recompensa: [0.21, 0.46],
  tarot: [0.035, 0.29],
  pausa: [0.12, 0.35],
  herbario: [0.08, 0.33],
  mazo: [0.08, 0.31],
  derrota: [0, 0],
  contemplacion: [0.045, 0.40],
};

const limitar = (valor, minimo = 0, maximo = 1) => Math.min(maximo, Math.max(minimo, valor));
const numero = (valor, defecto) => Number.isFinite(valor) ? valor : defecto;

function aplicarAjustes(actuales, cambios) {
  const nuevos = { ...actuales };
  if (typeof cambios?.activo === 'boolean') nuevos.activo = cambios.activo;
  for (const clave of ['general', 'musica', 'efectos']) {
    if (Number.isFinite(cambios?.[clave])) nuevos[clave] = limitar(cambios[clave]);
  }
  return nuevos;
}

function guardarAjustes(almacenamiento, ajustes) {
  try {
    almacenamiento?.setItem(CLAVE_AUDIO, JSON.stringify(ajustes));
  } catch {
    // Las preferencias de este montaje siguen disponibles en memoria.
  }
}

function almacenamientoLocal() {
  try {
    return globalThis.localStorage;
  } catch {
    return null;
  }
}

function leerAjustes(almacenamiento) {
  try {
    const guardados = JSON.parse(almacenamiento?.getItem(CLAVE_AUDIO) ?? 'null');
    return aplicarAjustes(AJUSTES_AUDIO, guardados);
  } catch {
    return { ...AJUSTES_AUDIO };
  }
}

function contextoNativo() {
  const Contexto = globalThis.AudioContext ?? globalThis.webkitAudioContext;
  return Contexto ? new Contexto({ latencyHint: 'interactive' }) : null;
}

function semillaSonora() {
  if (globalThis.crypto?.getRandomValues) return globalThis.crypto.getRandomValues(new Uint32Array(1))[0];
  return (Date.now() ^ Math.floor((globalThis.performance?.now() ?? 0) * 1000)) >>> 0;
}

function rampa(parametro, valor, tiempo, constante) {
  if (parametro.cancelAndHoldAtTime) parametro.cancelAndHoldAtTime(tiempo);
  else {
    const previo = parametro.value;
    parametro.cancelScheduledValues(tiempo);
    parametro.setValueAtTime(previo, tiempo);
  }
  parametro.setTargetAtTime(valor, tiempo, constante);
}

function cacheDeBuffers(ctx, maximo) {
  const datos = new Map();
  let muestras = 0;
  return {
    obtener(clave, generar) {
      if (datos.has(clave)) {
        const existente = datos.get(clave);
        datos.delete(clave);
        datos.set(clave, existente);
        return existente;
      }
      const pcm = generar();
      if (!pcm?.length) return null;
      const buffer = ctx.createBuffer(1, pcm.length, ctx.sampleRate);
      buffer.getChannelData(0).set(pcm);
      if (pcm.length <= maximo) {
        while (muestras + pcm.length > maximo) {
          const anterior = datos.keys().next().value;
          muestras -= datos.get(anterior).length;
          datos.delete(anterior);
        }
        datos.set(clave, buffer);
        muestras += pcm.length;
      }
      return buffer;
    },
    bytes: () => muestras * Float32Array.BYTES_PER_ELEMENT,
    limpiar() {
      datos.clear();
      muestras = 0;
    },
  };
}

// La mezcla admite tiempo explícito: el juego, el laboratorio y el render offline recorren el mismo grafo.
export function crearMezcla(ctx, { semilla = 1, ajustes = AJUSTES_AUDIO, destino = ctx.destination } = {}) {
  let preferencias = aplicarAjustes(AJUSTES_AUDIO, ajustes);
  let estado = 'preparacion';
  const aleatorio = crearAleatorio(semilla);
  let viva = true;
  let programadas = 0;
  let descartadas = 0;
  let picoVoces = 0;
  const voces = new Set();
  const proxFamilia = new Map();
  const efectos = cacheDeBuffers(ctx, 800_000);
  const notas = cacheDeBuffers(ctx, 2_000_000);
  const master = ctx.createGain();
  const compresor = ctx.createDynamicsCompressor();
  const analizador = ctx.createAnalyser();
  analizador.fftSize = 1024;
  const muestra = new Float32Array(analizador.fftSize);
  compresor.threshold.value = -15;
  compresor.knee.value = 15;
  compresor.ratio.value = 2.8;
  compresor.attack.value = 0.009;
  compresor.release.value = 0.24;
  master.connect(compresor);
  compresor.connect(analizador);
  analizador.connect(destino);

  const buses = Object.fromEntries(['musica', 'ambiente', 'efectos', 'interfaz', 'ritual'].map(bus => {
    const nodo = ctx.createGain();
    nodo.connect(master);
    return [bus, nodo];
  }));

  function niveles(tiempo, constante, directo = false) {
    const [musica, ambiente] = CAPAS[estado];
    const valores = [
      [master, preferencias.activo ? preferencias.general : 0],
      [buses.musica, preferencias.musica * musica],
      [buses.ambiente, preferencias.musica * ambiente],
      [buses.efectos, preferencias.efectos],
      [buses.interfaz, preferencias.efectos],
      [buses.ritual, preferencias.efectos],
    ];
    for (const [nodo, valor] of valores) {
      if (directo) nodo.gain.setValueAtTime(valor, tiempo);
      else rampa(nodo.gain, valor, tiempo, constante);
    }
  }
  niveles(ctx.currentTime, 0, true);

  function soltar(voz) {
    if (!voces.delete(voz)) return;
    voz.fuente.onended = null;
    for (const nodo of voz.nodos) nodo.disconnect();
  }

  function retirar(voz, tiempo, instantaneo = false) {
    if (voz.fin <= tiempo) return;
    const fin = instantaneo || voz.inicio >= tiempo ? tiempo : tiempo + SALIDA_VOZ;
    voz.fin = Math.min(voz.fin, fin);
    voz.retirada = true;
    if (fin > tiempo) rampa(voz.amplitud.gain, 0, tiempo, SALIDA_VOZ / 5);
    voz.fuente.stop(voz.fin);
  }

  function emitir(buffer, { bus, tiempo, pan, claridad, nivel, velocidad, prioridad }) {
    const fuente = ctx.createBufferSource();
    const amplitud = ctx.createGain();
    const nodos = [fuente, amplitud];
    fuente.buffer = buffer;
    fuente.playbackRate.setValueAtTime(velocidad, tiempo);
    amplitud.gain.setValueAtTime(nivel, tiempo);
    fuente.connect(amplitud);
    let salida = amplitud;
    if (claridad < 0.99) {
      const filtro = ctx.createBiquadFilter();
      filtro.type = 'lowpass';
      filtro.frequency.setValueAtTime(1200 + claridad * 6100, tiempo);
      salida.connect(filtro);
      salida = filtro;
      nodos.push(filtro);
    }
    if (Math.abs(pan) > 0.01 && ctx.createStereoPanner) {
      const paneo = ctx.createStereoPanner();
      paneo.pan.setValueAtTime(pan, tiempo);
      salida.connect(paneo);
      salida = paneo;
      nodos.push(paneo);
    }
    salida.connect(buses[bus]);
    const voz = {
      fuente, amplitud, nodos, prioridad, inicio: tiempo,
      fin: tiempo + buffer.length / buffer.sampleRate / velocidad, retirada: false,
    };
    voces.add(voz);
    fuente.onended = () => soltar(voz);
    fuente.start(tiempo);
    programadas++;
    return voz;
  }

  function hayMezcla() {
    return viva && preferencias.activo && preferencias.general > 0;
  }

  function sonar(id, { pan = 0, claridad = 1, volumen = 1, variacion } = {}, tiempo = ctx.currentTime) {
    const efecto = EFECTOS[id];
    if (!efecto || !hayMezcla() || preferencias.efectos === 0 || !(volumen > 0)) return false;
    tiempo = Math.max(ctx.currentTime, tiempo);
    const familia = efecto.familia ?? id;
    const prioridad = efecto.prioridad;
    if (tiempo < (proxFamilia.get(familia) ?? -Infinity)) {
      descartadas++;
      return false;
    }

    const activas = [...voces].filter(voz => voz.prioridad != null && !voz.retirada && voz.fin > tiempo);
    const normales = activas.filter(voz => voz.prioridad < PRIORIDAD_CRITICA).length;
    const sinEspacio = activas.length >= MAX_VOCES_EFECTOS ||
      (prioridad < PRIORIDAD_CRITICA && normales >= MAX_VOCES_EFECTOS - RESERVA_CRITICA);
    let reemplazada;
    if (sinEspacio) {
      for (const voz of activas) {
        if (voz.prioridad >= prioridad) continue;
        if (!reemplazada || voz.prioridad < reemplazada.prioridad ||
          (voz.prioridad === reemplazada.prioridad && voz.fin < reemplazada.fin)) reemplazada = voz;
      }
      if (!reemplazada) {
        descartadas++;
        return false;
      }
    }

    const variantes = Math.max(1, efecto.variantes ?? 4);
    const explicita = Number.isInteger(variacion);
    const alternativa = ALTERNATIVAS_EFECTO[id]?.some(opcion => opcion.variante === variacion);
    const variante = alternativa ? variacion
      : explicita ? ((variacion % variantes) + variantes) % variantes : Math.floor(aleatorio() * variantes);
    const buffer = efectos.obtener(`${id}/${variante}`, () => sintetizarEfecto(id, ctx.sampleRate, variante));
    if (!buffer) return false;
    proxFamilia.set(familia, tiempo + efecto.intervalo);
    if (reemplazada) {
      const enlace = Math.max(tiempo, reemplazada.inicio);
      retirar(reemplazada, tiempo);
      // La siguiente voz hereda el espacio cuando acaba la anterior, también en una ráfaga en el mismo instante.
      tiempo = Math.max(enlace, reemplazada.fin);
    }

    const multitud = 1 / Math.sqrt(1 + Math.max(0, activas.length - 4) * 0.12);
    const nivel = limitar(volumen) * (efecto.volumen ?? 0.62) *
      (prioridad >= PRIORIDAD_CRITICA ? 1 : multitud);
    emitir(buffer, {
      tiempo, prioridad, bus: efecto.bus,
      nivel: nivel * (explicita ? 1 : 0.94 + aleatorio() * 0.12),
      velocidad: explicita ? 1 : 0.98 + aleatorio() * 0.04,
      pan: limitar(numero(pan, 0), -0.6, 0.6), claridad: limitar(numero(claridad, 1)),
    });
    picoVoces = Math.max(picoVoces, activas.length + (reemplazada ? 0 : 1));
    return true;
  }

  function compas(indice, fase, intensidad, tiempo, capas, semillaMusical = semilla) {
    if (!hayMezcla() || preferencias.musica === 0) return 0;
    const partituras = notasCompas(indice, fase, limitar(numero(intensidad, 0)), semillaMusical);
    let hechas = 0;
    for (const nota of partituras) {
      if (capas && !capas.includes(nota.capa)) continue;
      const desde = tiempo + nota.tiempo;
      const activas = [...voces].filter(voz => voz.prioridad == null && voz.inicio <= desde && voz.fin > desde);
      if (activas.length >= MAX_VOCES_MUSICA) continue;
      const clave = `${nota.instrumento}/${nota.nota}/${nota.duracion}`;
      const buffer = notas.obtener(clave, () => sintetizarNota(nota.instrumento, nota.nota, nota.duracion, ctx.sampleRate));
      if (!buffer) continue;
      emitir(buffer, { tiempo: Math.max(desde, ctx.currentTime), nivel: limitar(nota.volumen) * 0.78,
        velocidad: 1, pan: 0, claridad: 1, bus: nota.capa === 'ambiente' ? 'ambiente' : 'musica' });
      hechas++;
    }
    return hechas;
  }

  return {
    sonar,
    compas,
    fase(siguiente, intensidad = 0, tiempo = ctx.currentTime) {
      if (!Object.hasOwn(CAPAS, siguiente) || siguiente === estado || !viva) return;
      estado = siguiente;
      niveles(tiempo, estado === 'derrota' ? 0.78 : estado === 'tarot' ? 0.31 : 0.25);
    },
    configurar(cambios, tiempo = ctx.currentTime) {
      preferencias = aplicarAjustes(preferencias, cambios);
      if (viva) niveles(tiempo, 0.025);
    },
    limpiar(tiempo = ctx.currentTime, instantaneo = false) {
      for (const voz of voces) {
        if (!voz.retirada || instantaneo) retirar(voz, tiempo, instantaneo);
        if (instantaneo && voz.fin <= tiempo) soltar(voz);
      }
      proxFamilia.clear();
    },
    medir() {
      let pico = 0;
      let cuadrados = 0;
      if (viva) analizador.getFloatTimeDomainData(muestra);
      for (const i of muestra) {
        pico = Math.max(pico, Math.abs(i));
        cuadrados += i * i;
      }
      return { pico, rms: Math.sqrt(cuadrados / muestra.length) };
    },
    diagnostico(tiempo = ctx.currentTime) {
      const activas = [...voces].filter(voz => voz.inicio <= tiempo && voz.fin > tiempo);
      const efectosActivos = activas.filter(voz => voz.prioridad != null).length;
      return { voces: efectosActivos, vocesMusica: activas.length - efectosActivos,
        nodosVoz: voces.size, picoVoces, programadas, descartadas,
        bytesCache: efectos.bytes() + notas.bytes() };
    },
    destruir() {
      if (!viva) return;
      viva = false;
      for (const voz of voces) {
        retirar(voz, ctx.currentTime, true);
        soltar(voz);
      }
      for (const nodo of [...Object.values(buses), master, compresor, analizador]) nodo.disconnect();
      efectos.limpiar();
      notas.limpiar();
      muestra.fill(0);
    },
  };
}

export function crearAudio({ crearContexto = contextoNativo, almacenamiento = almacenamientoLocal(),
  semilla = semillaSonora(), reloj = globalThis } = {}) {
  let preferencias = leerAjustes(almacenamiento);
  let visible = true;
  let destruido = false;
  let sinSoporte = false;
  let contexto;
  let mezcla;
  let despertarPendiente;
  let suspenderPendiente;
  let temporizador = null;
  let estado = 'preparacion';
  let presion = 0;
  let intensidad = 0;
  let tIntensidad = null;
  let tension = false;
  let proximoCompas = null;
  let compases = 0;
  let reinicios = 0;

  const operativo = () => !destruido && visible && preferencias.activo && contexto?.state === 'running';

  function pararReloj() {
    if (temporizador != null) reloj.clearTimeout(temporizador);
    temporizador = null;
    proximoCompas = null;
    tIntensidad = null;
  }

  function regularIntensidad(tiempo) {
    const dt = tiempo - (tIntensidad ?? tiempo);
    tIntensidad = tiempo;
    const objetivo = estado === 'combate' ? presion : 0;
    intensidad += (objetivo - intensidad) * (1 - Math.exp(-dt / (objetivo > intensidad ? 4.5 : 8)));
    if (estado !== 'combate' || intensidad < 0.42) tension = false;
    else if (intensidad > 0.62) tension = true;
  }

  function paso() {
    temporizador = null;
    if (!operativo()) return;
    const ahora = contexto.currentTime;
    regularIntensidad(ahora);
    if (preferencias.musica > 0 && preferencias.general > 0) {
      if (proximoCompas == null || proximoCompas < ahora - 0.06) proximoCompas = ahora + 0.075;
      if (proximoCompas <= ahora + MIRADA) {
        const pulso = tension ? Math.max(0.65, intensidad) : Math.min(0.55, intensidad);
        mezcla.compas(compases++, estado, pulso, proximoCompas, null, (semilla + reinicios * 2654435761) >>> 0);
        proximoCompas += DURACION_COMPAS;
      }
    } else proximoCompas = null;
    temporizador = reloj.setTimeout(paso, 90);
  }

  function estadoContexto() {
    if (operativo()) {
      if (temporizador == null) paso();
    } else {
      pararReloj();
      if (contexto && contexto.state !== 'running') mezcla?.limpiar(contexto.currentTime, true);
    }
  }

  function activar() {
    if (!visible || destruido || sinSoporte || !preferencias.activo) return Promise.resolve(false);
    if (despertarPendiente) return despertarPendiente;
    try {
      if (!contexto) {
        const candidato = crearContexto();
        if (!candidato) {
          sinSoporte = true;
          return Promise.resolve(false);
        }
        try {
          mezcla = crearMezcla(candidato, { semilla, ajustes: preferencias });
        } catch {
          sinSoporte = true;
          candidato.close().catch(() => {});
          return Promise.resolve(false);
        }
        contexto = candidato;
        mezcla.fase(estado);
        contexto.addEventListener?.('statechange', estadoContexto);
      }
      // resume se invoca en la pila del gesto salvo cuando todavía está terminando una suspensión propia.
      const reanudar = () => visible && !destruido && contexto.state !== 'running' ? contexto.resume() : undefined;
      const operacion = suspenderPendiente ? suspenderPendiente.then(reanudar) : reanudar();
      const pendiente = Promise.resolve(operacion).then(() => {
        estadoContexto();
        return operativo();
      }).catch(() => false).finally(() => {
        if (despertarPendiente === pendiente) despertarPendiente = null;
      });
      despertarPendiente = pendiente;
      return pendiente;
    } catch {
      return Promise.resolve(false);
    }
  }

  return {
    activar,
    visibilidad(nueva) {
      if (visible === nueva || destruido) return;
      visible = nueva;
      if (!contexto) return;
      if (visible) {
        activar();
        return;
      }
      despertarPendiente = null;
      pararReloj();
      mezcla?.limpiar(contexto.currentTime, true);
      const pendiente = contexto.suspend().catch(() => {}).finally(() => {
        if (suspenderPendiente === pendiente) suspenderPendiente = null;
      });
      suspenderPendiente = pendiente;
    },
    fase(siguiente, presionNueva = 0) {
      if (destruido || !Object.hasOwn(CAPAS, siguiente)) return;
      estado = siguiente;
      presion = limitar(numero(presionNueva, 0));
      mezcla?.fase(estado, presion);
    },
    sonar(id, opciones) {
      return !!(operativo() && mezcla.sonar(id, opciones));
    },
    ajustes: () => ({ ...preferencias }),
    configurar(cambios) {
      if (destruido) return;
      const anterior = preferencias;
      preferencias = aplicarAjustes(preferencias, cambios);
      if (Object.keys(preferencias).every(clave => preferencias[clave] === anterior[clave])) return;
      guardarAjustes(almacenamiento, preferencias);
      mezcla?.configurar(preferencias);
      if (!preferencias.activo) {
        pararReloj();
        mezcla?.limpiar();
      } else if (!anterior.activo) activar();
    },
    reiniciar() {
      if (destruido) return;
      pararReloj();
      mezcla?.limpiar();
      estado = 'preparacion';
      compases = 0;
      reinicios++;
      presion = intensidad = 0;
      tension = false;
      mezcla?.fase(estado);
      estadoContexto();
    },
    diagnostico() {
      return { contexto: contexto?.state ?? 'sin contexto', compases, intensidad, ...mezcla?.diagnostico() };
    },
    medir: () => mezcla?.medir() ?? { pico: 0, rms: 0 },
    destruir() {
      if (destruido) return;
      destruido = true;
      pararReloj();
      mezcla?.destruir();
      contexto?.removeEventListener?.('statechange', estadoContexto);
      if (contexto && contexto.state !== 'closed') contexto.close().catch(() => {});
    },
  };
}
