import { superficie, pintarMarco } from '../interfazPixel.js';

const tinta = '#101110';
const hueso = '#e6d6a8';
const ocre = '#d19a53';
const musgo = '#657755';
const agua = '#4f7883';
const oxido = '#a65046';
const sombra = '#393c47';
const piel = '#c88863';
const lino = '#b8a989';
const cobre = '#9c7556';
const hoja = '#899467';
const aguaClara = '#91aab0';
const terracota = '#ce7562';
const luz = '#f1deb5';

const tonosGrabado = ['#101110', '#343531', '#777467', '#c8c2af', '#eee9d9'];
const tintasGrabado = new Map();

function tintaGrabada(color) {
  if (!tintasGrabado.has(color)) {
    const rgb = [...color.slice(1).matchAll(/../g)].map(([canal]) => parseInt(canal, 16));
    const luma = rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722;
    const nivel = [40, 91, 142, 188].filter(umbral => luma >= umbral).length;
    tintasGrabado.set(color, tonosGrabado[nivel]);
  }
  return tintasGrabado.get(color);
}

// Polígonos trazados directamente por centro de píxel, sin antialiasing.
function mancha(ctx, color, puntos) {
  const escala = ctx.canvas.width / 48;
  const vertices = puntos.split(' ').map(punto => punto.split(',').map(valor => Math.round(Number(valor) * escala)));
  ctx.fillStyle = color;
  for (let y = 3; y < ctx.canvas.height - 3; y++) {
    const cruces = [];
    for (let i = 0; i < vertices.length; i++) {
      const [x1, y1] = vertices[i];
      const [x2, y2] = vertices[(i + 1) % vertices.length];
      if ((y1 > y + .5) === (y2 > y + .5)) continue;
      cruces.push(x1 + (y + .5 - y1) * (x2 - x1) / (y2 - y1));
    }
    cruces.sort((a, b) => a - b);
    for (let i = 0; i < cruces.length; i += 2) {
      const x = Math.ceil(cruces[i] - .5);
      ctx.fillRect(x, y, Math.ceil(cruces[i + 1] - .5) - x, 1);
    }
  }
}

