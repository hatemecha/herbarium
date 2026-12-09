import assert from 'node:assert/strict';
import test from 'node:test';
import { ARCANOS, crearEfectosTarot, describirArcano } from '../src/efectosTarot.js';
import { LAMINAS_TAROT } from '../src/sprites/tarot.js';
import { ANALOGIAS_TAROT, PREGUNTAS_TAROT, crearTarot } from '../src/tarot.js';
import { crearMundo } from '../src/tablero.js';
import { PLANTAS, ENEMIGOS } from '../src/catalogo.js';
import { crearJardin } from '../src/jardin.js';
import { crearCombate } from '../src/combate.js';

const carta = (id, invertida = false, nivel = 1) => ({ id, invertida, nivel });
const cerca = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, a + ' ≈ ' + b);

function escenario() {
  const estado = { energia: 1000, tiempo: 0 };
  const tablero = crearMundo();
  const efectos = crearEfectosTarot(estado, 12);
  const jardin = crearJardin({ estado, tablero, efectos, catalogo: PLANTAS, frames: {} });
  jardin.sembrar('central', tablero.centro);
  return { estado, tablero, efectos, jardin };
}

test('el registro comprende 22 láminas y 44 manifestaciones descritas', () => {
  const ids = Array.from({ length: 22 }, (_, i) => i);
  assert.deepEqual(Object.keys(ARCANOS).map(Number), ids);
  assert.deepEqual(LAMINAS_TAROT, ids);
  for (const id of ids) {
    assert.ok(ARCANOS[id].simbolismo.length);
    for (const invertida of [false, true]) assert.ok(describirArcano(carta(id, invertida)).every(Boolean));
  }
});

test('los contextos nuevos unen decisiones concretas de la misma dimensión', () => {
  const banco = new Map(PREGUNTAS_TAROT.map(p => [p.id, p]));
  for (const [a, b, motivo] of ANALOGIAS_TAROT) {
    assert.notEqual(a, b);
    assert.equal(banco.get(a).familia, banco.get(b).familia);
    assert.ok(motivo.trim());
  }
  const ids = Object.keys(ARCANOS).map(Number);
  const vistos = new Set();
  for (let semilla = 0; semilla < 25; semilla++) {
    const tarot = crearTarot(semilla, ids);
    for (let i = 0; i < 8; i++) {
      const pregunta = tarot.abrir();
      const obtenida = tarot.responder(pregunta, pregunta.opciones[i % 3].id);
      tarot.cerrar(pregunta);
      vistos.add(obtenida.id);
    }
  }
  assert.equal(vistos.size, 22);
});

test('Loco consume la elegibilidad regional aunque se retire la compra inmediatamente', () => {
  const { jardin } = escenario();
  for (let x = 1; x <= 4; x++) jardin.sembrar('espino', { x, y: 0 });
  jardin.adquirirArcano(carta(0, true));
  jardin.adquirirArcano(carta(11, true));
  const celda = { x: 5, y: 0 };
  const base = jardin.coste('cerbatana');
  assert.equal(jardin.condicionCompra(celda).fragilidad, .24);
  for (let i = 0; i < 3; i++) {
    const planta = jardin.plantar('cerbatana', celda);
    assert.ok(planta.costePagado < base);
    cerca(planta.vida / planta.vidaMax, .76);
    assert.ok(jardin.retirar(celda).energia < planta.costePagado);
  }
  assert.equal(jardin.coste('cerbatana', celda), base);
  assert.equal(jardin.condicionCompra(celda).fragilidad, 0);
  const planta = jardin.plantar('cerbatana', celda);
  assert.ok(planta.enfriamiento > 2.5);
  cerca(planta.vida / planta.vidaMax, 1);
});

