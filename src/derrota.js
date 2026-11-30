import {
  alinearSalida, colocarSalida, crearRotulo, INTERLINEADO_LECTURA,
  pintarMarco, prepararSalida, presentar, superficie,
} from './interfazPixel.js';

export function crearDerrota(escenario, alReiniciar, alMazo) {
  const raiz = document.createElement('section');
  raiz.className = 'derrota';
  raiz.dataset.interfaz = '';
  raiz.hidden = true;
  escenario.append(raiz);
  const tablero = escenario.querySelector('.tablero');

  function elemento(padre, etiqueta, texto, escala, clase = '') {
    const nodo = document.createElement(etiqueta);
    nodo.className = clase;
    padre.append(nodo);
    const rotulo = crearRotulo(nodo, texto, {
      escala, centro: etiqueta !== 'dt', ancho: etiqueta === 'button' ? null : () => nodo.clientWidth,
      interlineado: INTERLINEADO_LECTURA,
    });
    return { nodo, rotulo };
  }

  const titulo = elemento(raiz, 'h2', 'Cayó la planta central', 2.5);
  titulo.nodo.tabIndex = -1;
  const duracion = elemento(raiz, 'p', '', 3.5, 'derrota-tiempo');
  const tiempoActivo = elemento(raiz, 'p', 'Tiempo de juego', 1.5);
  const datos = document.createElement('div');
  datos.className = 'derrota-datos';
  raiz.append(datos);
  const acciones = document.createElement('div');
  acciones.className = 'derrota-acciones';
  raiz.append(acciones);
  const controles = [];
  function accion(texto, ejecutar, principal = false) {
    const { nodo, rotulo } = elemento(acciones, 'button', texto, 1.5);
    nodo.className = principal ? 'derrota-boton derrota-reinicio' : 'derrota-boton';
    nodo.type = 'button';
    nodo.addEventListener('click', ejecutar);
    controles.push(rotulo);
    return nodo;
  }
  accion('Volver a jugar', alReiniciar, true);
  const mazo = accion('Mazo final', alMazo);
  const contemplar = accion('Contemplar el jardín', () => {
    raiz.hidden = true;
    volver.nodo.hidden = false;
    tablero.inert = false;
    volver.rotulo.actualizar();
    volver.nodo.focus({ preventScroll: true });
  });
  const volver = elemento(escenario, 'button', 'Volver al resumen', 1.5, 'derrota-boton derrota-volver');
  volver.nodo.type = 'button';
  volver.nodo.hidden = true;
  volver.nodo.dataset.interfaz = '';
  volver.nodo.addEventListener('click', () => {
    abrirResumen();
    contemplar.focus({ preventScroll: true });
  });
  function abrirResumen() {
    volver.nodo.hidden = true;
    raiz.hidden = false;
    tablero.inert = true;
    ajustar();
  }
  let tiempo = '';
  let cifras = [];
  const marcos = [];

  function grupo(nombre, clase, filas) {
    const seccion = document.createElement('section');
    seccion.className = `derrota-grupo ${clase}`;
    const marco = document.createElement('canvas');
    marco.className = 'derrota-marco';
    marco.setAttribute('aria-hidden', 'true');
    seccion.append(marco);
    marcos.push(marco);
    datos.append(seccion);
    const encabezado = elemento(seccion, 'h3', nombre, 1.5);
    const lista = document.createElement('dl');
    seccion.append(lista);
    return [encabezado.rotulo, ...filas.flatMap(([etiqueta, valor]) => {
      const fila = document.createElement('div');
      lista.append(fila);
      return [
        elemento(fila, 'dt', etiqueta, 1.25).rotulo,
        elemento(fila, 'dd', String(valor), 1.25).rotulo,
      ];
    })];
  }

  function ajustar() {
    if (!volver.nodo.hidden) volver.rotulo.actualizar();
    if (raiz.hidden) return;
    duracion.rotulo.actualizar(tiempo);
    const visibles = [titulo.rotulo, duracion.rotulo, tiempoActivo.rotulo, ...cifras, ...controles];
    for (const rotulo of visibles) rotulo.actualizar();
    for (const rotulo of visibles) rotulo.actualizar();
    const dpr = window.devicePixelRatio || 1;
    const k = Math.max(1, Math.round(1.5 * dpr));
    for (const marco of marcos) {
      const grupo = marco.closest('.derrota-grupo');
      const rect = grupo.getBoundingClientRect();
      const ancho = Math.floor(rect.width * dpr / k);
      const alto = Math.floor(rect.height * dpr / k);
      const estilo = getComputedStyle(grupo);
      const borde = estilo.getPropertyValue('--acento').trim();
      const fondo = estilo.getPropertyValue('--panel').trim();
      const clave = JSON.stringify([ancho, alto, k, dpr, borde, fondo]);
      if (marco.dataset.raster !== clave) {
        marco.dataset.raster = clave;
        const origen = superficie(ancho, alto);
        pintarMarco(origen.getContext('2d'), ancho, alto, fondo, borde);
        prepararSalida(marco, ancho, alto, k, dpr);
        colocarSalida(marco, 0, 0);
        presentar(origen, marco);
      }
      alinearSalida(marco, dpr, raiz.getBoundingClientRect());
    }
  }

  raiz.addEventListener('scroll', ajustar, { passive: true });
  raiz.addEventListener('focusin', ajustar);

  return {
    ajustar,
    mostrar(final) {
      const segundos = Math.floor(final.activo);
      tiempo = `${Math.floor(segundos / 60)}:${String(segundos % 60).padStart(2, '0')}`;
      datos.replaceChildren();
      marcos.length = 0;
      cifras = [
        ...grupo('Defensa', 'derrota-defensa', [
          ['Invasiones', final.invasiones], ['Insectos eliminados', final.eliminados],
        ]),
        ...grupo('Cultivo', 'derrota-cultivo', [
          ['Cultivadas', final.cultivadas], ['Perdidas', final.perdidas], ['Retiradas', final.retiradas],
        ]),
        ...grupo('Energía', 'derrota-energia', [
          ['Generada', Math.floor(final.generada)], ['Consumida', Math.floor(final.consumida)],
          ['Recuperada', final.recuperada],
        ]),
        ...grupo('Hallazgos', 'derrota-hallazgos', [
          ['Premios de energía', final.premios.energia], ['Vacíos', final.premios.vacia], ['Arcanos', final.premios.tarot],
        ]),
      ];
      mazo.hidden = !final.premios.tarot;
      abrirResumen();
      titulo.nodo.focus({ preventScroll: true });
    },
    ocultar() { raiz.hidden = true; volver.nodo.hidden = true; tablero.inert = false; },
    destruir() { tablero.inert = false; raiz.remove(); volver.nodo.remove(); },
  };
}