const escenas = {

  1(p, r) {
    r('#4c4139', 3, 3, 42, 66);
    p(musgo, '3,57 12,52 20,56 31,53 45,57 45,69 3,69');
    p(oxido, '20,24 16,21 12,10 15,10 20,17 25,22 30,23 34,27 37,39 34,41 30,34 32,60 13,61 18,41');
    p(hueso, '23,25 26,25 28,44 24,53 19,55 20,40');
    p(piel, '22,16 28,16 30,19 28,24 23,25 21,21');
    r(tinta, 22, 15, 7, 3); r(tinta, 27, 19, 1, 1);
    r(hueso, 12, 6, 2, 8); r(piel, 13, 11, 3, 3);
    r(piel, 34, 40, 2, 4);
    r(sombra, 8, 47, 33, 4); r(ocre, 8, 46, 33, 2);
    r(lino, 11, 51, 2, 13); r(lino, 36, 51, 2, 13);
    r(hueso, 12, 43, 4, 3); r(ocre, 20, 44, 3, 2);
    r(agua, 27, 44, 5, 1); r(hueso, 34, 43, 3, 2);
  },
  3(p, r) {
    r('#383f39', 3, 3, 42, 66);
    p('#495845', '3,31 7,10 12,22 16,8 20,34 31,29 35,9 39,19 43,12 45,46 3,51');
    p(musgo, '3,39 8,27 11,33 14,29 17,41 32,42 34,34 38,28 39,35 43,28 45,33 45,56 3,59');
    p(oxido, '13,29 35,25 39,55 11,61 9,52');
    p(hueso, '18,24 30,23 33,28 33,36 28,40 39,55 36,62 12,61 14,55 20,41 15,35');
    p(lino, '22,28 27,34 24,48 33,57 21,59 18,55 23,43');
    p(piel, '21,15 27,15 29,19 27,24 22,24 19,20');
    p(ocre, '18,16 18,11 21,13 24,9 26,12 30,10 29,16');
    r(tinta, 25, 18, 1, 1); r(ocre, 35, 25, 1, 13); r(hueso, 34, 24, 3, 3);
    for (const [x,y] of [[6,54],[9,61],[15,58],[40,57],[43,62],[32,63],[20,65]]) {
      r(ocre, x, y, 1, 69 - y); r(ocre, x - 1, y + 1, 3, 2);
    }
  },
  4(p, r) {
    r('#4e3d3b', 3, 3, 42, 66);
    p(ocre, '3,35 11,13 20,31 34,9 44,28 45,58 3,59');
    p(sombra, '12,20 35,20 35,45 40,48 40,63 9,63 9,47 12,44');
    p(oxido, '19,25 29,25 34,29 36,42 33,45 32,59 14,59 16,42 12,41 15,30');
    p(piel, '20,17 27,17 29,22 27,27 21,28 18,23');
    p(hueso, '18,22 21,24 26,24 29,22 28,29 24,34 20,30');
    p(ocre, '18,18 18,13 21,15 23,11 26,15 30,12 29,18');
    r(hueso, 10, 30, 1, 17); r(ocre, 9, 28, 3, 4);
    r(piel, 10, 36, 5, 3); r(ocre, 31, 36, 5, 4);
    for (const x of [10,34]) {
      r(lino, x, 44, 6, 5); r(tinta, x + 1, 45, 2, 2); r(tinta, x + 4, 46, 1, 1);
    }
    r(tinta, 19, 61, 15, 2);
  },
  9(p, r) {
    p('#2b2930', '4,26 10,25 17,28 21,34 21,45 17,51 10,52 3,48 3,30');
    p('#494038', '7,31 14,31 19,35 19,43 15,49 7,49 3,45 3,36');
    p(sombra, '3,57 13,39 18,48 26,32 39,49 45,51 45,69 3,69');
    p(lino, '3,60 12,56 19,58 29,53 37,58 45,55 45,62 3,65');
    p('#68717a', '26,16 32,16 36,24 34,30 39,49 42,59 24,60 20,57 26,43 24,29 23,23');
    p(sombra, '32,23 34,29 31,34 34,44 31,54 39,58 27,59 23,56 28,44 27,32');
    p(piel, '24,22 29,22 29,27 26,29 22,27 22,25');
    p(hueso, '22,26 27,27 28,31 24,35 22,33 23,29');
    p('#68717a', '25,31 22,30 15,35 10,32 9,35 16,40 24,37');
    r(ocre, 35, 34, 2, 27); r(piel, 33, 36, 4, 3);
    r(piel, 10, 31, 4, 3); r(ocre, 10, 33, 1, 5);
    r('#544737', 6, 37, 9, 10); r(ocre, 7, 38, 7, 8); r(hueso, 9, 39, 3, 5);
    r(hueso, 8, 41, 5, 1);
  },
  13(p, r) {
    r('#47575a', 3, 3, 42, 66);
    p(ocre, '28,48 31,43 36,42 40,46 42,51 28,51');
    r(sombra, 27, 38, 3, 14); r(sombra, 42, 37, 2, 14);
    p(musgo, '3,54 16,57 28,52 45,51 45,69 3,69');
    p(hueso, '10,47 17,43 26,45 29,39 33,36 36,36 39,43 37,46 33,44 31,52 26,58 28,64 26,66 23,60 22,55 15,55 12,63 9,65 10,60 10,54 6,55');
    p(lino, '11,51 18,49 25,51 31,44 28,53 24,55 15,55 13,61 10,63');
    p(tinta, '18,31 24,28 28,31 28,38 26,43 29,47 25,51 20,48 22,42 16,40');
    p(hueso, '19,22 25,22 27,25 26,29 23,31 20,29 18,26');
    r(tinta, 22, 25, 3, 2); r(sombra, 24, 28, 2, 1);
    r(lino, 10, 10, 1, 41);
    p(tinta, '10,12 23,11 31,14 28,20 18,18 10,21');
    r(hueso, 17, 14, 3, 3); r(hueso, 18, 13, 1, 5);
    r(tinta, 35, 39, 1, 1);
  },
  14(p, r) {
    r('#344a47', 3, 3, 42, 66);
    p(musgo, '3,46 16,38 30,45 45,38 45,69 3,69');
    p(agua, '3,55 13,53 25,57 34,55 33,61 26,66 45,67 45,69 3,69');
    p(oxido, '21,27 15,23 7,13 7,27 12,38 20,39 28,35 35,35 41,25 42,16 35,23 29,24');
    p(hueso, '19,25 28,24 31,31 30,42 35,55 30,59 16,59 13,56 18,45 18,37');
    p(lino, '22,34 25,43 23,51 29,57 20,57 21,47');
    p(ocre, '19,15 22,12 27,12 31,15 31,21 28,24 21,24 18,20');
    p(piel, '21,16 27,16 28,20 25,24 22,23 20,20');
    r(ocre, 28, 27, 4, 3); r(ocre, 15, 35, 5, 3);
    p(agua, '28,30 29,31 20,36 18,36 22,33');
    r(piel, 17, 59, 4, 3); r(piel, 28, 59, 4, 2);
  },
  15(p, r) {
    p(sombra, '8,18 16,20 23,25 33,20 40,18 42,28 39,37 35,32 30,34 36,43 12,43 18,33 13,31 8,37 6,28');
    p(oxido, '19,14 17,8 21,10 24,15 27,15 31,9 33,8 32,17 29,23 29,29 33,37 27,44 19,44 16,39 21,29 21,23');
    p(lino, '20,18 28,18 29,21 25,27 22,25');
    r(tinta, 21, 19, 2, 1); r(tinta, 26, 19, 2, 1);
    p(oxido, '20,27 14,27 12,22 10,23 11,31 19,35');
    r(sombra, 18, 43, 13, 18); r(tinta, 21, 45, 7, 13);
    for (const x of [11,36]) {
      r(piel, x - 2, 45, 5, 5);
      p(piel, (x-2)+',50 '+(x+2)+',50 '+(x+4)+',57 '+(x+1)+',60 '+(x+1)+',65 '+(x-1)+',65 '+(x-1)+',59 '+(x-3)+',62 '+(x-4)+',61');
      r(oxido, x - 1, 44, 3, 1); r(lino, x - 2, 51, 5, 1);
    }
    r(lino, 14, 53, 6, 1); r(lino, 29, 53, 5, 1);
  },
  17(p, r) {
    p('#293441', '20,4 28,4 34,9 36,15 32,20 30,23 22,25 15,21 12,16 15,9');
    p('#394757', '22,7 27,7 32,11 33,16 28,21 23,22 17,19 16,14 18,10');
    p(sombra, '3,48 12,41 21,43 29,37 45,44 45,69 3,69');
    p(agua, '3,56 12,52 21,56 30,57 25,61 32,63 22,69 3,69');
    p(ocre, '24,5 26,11 31,13 26,15 24,21 22,15 17,13 22,11');
    r(hueso, 23, 12, 3, 3);
    for (const [x,y] of [[8,10],[10,19],[15,24],[33,25],[37,10],[40,21],[8,30]]) {
      r(lino, x, y - 1, 1, 3); r(lino, x - 1, y, 3, 1);
    }
    p(piel, '25,38 29,35 34,37 34,44 31,49 37,52 39,57 35,59 25,59 23,57 29,54 26,50 23,48 21,46 16,48 14,46 21,42');
    p(ocre, '26,32 30,29 34,31 36,35 34,41 31,41 32,36 27,37 25,35');
    r(tinta, 28, 34, 1, 1);
    p(piel, '31,42 34,43 38,48 40,51 38,53 34,50 29,46');
    p(hueso, '11,46 15,45 17,49 14,52 11,51');
    p(hueso, '37,50 42,51 43,55 40,58 37,56');
    p(agua, '12,50 13,51 11,57 9,58 9,56');
    p(agua, '41,55 43,55 42,61 39,64 37,64 39,61');
  },
};

