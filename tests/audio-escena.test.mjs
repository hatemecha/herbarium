import assert from 'node:assert/strict';
import test from 'node:test';
import { posicionSonora, presionSonora, sonidoDeCombate } from '../src/audio/escena.js';

test('las consecuencias de combate se oyen con su propio timbre', () => {
  assert.equal(sonidoDeCombate({ tipo: 'mordida', central: true, enemigo: 'oruga' }), 'centralDanada');
  assert.equal(sonidoDeCombate({ tipo: 'muerte-planta', central: true }), 'derrota');
  assert.equal(sonidoDeCombate({ tipo: 'muerte-planta', central: false }), 'perdida');
  for (const enemigo of ['escarabajo', 'pulgon', 'oruga']) {
    assert.equal(sonidoDeCombate({ tipo: 'mordida', central: false, enemigo }), enemigo);
  }
  assert.equal(sonidoDeCombate({ tipo: 'aterrizaje', enemigo: 'pulgon' }), 'pulgon');
  assert.equal(sonidoDeCombate({ tipo: 'impacto', planta: 'cerbatana', bloqueado: true }), 'coraza');
  assert.equal(sonidoDeCombate({ tipo: 'impacto', planta: 'cerbatana', bloqueado: false }), 'impacto');
  assert.equal(sonidoDeCombate({ tipo: 'impacto', planta: 'hongo', bloqueado: false }), null);
  assert.equal(sonidoDeCombate({ tipo: 'esporas' }), 'esporas');
  assert.equal(sonidoDeCombate({ tipo: 'disparo-perdido' }), undefined);
});

test('la cámara excluye fuentes fuera del cuadro y las centra con paneo moderado', () => {
  const area = { left: 40, top: 20, width: 100, height: 200 };
  for (const pantalla of [{ x: 39, y: 120 }, { x: 140, y: 120 }, { x: 90, y: 19 }, { x: 90, y: 220 }]) {
    assert.equal(posicionSonora(pantalla, area), null);
  }

  assert.deepEqual(posicionSonora({ x: 90, y: 120 }, area), { pan: 0, volumen: 1, claridad: 1 });
  const izquierda = posicionSonora({ x: 50, y: 120 }, area);
  const derecha = posicionSonora({ x: 130, y: 120 }, area);
  assert.ok(izquierda.pan < 0);
  assert.ok(derecha.pan > 0);
  assert.ok(Math.abs(izquierda.pan + derecha.pan) < 1e-8);
  assert.ok(Math.abs(izquierda.volumen - derecha.volumen) < 1e-8);
  assert.ok(derecha.pan < 0.6 && derecha.volumen > 0.5 && derecha.volumen < 1);
  assert.ok(derecha.claridad > 0.7 && derecha.claridad < 1);
  assert.ok(posicionSonora({ x: 139, y: 120 }, area).volumen < .06);
});

test('la presión sube por presencia, proximidad o daño reciente y se mantiene acotada', () => {
  const sinDanio = Infinity;
  const visible = presionSonora(6, 0, sinDanio);
  const cercana = presionSonora(6, 3, sinDanio);
  const golpe = presionSonora(6, 3, 0);
  assert.equal(presionSonora(0, 0, sinDanio), 0);
  assert.ok(visible > 0 && cercana > visible && golpe > cercana);
  assert.ok(presionSonora(6, 3, 3) < golpe);
  assert.equal(presionSonora(6, 3, 6), cercana);
  assert.equal(presionSonora(100, 100, 0), 1);
});