test('alcance de avanzada, hongo y proyectiles consultan la misma regla y Sacerdotisa tiene coste', () => {
  const { jardin } = escenario();
  const lejos = { x: 5, y: 0 };
  const cercaDelNucleo = { x: 1, y: 0 };
  jardin.adquirirArcano(carta(7, true));
  jardin.adquirirArcano(carta(2, true));
  for (const tipo of [PLANTAS.cerbatana, PLANTAS.hongo]) {
    const avanzado = jardin.ataque({ tipo, celda: lejos });
    const proximo = jardin.ataque({ tipo, celda: cercaDelNucleo });
    assert.ok(avanzado.alcance > proximo.alcance);
    assert.ok(proximo.alcance < (tipo.ataque ?? tipo.area).alcance);
    assert.equal(avanzado.alcance, jardin.alcance(tipo, lejos));
  }
});

test('El Juicio espera seis segundos, revive una vez y cancela un nacimiento si se compra en la casilla', () => {
  const { estado, efectos, tablero, jardin } = escenario();
  efectos.renacer = () => ({ vida: .30, rearme: 4 });
  const a = { x: 1, y: 0 };
  const b = { x: 0, y: 1 };
  jardin.destruir(jardin.plantar('cerbatana', a), true);
  jardin.destruir(jardin.plantar('cerbatana', b), true);
  const comprada = jardin.plantar('cerbatana', b);
  estado.tiempo = 5.9;
  jardin.actualizar(.1, true);
  assert.equal(tablero.ocupante(a.x, a.y), null);
  estado.tiempo = 6;
  jardin.actualizar(.1, true);
  const brote = tablero.ocupante(a.x, a.y);
  cerca(brote.vida / brote.vidaMax, .30);
  assert.equal(brote.enfriamiento, 4);
  assert.equal(brote.costePagado, 0);
  assert.equal(tablero.ocupante(b.x, b.y), comprada);
  jardin.destruir(brote, true);
  estado.tiempo = 12;
  jardin.actualizar(.1, true);
  assert.equal(tablero.ocupante(a.x, a.y), null);
});

test('La Torre explota una vez y una baja secundaria no habilita ni Juicio ni Muerte', () => {
  const { jardin, tablero, efectos } = escenario();
  efectos.renacer = () => ({ vida: .5, rearme: 0 });
  jardin.adquirirArcano(carta(16, true));
  jardin.adquirirArcano(carta(13));
  const a = jardin.plantar('cerbatana', { x: 1, y: 0 });
  const b = jardin.plantar('cerbatana', { x: 1, y: 1 });
  a.vida = b.vida = .1;
  const combate = crearCombate({ jardin, tablero, tipoEnemigo: ENEMIGOS.escarabajo });
  const insecto = combate.aparecerEn(1.5, .5);
  insecto.objetivo = a;
  combate.actualizar(1/60);
  assert.ok(a.muerta && b.muerta);
  const eventos = combate.eventos();
  assert.equal(eventos.filter(ev => ev.tipo === 'torre').length, 1);
  assert.equal(eventos.filter(ev => ev.tipo === 'muerte-planta').length, 2);
  assert.ok(jardin.coste(b.id, b.celda) > jardin.coste(a.id, a.celda));
});

test('La Rueda y La Luna mantienen flujos reproducibles aun alternando el orden de consulta', () => {
  const a = crearEfectosTarot({ energia: 1000 }, 311);
  const b = crearEfectosTarot({ energia: 1000 }, 311);
  for (const motor of [a, b]) {
    motor.adquirir(carta(10));
    motor.adquirir(carta(10, true));
    motor.adquirir(carta(18, true));
  }
  const ciclos = new Set();
  const desvios = [];
  for (let i = 0; i < 40; i++) {
    a.ciclo();
    const desvio = a.desvio();
    assert.deepEqual(desvio, b.desvio());
    b.ciclo();
    assert.equal(a.mensajeCiclo(), b.mensajeCiclo());
    ciclos.add(a.mensajeCiclo());
    if (desvio) desvios.push(desvio);
  }
  assert.ok(ciclos.size > 2);
  assert.ok(desvios.length > 0);
  assert.ok(desvios.every(d => d.duracion === 1.5 && d.carrera > 0));
});
