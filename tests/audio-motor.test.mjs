import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AJUSTES_AUDIO, CLAVE_AUDIO, MAX_VOCES_EFECTOS, crearAudio, crearMezcla } from '../src/audio/motor.js';
import { EFECTOS } from '../src/audio/diseno.js';
import { ESTRATEGIAS } from '../src/estrategias.js';
import { simularPartida } from '../src/simular.js';

function parametro() {
  return {
    value: 1,
    setValueAtTime(valor) { this.value = valor; },
    setTargetAtTime(valor) { this.value = valor; },
    cancelScheduledValues() {},
  };
}

function nodo(extras = {}) {
  return { ...extras, salidas: [], connect(otro) { this.salidas.push(otro); }, disconnect() { this.salidas = []; } };
}

function equipo() {
  let tiempo = 0;
  let ultimoId = 0;
  const pendientes = new Map();
  const fuentes = [];
  const acciones = [];
  const eventos = new EventTarget();
  const reloj = {
    setTimeout(fn, ms) {
      pendientes.set(++ultimoId, { fn, cuando: tiempo + ms / 1000 });
      return ultimoId;
    },
    clearTimeout(id) { pendientes.delete(id); },
  };
  const contexto = {
    state: 'suspended',
    get currentTime() { return tiempo; },
    sampleRate: 8000,
    destination: nodo(),
    addEventListener: eventos.addEventListener.bind(eventos),
    removeEventListener: eventos.removeEventListener.bind(eventos),
    createGain: () => nodo({ gain: parametro() }),
    createDynamicsCompressor: () => nodo(Object.fromEntries(
      ['threshold', 'knee', 'attack', 'release', 'ratio'].map(k => [k, parametro()]))),
    createAnalyser: () => nodo({ getFloatTimeDomainData(v) { v.fill(0); } }),
    createStereoPanner: () => nodo({ pan: parametro() }),
    createBiquadFilter: () => nodo({ frequency: parametro() }),
    createBuffer(_canales, length, sampleRate) {
      const pcm = new Float32Array(length);
      return { length, sampleRate, getChannelData: () => pcm };
    },
    createBufferSource() {
      const fuente = nodo({
        playbackRate: parametro(),
        start(desde) {
          this.desde = desde;
          this.hasta = desde + this.buffer.length / this.buffer.sampleRate / this.playbackRate.value;
        },
        stop(hasta) { this.hasta = hasta; },
      });
      fuentes.push(fuente);
      return fuente;
    },
    async resume() {
      acciones.push('resume');
      this.state = 'running';
      eventos.dispatchEvent(new Event('statechange'));
    },
    async suspend() {
      acciones.push('suspend');
      this.state = 'suspended';
      eventos.dispatchEvent(new Event('statechange'));
    },
    async close() {
      acciones.push('close');
      this.state = 'closed';
      eventos.dispatchEvent(new Event('statechange'));
    },
  };
  const avanzar = hasta => {
    while (tiempo < hasta) {
      const siguiente = [...pendientes].sort((a, b) => a[1].cuando - b[1].cuando)[0];
      tiempo = Math.min(hasta, siguiente?.[1].cuando ?? hasta);
      for (const fuente of fuentes) if (fuente.hasta <= tiempo) fuente.onended?.();
      if (siguiente?.[1].cuando === tiempo) {
        pendientes.delete(siguiente[0]);
        siguiente[1].fn();
      }
    }
  };
  return { contexto, fuentes, acciones, reloj, pendientes, avanzar };
}

function almacenamientoDeMemoria() {
  const datos = new Map();
  return { getItem: clave => datos.get(clave), setItem: (clave, valor) => datos.set(clave, valor) };
}

test('agrupa repeticiones y reserva voces para el daño crítico y el ritual', () => {
  const { contexto, fuentes } = equipo();
  const mezcla = crearMezcla(contexto);
  assert.equal(mezcla.sonar('disparo'), true);
  assert.equal(mezcla.sonar('disparo', {}, EFECTOS.disparo.intervalo / 2), false);
  const relleno = Object.keys(EFECTOS).filter(id => id !== 'disparo' && EFECTOS[id].prioridad < 70).slice(0, 13);
  for (const id of relleno) assert.equal(mezcla.sonar(id), true);
  assert.equal(mezcla.diagnostico().voces, relleno.length + 1);
  assert.equal(mezcla.sonar('ritualEntrada'), true);
  assert.equal(mezcla.sonar('centralDanada'), true);
  assert.equal(mezcla.sonar('derrota'), true);
  assert.equal(mezcla.sonar('arcano'), true);
  assert.equal(mezcla.sonar('centralCritica'), true);
  for (const t of [0, 0.004, 0.022, 0.030, 0.12, 0.30]) {
    const efectivas = fuentes.filter(voz => voz.desde <= t && voz.hasta > t).length;
    assert.ok(efectivas <= MAX_VOCES_EFECTOS, `${efectivas} voces en ${t}`);
  }
  assert.equal(mezcla.diagnostico().picoVoces, MAX_VOCES_EFECTOS);
  assert.equal(mezcla.diagnostico().descartadas, 1);
  mezcla.destruir();
  assert.equal(mezcla.diagnostico().nodosVoz, 0);
  assert.equal(mezcla.diagnostico().bytesCache, 0);
});

test('las variaciones de efectos se reproducen con la misma semilla de audio', () => {
  const ensayar = semilla => {
    const { contexto, fuentes } = equipo();
    const mezcla = crearMezcla(contexto, { semilla });
    mezcla.sonar('esporas', { pan: 0.4 });
    mezcla.sonar('coraza', {}, 1.4);
    mezcla.sonar('disparo', {}, 2.8);
    return fuentes.map(fuente => [
      fuente.playbackRate.value, fuente.buffer.getChannelData(0).slice(0, 40),
    ]);
  };
  assert.deepEqual(ensayar(700), ensayar(700));
  assert.notDeepEqual(ensayar(700), ensayar(701));
});