// Luces y pliegues siguiendo la forma, añadidos después de las masas principales.
const detalles = {
  1(p, r) {
    p('#ce7562', '18,29 20,29 19,36 17,39 16,37');
    p('#744039', '27,29 29,28 31,34 33,37 31,37 28,34');
    r(ocre, 17, 53, 1, 6); r(oxido, 27, 50, 1, 8);
    r(ocre, 14, 42, 2, 1); r(hueso, 22, 43, 2, 1); r(agua, 32, 43, 2, 1);
    r(piel, 24, 22, 3, 1);
    r(luz, 12, 6, 1, 4);
    p(cobre, '9,48 40,48 38,50 11,50');
    p(hoja, '38,31 41,26 44,25 43,29 41,32 40,37 39,37 40,32');
    p(hoja, '4,49 5,42 9,39 10,40 7,45 6,50');
  },
  3(p, r) {
    r(hueso, 20, 13, 1, 1); r(hueso, 24, 11, 1, 1); r(hueso, 27, 13, 1, 1);
    p('#9f785f', '24,37 25,39 23,47 22,48 23,42');
    p('#f1deb5', '24,48 29,52 35,55 34,56 28,54 25,52');
    p('#bd6e55', '15,31 17,32 16,40 14,44 13,42');
    r(ocre, 27, 64, 1, 4); r(lino, 29, 59, 2, 1);
    p(hoja, '5,59 5,55 9,56 12,61 12,65 10,64 8,60');
    p(hoja, '39,64 39,60 41,56 45,54 44,59 41,65');
    r(hueso, 35, 25, 1, 7);
  },
  4(p, r) {
    p('#bd6e55', '15,32 17,30 17,37 15,40 14,38');
    p('#7e3e3e', '27,34 29,35 28,45 31,54 30,57 26,54 25,47');
    r(sombra, 21, 20, 1, 1); r(sombra, 26, 20, 1, 1);
    r(lino, 22, 27, 4, 1); r(lino, 23, 29, 2, 1);
    r(hueso, 10, 27, 1, 5); r(ocre, 9, 29, 3, 1);
    r(ocre, 34, 47, 1, 2); r(ocre, 14, 47, 1, 2);
    p(cobre, '3,35 11,14 16,23 12,20 8,33');
    p(cobre, '35,11 44,28 45,39 40,31');
    r(lino, 11, 59, 6, 1);
    r(cobre, 34, 59, 5, 1);
  },
  9(p, r) {
    p('#91928d', '26,18 29,17 32,19 31,20 28,19 25,22');
    p('#8b8d84', '23,32 25,33 23,36 14,39 13,38 19,36');
    p('#595d68', '30,39 30,46 27,55 25,54 28,48');
    r(hueso, 10, 40, 1, 3); r(ocre, 34, 55, 1, 4);
    r('#787675', 12, 60, 4, 1); r('#787675', 31, 61, 6, 1);
    p(cobre, '7,42 7,39 8,38 13,38 14,40 14,42 13,42 13,40 8,40 8,42');
    r(luz, 10, 40, 2, 4);
    p(cobre, '4,61 11,57 16,58 12,59 7,62');
  },
  13(p, r) {
    r('#6d7c75', 7, 42, 4, 1); r('#6d7c75', 38, 53, 5, 1);
    p('#535660', '18,32 22,31 22,34 19,36 18,36');
    r(lino, 21, 33, 3, 1); r(lino, 19, 36, 4, 1); r(lino, 20, 38, 4, 1);
    r(tinta, 20, 25, 1, 1); r(hueso, 22, 29, 2, 1);
    p('#9a8d75', '14,53 18,53 23,54 22,55 16,55');
    r(ocre, 35, 44, 2, 1); r(lino, 36, 41, 1, 1);
    p(hoja, '30,66 33,60 34,57 35,57 35,60 39,58 40,59 35,63 34,67');
    r(hueso, 38, 56, 2, 2);
    r(luz, 18, 13, 1, 3);
  },
  14(p, r) {
    p('#c46e59', '8,18 12,24 15,25 16,27 12,27 9,24');
    p('#c46e59', '37,25 40,20 39,27 36,30 33,31 33,29');
    p('#f1deb5', '19,46 21,48 19,54 17,55 17,53');
    r(tinta, 24, 18, 1, 1); r(tinta, 26, 18, 1, 1);
    r(hueso, 29, 27, 2, 1); r(hueso, 16, 35, 3, 1);
    r('#71909b', 9, 60, 5, 1); r('#71909b', 15, 63, 6, 1);
    p(terracota, '10,28 13,31 16,32 17,34 14,34 11,32');
    p(terracota, '33,33 36,32 39,29 38,32 35,34');
    p(aguaClara, '28,30 28,31 23,34 20,35 21,34 25,32');
    p(hoja, '36,61 36,55 38,52 39,52 38,57 41,54 42,55 38,60 38,62');
  },
  15(p, r) {
    p('#6a6370', '8,20 14,22 19,26 17,27 13,24 9,24');
    p('#6a6370', '32,24 38,20 40,22 40,24 37,23 34,26');
    p('#cd7760', '21,30 28,30 29,32 26,33 22,32');
    r(hueso, 23, 22, 3, 1); r(ocre, 17, 54, 1, 1); r(ocre, 31, 53, 1, 1);
    r(tinta, 11, 47, 1, 1); r(tinta, 35, 47, 1, 1);
    p(cobre, '17,9 20,11 22,15 21,16 19,13');
    p(cobre, '28,15 31,10 33,9 31,14 29,16');
    r(cobre, 17, 52, 2, 1);
    r(cobre, 30, 52, 2, 1);
  },
  17(p, r) {
    p('#d8a37d', '25,39 28,38 30,40 27,41 24,43 22,43');
    p('#98664e', '30,47 33,49 32,52 28,52 27,51');
    r(ocre, 33, 33, 1, 4); r(lino, 31, 31, 2, 1);
    r(lino, 11, 48, 4, 1); r(lino, 39, 54, 3, 1);
    r('#7b9ba3', 6, 61, 6, 1); r('#7b9ba3', 10, 65, 7, 1);
    p(luz, '24,7 25,12 29,13 25,14 24,18 23,14 19,13 23,12');
    p(aguaClara, '13,51 12,54 10,57 10,56 12,51');
    p(aguaClara, '41,56 42,56 41,60 39,62 38,62');
  },
};

