import { ARCANOS, describirArcano } from './efectosTarot.js';
import { alinearSalida, crearRotulo, prepararSalida, presentar, superficie, vestirMarco } from './interfazPixel.js';
import { ANCHO_TAROT, ilustrarArcano, reversoArcano } from './sprites/tarot.js';
import { leerPaleta } from './paleta.js';

const orientacion = carta => carta.invertida ? 'Invertida' : 'Derecha';
const romanos = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI'];
const titulo = carta => [romanos[carta.id], ARCANOS[carta.id].nombre, orientacion(carta)].filter(Boolean).join(' · ');

function crearLaminaArcano(carta, entorno) {
  const paleta = leerPaleta(entorno);
  const imagen = ilustrarArcano(carta.id, carta.invertida, ANCHO_TAROT, paleta);
  const salida = document.createElement('canvas');
  salida.className = 'raster-ui tarot-lamina';
  salida.setAttribute('aria-hidden', 'true');
  let pose = imagen;
  let zoomActual = 3;
  function ajustar(zoom = zoomActual) {
    zoomActual = zoom;
    const dpr = window.devicePixelRatio || 1;
    prepararSalida(salida, imagen.width, imagen.height, Math.max(1, Math.round(zoom * dpr)), dpr);
    presentar(pose, salida);
    alinearSalida(salida, dpr);
  }
  return {
    salida,
    ajustar,
    alinear: () => alinearSalida(salida, window.devicePixelRatio || 1),
    revelar(alGiro) {
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
        alGiro?.();
        return;
      }
      const reverso = reversoArcano(paleta);
      const anchos = [imagen.width, 20, 8, 2, 12, 22];
      const poses = anchos.map((ancho, i) => {
        const raster = superficie(imagen.width, imagen.height);
        const ctx = raster.getContext('2d');
        const izquierda = (imagen.width - ancho) / 2;
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(i < 3 ? reverso : imagen, izquierda, 0, ancho, imagen.height);
        return raster;
      });
      poses.push(imagen);
      let anterior;
      let frente = false;
      const inicio = performance.now();
      function fotograma(ahora) {
        if (!salida.closest('dialog')?.open) return;
        const indice = Math.min(poses.length - 1, Math.max(0, Math.floor((ahora - inicio) / 95)));
        if (anterior !== indice) {
          anterior = indice;
          pose = poses[indice];
          ajustar();
        }
        if (!frente && indice >= 3) {
          frente = true;
          alGiro?.();
        }
        if (indice < poses.length - 1) requestAnimationFrame(fotograma);
      }
      pose = poses[0];
      ajustar();
      requestAnimationFrame(fotograma);
    },
  };
}

function detalle(carta, simbolismo) {
  const texto = describirArcano(carta);
  if (simbolismo) texto.unshift(ARCANOS[carta.id].simbolismo);
  return texto;
}

export function mostrarTarotCatalogo(lista, ficha, cartas) {
  let lamina;
  const rotulosLista = [];
  let rotulosFicha = [];

  function rotular(nodo, valor, escala) {
    return crearRotulo(nodo, valor, {
      escala, ancho: () => Math.max(12, nodo.clientWidth - (nodo.matches('button') ? 16 : 0)),
      interlineado: 2, cursor: nodo.matches('button'),
    });
  }

  function ajustar() {
    lamina?.ajustar();
    for (const rotulo of [...rotulosLista, ...rotulosFicha]) rotulo.actualizar();
    lamina?.alinear();
    for (const rotulo of [...rotulosLista, ...rotulosFicha]) rotulo.alinear();
  }

  function mostrar(carta, boton) {
    for (const otro of lista.querySelectorAll('button')) otro.setAttribute('aria-pressed', String(otro === boton));
    lamina = crearLaminaArcano(carta, ficha);
    const nombre = document.createElement('h3');
    rotulosFicha = [rotular(nombre, titulo(carta), 2)];
    ficha.replaceChildren(lamina.salida, nombre);
    for (const linea of detalle(carta, true)) {
      const parrafo = document.createElement('p');
      rotulosFicha.push(rotular(parrafo, linea, 1.5));
      ficha.append(parrafo);
    }
    ficha.hidden = false;
    ajustar();
  }

  if (!cartas.length) {
    rotulosLista.push(rotular(lista, 'Todavía no descubriste arcanos.', 1.5));
    ficha.hidden = true;
  }
  for (const carta of cartas) {
    const boton = document.createElement('button');
    boton.type = 'button';
    boton.dataset.arcano = '';
    const nombre = document.createElement('span');
    nombre.className = 'registro-nombre';
    boton.append(nombre);
    rotulosLista.push(rotular(nombre, titulo(carta), 1.5));
    boton.addEventListener('click', () => mostrar(carta, boton));
    lista.append(boton);
    if (!lamina) mostrar(carta, boton);
  }
  return ajustar;
}

