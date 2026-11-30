import { superficie } from '../interfazPixel.js';
import { leerPaleta, rgb } from '../paleta.js';

export const ANCHO_TAROT = 32;
export const ALTO_TAROT = 48;
const rasteres = new Map();

const mezclar = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));

// Las formas se escriben sobre la grilla lógica. El dibujo nunca pasa por un trazado suavizado.
function taller(ctx, paleta) {
  const papel = mezclar(paleta.ink, paleta.bg, .10);
  const marca = mezclar(mezclar(paleta.bg, paleta.brand, .59), papel, .20);
  const chispa = mezclar(mezclar(paleta.bg, paleta.spark, .43), papel, .20);
  const tonos = {
    N: paleta.bg, S: mezclar(paleta.bg, papel, .13), M: mezclar(paleta.bg, marca, .67),
    R: marca, P: mezclar(marca, papel, .51), H: papel,
    V: chispa, L: mezclar(chispa, papel, .57), A: mezclar(paleta.bg, papel, .38),
  };
  const tintas = Object.fromEntries(Object.entries(tonos).map(([id, color]) => [id, rgb(color)]));
  // Las guías de composición se expresan en medios píxeles para poder ajustar bordes.
  // Cada primitiva resuelve su geometría directamente en 32 × 48.
  function r(tono, x, y, w = 1, h = 1) {
    ctx.fillStyle = tintas[tono];
    const izquierda = Math.floor(x / 2), arriba = Math.floor(y / 2);
    ctx.fillRect(izquierda, arriba, Math.max(1, Math.round((x + w) / 2) - izquierda),
      Math.max(1, Math.round((y + h) / 2) - arriba));
  }
  function p(tono, puntos) {
    const vertices = puntos.split(' ').map(par => par.split(',').map(valor => Number(valor) / 2));
    const minimo = Math.min(...vertices.map(([, y]) => y));
    const maximo = Math.max(...vertices.map(([, y]) => y));
    ctx.fillStyle = tintas[tono];
    for (let y = Math.floor(minimo); y < Math.ceil(maximo); y++) {
      const cruces = [];
      for (let i = 0; i < vertices.length; i++) {
        const [a, b] = vertices[i];
        const [c, d] = vertices[(i + 1) % vertices.length];
        if ((b > y + .5) !== (d > y + .5)) cruces.push(a + (y + .5 - b) * (c - a) / (d - b));
      }
      cruces.sort((a, b) => a - b);
      for (let i = 0; i < cruces.length; i += 2) {
        const x = Math.ceil(cruces[i] - .5);
        ctx.fillRect(x, y, Math.ceil(cruces[i + 1] - .5) - x, 1);
      }
    }
  }
  function e(tono, x, y, ancho, alto = ancho) {
    x = Math.floor(x / 2); y = Math.floor(y / 2);
    ancho = Math.floor(ancho / 2); alto = Math.floor(alto / 2);
    if (!alto) {
      ctx.fillStyle = tintas[tono];
      ctx.fillRect(x - ancho, y, 2 * ancho + 1, 1);
      return;
    }
    ctx.fillStyle = tintas[tono];
    for (let dy = -alto; dy <= alto; dy++) {
      const radio = Math.floor(ancho * Math.sqrt(1 - (dy / alto) ** 2));
      ctx.fillRect(x - radio, y + dy, radio * 2 + 1, 1);
    }
  }
  function l(tono, x, y, finX, finY, grosor = 1) {
    x = Math.floor(x / 2); y = Math.floor(y / 2);
    finX = Math.floor(finX / 2); finY = Math.floor(finY / 2);
    grosor = Math.max(1, Math.floor(grosor / 2));
    const dx = Math.abs(finX - x), dy = -Math.abs(finY - y);
    const sx = x < finX ? 1 : -1, sy = y < finY ? 1 : -1;
    let error = dx + dy;
    ctx.fillStyle = tintas[tono];
    while (true) {
      ctx.fillRect(x, y, grosor, grosor);
      if (x === finX && y === finY) break;
      const doble = 2 * error;
      if (doble >= dy) { error += dy; x += sx; }
      if (doble <= dx) { error += dx; y += sy; }
    }
  }
  function estrella(tono, x, y, tam) {
    const centro = tam <= 4 ? 1 : 2;
    p(tono, `${x},${y-tam} ${x+centro},${y-centro} ${x+tam},${y} ${x+centro},${y+centro} ${x},${y+tam} ${x-centro},${y+centro} ${x-tam},${y} ${x-centro},${y-centro}`);
  }
  function hoja(tono, x, y, lado) {
    p(tono, `${x},${y} ${x+lado*2},${y-5} ${x+lado*8},${y-7} ${x+lado*7},${y-2} ${x+lado*3},${y+1}`);
  }
  return { r, p, e, l, estrella, hoja };
}