export const LAMINAS_TAROT = Object.freeze(Object.keys(escenas).map(Number));
const rasteres = new Map();

function trazos(ctx) {
  const escala = ctx.canvas.width / 48;
  return (color, x, y, w, h) => {
    ctx.fillStyle = tintaGrabada(color);
    const [x1, y1, x2, y2] = [x, y, x + w, y + h].map(valor => Math.round(valor * escala));
    ctx.fillRect(x1, y1, x2 - x1, y2 - y1);
  };
}

function grabarMarco(r) {
  for (const arriba of [true, false]) {
    const horizontal = (color, x, y, w) => r(color, x, arriba ? y : 71 - y, w, 1);
    horizontal(cobre, 9, 2, 30);
    horizontal(hueso, 22, 1, 4);
    for (const izquierda of [true, false]) {
      const esquina = (color, x, y, w, h) => r(color, izquierda ? x : 48 - x - w, arriba ? y : 72 - y - h, w, h);
      esquina(tinta, 2, 3, 7, 1);
      esquina(tinta, 2, 4, 5, 1);
      esquina(tinta, 2, 5, 3, 2);
      esquina(cobre, 7, 3, 2, 1);
      esquina(cobre, 5, 4, 2, 1);
      esquina(cobre, 4, 5, 1, 2);
      esquina(cobre, 3, 7, 1, 2);
      esquina(hueso, 2, 6, 1, 1);
    }
  }
  r(cobre, 2, 9, 1, 54);
  r(cobre, 45, 9, 1, 54);
}