test('mute y volúmenes persisten sin reservar contexto en una página que no recibió un gesto', async () => {
  const almacenamiento = almacenamientoDeMemoria();
  let creaciones = 0;
  const crearContexto = () => { creaciones++; return equipo().contexto; };
  const audio = crearAudio({ almacenamiento, crearContexto });
  assert.deepEqual(audio.ajustes(), AJUSTES_AUDIO);
  audio.configurar({ activo: false, general: 0.42, musica: 0.36, efectos: 0.52, registro: 'ajeno' });
  assert.equal(await audio.activar(), false);
  assert.equal(audio.sonar('plantar'), false);
  assert.equal(creaciones, 0);
  const guardado = JSON.parse(almacenamiento.getItem(CLAVE_AUDIO));
  assert.deepEqual(guardado, { activo: false, general: 0.42, musica: 0.36, efectos: 0.52 });
  const otra = crearAudio({ almacenamiento, crearContexto });
  assert.deepEqual(otra.ajustes(), guardado);
  audio.destruir();
  otra.destruir();
});

test('activar, ocultar, reanudar, reiniciar y destruir conservan un contexto y un solo secuenciador', async () => {
  const { contexto, acciones, reloj, pendientes, avanzar } = equipo();
  let creaciones = 0;
  const audio = crearAudio({ almacenamiento: null, reloj, crearContexto() { creaciones++; return contexto; } });
  audio.visibilidad(false);
  assert.equal(await audio.activar(), false);
  audio.visibilidad(true);
  assert.equal(creaciones, 0);
  await Promise.all([audio.activar(), audio.activar(), audio.activar()]);
  assert.equal(creaciones, 1);
  assert.deepEqual(acciones, ['resume']);
  assert.equal(pendientes.size, 1);
  assert.equal(audio.sonar('plantar'), true);
  audio.visibilidad(false);
  assert.equal(pendientes.size, 0);
  assert.equal(audio.diagnostico().nodosVoz, 0);
  assert.equal(audio.sonar('invalida'), false);
  audio.visibilidad(true);
  await audio.activar();
  assert.deepEqual(acciones, ['resume', 'suspend', 'resume']);
  assert.equal(pendientes.size, 1);
  avanzar(8);
  assert.ok(audio.diagnostico().compases >= 3);
  audio.configurar({ efectos: 0.27 });
  audio.reiniciar();
  assert.equal(audio.diagnostico().compases, 1);
  assert.equal(audio.ajustes().efectos, 0.27);
  assert.equal(pendientes.size, 1);
  assert.equal(creaciones, 1);
  audio.configurar({ activo: false });
  assert.equal(audio.sonar('derrota'), false);
  assert.equal(pendientes.size, 0);
  audio.configurar({ activo: true });
  await audio.activar();
  assert.equal(pendientes.size, 1);
  audio.destruir();
  audio.destruir();
  assert.equal(pendientes.size, 0);
  assert.equal(audio.diagnostico().contexto, 'closed');
  assert.equal(audio.diagnostico().nodosVoz, 0);
  assert.equal(acciones.filter(accion => accion === 'close').length, 1);
  assert.equal(await audio.activar(), false);
});

test('si el navegador no puede crear el grafo, el audio abandona el contexto parcial una sola vez', async () => {
  const { contexto, acciones, reloj, pendientes } = equipo();
  contexto.createAnalyser = () => { throw new Error('Analizador no disponible'); };
  let creaciones = 0;
  const audio = crearAudio({ almacenamiento: null, reloj, crearContexto() { creaciones++; return contexto; } });
  assert.equal(await audio.activar(), false);
  assert.equal(await audio.activar(), false);
  assert.equal(audio.sonar('plantar'), false);
  assert.equal(creaciones, 1);
  assert.equal(pendientes.size, 0);
  assert.deepEqual(acciones, ['close']);
  audio.destruir();
});

test('volver a la pestaña durante una suspensión pendiente no deja al contexto detenido', async () => {
  const { contexto, reloj, pendientes } = equipo();
  const suspender = contexto.suspend.bind(contexto);
  let completar;
  contexto.suspend = () => new Promise(resolve => { completar = () => suspender().then(resolve); });
  const audio = crearAudio({ almacenamiento: null, reloj, crearContexto: () => contexto });
  await audio.activar();
  audio.visibilidad(false);
  audio.visibilidad(true);
  const resultado = audio.activar();
  completar();
  assert.equal(await resultado, true);
  assert.equal(contexto.state, 'running');
  assert.equal(pendientes.size, 1);
  audio.destruir();
});

test('la misma semilla y decisiones conservan el resultado con o sin salida de audio', async () => {
  const ejecutar = async activo => {
    const { contexto, reloj, avanzar } = equipo();
    const audio = crearAudio({ semilla: 11, reloj, almacenamiento: null, crearContexto: () => contexto });
    audio.configurar({ activo });
    await audio.activar();
    const resultado = simularPartida({
      semilla: 11, horizonte: 210,
      estrategia(vista) {
        avanzar(vista.t);
        const accion = ESTRATEGIAS.compacta(vista);
        audio.sonar(accion ? 'plantar' : 'control');
        return accion;
      },
    });
    const sonidos = audio.diagnostico().programadas ?? 0;
    audio.destruir();
    return { resultado, sonidos };
  };
  const audible = await ejecutar(true);
  const mudo = await ejecutar(false);
  assert.ok(audible.sonidos > 0);
  assert.equal(mudo.sonidos, 0);
  assert.deepEqual(audible.resultado, mudo.resultado);
});
