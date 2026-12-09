import { superficie } from '../interfazPixel.js';
import { leerPaleta, rgb } from '../paleta.js';

export const ANCHO_TAROT = 32;
export const ALTO_TAROT = 48;
const rasteres = new Map();
const mezclar = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));

export function tintasTarot({ bg, ink, brand, spark }) {
  const papel = mezclar(ink, bg, .08);
  const vino = mezclar(bg, brand, .42);
  const oro = mezclar(bg, spark, .44);
  return {
    noche: bg, cielo: mezclar(bg, ink, .075), lejano: mezclar(bg, ink, .17),
    piedra: mezclar(bg, ink, .32), plata: mezclar(bg, ink, .58), papel,
    vino, rosa: mezclar(vino, brand, .68), rubor: mezclar(brand, papel, .51),
    musgo: mezclar(bg, spark, .18), oro, luz: mezclar(oro, papel, .66),
  };
}

function pincel(ctx, paleta) {
  const tintas = Object.fromEntries(Object.entries(tintasTarot(paleta)).map(([id, color]) => [id, rgb(color)]));
  function r(tono, x, y, w = 1, h = 1) {
    ctx.fillStyle = tintas[tono];
    ctx.fillRect(x, y, w, h);
  }
  function p(tono, puntos) {
    const vertices = puntos.split(' ').map(par => par.split(',').map(Number));
    const ys = vertices.map(([, y]) => y);
    for (let y = Math.min(...ys); y < Math.max(...ys); y++) {
      const cruces = [];
      for (let i = 0; i < vertices.length; i++) {
        const [a, b] = vertices[i];
        const [c, d] = vertices[(i + 1) % vertices.length];
        if ((b > y + .5) !== (d > y + .5)) cruces.push(a + (y + .5 - b) * (c - a) / (d - b));
      }
      cruces.sort((a, b) => a - b);
      for (let i = 0; i < cruces.length; i += 2) {
        const x = Math.ceil(cruces[i] - .5);
        r(tono, x, y, Math.ceil(cruces[i + 1] - .5) - x);
      }
    }
  }
  function l(tono, x, y, a, b) {
    const dx = Math.abs(a - x), dy = -Math.abs(b - y);
    const sx = x < a ? 1 : -1, sy = y < b ? 1 : -1;
    let error = dx + dy;
    while (true) {
      r(tono, x, y);
      if (x === a && y === b) return;
      const doble = 2 * error;
      if (doble >= dy) { error += dy; x += sx; }
      if (doble <= dx) { error += dx; y += sy; }
    }
  }
  function d(tono, x, y, radioX, radioY = radioX) {
    for (let dy = -radioY; dy <= radioY; dy++) {
      const ancho = Math.floor(radioX * Math.sqrt(1 - (dy / radioY) ** 2));
      r(tono, x - ancho, y + dy, ancho * 2 + 1);
    }
  }
  function estrella(tono, x, y, radio = 2) {
    r(tono, x - radio, y, radio * 2 + 1);
    r(tono, x, y - radio, 1, radio * 2 + 1);
    if (radio > 2) r(tono, x - 1, y - 1, 3, 3);
  }
  return { r, p, l, d, estrella };
}

function marco({ p, r }) {
  p('piedra', '2,0 30,0 32,2 32,46 30,48 2,48 0,46 0,2');
  p('noche', '2,1 30,1 31,2 31,46 30,47 2,47 1,46 1,2');
  for (const x of [2, 27]) for (const y of [2, 45]) {
    r('oro', x, y, 3);
    r('musgo', x + 1, y + (y === 2 ? 1 : -1));
  }
}

function cordillera({ r, p }, tono = 'lejano') {
  p(tono, '2,31 7,22 12,28 19,19 27,27 30,24 30,44 2,44');
  p('cielo', '2,33 10,28 15,34 21,27 27,31 30,28 30,44 2,44');
  r('lejano', 2, 42, 28, 2);
}

function perfil({ r, p }, x, y, sentido = 1) {
  p('plata', `${x-2},${y-2} ${x+2},${y-2} ${x+2},${y+2} ${x+1},${y+3} ${x-1},${y+3} ${x-2},${y+1}`);
  r('papel', x - 1, y - 1, 3, 2);
  r('papel', x + sentido * 2, y);
  r('noche', x + sentido, y - 1);
}