export function ilustrarArcano(id, invertida, ancho = 48) {
  const alto = ancho * 3 / 2;
  const clave = id + ':' + Number(invertida) + ':' + ancho;
  if (rasteres.has(clave)) return rasteres.get(clave);
  if (invertida) {
    const salida = superficie(ancho, alto);
    const ctx = salida.getContext('2d');
    ctx.translate(ancho, alto);
    ctx.scale(-1, -1);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(ilustrarArcano(id, false, ancho), 0, 0);
    rasteres.set(clave, salida);
    return salida;
  }
  const raster = superficie(ancho, alto);
  const ctx = raster.getContext('2d');
  pintarMarco(ctx, ancho, alto, tinta, tonosGrabado.at(-1));
  const grupo = (color, puntos) => mancha(ctx, tintaGrabada(color), puntos);
  const trazo = trazos(ctx);
  escenas[id](grupo, trazo);
  detalles[id]?.(grupo, trazo);
  grabarMarco(trazo);
  rasteres.set(clave, raster);
  return raster;
}

let reverso;
export function reversoArcano() {
  if (reverso) return reverso;
  reverso = superficie(48, 72);
  const ctx = reverso.getContext('2d');
  pintarMarco(ctx, 48, 72, tinta, tonosGrabado.at(-1));
  const r = trazos(ctx);
  for (const invertida of [false, true]) {
    ctx.save();
    if (invertida) {
      ctx.translate(48, 72);
      ctx.scale(-1, -1);
    }
    const p = (color, puntos) => mancha(ctx, tintaGrabada(color), puntos);
    p(sombra, '24,9 37,20 41,29 41,36 39,36 39,30 35,22 24,12 13,22 9,30 9,36 7,36 7,29 11,20');
    p(cobre, '24,13 33,21 32,22 24,15 17,22 16,21');
    p(musgo, '22,34 18,31 14,32 11,29 11,25 16,25 20,28 23,32 23,22 25,22 25,29 30,25 36,24 35,29 31,32 26,32 24,36');
    p(hoja, '13,26 17,27 21,31 17,29 14,29');
    p(hoja, '26,29 31,26 34,25 33,27 29,29');
    p(ocre, '24,16 28,18 28,21 24,25 20,21 20,18');
    r(hueso, 23, 18, 2, 3);
    ctx.restore();
  }
  mancha(ctx, tintaGrabada(cobre), '24,29 31,36 24,43 17,36');
  mancha(ctx, tinta, '24,31 29,36 24,41 19,36');
  r(ocre, 23, 33, 2, 6);
  r(ocre, 21, 35, 6, 2);
  r(luz, 23, 35, 2, 2);
  grabarMarco(r);
  return reverso;
}
