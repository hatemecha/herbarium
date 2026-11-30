import { FEEDBACK } from './config.js';
import { funcionDe } from './ficha.js';
import { alinearSalida, crearRotulo, INTERLINEADO_LECTURA, medirTexto, pintarMarco, pintarTexto, prepararSalida, presentar, repartirTexto, superficie } from './interfazPixel.js';
import { punteroFino } from './entrada.js';
import { rgb } from './paleta.js';
import { LADO_ESTRELLA, pintarEstrellaYTexto } from './sprites/estrella.js';
import { PALA } from './sprites/pala.js';
import { MAZO } from './sprites/mazo.js';

const ANCHO = 72;
const ALTO = 80;
const ANCHO_APAISADO = 112;
const ALTO_APAISADO = 32;
const ANCHO_HERRAMIENTA = 52;
const ALTO_HERRAMIENTA = 24;

function hayDestello(pulso, reducido) {
  return pulso > 0 && (reducido || pulso > 0.7 || (pulso > 0.2 && pulso < 0.5));
}

function dibujarCarta(ctx, carta, roles, t, reducido, consultada, apaisada) {
  const { width: ancho, height: alto } = ctx.canvas;
  const { tipo, animador, estado, enfoque, alcanzable } = carta;
  const seleccionada = estado === 'seleccionada';
  const pulso = alcanzable ? Math.max(0, (carta.pulsoHasta - t) / FEEDBACK.oleada) : 0;
  const destello = hayDestello(pulso, reducido);
  const falta = Math.max(0, (carta.faltaHasta - t) / FEEDBACK.gesto);
  const borde = falta > 0 ? roles.petalo
    : destello ? roles.energiaUI
      : seleccionada ? roles.marca : carta.boton.matches(':focus-visible') ? roles.tintaUI
        : enfoque || consultada ? roles.marcaSuave : roles.cuadricula;

  ctx.clearRect(0, 0, ancho, alto);
  ctx.globalAlpha = 1;

  pintarMarco(ctx, ancho, alto, rgb(roles.terreno, 0.76), rgb(borde));
  if (carta.boton.matches(':focus-visible')) {
    ctx.fillStyle = rgb(roles.tintaUI);
    ctx.fillRect(4, 4, 6, 1);
    ctx.fillRect(4, 4, 1, 6);
  }

  ctx.globalAlpha = alcanzable ? 1 : 0.36;
  if (apaisada) ctx.drawImage(animador.fotograma(), 8, 8);
  else ctx.drawImage(animador.fotograma(), 20, 8, 32, 32);
  ctx.globalAlpha = 1;

  repartirTexto(tipo.nombre, ancho - 8).forEach((linea, i) => {
    pintarTexto(ctx, linea, apaisada ? 32 : Math.floor((ancho - medirTexto(linea)) / 2), (apaisada ? 12 : 52) + i * 12, rgb(roles.tintaUI));
  });

  const coste = String(carta.coste);
  const anchoCoste = medirTexto(coste);
  const x = apaisada ? 32 : Math.floor((ancho - anchoCoste - LADO_ESTRELLA - 2) / 2);
  pintarEstrellaYTexto(
    ctx,
    x,
    apaisada ? 24 : 66,
    coste,
    rgb(alcanzable ? roles.energiaUI : roles.marcaSuave),
    rgb(alcanzable ? roles.energiaUI : roles.tintaUI),
  );

  if (estado === 'insuficiente') {
    ctx.fillStyle = rgb(roles.marcaSuave);
    const cierre = ancho - 12;
    ctx.fillRect(cierre, 10, 5, 4);
    ctx.fillRect(cierre + 1, 7, 3, 1);
    ctx.fillRect(cierre, 8, 1, 2);
    ctx.fillRect(cierre + 4, 8, 1, 2);
  }
  if (falta > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = rgb(roles.petalo, reducido ? 0.16 : falta > 0.7 ? 0.22 : 0.14);
    ctx.fillRect(0, 0, ancho, alto);
    ctx.restore();
  }
  if (destello) {
    ctx.save();
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = rgb(roles.energiaUI, reducido ? 0.10 : pulso > 0.7 ? 0.19 : 0.12);
    ctx.fillRect(0, 0, ancho, alto);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

function tintaPala(roles, activa) {
  return {
    w: roles.maderaSombra,
    h: roles.madera,
    H: roles.maderaLuz,
    o: activa ? roles.energiaUI : roles.insectoSombra,
    '#': roles.campana,
    '+': roles.campanaLuz,
    '=': roles.campanaSombra,
  };
}

function tintaMazo(roles) {
  return { o: roles.tierra, m: roles.marcaSuave, '+': roles.tintaUI, f: roles.terreno };
}

function crearHerramienta(clase, etiqueta) {
  const boton = document.createElement('button');
  boton.type = 'button';
  boton.hidden = true;
  boton.className = 'carta ' + clase;
  boton.dataset.interfaz = '';
  boton.setAttribute('aria-label', etiqueta);
  const lienzo = document.createElement('canvas');
  lienzo.className = 'carta-lienzo';
  lienzo.setAttribute('aria-hidden', 'true');
  boton.append(lienzo);
  return { boton, lienzo };
}

export function crearCatalogoUI({ contenedor, tipos, animadores, roles, alElegir, alConsultar, alPala, alCambiarHerramientas }) {
  const raiz = document.createElement('div');
  const descripcion = document.createElement('p');
  descripcion.className = 'catalogo-descripcion';
  descripcion.setAttribute('aria-hidden', 'true');
  raiz.className = 'catalogo';
  raiz.dataset.interfaz = '';
  raiz.setAttribute('role', 'group');
  raiz.setAttribute('aria-label', 'Plantas disponibles');

  const cartas = tipos.map((tipo) => {
    const boton = document.createElement('button');
    boton.type = 'button';
    boton.className = 'carta';
    boton.dataset.interfaz = '';
    boton.dataset.tipo = tipo.id;
    boton.setAttribute('aria-description', tipo.descripcion);
    boton.setAttribute('aria-label', `${tipo.nombre}, coste ${tipo.coste} de energía`);

    const lienzo = document.createElement('canvas');
    lienzo.className = 'carta-lienzo';
    lienzo.setAttribute('aria-hidden', 'true');
    boton.append(lienzo);

    const origen = superficie(ANCHO, ALTO);
    const ctx = origen.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    const carta = {
      tipo,
      boton,
      lienzo,
      origen,
      ctx,
      animador: animadores[tipo.id],
      estado: null,
      pulsoHasta: 0,
      faltaHasta: 0,
      ultimoT: 0,
      enfoque: false,
      coste: tipo.coste,
      alcanzable: false,
      faltan: null,
    };

    boton.addEventListener('pointerenter', (e) => {
      if (punteroFino(e)) {
        carta.enfoque = true;
        alConsultar(tipo.id);
      }
    });
    boton.addEventListener('pointerleave', () => {
      carta.enfoque = false;
      alConsultar(null);
    });
    boton.addEventListener('focus', () => alConsultar(tipo.id));
    boton.addEventListener('blur', () => alConsultar(null));
    boton.addEventListener('click', (evento) => {
      if (!carta.alcanzable) carta.faltaHasta = carta.ultimoT + FEEDBACK.gesto;
      alElegir(tipo.id, evento.detail === 0);
    });
    raiz.append(boton);
    return carta;
  });

  const { boton: pala, lienzo: lienzoPala } = crearHerramienta('pala', 'Pala, retirar planta');
  const { boton: mazo, lienzo: lienzoMazo } = crearHerramienta('tarot-mazo', 'Mazo');
  mazo.setAttribute('aria-haspopup', 'dialog');
  pala.setAttribute('aria-pressed', 'false');
  pala.addEventListener('click', (evento) => {
    if (pala.disabled) return;
    alPala(evento.detail === 0);
  });
  const dibujoHerramienta = superficie(ANCHO_HERRAMIENTA, ALTO_HERRAMIENTA);
  const ctx = dibujoHerramienta.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const herramientas = document.createElement('div');
  herramientas.className = 'catalogo-herramientas';
  herramientas.append(pala, mazo);
  raiz.append(herramientas, descripcion);
  contenedor.append(raiz);
  const rotulo = crearRotulo(descripcion, '', {
    ancho: () => descripcion.clientWidth, centro: true, interlineado: INTERLINEADO_LECTURA,
  });
  let apaisada = false;
  let palaDisponible = false;
  let palaPulsoHasta = 0;
  let mazoDisponible = false;
  let mazoPulsoHasta = 0;

  function pintarHerramienta(boton, lienzo, nombre, sprite, tinta, activa = false, pulso = 0, reducido = false) {
    const enfocada = !boton.disabled && boton.matches(':focus-visible');
    const destello = hayDestello(pulso, reducido);
    const borde = activa || destello ? roles.energiaUI : enfocada ? roles.tintaUI : roles.cuadricula;
    ctx.clearRect(0, 0, ANCHO_HERRAMIENTA, ALTO_HERRAMIENTA);
    pintarMarco(ctx, ANCHO_HERRAMIENTA, ALTO_HERRAMIENTA, rgb(roles.terreno, 0.76), rgb(borde));
    if (enfocada) {
      ctx.fillStyle = rgb(roles.tintaUI);
      ctx.fillRect(4, 4, 6, 1);
      ctx.fillRect(4, 4, 1, 6);
    }
    ctx.globalAlpha = boton.disabled ? 0.55 : 1;
    const margen = (ALTO_HERRAMIENTA - sprite.length) / 2;
    for (const [y, fila] of sprite.entries()) {
      for (let x = 0; x < fila.length; x++) {
        const color = tinta[fila[x]];
        if (!color) continue;
        ctx.fillStyle = rgb(color);
        ctx.fillRect(margen + x, margen + y, 1, 1);
      }
    }
    pintarTexto(ctx, nombre, 23, 15, rgb(roles.tintaUI));
    ctx.globalAlpha = 1;
    if (destello) {
      ctx.save();
      ctx.globalCompositeOperation = 'source-atop';
      ctx.fillStyle = rgb(roles.energiaUI, reducido ? 0.10 : pulso > 0.7 ? 0.19 : 0.12);
      ctx.fillRect(0, 0, ANCHO_HERRAMIENTA, ALTO_HERRAMIENTA);
      ctx.restore();
    }
    presentar(dibujoHerramienta, lienzo);
  }

  function ajustar() {
    const estilo = getComputedStyle(raiz);
    const escala = parseFloat(estilo.getPropertyValue('--escala-carta')) || 2;
    const dpr = window.devicePixelRatio || 1;
    apaisada = estilo.getPropertyValue('--catalogo-apaisado').trim() === '1';
    const ancho = apaisada ? ANCHO_APAISADO : ANCHO;
    const altoCarta = apaisada ? ALTO_APAISADO : ALTO;
    const columnas = Number(estilo.getPropertyValue('--columnas-catalogo'));
    const gap = parseFloat(estilo.columnGap);
    const limiteCarta = (raiz.clientWidth - gap * (columnas - 1)) / columnas;
    const multiplo = Math.max(1, Math.floor(Math.min(escala, limiteCarta / ancho) * dpr));
    for (const carta of cartas) {
      if (carta.origen.width !== ancho) {
        carta.origen.width = ancho;
        carta.origen.height = altoCarta;
        carta.ctx.imageSmoothingEnabled = false;
      }
      prepararSalida(carta.lienzo, ancho, altoCarta, multiplo, dpr);
    }
    for (const lienzo of [lienzoPala, lienzoMazo]) {
      prepararSalida(lienzo, ANCHO_HERRAMIENTA, ALTO_HERRAMIENTA, multiplo, dpr);
    }
    alinear();
  }

  function alinear() {
    const dpr = window.devicePixelRatio || 1;
    for (const carta of cartas) alinearSalida(carta.lienzo, dpr);
    if (!pala.hidden) alinearSalida(lienzoPala, dpr);
    if (!mazo.hidden) alinearSalida(lienzoMazo, dpr);
    rotulo.actualizar();
  }

  ajustar();

  return {
    elemento: raiz,
    mazo,
    ajustar,
    alinear,
    actualizar({
      energia, activa, costes, t, reducido, panel, herramienta,
      bloqueado = false, palaLista = true, contemplando = false, palaActiva = false,
    }) {
      const disponible = !bloqueado && palaLista;
      if (disponible && !palaDisponible) palaPulsoHasta = t + FEEDBACK.oleada;
      if (!disponible) palaPulsoHasta = 0;
      palaDisponible = disponible;
      const usandoPala = disponible && palaActiva;
      if (pala.hidden === palaLista) {
        pala.hidden = !palaLista;
        ajustar();
        alCambiarHerramientas?.();
      }
      pala.disabled = !disponible;
      pala.dataset.estado = !palaLista ? 'cerrada' : usandoPala ? 'seleccionada' : 'disponible';
      pala.setAttribute('aria-pressed', String(usandoPala));
      pala.setAttribute(
        'aria-label',
        bloqueado ? 'Pala, no disponible' : 'Pala, retirar planta',
      );
      if (palaLista) {
        const pulso = disponible ? Math.max(0, (palaPulsoHasta - t) / FEEDBACK.oleada) : 0;
        pintarHerramienta(pala, lienzoPala, 'Pala', PALA, tintaPala(roles, usandoPala), usandoPala, pulso, reducido);
      }
      const consultable = !bloqueado && !mazo.hidden;
      if (consultable && !mazoDisponible) mazoPulsoHasta = t + FEEDBACK.oleada;
      if (!consultable) mazoPulsoHasta = 0;
      mazoDisponible = consultable;
      mazo.disabled = bloqueado;
      if (!mazo.hidden) {
        const pulso = Math.max(0, (mazoPulsoHasta - t) / FEEDBACK.oleada);
        pintarHerramienta(mazo, lienzoMazo, 'Mazo', MAZO, tintaMazo(roles), false, pulso, reducido);
      }
      const consejo = bloqueado ? (contemplando ? herramienta ?? '' : '')
        : herramienta ?? (!palaLista && panel == null ? '' : funcionDe(panel)?.consejo) ?? '';
      if (descripcion.textContent !== consejo) rotulo.actualizar(consejo);
      for (const carta of cartas) {
        carta.ultimoT = t;
        const coste = costes?.[carta.tipo.id] ?? carta.tipo.coste;
        const seleccionada = !bloqueado && activa === carta.tipo.id;
        const alcanzable = !bloqueado && energia >= coste;
        const estado = bloqueado ? 'cerrada' : seleccionada ? 'seleccionada' : alcanzable ? 'disponible' : 'insuficiente';
        const faltan = Math.max(0, Math.ceil(coste - energia));
        if (carta.estado !== null && alcanzable && !carta.alcanzable) {
          carta.pulsoHasta = t + FEEDBACK.oleada;
        }
        if (carta.estado !== estado || carta.coste !== coste || carta.faltan !== faltan) {
          carta.estado = estado;
          carta.coste = coste;
          carta.faltan = faltan;
          carta.boton.dataset.estado = estado;
          carta.boton.disabled = bloqueado;
          carta.boton.setAttribute('aria-pressed', String(seleccionada));
          const disponibilidad = bloqueado ? 'compra cerrada' : alcanzable ? 'disponible' : faltan === 1 ? 'falta 1 de energía, consultar' : `faltan ${faltan} de energía, consultar`;
          const funcion = carta.tipo.funcion ? `${carta.tipo.funcion}, ` : '';
          carta.boton.setAttribute('aria-label', `${carta.tipo.nombre}, ${funcion}coste ${coste} de energía, ${disponibilidad}`);
        }
        if (!alcanzable) carta.pulsoHasta = 0;
        carta.alcanzable = alcanzable;
        const consultada = !bloqueado && panel === carta.tipo.id;
        carta.boton.toggleAttribute('data-consulta', consultada);
        dibujarCarta(carta.ctx, carta, roles, t, reducido, consultada, apaisada);
        presentar(carta.origen, carta.lienzo);
      }
    },
    destruir() {
      raiz.remove();
    },
  };
}
