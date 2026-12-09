import { ENEMIGOS, PLANTAS } from '/src/catalogo.js';
import { SPRITE } from '/src/config.js';
import { crearEnemigo } from '/src/entidades/enemigo.js';
import { pintarTexto, medirTexto, superficie } from '/src/interfazPixel.js';
import { crearRoles, leerPaleta, rgb } from '/src/paleta.js';
import { construirFotogramas } from '/src/sprites/dibujo.js';
import { ESTRELLA, pintarEstrella } from '/src/sprites/estrella.js';
import { MAZO } from '/src/sprites/mazo.js';
import { PALA } from '/src/sprites/pala.js';
import * as tarot from '/src/sprites/tarot.js';

const cartas = tarot.LAMINAS_TAROT.flatMap(id => [false, true].map(invertida => ({ id, invertida, nivel: 1 })));
const paleta = () => leerPaleta(document.querySelector('.herbario'));
const pixeles = (canvas) => canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
const png = (canvas) => canvas.toDataURL().split(',')[1];
const flor = () => escenaPixel.jardin.central.celda;
const transparente = pixel => pixel === '.' || pixel === ' ';

function comprobarMatriz(filas, lado, codigos, roles) {
  if (filas.length !== lado || filas.some(fila => [...fila].length !== lado)) throw Error('Matriz fuera de grilla');
  const fuera = filas.join('').split('').find(pixel => !transparente(pixel) && !roles[codigos[pixel]]);
  if (fuera !== undefined) throw Error('Código de dibujo sin rol: ' + JSON.stringify(fuera));
}

function comprobarFotograma(canvas, filas, lado, codigos, roles) {
  if (canvas.width !== lado || canvas.height !== lado) throw Error('Fotograma de tamaño incorrecto');
  const datos = pixeles(canvas);
  filas.flatMap(fila => [...fila]).forEach((pixel, i) => {
    const esperado = transparente(pixel) ? [0, 0, 0, 0] : [...roles[codigos[pixel]], 255];
    if (esperado.some((canal, j) => canal !== datos[i * 4 + j])) throw Error('Píxel inesperado en ' + i);
  });
}

function nativos() {
  const activa = paleta();
  const roles = crearRoles(activa);
  const imagenes = [];
  function registrar(id, canvas, colores, grupo, ancho, alto) {
    if (canvas.width !== ancho || canvas.height !== alto) throw Error('Dimensiones nativas de ' + id);
    imagenes.push({ id, grupo, ancho, alto, colores, png: png(canvas) });
  }
  for (const tipo of [...Object.values(PLANTAS), ...Object.values(ENEMIGOS)]) {
    const { arte } = tipo;
    const permitidos = Object.values(arte.codigos).map(rol => roles[rol]);
    if (permitidos.some(color => !color)) throw Error('Rol de paleta ausente en ' + tipo.id);
    const cuadros = construirFotogramas(arte, roles);
    cuadros.forEach((fotogramas, direccion) => {
      const matriz = arte.matrizPara ? arte.matrizPara(direccion) : arte.matriz;
      comprobarMatriz(matriz, SPRITE.lado, arte.codigos, roles);
      arte.variantes.forEach((variante, indice) => {
        const filas = matriz.map(fila => [...fila]);
        if (variante.transformar) {
          const transformar = arte.transformaciones?.[variante.transformar];
          if (!transformar) throw Error('Variante desconocida de ' + tipo.id);
          transformar(filas);
        } else {
          for (const [x, y, pixel] of Array.isArray(variante) ? variante : variante.parches ?? []) {
            if (!Number.isInteger(x) || !Number.isInteger(y) || filas[y]?.[x] === undefined) {
              throw Error('Parche fuera de la matriz de ' + tipo.id);
            }
            filas[y][x] = pixel;
          }
        }
        comprobarMatriz(filas.map(fila => fila.join('')), SPRITE.lado, arte.codigos, roles);
        comprobarFotograma(fotogramas[indice], filas, SPRITE.lado, arte.codigos, roles);
        registrar(tipo.id + '-' + direccion + '-' + indice, fotogramas[indice], permitidos, 'organismos', SPRITE.lado, SPRITE.lado);
      });
    });
  }
  for (const [id, filas, codigos] of [
    ['pala', PALA, { w: 'maderaSombra', h: 'madera', H: 'maderaLuz', o: 'insectoSombra', '#': 'campana', '+': 'campanaLuz', '=': 'campanaSombra' }],
    ['mazo', MAZO, { o: 'tierra', m: 'marcaSuave', '+': 'tintaUI', f: 'terreno' }],
    ['energia', ESTRELLA, { '#': 'energiaUI' }],
  ]) {
    comprobarMatriz(filas, filas.length, codigos, roles);
    const canvas = id === 'energia' ? superficie(filas.length, filas.length)
      : construirFotogramas({ matriz: filas, codigos, variantes: [[]] }, roles)[0][0];
    if (id === 'energia') pintarEstrella(canvas.getContext('2d'), 0, 0, rgb(roles.energiaUI));
    comprobarFotograma(canvas, filas.map(fila => [...fila]), filas.length, codigos, roles);
    registrar(id, canvas, Object.values(codigos).map(rol => roles[rol]), 'iconos', filas.length, filas.length);
  }
  const texto = 'Ññ ÁÉÍÓÚ áéíóúü 0123456789 ¿?¡! ×±−';
  const glifos = superficie(medirTexto(texto), 12);
  pintarTexto(glifos.getContext('2d'), texto, 0, 9, rgb(roles.tintaUI));
  registrar('terminus', glifos, [roles.tintaUI], 'tipografia', medirTexto(texto), 12);
  const tintas = tarot.tintasTarot ? Object.values(tarot.tintasTarot(activa)) : null;
  for (const { id, invertida } of cartas) {
    const lienzo = tarot.ilustrarArcano(id, invertida);
    if (invertida) {
      const derecha = pixeles(tarot.ilustrarArcano(id, false));
      if (pixeles(lienzo).some((canal, i) => canal !== derecha[derecha.length - 4 - 4 * (i >> 2) + (i % 4)])) {
        throw Error('Giro inexacto del arcano ' + id);
      }
    }
    registrar('arcano-' + String(id).padStart(2, '0') + '-' + Number(invertida), lienzo, tintas, 'tarot', 32, 48);
  }
  registrar('reverso', tarot.reversoArcano(), tintas, 'tarot', 32, 48);
  return imagenes;
}

