import { alinearSalida, crearRotulo, prepararSalida, presentar, superficie } from '../interfazPixel.js';

const NIVELES = [
  ['general', 'Volumen general'],
  ['musica', 'Música'],
  ['efectos', 'Efectos'],
];

export function crearControlesAudio(seccion, audio, roles) {
  const interruptor = seccion.querySelector('[data-audio-activo]');
  const rotuloActivo = crearRotulo(interruptor, '', { escala: 1.65, cursor: true });
  const filas = NIVELES.map(([id, nombre]) => {
    const fila = document.createElement('div');
    const titulo = document.createElement('div');
    titulo.className = 'sonido-nivel';
    titulo.setAttribute('aria-hidden', 'true');
    const etiqueta = document.createElement('span');
    const cifra = document.createElement('span');
    titulo.append(etiqueta, cifra);
    const control = document.createElement('div');
    control.className = 'sonido-control';
    const entrada = document.createElement('input');
    entrada.type = 'range';
    entrada.min = '0';
    entrada.max = '100';
    entrada.setAttribute('aria-label', nombre);
    const lienzo = document.createElement('canvas');
    lienzo.setAttribute('aria-hidden', 'true');
    control.append(lienzo, entrada);
    fila.append(titulo, control);
    seccion.append(fila);
    const nombrePixel = crearRotulo(etiqueta, nombre, { escala: 1.65 });
    const cifraPixel = crearRotulo(cifra, '', { escala: 1.65 });
    const origen = superficie(1, 9);
    const ctx = origen.getContext('2d');
    let anterior;
    entrada.addEventListener('input', () => {
      audio.configurar({ [id]: entrada.valueAsNumber / 100 });
      ajustar();
    });
    function alinear(dpr) {
      nombrePixel.alinear();
      cifraPixel.alinear();
      alinearSalida(lienzo, dpr);
    }

    function ajustarFila(valor, dpr) {
      const porcentaje = Math.round(valor * 100);
      if (entrada.valueAsNumber !== porcentaje) entrada.value = String(porcentaje);
      entrada.setAttribute('aria-valuetext', porcentaje + '%');
      nombrePixel.actualizar();
      cifraPixel.actualizar(porcentaje + '%');
      const k = Math.max(1, Math.round(1.65 * dpr));
      const ancho = Math.max(8, Math.floor(control.clientWidth * dpr / k));
      const color = getComputedStyle(seccion);
      const tinta = color.getPropertyValue('--ink').trim();
      const chispa = color.getPropertyValue('--spark').trim();
      const borde = `rgb(${roles.marcaSuave.join(' ')})`;
      const clave = [porcentaje, ancho, k, dpr, tinta, chispa, borde].join('/');
      if (clave !== anterior) {
        anterior = clave;
        origen.width = ancho;
        const x = Math.round((ancho - 5) * porcentaje / 100);
        ctx.fillStyle = borde;
        ctx.fillRect(2, 4, ancho - 4, 1);
        ctx.fillStyle = chispa;
        ctx.fillRect(2, 4, x, 1);
        ctx.fillStyle = tinta;
        ctx.fillRect(x + 1, 1, 3, 7);
        ctx.fillRect(x, 2, 5, 5);
        prepararSalida(lienzo, ancho, origen.height, k, dpr);
        entrada.style.setProperty('--ancho-sonido', `${ancho * k / dpr}px`);
        entrada.style.setProperty('--pulgar-sonido', `${5 * k / dpr}px`);
        presentar(origen, lienzo);
      }
    }

    return { ajustar: ajustarFila, alinear };
  });

  function actualizarInterruptor(activo = audio.ajustes().activo) {
    if (seccion.hidden) return;
    interruptor.setAttribute('aria-pressed', String(activo));
    rotuloActivo.actualizar(activo ? 'Audio activado' : 'Audio desactivado');
  }

  function ajustar() {
    if (seccion.hidden) return;
    const ajustes = audio.ajustes();
    const dpr = window.devicePixelRatio || 1;
    actualizarInterruptor(ajustes.activo);
    filas.forEach((fila, i) => fila.ajustar(ajustes[NIVELES[i][0]], dpr));
    alinear();
  }

  function alinear() {
    if (seccion.hidden) return;
    const dpr = window.devicePixelRatio || 1;
    filas.forEach(fila => fila.alinear(dpr));
  }

  interruptor.addEventListener('click', () => {
    const activo = !audio.ajustes().activo;
    audio.configurar({ activo });
    if (activo) audio.activar();
    actualizarInterruptor(activo);
  });
  return { ajustar, alinear, actualizarInterruptor };
}