// Escenas originales a resolución nativa. Las figuras y atributos se leen primero como masas.
const escenas = [
  // El Loco · el viajero, la flor blanca y el perro al borde del precipicio.
  (a) => {
    const { r, p, l, d } = a;
    cordillera(a); d('luz', 24, 10, 4); r('papel', 23, 8, 3, 2);
    p('piedra', '2,38 11,37 20,34 24,36 20,40 17,40 15,44 2,44');
    p('oro', '2,37 11,36 21,34 24,36 13,39 2,39');
    l('vino', 6, 15, 21, 24); p('rosa', '4,14 8,13 10,17 7,20 4,18');
    p('vino', '11,22 15,19 19,20 22,25 19,30 12,33 8,29');
    p('rosa', '15,20 19,20 20,25 16,29 10,31 12,27');
    perfil(a, 17, 16); p('oro', '13,15 15,12 19,12 19,14 16,15 13,17');
    l('rubor', 19, 23, 24, 21); l('musgo', 24, 22, 25, 18);
    r('papel', 24, 17, 3, 2); r('luz', 25, 18);
    l('plata', 14, 31, 12, 35); l('papel', 18, 29, 19, 34); r('noche', 18, 35, 4);
    p('papel', '4,35 4,31 7,32 9,28 11,30 10,33 8,34 7,37 5,37');
    l('plata', 5, 33, 3, 30); r('noche', 9, 30);
  },
  // El Mago · vara elevada, altar e instrumentos.
  (a) => {
    const { r, p, l, d } = a;
    p('musgo', '2,39 5,20 7,24 8,37 24,37 26,23 29,19 30,44 2,44');
    d('piedra', 13, 10, 3, 2); d('piedra', 19, 10, 3, 2);
    r('noche', 12, 10, 2); r('noche', 18, 10, 2);
    perfil(a, 16, 17); r('vino', 13, 14, 5);
    p('vino', '11,23 14,19 18,19 22,25 22,38 10,38');
    p('rosa', '16,20 19,20 21,27 19,36 12,36 15,28');
    p('papel', '14,21 17,22 17,32 14,37 12,37 14,29');
    l('rubor', 12, 23, 8, 16); l('papel', 8, 16, 8, 9);
    l('plata', 20, 25, 23, 32); r('papel', 22, 31, 2, 2);
    r('oro', 4, 36, 24, 2); r('vino', 5, 38, 22, 6); r('rosa', 6, 39, 20);
    l('plata', 14, 34, 21, 34); r('papel', 16, 33, 1, 3);
    p('luz', '7,31 12,31 11,34 10,34 10,35 8,35'); d('oro', 24, 34, 2, 1);
    r('rubor', 5, 43, 2); r('rubor', 26, 43, 2);
  },
  // La Sacerdotisa · velo, rollo, pilares y luna creciente.
  (a) => {
    const { r, p, l, d } = a;
    r('vino', 8, 11, 16, 23);
    p('rosa', '8,11 14,11 13,19 10,26 8,31');
    p('piedra', '24,11 19,11 20,18 22,24 24,27');
    for (const [x, color, sombra] of [[4, 'piedra', 'lejano'], [24, 'plata', 'piedra']]) {
      r(color, x, 13, 4, 26); r(sombra, x + 2, 15, 2, 21);
      r(color, x - 1, 11, 6, 2); r(color, x - 1, 39, 6, 2);
    }
    p('lejano', '10,22 13,18 19,18 22,23 21,30 24,42 7,42 11,30');
    p('plata', '12,21 14,20 14,30 12,35 11,41 8,41 12,30');
    p('piedra', '17,20 20,21 21,31 23,41 16,41 17,33');
    perfil(a, 16, 16);
    p('papel', '12,15 12,12 14,12 16,9 18,12 20,12 20,15 18,14 14,14');
    r('luz', 16, 12);
    l('plata', 13, 22, 11, 29); l('rubor', 20, 23, 20, 30);
    p('papel', '12,28 21,29 20,33 11,32'); r('oro', 13, 30, 6);
    d('luz', 20, 40, 4, 3); d('piedra', 22, 38, 4, 3);
    r('lejano', 4, 43, 24);
  },
  // La Emperatriz · trono entre trigo y bosque, cetro y escudo.
  (a) => {
    const { r, p, l, d } = a;
    p('musgo', '2,34 2,12 6,9 8,14 11,7 13,14 15,31 20,31 23,10 26,7 30,15 30,44 2,44');
    p('vino', '8,19 13,16 21,16 24,20 25,39 7,39');
    p('plata', '9,21 16,20 21,24 20,31 25,38 22,41 8,41 6,37 11,29');
    p('papel', '14,21 17,21 20,25 17,33 20,39 11,39 13,33 12,27');
    perfil(a, 16, 17); r('oro', 13, 13, 7, 2); r('luz', 13, 12); r('luz', 16, 11); r('luz', 19, 12);
    l('oro', 23, 16, 21, 31); d('luz', 23, 16, 2);
    d('rosa', 24, 36, 3, 2); l('rubor', 24, 36, 24, 39); r('rubor', 23, 38, 3);
    for (const [x, y] of [[4, 34], [7, 39], [10, 35], [24, 41], [27, 36], [29, 40]]) {
      l('oro', x, y, x - 1, 43); r('luz', x, y, 1, 2);
    }
  },
  // El Emperador · montaña, trono de piedra y carneros.
  (a) => {
    const { r, p, l, d } = a;
    cordillera(a, 'piedra');
    p('piedra', '8,16 24,16 25,27 28,29 26,42 6,42 4,29 7,27');
    r('plata', 8, 18, 16); r('lejano', 7, 36, 18, 5);
    perfil(a, 16, 17); p('papel', '13,16 17,16 19,20 18,23 14,21'); r('oro', 13, 13, 7, 2);
    p('vino', '10,24 13,22 20,22 23,26 20,34 22,40 9,40 12,33');
    p('rosa', '13,23 16,24 17,29 14,34 13,39 10,39 12,32');
    r('plata', 12, 39, 3, 3); r('plata', 19, 38, 3, 4);
    l('oro', 6, 22, 9, 36); r('luz', 5, 23, 4); d('oro', 23, 29, 2);
    for (const x of [6, 25]) {
      d('plata', x, 28, 3, 2); d('lejano', x, 28, 1); r('papel', x, 30, 1, 2);
    }
  },
  // El Hierofante · gesto de bendición, cruz y dos acólitos.
  (a) => {
    const { r, p, l } = a;
    p('lejano', '5,39 5,17 11,8 21,8 27,17 27,39');
    p('noche', '9,34 9,18 13,11 19,11 23,18 23,34');
    r('piedra', 5, 14, 2, 27); r('piedra', 25, 14, 2, 27);
    p('vino', '11,23 14,19 19,19 23,26 22,36 10,36');
    p('rosa', '14,21 18,22 18,33 21,36 12,36');
    r('papel', 15, 24, 2, 10);
    perfil(a, 16, 18);
    p('oro', '12,15 13,12 14,12 14,10 17,9 19,12 20,15'); r('luz', 14, 14, 5);
    l('rubor', 12, 25, 10, 21); r('papel', 9, 18, 2, 3);
    l('oro', 23, 12, 23, 31); for (const y of [14, 16, 18]) r('luz', 21, y, 5);
    for (const x of [9, 23]) {
      perfil(a, x, 37, x > 16 ? -1 : 1); r('piedra', x-2, 38, 5, 6);
    }
    l('oro', 13, 42, 18, 39); l('plata', 18, 42, 13, 39);
  },
  // Los Enamorados · dos figuras, árbol y ángel.
  (a) => {
    const { r, p, l, d } = a;
    cordillera(a); d('oro', 16, 12, 7, 6);
    p('vino', '16,23 11,20 6,20 3,15 3,10 9,12 13,15 19,15 23,12 29,10 28,16 24,21 20,21');
    l('rosa', 4, 12, 12, 18); l('rubor', 27, 12, 21, 18);
    perfil(a, 16, 14); p('papel', '14,16 18,16 19,19 17,23 13,22');
    l('plata', 15, 17, 9, 20); l('plata', 17, 17, 23, 20);
    for (const [x, tono] of [[8, 'rubor'], [24, 'papel']]) {
      perfil(a, x, 29, x < 16 ? 1 : -1);
      p(tono, `${x-1},31 ${x+2},31 ${x+3},37 ${x+2},42 ${x-2},42 ${x-1},37 ${x-2},34`);
      l('piedra', x, 36, x, 42);
    }
    l('musgo', 4, 27, 4, 41); r('oro', 2, 29, 4, 2); r('rosa', 5, 28);
    l('rubor', 10, 33, 13, 36); l('papel', 22, 33, 19, 35);
  },
  // El Carro · dos esfinges enfrentadas bajo el dosel.
  (a) => {
    const { r, p, l, d, estrella } = a;
    p('lejano', '2,30 2,22 5,22 5,18 7,18 7,23 25,23 25,17 28,17 28,22 30,22 30,42 2,42');
    p('piedra', '6,13 10,9 23,9 27,13 27,16 6,16');
    estrella('luz', 12, 12, 1); estrella('papel', 22, 12, 1); r('plata', 7, 16, 1, 19); r('plata', 25, 16, 1, 19);
    perfil(a, 16, 20); r('oro', 13, 16, 7, 2);
    p('vino', '9,27 13,22 19,22 24,27 23,34 9,34'); r('rubor', 12, 24, 8, 3);
    p('piedra', '6,29 26,29 24,37 8,37'); r('oro', 8, 30, 16);
    d('noche', 8, 37, 3, 2); d('noche', 23, 37, 3, 2);
    for (const [x, claro, sombra] of [[8, 'plata', 'lejano'], [23, 'papel', 'piedra']]) {
      d(sombra, x, 41, 5, 2); r(claro, x - 4, 36, 4, 5); r(claro, x - 3, 35, 3);
      r('noche', x - 2, 37); r(claro, x - 2, 42, 6);
    }
  },
  // La Fuerza · una mujer contiene con calma la boca del león.
  (a) => {
    const { r, p, l, d } = a;
    cordillera(a, 'musgo');
    d('piedra', 12, 10, 3, 2); d('piedra', 18, 10, 3, 2);
    r('noche', 11, 10, 2); r('noche', 17, 10, 2);
    perfil(a, 14, 17); r('oro', 11, 14, 7);
    p('plata', '10,23 13,20 17,20 18,27 17,32 21,42 6,42 11,30');
    p('papel', '13,21 16,21 16,28 14,34 16,41 9,41 12,33');
    r('musgo', 10, 29, 7, 2); r('rosa', 13, 29, 3);
    l('rubor', 16, 22, 23, 27); l('papel', 13, 24, 22, 30);
    p('vino', '17,35 18,30 21,25 26,24 29,28 28,34 25,37 29,39 27,42 18,42');
    p('oro', '23,26 26,25 28,28 26,30 24,30 23,32 21,30');
    r('noche', 26, 27); r('luz', 22, 29, 3); l('rosa', 27, 34, 29, 32);
  },
  // El Ermitaño · un anciano alza su farol en una cumbre.
  (a) => {
    const { r, p, l, estrella } = a;
    cordillera(a);
    p('piedra', '2,39 8,34 16,38 22,33 29,36 30,44 2,44');
    p('lejano', '9,24 12,17 16,13 20,15 22,21 20,28 24,39 18,43 6,42');
    p('plata', '16,14 19,15 19,20 16,26 17,31 15,40 9,40 13,28 13,22');
    p('papel', '18,18 22,18 22,20 21,20 20,24 17,22'); r('noche', 20, 18);
    l('oro', 10, 21, 8, 42); l('plata', 18, 25, 25, 21);
    r('piedra', 24, 14, 6, 7); r('vino', 25, 15, 4, 5);
    estrella('luz', 27, 17, 2); r('papel', 27, 17);
  },
  // La Rueda de la Fortuna · rueda, esfinge y criaturas en las cuatro esquinas.
  (a) => {
    const { r, p, l, d } = a;
    for (const [x,y] of [[6,10],[25,10],[6,38],[25,38]]) {
      p('lejano', `${x-4},${y-2} ${x},${y-1} ${x+4},${y-2} ${x+3},${y+3} ${x},${y+4} ${x-3},${y+3}`);
      r('plata', x-2, y+1, 5, 2); r('piedra', x, y+1, 1, 2);
    }
    d('vino', 16, 25, 10, 11); d('oro', 16, 25, 9, 10); d('noche', 16, 25, 7, 8);
    for (const [x,y] of [[16,17],[21,19],[23,25],[21,31],[16,33],[11,31],[9,25],[11,19]]) l('piedra', 16, 25, x, y);
    d('rosa', 16, 25, 3); d('luz', 16, 25, 1);
    p('plata', '10,15 12,10 15,11 16,8 18,8 19,12 22,14 21,16 11,16');
    r('papel', 17, 10, 2); l('papel', 19, 12, 23, 8);
    l('musgo', 8, 23, 5, 29); l('musgo', 5, 29, 7, 33); r('rosa', 24, 27, 3, 2);
  },
  // Justicia · una figura entre columnas sostiene espada y balanza.
  (a) => {
    const { r, p, l } = a;
    r('vino', 7, 9, 18, 31); p('rosa', '8,9 14,9 13,18 8,24');
    r('piedra', 4, 10, 3, 32); r('plata', 25, 10, 3, 32);
    r('lejano', 3, 41, 26, 2); r('plata', 9, 38, 14, 2);
    perfil(a, 16, 18); r('oro', 13, 14, 7, 2); r('papel', 16, 14);
    p('vino', '10,23 13,20 20,20 22,27 22,39 9,39');
    p('rosa', '13,21 17,22 17,28 14,33 15,39 10,39 12,31');
    p('oro', '16,22 19,22 20,29 18,38 15,38 16,32');
    l('rubor', 12, 23, 9, 26); r('papel', 8, 12, 2, 15); r('oro', 6, 23, 6);
    l('papel', 20, 23, 23, 25); l('oro', 23, 19, 23, 26); r('luz', 19, 21, 9);
    for (const x of [19, 26]) {
      l('oro', x, 22, x-1, 26); l('oro', x, 22, x+1, 26); r('luz', x-1, 26, 3);
    }
  },
  // El Colgado · del travesaño vivo cuelga una figura, con una pierna cruzada.
  (a) => {
    const { r, p, l, d } = a;
    l('piedra', 5, 8, 7, 41); l('piedra', 26, 8, 24, 41);
    r('musgo', 5, 9, 22, 2); r('oro', 7, 8, 19);
    p('musgo', '4,8 5,5 8,4 7,8'); p('oro', '25,8 26,5 29,4 28,8');
    l('plata', 16, 10, 16, 14); r('luz', 15, 13, 3, 2);
    p('vino', '15,14 18,14 18,23 20,26 17,29 13,27 15,22');
    p('rosa', '16,14 17,15 17,23 16,25 15,24'); l('rubor', 13, 26, 9, 21); l('rosa', 9, 21, 15, 20);
    p('plata', '13,25 18,25 20,28 20,33 17,35 13,34 11,31');
    l('piedra', 12, 27, 10, 32); l('piedra', 19, 28, 21, 32);
    d('oro', 16, 37, 6, 5); d('noche', 16, 37, 5, 4);
    p('papel', '13,34 18,34 19,37 18,40 15,41 13,38'); r('noche', 15, 37); r('vino', 13, 39, 4, 2);
  },
  // La Muerte · jinete, bandera blanca y sol distante.
  (a) => {
    const { r, p, l, d } = a;
    d('luz', 25, 19, 3); r('piedra', 21, 12, 2, 12); r('piedra', 28, 12, 2, 12);
    p('lejano', '2,33 9,28 16,29 24,24 30,28 30,44 2,44');
    p('plata', '4,36 6,29 12,27 17,29 21,27 24,22 27,24 26,28 29,31 27,34 24,32 21,37 10,38 7,43 4,43');
    p('papel', '7,31 12,28 18,31 23,27 24,24 26,26 27,30 23,30 19,34 12,35 7,37');
    l('piedra', 20, 36, 22, 41); l('plata', 22, 40, 26, 38); r('noche', 26, 28);
    p('noche', '10,21 13,18 17,20 20,28 18,33 13,32 12,28 8,26');
    l('piedra', 13, 21, 16, 29); d('papel', 15, 17, 3, 3);
    r('noche', 14, 17); r('noche', 17, 17); r('piedra', 15, 19, 3);
    l('oro', 9, 8, 9, 26); p('vino', '9,8 15,6 22,8 21,14 16,13 10,15');
    d('papel', 16, 10, 2); r('oro', 16, 10);
  },
  // La Templanza · un ángel vierte de copa a copa junto a la ribera.
  (a) => {
    const { r, p, l, d } = a;
    cordillera(a, 'musgo'); r('piedra', 3, 40, 26, 2);
    l('plata', 4, 43, 14, 43); l('luz', 22, 41, 29, 41);
    p('vino', '13,29 8,24 4,19 4,13 8,15 11,20 17,24 22,19 27,13 28,18 24,25 19,31');
    l('rosa', 5, 16, 13, 26); l('rubor', 26, 17, 20, 25);
    d('oro', 16, 13, 5); perfil(a, 16, 15);
    p('plata', '12,22 15,18 19,19 22,25 20,32 24,39 20,42 9,41 12,34');
    p('papel', '15,20 18,19 18,27 16,34 19,39 12,40 14,31');
    p('vino', '15,22 18,22 16,25'); l('rubor', 13, 23, 9, 26); l('plata', 20, 23, 22, 31);
    p('oro', '5,24 11,24 10,27 6,27'); p('oro', '19,30 25,30 24,33 20,33');
    l('papel', 10, 25, 14, 27); l('plata', 14, 27, 20, 30);
  },
  // El Diablo · figura alada sobre un pedestal y dos personas encadenadas.
  (a) => {
    const { r, p, l, estrella } = a;
    p('lejano', '7,37 9,27 24,27 26,37 25,43 7,43');
    p('vino', '4,13 9,15 13,19 20,19 25,15 29,13 28,24 24,22 23,28 20,29 12,29 8,23 5,24');
    l('rosa', 5, 14, 10, 22); l('rosa', 28, 14, 23, 22);
    p('piedra', '10,20 13,17 19,17 23,21 20,25 21,30 12,30 13,24');
    p('plata', '12,15 11,8 14,11 16,13 18,12 22,8 21,15 19,19 14,19');
    r('noche', 13, 15); r('noche', 19, 15); r('papel', 16, 17);
    estrella('rubor', 16, 8, 2); l('oro', 21, 22, 24, 31); r('rosa', 23, 30, 3, 2);
    for (const x of [9, 23]) {
      perfil(a, x, 34, x < 16 ? 1 : -1);
      p('rubor', `${x-2},36 ${x+2},36 ${x+3},40 ${x+2},44 ${x-2},44`);
      l('piedra', x, 36, 16, 41);
    }
    r('oro', 16, 41);
  },
  // La Torre · relámpago, corona arrancada y figuras que caen.
  (a) => {
    const { r, p, l, estrella } = a;
    p('lejano', '2,42 8,33 13,38 21,36 30,42 30,44 2,44');
    p('piedra', '11,43 12,20 9,17 9,14 21,14 21,18 19,20 21,43');
    p('plata', '11,16 15,16 15,40 13,43 11,43 12,20'); r('noche', 16, 22, 2, 4); r('noche', 15, 31, 2, 3);
    l('lejano', 13, 28, 17, 28); l('lejano', 17, 36, 20, 36);
    p('luz', '26,3 22,9 25,9 17,19 19,12 15,12 21,4');
    l('papel', 25, 4, 17, 16);
    p('oro', '7,10 8,6 10,8 12,5 13,8 16,7 14,12'); r('papel', 9, 9, 5);
    for (const [x,y] of [[20,17],[22,14],[24,18],[10,20],[19,9]]) estrella('rosa', x, y, 1);
    p('vino', '3,21 7,22 8,28 6,32 3,27'); l('rosa', 5, 23, 8, 27);
    r('papel', 5, 30, 2, 2); l('plata', 4, 23, 3, 19); l('plata', 6, 24, 8, 21);
    p('rosa', '24,27 27,25 29,30 27,35 24,33'); l('rubor', 26, 27, 28, 31);
    r('papel', 25, 34, 2, 2); l('plata', 25, 29, 23, 26); l('plata', 28, 29, 29, 26);
  },
  // La Estrella · dos cántaros, una figura arrodillada y ocho estrellas.
  (a) => {
    const { r, p, l, estrella } = a;
    p('musgo', '2,34 8,33 16,36 20,33 30,30 30,44 2,44');
    p('piedra', '2,37 10,36 17,39 23,41 22,44 2,44');
    estrella('luz', 16, 11, 4); r('papel', 16, 11);
    for (const [x,y] of [[5,11],[9,7],[22,7],[27,13],[6,19],[23,19],[26,8]]) estrella('plata', x, y, 1);
    perfil(a, 17, 23, -1); r('oro', 16, 20, 4, 2);
    p('rubor', '15,25 19,24 22,30 21,34 17,35 19,38 17,40 11,40 11,38 15,36 15,31');
    p('papel', '15,25 17,25 18,30 16,34 15,33'); l('papel', 16, 27, 9, 32); l('rubor', 20, 27, 26, 31);
    p('vino', '7,30 10,32 8,36 5,34'); p('vino', '25,29 28,30 29,34 26,35');
    l('papel', 7, 34, 5, 40); l('plata', 27, 34, 25, 39);
    l('plata', 3, 41, 9, 41); l('oro', 24, 40, 29, 40);
  },
  // La Luna · torres, perro y lobo, sendero y crustáceo.
  (a) => {
    const { r, p, l, d } = a;
    d('oro', 16, 12, 8, 7); d('luz', 14, 12, 6, 6); d('oro', 18, 11, 4, 5);
    p('plata', '17,8 17,11 19,12 17,13 17,16 15,15 15,9'); r('noche', 16, 11);
    for (const x of [4,24]) {
      r('piedra', x, 19, 4, 13); r('plata', x, 18, 5, 2); r('noche', x+1, 22, 1, 3);
    }
    p('musgo', '2,33 9,30 16,32 23,30 30,33 30,44 2,44');
    p('oro', '14,32 17,30 21,32 17,36 19,40 14,42 11,41 15,37 13,35');
    p('plata', '4,35 5,30 8,29 9,26 11,24 12,25 11,30 10,34 8,35 6,39 5,39');
    p('vino', '28,35 27,31 24,30 23,25 21,24 20,27 22,30 22,34 24,35 25,39 27,39');
    r('papel', 10, 26); r('rubor', 21, 26);
    r('lejano', 2, 42, 28, 2); d('rosa', 16, 42, 2, 1); l('rubor', 15, 42, 13, 40); l('rubor', 17, 42, 19, 40);
  },
  // El Sol · niño, caballo blanco y campo de girasoles.
  (a) => {
    const { r, p, l, d, estrella } = a;
    d('oro', 17, 15, 9, 8); d('luz', 17, 15, 7, 6);
    for (const [x,y] of [[17,5],[24,7],[28,14],[26,21],[9,21],[6,14],[9,7]]) estrella('oro', x, y, 1);
    r('piedra', 14, 14); r('piedra', 19, 14); r('oro', 16, 17, 4);
    r('musgo', 2, 34, 28, 10);
    for (const x of [5,11,22,27]) {
      d('oro', x, 31, 2, 2); r('vino', x, 31); r('oro', x, 33, 1, 5);
    }
    p('plata', '4,39 7,35 16,34 21,32 23,28 26,29 26,32 29,35 26,37 24,35 21,39 12,40 9,44 7,44');
    p('papel', '6,38 9,35 16,35 22,33 24,29 26,31 26,34 22,35 20,38 11,39');
    l('plata', 19, 39, 22, 43); r('noche', 25, 31);
    perfil(a, 15, 28); p('rubor', '12,30 17,30 18,34 15,36 11,34'); l('papel', 16, 31, 20, 29);
    l('piedra', 11, 24, 12, 34); p('rosa', '4,24 8,22 12,22 12,28 8,27 4,29');
  },
  // El Juicio · trompeta del ángel y figuras que emergen.
  (a) => {
    const { r, p, l, d } = a;
    cordillera(a);
    p('vino', '4,12 9,14 14,19 19,18 24,14 28,10 27,19 23,23 20,23 17,25 11,22 7,20');
    l('rubor', 26, 14, 21, 21); l('rosa', 5, 14, 12, 20);
    d('oro', 15, 12, 5); perfil(a, 15, 13);
    p('papel', '12,16 17,16 18,21 15,25 11,22'); l('plata', 15, 17, 20, 18);
    l('luz', 17, 15, 26, 21); p('oro', '23,19 28,18 29,24 25,23'); r('papel', 21, 21, 4, 5);
    r('vino', 22, 22, 1, 3); r('vino', 21, 23, 3);
    for (const [x,y,tono] of [[7,35,'plata'],[16,31,'papel'],[25,35,'rubor']]) {
      perfil(a, x, y); r(tono, x-1, y+2, 3, 6);
      l(tono, x-1, y+3, x-4, y-2); l(tono, x+1, y+3, x+4, y-2);
      r('piedra', x-4, y+7, 9, 2);
    }
  },
  // El Mundo · figura danzante, guirnalda y los cuatro testigos.
  (a) => {
    const { r, p, l, d } = a;
    d('musgo', 16, 24, 11, 18); d('noche', 16, 24, 9, 15);
    for (const [x,y] of [[14,7],[20,8],[24,12],[26,19],[26,27],[23,36],[17,41],[12,40],[8,36],[6,30],[5,23],[7,14],[10,9]]) {
      p('oro', `${x-2},${y} ${x},${y-2} ${x+2},${y-1} ${x+1},${y+1}`);
    }
    r('rosa', 14, 8, 5); r('rosa', 14, 40, 5);
    perfil(a, 16, 16, -1);
    p('rubor', '14,18 18,18 19,23 17,27 17,30 14,31 12,28 14,24');
    p('papel', '15,19 17,19 17,23 15,25 14,24');
    l('papel', 15, 20, 10, 24); l('rubor', 18, 20, 22, 26);
    l('plata', 10, 20, 10, 25); l('papel', 22, 24, 22, 29);
    l('papel', 14, 30, 15, 34); l('rubor', 17, 29, 19, 32); l('rubor', 19, 32, 14, 35);
    l('rosa', 12, 23, 19, 27); l('vino', 19, 27, 12, 33);
    for (const [x,y] of [[4,7],[27,7],[4,39],[27,39]]) {
      d('piedra', x, y, 2, 2); r('papel', x, y); r('plata', x - 1, y + 1, 3);
    }
  },
];