export function crearTarotUI({ escenario, mazo, tarot, alResponder, alAbrir, alMostrarMazo, alSonido, foco, habilitado }) {
  const dialogo = document.createElement('dialog');
  dialogo.dataset.interfaz = '';
  dialogo.className = 'tarot-dialogo';
  dialogo.setAttribute('aria-label', 'Tarot');
  const cuerpo = document.createElement('section');
  dialogo.append(cuerpo);
  escenario.append(dialogo);

  let fase;
  let roto = false;
  let esperaSalida;
  let esperaRevelacion;
  let rotulos = [];
  let lamina;
  let origen;

  function ajustar() {
    if (!dialogo.open) return;
    const dpr = window.devicePixelRatio || 1;
    for (const opcion of cuerpo.querySelectorAll('button')) {
      vestirMarco(opcion, getComputedStyle(opcion).getPropertyValue('--tarot-borde').trim(), dpr, 1.5);
    }
    for (const rotulo of rotulos) rotulo.actualizar();
    lamina?.ajustar(window.innerHeight < 450 ? 2 : window.innerWidth < 640 || window.innerHeight < 640 ? 4 : 6);
    for (const rotulo of rotulos) rotulo.alinear();
  }

  function texto(padre, etiqueta, valor) {
    const nodo = document.createElement(etiqueta);
    if (etiqueta === 'h2') nodo.tabIndex = -1;
    padre.append(nodo);
    const ajustarLineas = etiqueta !== 'button' || padre.classList.contains('tarot-opciones');
    const rotulo = crearRotulo(nodo, valor, {
      escala: etiqueta === 'h2' ? 2 : 1.5,
      ancho: ajustarLineas ? () => {
        const estilo = getComputedStyle(nodo);
        return nodo.clientWidth - parseFloat(estilo.paddingLeft) - parseFloat(estilo.paddingRight);
      } : null,
      centro: etiqueta !== 'button',
      cursor: etiqueta === 'button',
      interlineado: 2,
    });
    rotulos.push(rotulo);
    return nodo;
  }

  function boton(padre, valor, accion) {
    const nodo = texto(padre, 'button', valor);
    nodo.type = 'button';
    nodo.addEventListener('click', accion);
    return nodo;
  }

  function cambiar(nueva) {
    fase = nueva;
    dialogo.setAttribute('aria-label', nueva === 'mazo' ? 'Arcanos activos' : 'Tarot');
    cuerpo.dataset.fase = nueva;
    cuerpo.classList.remove('tarot-guardar', 'tarot-resolviendo');
    cuerpo.replaceChildren();
    rotulos = [];
    lamina = null;
  }

  function mostrar(encabezado) {
    if (!dialogo.open) dialogo.showModal();
    dialogo.scrollTop = 0;
    ajustar();
    encabezado.focus({ preventScroll: true });
  }

  function cerrar() {
    fase = undefined;
    dialogo.close();
    (origen?.isConnected ? origen : foco).focus({ preventScroll: true });
  }

  const movimientoReducido = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  function revelar(carta, continuar) {
    cambiar('carta');
    const encabezado = texto(cuerpo, 'h2', titulo(carta));
    lamina = crearLaminaArcano(carta, dialogo);
    cuerpo.append(lamina.salida);
    if (carta.nivel > 1) texto(cuerpo, 'p', 'Nivel ' + carta.nivel);
    for (const linea of detalle(carta, false)) texto(cuerpo, 'p', linea);
    const revelada = performance.now();
    boton(cuerpo, 'Volver al jardín', evento => {
      if (evento.detail > 0 && !movimientoReducido() && performance.now() - revelada < 300) return;
      if (fase !== 'carta' || document.hidden) return;
      alSonido?.('incorporar');
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
        continuar();
        return;
      }
      const control = evento.currentTarget;
      control.disabled = true;
      cuerpo.classList.add('tarot-guardar');
      esperaSalida = setTimeout(continuar, 390);
    });
    mostrar(encabezado);
    lamina.revelar(() => alSonido?.(carta.invertida ? 'arcanoInvertido' : 'arcano'));
  }

  function consultar(indice = 0) {
    const cartas = tarot.mazo().sort((a, b) => a.id - b.id || Number(a.invertida) - Number(b.invertida));
    const carta = cartas[indice];
    cambiar('mazo');
    const encabezado = texto(cuerpo, 'h2', 'Arcanos activos');
    lamina = crearLaminaArcano(carta, dialogo);
    cuerpo.append(lamina.salida);
    texto(cuerpo, 'p', titulo(carta) + ' · Nivel ' + carta.nivel);
    for (const linea of detalle(carta, false)) texto(cuerpo, 'p', linea);
    const navegacion = document.createElement('div');
    navegacion.className = 'tarot-navegacion';
    cuerpo.append(navegacion);
    if (cartas.length > 1) {
      const selector = document.createElement('select');
      selector.className = 'tarot-indice';
      selector.setAttribute('aria-label', 'Elegir arcano activo');
      for (const [i, disponible] of cartas.entries()) {
        const opcion = new Option(titulo(disponible) + ' · Nivel ' + disponible.nivel, i);
        selector.append(opcion);
      }
      selector.value = indice;
      selector.addEventListener('change', () => {
        consultar(Number(selector.value));
        cuerpo.querySelector('select')?.focus();
      });
      navegacion.append(selector);
    }
    boton(navegacion, 'Cerrar mazo', cerrar);
    mostrar(encabezado);
  }

  function abrirMazo(control = mazo) {
    if (fase || !habilitado() || !tarot.mazo().length) return;
    origen = control;
    alAbrir();
    consultar();
    alSonido?.('mazo');
  }
  mazo.addEventListener('click', () => abrirMazo());
  mazo.addEventListener('pointerdown', evento => evento.stopPropagation());
  dialogo.addEventListener('cancel', evento => {
    evento.preventDefault();
    if (fase === 'mazo') cerrar();
  });
  dialogo.addEventListener('pointerdown', evento => evento.stopPropagation());
  dialogo.addEventListener('keydown', evento => evento.stopPropagation());
  dialogo.addEventListener('focusin', ajustar);
  dialogo.addEventListener('scroll', ajustar, { passive: true });

  return {
    abrir(finalizar) {
      if (roto || fase) return;
      origen = foco;
      const pregunta = tarot.abrir();
      cambiar('pregunta');
      const encabezado = texto(cuerpo, 'h2', pregunta.texto);
      const opciones = document.createElement('div');
      opciones.className = 'tarot-opciones';
      cuerpo.append(opciones);
      for (const opcion of pregunta.opciones) {
        boton(opciones, opcion.texto, () => {
          if (roto || fase !== 'pregunta' || document.hidden) return;
          const carta = tarot.responder(pregunta, opcion.id);
          if (!carta) return;
          alSonido?.('respuesta');
          alResponder(carta);
          mazo.hidden = false;
          const presentarCarta = () => revelar(carta, () => {
            if (roto || fase !== 'carta' || !tarot.cerrar(pregunta)) return;
            finalizar();
            cerrar();
            alMostrarMazo?.();
            ajustar();
          });
          if (movimientoReducido()) presentarCarta();
          else {
            fase = 'resolviendo';
            cuerpo.classList.add('tarot-resolviendo');
            opciones.inert = true;
            esperaRevelacion = setTimeout(presentarCarta, 360);
          }
        });
      }
      mostrar(encabezado);
      alSonido?.('ritualEntrada');
    },
    consultar: abrirMazo,
    abierta: () => dialogo.open,
    modo: () => !dialogo.open ? null : fase === 'mazo' ? 'mazo' : 'tarot',
    ajustar,
    destruir() {
      roto = true;
      clearTimeout(esperaSalida);
      clearTimeout(esperaRevelacion);
      dialogo.remove();
    },
  };
}