function jardinDenso() {
  const { x, y } = flor();
  const tipos = ['cerbatana', 'espino', 'campanilla', 'hongo'];
  for (let j = -3; j <= 3; j++) for (let i = -4; i <= 4; i++) {
    if (Math.abs(i) + Math.abs(j) < 8 && (i || j)) {
      escenaPixel.jardin.sembrar(tipos[((i + 8) * 5 + j + 8) % tipos.length], { x: x+i, y: y+j });
    }
  }
  const enemigos = Object.values(ENEMIGOS);
  for (let i = 0; i < 27; i++) {
    const angulo = i * Math.PI * 2 / 27;
    const radio = 2.35 + (i % 4) * .7;
    escenaPixel.combate.enemigos.push(crearEnemigo({
      x: x+.5+Math.cos(angulo)*radio, y: y+.5+Math.sin(angulo)*radio,
      tipo: enemigos[i % enemigos.length], desfase: i * .03,
    }));
  }
}

function avanzar(pasos) {
  for (let i = 0; i < pasos; i++) escenaPixel.simular(1/60);
  escenaPixel.dibujar();
}

function recompensa() {
  const { director } = escenaPixel;
  for (let i = 0; i < 100 && !director.enRecompensa(); i++) director.avanzar(100, 0);
  director.revelarDesde(1.7);
  escenaPixel.dibujar();
}

function habilitarPala() {
  const { director, estado, dibujar } = escenaPixel;
  while (director.vista().numero < 3) {
    recompensa();
    const premio = director.presentar(10, estado);
    if (!premio) throw Error('La oleada de prueba no entregó su recompensa');
    if (premio.tipo === 'tarot') director.finalizarTarot(premio);
  }
  dibujar();
}

function derrota() {
  const { jardin, combate } = escenaPixel;
  const { x, y } = flor();
  jardin.central.vida = 1;
  combate.enemigos.splice(0);
  const insecto = crearEnemigo({ x: x+.5, y: y+.5, tipo: ENEMIGOS.escarabajo });
  insecto.objetivo = jardin.central;
  combate.enemigos.push(insecto);
  avanzar(360);
  if (!combate.derrota()) throw Error('La central de prueba sigue viva');
}

function comprobarLamina(selector, indice) {
  const canvas = document.querySelector(selector);
  const { id, invertida } = cartas[indice];
  const esperada = pixeles(tarot.ilustrarArcano(id, invertida));
  const recibido = pixeles(canvas);
  const k = Number(canvas.dataset.escalaPixel);
  if (canvas.width !== 32 * k || canvas.height !== 48 * k) return false;
  return esperada.every((canal, i) => {
    const pos = i >> 2;
    return canal === recibido[((pos % 32) * k + Math.floor(pos / 32) * k * canvas.width) * 4 + i % 4];
  });
}

globalThis.auditoriaPixel = { cartas, nativos, jardinDenso, avanzar, recompensa, habilitarPala, derrota, comprobarLamina };