function marco({ r, p }) {
  p('A', '6,0 58,0 64,6 64,90 58,96 6,96 0,90 0,6');
  p('N', '8,2 56,2 62,8 62,88 56,94 8,94 2,88 2,8');
  for (const x of [6, 54]) for (const y of [6, 86]) {
    r('M', x, y, 4, 2);
    r('M', x, y, 2, 4);
  }
}

// Cada escena nace de la pareja de signos que la distingue a tamaño de juego.
const escenas = [
  // El Loco: viajero con atado y perro, un paso sobre el precipicio.
  ({ r, p, e, l, estrella }) => {
    estrella('L', 47, 22, 5);
    p('S', '7,65 11,54 17,48 26,53 34,46 44,54 57,49 57,69 7,69');
    p('M', '7,72 25,70 39,65 47,68 37,75 34,86 27,90 7,90');
    p('V', '7,70 24,67 40,64 47,67 38,70 28,72 7,75');
    l('P', 14, 38, 39, 54, 2); e('R', 15, 33, 6, 5); r('H', 14, 30, 3);
    p('R', '25,44 31,41 40,48 36,59 22,59 25,51 21,47');
    l('P',35,48,42,44,2); l('V',43,44,46,39,2); r('H',44,37,4,3);
    p('P', '27,45 31,44 33,47 31,56 25,56');
    p('H', '26,36 29,31 34,32 35,35 38,37 34,38 33,41 28,41');
    p('M', '24,39 25,32 29,27 35,28 38,32 31,32 28,36 28,40'); l('H', 29, 59, 36, 66, 3); l('P', 25, 58, 20, 68, 3);
    r('N', 36, 67, 6, 2); p('H', '10,68 11,61 16,60 18,56 20,59 19,64 17,65 17,69 15,69 14,65 12,69');
    r('N', 17, 60, 1); l('H', 11, 63, 8, 59);
  },
  // El Mago: la vara en alto y los instrumentos dispuestos sobre el altar.
  ({ r, p, e, l }) => {
    e('M', 27, 18, 6, 4); e('M', 37, 18, 6, 4);
    e('N', 27, 18, 3, 2); e('N', 37, 18, 3, 2);
    l('L', 22, 49, 39, 26, 3);
    p('R', '22,61 20,53 23,43 26,37 29,37 30,42 32,39 35,41 33,48 30,53 30,61');
    p('P', '22,51 27,39 29,39 27,46 30,45 33,42 34,44 29,52 27,56 23,56');
    p('S', '16,65 21,55 31,58 34,65');
    r('A', 9, 69, 46, 5); r('P', 9, 68, 46, 2); r('M', 12, 74, 4, 9); r('M', 47, 74, 4, 9);
    p('L', '12,56 21,56 20,61 18,63 18,66 20,67 13,67 15,66 15,63 13,61');
    r('H', 26, 65, 13, 2); r('P', 36, 62, 2, 6);
    e('R', 47, 63, 6, 4); e('P', 47, 62, 3, 2);
  },
  // La Sacerdotisa: un umbral de pilares gemelos guarda el rollo bajo la luna.
  ({ r, p, e, hoja }) => {
    r('S', 17, 21, 30, 49);
    p('R', '17,25 29,21 25,37 21,47 17,51'); p('M', '47,25 35,21 39,37 43,47 47,51');
    p('P', '17,25 25,22 22,33 19,44 17,46');
    for (const [x, tono] of [[10,'A'],[46,'H']]) {
      r(tono,x,25,8,45); r('P',x-2,22,12,3); r('P',x-2,70,12,3);
      r('S',x+3,28,2,39);
    }
    e('L',32,43,10,9); e('S',29,38,9,8);
    p('H','20,58 38,58 43,62 40,68 21,68 18,65');
    r('A',21,60,15,2); r('A',22,64,12,2); e('R',40,63,4,4); e('S',40,63,2);
    hoja('V',31,78,-1); hoja('V',32,78,1); r('P',29,78,6,2);
  },
  // La Emperatriz: trigo y granada madura alrededor del signo de Venus.
  ({ r, p, e, l, hoja }) => {
    for (const [x,y,s] of [[12,77,1],[19,80,-1],[45,80,1],[51,75,-1]]) {
      l('V',x,y,x,32,2);
      for (const alto of [38,45,52]) hoja('L',x,alto,s);
      hoja('V',x,y-4,-s);
    }
    p('L','22,34 20,25 27,28 32,20 37,28 44,25 42,34');
    p('M','21,49 25,42 32,44 40,42 45,49 47,59 43,67 32,76 21,67 17,58');
    p('R','21,49 26,46 32,48 39,46 43,50 43,59 39,65 32,69 24,64 21,59');
    e('H',32,54,6); e('R',32,54,3);
    r('H',30,59,4,8); r('H',27,63,10,2);
    for (const [x,y] of [[24,50],[39,50],[23,57],[39,58],[26,63],[36,64]]) r('P',x,y,2,2);
  },
  // El Emperador: corona pesada sobre el trono de piedra y sus carneros.
  ({ r, p, e, l }) => {
    p('S','8,64 17,38 29,55 41,36 56,64 56,80 8,80');
    p('A','17,56 17,37 24,31 40,31 47,37 47,56 52,58 52,77 12,77 12,58');
    p('S','23,54 23,40 27,36 37,36 41,40 41,55 37,60 27,60');
    p('M','24,53 40,53 43,61 40,67 24,67 21,61');
    p('R','26,54 38,54 40,60 26,63 24,60');
    for (const x of [16,48]) {
      e('P',x,58,6,6); e('S',x,56,4,4); e('P',x,56,2,2);
      r('A',x-3,62,6,8);
    }
    p('L','22,26 21,18 27,22 32,16 37,22 43,18 42,26');
    r('H',24,26,16,2); r('M',30,23,4,3);
    r('P',10,77,44,3); l('M',15,74,49,74,2);
  },
  // El Hierofante: mitra de tres coronas y llaves cruzadas sobre el altar.
  ({ r, p, e, l }) => {
    for (const x of [10, 50]) {
      r('S',x,24,4,48); r('A',x-2,23,8,3); r('A',x-2,72,8,3);
    }
    p('P','21,49 21,39 25,39 25,31 29,31 29,23 32,20 35,23 35,31 39,31 39,39 43,39 43,49');
    r('R',22,44,20,3); r('M',25,36,14,3); r('R',29,29,6,2);
    p('M','24,49 28,49 26,56 21,63 19,60'); p('M','36,49 40,49 45,60 43,63 38,56');
    for (const [x,fin] of [[19,44],[45,20]]) {
      e('L',x,66,5); e('N',x,66,2); l('L',x,66,fin,82,3); r('L',fin-2,79,4,4);
    }
  },
  // Elección y vínculo: dos brotes confluyen bajo el ángel que abre las alas.
  ({ r, p, l, e, hoja }) => {
    p('M','8,33 12,23 19,29 25,30 32,26 39,30 45,29 52,23 56,33 49,43 38,46 32,41 26,46 15,43');
    p('R','12,28 17,33 25,34 28,39 20,40 15,37');
    p('P','52,28 47,33 39,34 36,39 44,40 49,37');
    e('L',32,24,7,7); e('N',32,24,5,5);
    p('H','30,24 34,24 36,30 33,35 31,35 28,30');
    l('V',16,76,23,65,2); l('V',23,65,30,59,2);
    l('L',48,76,41,65,2); l('L',41,65,34,59,2);
    hoja('V',19,72,-1); hoja('L',44,72,1);
    hoja('R',25,64,-1); hoja('P',39,64,1);
    p('H','32,57 28,53 30,49 32,51 34,49 36,53');
    r('M',12,79,13,2); r('M',39,79,13,2);
  },
  // Dirección: dos esfinges se oponen y un solo eje las lleva adelante.
  ({ r, p, e, l, estrella }) => {
    p('M','10,31 15,20 49,20 54,31 47,35 44,32 38,35 32,32 26,35 20,32 14,35');
    for (const x of [18,32,46]) estrella('P',x,26,3);
    r('A',14,32,2,21); r('A',48,32,2,21);
    p('A','25,49 24,41 29,35 35,35 40,41 39,49 35,53 29,53');
    p('P','25,42 29,37 34,37 36,41 32,41 30,46 26,46');
    r('N',28,43,11,2); r('P',33,48,3,3);
    p('M','15,53 49,53 46,63 18,63'); r('P',15,53,34,2);
    for (const [x,tono] of [[14,'A'],[49,'P']]) {
      e('M',x,64,5,6); e('N',x,64,3,4); r(tono,x-3,63,7,2);
    }
    p('A','8,77 9,70 14,69 21,72 24,67 29,67 30,74 33,76 30,79 26,79 25,84 10,84');
    p('H','56,77 55,70 50,69 43,72 40,67 35,67 34,74 31,76 34,79 38,79 39,84 54,84');
    r('P',24,70,4,2); r('S',36,70,4,2); l('M',12,80,23,80,2); l('A',41,80,52,80,2);
  },
  // Fuerza: una mano abierta calma al león. El infinito corona el gesto.
  ({ r,p,e,l }) => {
    e('R',27,24,5,4); e('R',35,24,5,4); e('N',27,24,3,2); e('N',35,24,3,2);
    l('V',48,67,52,55,2); l('V',52,55,49,49,2); e('L',48,48,3);
    p('V','31,58 43,58 50,65 49,76 46,82 40,82 42,74 35,75 33,82 27,82 28,73 23,67');
    p('M','16,52 22,46 32,47 38,52 41,61 36,70 33,75 26,74 23,71 17,69 14,61');
    p('R','18,53 23,48 30,49 36,53 38,61 33,64 30,70 24,70 26,64 21,59');
    p('L','22,52 26,52 27,57 24,57 21,60 18,61 17,66 13,67 11,64 13,61 15,59 16,55');
    p('H','13,64 19,64 20,66 16,69 12,68'); r('N',14,62,3,2); r('S',18,57,2,2);
    p('H','7,38 16,39 23,44 30,44 34,46 33,49 26,48 22,51 18,49 14,45 7,45');
    p('P','7,43 13,43 18,46 22,47 26,46 25,49 21,51 17,49 13,46 7,46');
  },
  // El Ermitaño: figura sola, farol y bastón en la cumbre.
  ({ r,p,e,l,estrella }) => {
    p('S','7,75 19,68 27,69 34,62 44,68 57,65 57,84 7,84');
    p('A','35,33 43,29 49,37 49,53 53,73 48,80 24,79 30,63 30,46');
    p('P','36,34 44,33 46,38 45,51 46,66 43,75 34,76 35,60 32,54');
    p('N','35,37 42,36 45,39 43,47 38,49 34,45'); r('H',37,41,4,4);
    p('P','34,47 38,49 31,57 25,58 22,54 29,52');
    r('A',17,45,6,3); r('M',14,49,12,15); r('L',16,51,8,11); r('S',18,53,4,7); estrella('H',20,56,3);
    l('H',49,49,49,80,2); r('P',47,49,4,2);
  },
  // Fortuna: la rueda gira bajo la esfinge, mientras una serpiente desciende.
  ({ r,p,e,l }) => {
    p('P','21,27 24,22 28,22 28,17 33,15 37,18 36,22 41,25 45,28');
    p('A','22,27 26,24 35,24 40,27'); r('M',31,17,4,2); l('L',37,24,44,15,2);
    e('M',32,51,20); e('P',32,51,18); e('N',32,51,15);
    const radios = [[32,37],[46,51],[32,65],[18,51],[22,41],[42,41],[22,61],[42,61]];
    for (const [x,y] of radios) l('A',32,51,x,y,2);
    e('L',32,51,5); e('N',32,51,2);
    p('R','9,37 14,41 13,50 10,56 12,64 17,69 16,73 11,71 7,65 7,55 10,47 10,43');
    p('V','47,72 52,67 53,59 50,53 51,44 55,41 58,43 54,46 54,52 57,59 56,69 52,75');
    r('H',9,39,2,2); r('L',54,43,2,2);
  },
  // La Justicia: balanza al mismo nivel atravesada por una espada vertical.
  ({ r,p,e,l }) => {
    r('S',13,24,3,54); r('S',48,24,3,54);
    r('H',15,37,34,2); e('L',32,38,4);
    for(const x of [18,46]) {
      l('P',x,38,x-8,61); l('P',x,38,x+8,61);
      p('L',`${x-9},61 ${x+9},61 ${x+6},65 ${x+2},67 ${x-3},67 ${x-7},65`);
    }
    p('H','32,17 36,24 35,62 29,62 28,24');
    r('A',32,27,2,33); r('R',24,62,16,4); r('P',29,66,6,10); r('M',31,68,2,8); e('L',32,77,4);
  },
  // El Colgado: un solo tobillo sujeto, pierna cruzada y halo bajo el árbol.
  ({ r,p,e,l,hoja }) => {
    r('M',9,24,46,5); r('S',12,28,4,54); r('S',48,28,4,54);
    for(const x of [13,25,43]) hoja('V',x,25,1);
    l('L',32,28,32,37,2);
    p('H','29,36 34,36 35,53 42,47 46,49 42,56 34,62 26,58 30,51');
    p('R','26,54 36,55 41,64 36,70 28,70 23,65');
    p('M','25,58 28,62 27,67 24,67 20,64 23,59'); p('M','38,58 43,63 41,67 35,69 34,65');
    e('L',32,73,10,9); e('N',32,73,8,7); e('P',32,72,5,6); r('H',27,69,10,3); r('S',28,73,8,2);
  },
  // La Muerte: calavera, guadaña y un brote donde termina el asta.
  ({ r,p,e,l,hoja }) => {
    p('M','8,32 15,21 29,17 46,21 56,32 43,27 28,25 17,29 10,39');
    p('H','9,31 15,23 28,19 44,21 53,28 43,25 29,23 17,27 11,35');
    l('P',46,26,22,77,3);
    p('S','17,77 19,53 25,42 38,42 45,57 48,78');
    e('H',31,50,12,12); p('P','21,54 41,54 39,60 38,65 25,65 24,59');
    e('N',26,50,3,4); e('N',36,50,3,4); p('N','29,57 32,53 34,57');
    r('N',26,60,11); for(const x of [27,30,33,36]) r('M',x,61,1,3);
    l('V',43,82,43,71,2); hoja('V',43,78,-1); hoja('L',43,79,1); e('R',43,70,3);
  },
  // Mesura: el agua sale de una vasija inclinada y alcanza la segunda sin derramarse.
  ({ r,p,e,l }) => {
    p('M','11,30 17,24 27,25 32,31 29,38 23,39 20,48 11,47 7,41');
    p('R','13,29 18,27 24,28 26,32 21,35 18,43 12,43 10,39');
    p('H','22,26 31,30 30,34 21,31'); p('S','24,28 29,30 28,32 23,30');
    l('P',12,41,18,42,2); l('P',14,36,18,37,2);
    l('H',29,34,35,43,2); l('H',35,43,37,52,2); l('H',37,52,42,61,2);
    l('V',34,42,38,53,2); r('L',40,55,2,3);
    p('P','30,64 52,64 53,70 49,77 33,77 29,71'); r('H',28,62,26,2);
    r('A',32,67,18,2); r('A',34,73,14,2); e('M',54,71,5,5); e('N',54,71,2,2);
    r('S',22,81,33,2); r('V',38,80,8,2);
  },
  // El Diablo: cuernos grandes, ojos y dos cadenas que acaban en aros.
  ({r,p,e,l})=>{
    p('M','19,41 13,39 9,28 11,19 17,29 23,33 32,30 41,33 47,29 53,19 55,28 51,39 45,41 46,53 40,59 32,64 24,59 18,53');
    p('R','19,40 13,36 11,28 17,34 24,37 31,34 41,37 47,34 53,28 51,36 45,40 44,48 39,54 33,55 27,53 21,49');
    p('P','22,42 30,44 28,48 23,47'); p('P','42,42 34,44 36,48 41,47');
    r('N',25,45,3);r('N',36,45,3);
    p('N','25,53 32,57 39,53 37,58 32,60 27,58');r('H',28,55,2);r('H',34,55,2);
    for(const lado of [-1,1]){
      for(let i=0;i<4;i++){const x=32+lado*(4+5*i), y=63+3*i; e('A',x,y,3,4);e('N',x,y,1,2);}
      const x=32+lado*19;e('P',x,78,6);e('N',x,78,4);
    }
  },
  // La Torre: rayo en diagonal, corona arrancada y piedra hendida.
  ({r,p,e,l})=>{
    p('A','22,37 41,37 40,79 45,84 19,84 23,79');
    p('P','24,39 29,39 29,80 22,81 25,77');
    for(const y of [48,56,65,74]) {r('S',23,y,17);r('S',31+(y%3),y,1,6);}
    r('N',32,62,5,10);r('M',33,63,3,8);
    p('L','57,17 43,34 50,34 34,52 34,45 26,58 31,40 26,40 43,24 38,24');
    p('R','17,27 22,25 23,30 27,23 30,28 34,25 32,35 17,35');
    for(const [x,y] of [[13,31],[18,43],[46,47],[49,58],[15,61],[46,72]]) r('R',x,y,2,3);
    p('M','16,46 19,48 17,54 13,57 12,53'); p('M','49,60 54,63 52,71 48,67');
  },
  // Renovación: ocho puntas dominan el cielo, dos vertidos riegan tierra y estanque.
  ({r,p,e,l,estrella,hoja})=>{
    estrella('L',32,30,15); l('L',23,21,40,38,2); l('L',23,38,40,21,2); e('H',32,30,4);
    for (const [x,y] of [[15,22],[49,22],[14,34],[50,34],[16,47],[48,47],[32,12]]) estrella('P',x,y,2);
    p('M','8,73 20,69 33,70 39,75 34,81 13,83 8,80');
    r('P',12,77,12,2); r('P',21,73,12,2); r('P',22,80,7,2);
    p('R','14,58 22,53 29,55 30,59 25,63 17,65');
    p('P','40,54 47,53 54,58 53,63 45,63 40,59');
    l('H',27,59,23,64,2); l('P',23,64,20,73,2);
    l('L',44,60,48,67,2); l('L',48,67,46,73,2);
    l('V',48,82,47,70,2); hoja('V',48,78,-1); hoja('L',47,75,1);
  },
  // La Luna: cuarto creciente, dos animales y un sendero de agua.
  ({r,p,e,l,estrella})=>{
    e('P',32,33,17);e('N',26,27,15);e('M',39,38,2,4);r('M',43,35,3);estrella('H',20,23,3);
    r('A',11,49,9,19);r('A',44,49,9,19);
    for(const x of [11,44]) {r('P',x,48,9,2);r('P',x,45,2,4);r('P',x+7,45,2,4);r('N',x+3,53,2,5);}
    p('M','7,76 15,68 22,67 30,61 35,62 43,67 51,65 57,72 57,83 7,83');
    p('P','30,63 36,62 31,68 39,74 37,84 24,84 33,75 27,69');
    for(const [x,c] of [[17,'N'],[48,'L']]) {
      p(c,`${x-6},78 ${x-5},71 ${x-2},69 ${x-2},65 ${x},60 ${x+2},64 ${x+5},63 ${x+4},68 ${x+1},70 ${x+4},78 ${x+1},78 ${x-1},74 ${x-3},78`);
    }
    r('S',23,82,19,5); e('R',32,83,3,4);
    l('R',28,83,25,78,2); l('R',36,83,39,78,2);
    r('H',24,77,3,2); r('H',38,77,3,2);
  },
  // El Sol: disco con cara, rayos anchos y girasoles.
  ({r,p,e,l,hoja})=>{
    for(const [x,y] of [[32,14],[49,20],[55,34],[53,48],[46,58],[32,63],[17,58],[10,47],[9,33],[16,20]]) l('R',32,38,x,y,2);
    e('M',32,38,18); e('L',32,38,15);
    p('P','20,38 23,31 28,27 38,28 43,33 43,41 39,48 28,51 22,46');
    p('S','29,29 36,30 38,34 38,37 42,40 38,41 38,46 34,49 29,49 32,45 30,42');
    r('M',33,34,4,2); r('L',33,42,4,2);
    for(const [x,y] of [[14,70],[26,73],[43,68],[51,76]]) {
      l('V',x,y,x,y+12);hoja('V',x,y+9,x>32?-1:1);e('L',x,y,5);e('M',x,y,2);
    }
  },
  // Despertar: se ve primero la trompeta con pendón y luego los sepulcros abiertos.
  ({r,p,e,l})=>{
    p('M','10,28 14,21 21,25 30,23 34,29 28,35 20,39 13,35');
    p('R','13,25 17,28 24,27 27,29 21,34 16,33');
    p('A','24,31 39,36 49,33 55,34 51,48 44,43 36,40 23,36');
    p('H','24,31 39,36 49,33 55,34 53,38 48,37 39,39 23,34');
    p('R','34,39 43,42 41,54 37,50 33,51'); r('H',36,43,5,2); r('H',38,42,2,5);
    for (const [x,y] of [[16,69],[32,59],[48,68]]) {
      r('M',x-7,y+11,14,6); r('A',x-7,y+11,14,2); r('S',x-5,y+13,10,2);
      e('P',x,y,3,3); r('P',x-2,y+3,5,8);
      l('P',x-3,y+7,x-6,y-1,2); l('P',x+2,y+7,x+6,y-1,2);
    }
    l('L',51,50,55,53,2); r('P',46,52,2,4);
  },
  // El Mundo: figura en movimiento dentro de la guirnalda de cuatro guardianes.
  ({r,p,e,l,hoja})=>{
    e('M',32,47,21,32);e('V',32,47,19,29);e('N',32,47,16,26);
    for(const [x,y,s] of [[24,23,-1],[39,22,1],[43,33,1],[46,45,1],[44,61,1],[39,72,1],[25,75,-1],[17,63,-1],[16,49,-1],[17,34,-1]]) hoja('L',x,y,s);
    p('P','8,23 8,17 12,15 16,17 16,22 14,26 11,26'); r('N',12,19,2,2);
    p('P','48,19 54,15 56,18 54,21 57,23 53,25 48,23'); r('N',52,18,2,2);
    p('R','8,72 8,67 11,70 15,70 17,67 17,72 15,78 10,78'); r('H',11,75,4,2);
    p('R','48,69 52,67 57,70 57,76 54,79 49,78 47,75'); r('P',51,72,5,3); r('N',53,73,2,1);
    p('H','27,31 33,28 36,31 36,34 39,36 35,36 33,40 28,38');r('M',28,30,6,2);
    p('H','28,40 35,39 38,48 35,56 38,62 35,67 32,66 34,61 30,57 27,61 23,61 26,55 26,48');
    l('H',29,41,22,48,2);l('H',22,48,18,46,2);l('H',35,41,40,47,2);l('H',40,47,44,43,2);
    p('R','26,43 34,46 40,49 41,53 35,51 29,50 23,46');p('P','31,49 36,51 34,53 29,51');
    r('L',18,41,2,8);r('L',44,38,2,8);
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
    const pincel = taller(raster.getContext('2d'), paleta);
    marco(pincel);
    escenas[id](pincel);
  }
  if (rasteres.size >= 192) rasteres.delete(rasteres.keys().next().value);
  rasteres.set(clave, raster);
  return raster;
}

export function reversoArcano(paleta = paletaVigente()) {
  const raster = superficie(ANCHO_TAROT, ALTO_TAROT);
  const ctx = raster.getContext('2d');
  const pincel = taller(ctx, paleta);
  marco(pincel);
  const { e, l, hoja, estrella } = pincel;
  for (const girar of [false, true]) {
    ctx.save();
    if (girar) {
      ctx.translate(ANCHO_TAROT, ALTO_TAROT);
      ctx.scale(-1, -1);
    }
    l('V', 31, 47, 23, 31, 2);
    l('V', 23, 31, 27, 21, 2);
    l('V', 27, 21, 32, 17, 2);
    hoja('L', 25, 30, -1);
    hoja('L', 26, 25, 1);
    hoja('V', 29, 41, -1);
    estrella('P', 32, 17, 4);
    estrella('M', 44, 31, 4);
    ctx.restore();
  }
  e('M', 32, 48, 8, 10);
  estrella('R', 32, 48, 6);
  e('H', 32, 48, 2);
  return raster;
}
