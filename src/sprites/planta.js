// Matriz 16×16 dibujada a mano. '.' es transparente.
// Pétalos: P/p (luz/sombra). Núcleo: n/N. Hojas: G/g/d (luz/base/sombra), h = brillo. Tallo: t. Tierra: m.
export const MATRIZ = [
  '................',
  '......P..p......',
  '.....PPnnpp.....',
  '...PPnNNNnPp....',
  '....pPnNNPppp...',
  '.....PPnPPPp....',
  '......pPPpd.....',
  '.......gt..hG...',
  '..dGg..tt.hGgd..',
  '...dGg.ttGgd....',
  '....ddGttgd.....',
  '......gt........',
  '......tt........',
  '.......tg.......',
  '....mmmtgdmm....',
  '...mmmmdtdmmm...',
];

export const CODIGOS = {
  d: 'hojaSombra',
  g: 'hoja',
  G: 'hojaLuz',
  h: 'hojaBrillo',
  t: 'tallo',
  m: 'tierra',
  p: 'petaloSombra',
  P: 'petalo',
  n: 'nucleo',
  N: 'nucleoBrillo',
};

// Centro del núcleo luminoso dentro del sprite, en coordenadas de píxel (bordes entre celdas).
export const NUCLEO = { x: 8, y: 4 };

// Parches sobre MATRIZ. El fotograma 0 es la forma de reposo.
export const VARIANTES = [
  [],
  [[3, 7, 'g'], [2, 8, '.'], [3, 8, 'G'], [4, 8, 'g']],
  [[7, 3, 'n'], [8, 3, 'n']],
  [[12, 7, '.'], [12, 8, 'G'], [13, 7, 'h']],
  [[7, 11, 'g'], [6, 11, 't'], [6, 12, 'd']],
];

// Ritmo irregular a propósito: la planta respira sin repetir un compás mecánico.
export const SECUENCIA = [
  { fotograma: 0, duracion: 1.8 },
  { fotograma: 1, duracion: 0.6 },
  { fotograma: 0, duracion: 0.9 },
  { fotograma: 2, duracion: 0.9 },
  { fotograma: 0, duracion: 1.4 },
  { fotograma: 3, duracion: 0.7 },
  { fotograma: 0, duracion: 1.1 },
  { fotograma: 4, duracion: 0.8 },
];