export const LAMINAS_TAROT = Object.freeze(escenas.map((_, id) => id));

function componer(cara, invertida, ancho) {
  const salida = superficie(ancho, Math.round(ancho * 1.5));
  const ctx = salida.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  if (invertida) {
    ctx.translate(salida.width, salida.height);
    ctx.scale(-1, -1);
  }
  ctx.drawImage(cara, 0, 0, salida.width, salida.height);
  return salida;
}

function paletaVigente() {
  return leerPaleta(document.querySelector('.herbario') ?? document.documentElement);
}

export function ilustrarArcano(id, invertida, ancho = ANCHO_TAROT, paleta = paletaVigente()) {
  const clave = [id, invertida, ancho, ...paleta.bg, ...paleta.brand, ...paleta.spark, ...paleta.ink].join(':');
  if (rasteres.has(clave)) return rasteres.get(clave);
  let raster;
  if (invertida || ancho !== ANCHO_TAROT) {
    raster = componer(ilustrarArcano(id, false, ANCHO_TAROT, paleta), invertida, ancho);
  } else {
    raster = superficie(ANCHO_TAROT, ALTO_TAROT);
    const dibujo = pincel(raster.getContext('2d'), paleta);
    marco(dibujo);
    dibujo.r('cielo', 2, 4, 28, 40);
    escenas[id](dibujo);
  }
  if (rasteres.size >= 192) rasteres.delete(rasteres.keys().next().value);
  rasteres.set(clave, raster);
  return raster;
}

export function reversoArcano(paleta = paletaVigente()) {
  const raster = superficie(ANCHO_TAROT, ALTO_TAROT);
  const ctx = raster.getContext('2d');
  const dibujo = pincel(ctx, paleta);
  marco(dibujo);
  const { r, p, l, d } = dibujo;
  for (const girar of [false, true]) {
    ctx.save();
    if (girar) {
      ctx.translate(ANCHO_TAROT, ALTO_TAROT);
      ctx.scale(-1, -1);
    }
    l('musgo', 9, 34, 15, 23); l('oro', 15, 23, 11, 12); l('oro', 11, 12, 14, 8);
    p('musgo', '12,17 6,15 7,12 10,13'); p('oro', '12,15 14,11 19,10 18,13');
    p('musgo', '13,23 8,21 7,18 11,19'); p('oro', '14,24 19,21 22,21 20,24');
    d('vino', 14, 8, 3, 2); r('rosa', 13, 7, 3); r('luz', 14, 8);
    ctx.restore();
  }
  p('piedra', '16,18 22,24 16,30 10,24');
  p('vino', '16,20 20,24 16,28 12,24');
  r('rubor', 14, 23, 4, 2); r('luz', 15, 22, 2, 4);
  return raster;
}
