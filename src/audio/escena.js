const limitar = (n, min, max) => Math.max(min, Math.min(max, n));

const COMBATE = {
  disparo: 'disparo',
  reflejo: 'reflejo',
  esporas: 'esporas',
  control: 'control',
  atraccion: 'atraccion',
  curacion: 'curacion',
};

export function sonidoDeCombate(evento) {
  if (evento.tipo === 'mordida') return evento.central ? 'centralDanada' : evento.enemigo;
  if (evento.tipo === 'aterrizaje') return evento.enemigo;
  if (evento.tipo === 'muerte-planta') return evento.central ? 'derrota' : 'perdida';
  if (evento.tipo === 'impacto') {
    if (evento.bloqueado) return 'coraza';
    return evento.planta === 'hongo' ? null : 'impacto';
  }
  return COMBATE[evento.tipo];
}

// Solo espacializamos eventos que ya pueden verse en el jardín.
export function posicionSonora(pantalla, area) {
  if (pantalla.x < area.left || pantalla.x >= area.left + area.width ||
      pantalla.y < area.top || pantalla.y >= area.top + area.height) return null;
  const x = (pantalla.x - area.left) / area.width * 2 - 1;
  const y = (pantalla.y - area.top) / area.height * 2 - 1;
  const distancia = Math.min(1, Math.hypot(x, y));
  const borde = Math.min(1, (1 - Math.max(Math.abs(x), Math.abs(y))) / .24);
  return { pan: x * .54, volumen: borde * (1 - distancia * .38), claridad: 1 - distancia * .27 };
}

export function presionSonora(visibles, cerca, tiempoDesdeMordida) {
  const golpeReciente = 1 - limitar(tiempoDesdeMordida / 6, 0, 1);
  return limitar(visibles * .036 + cerca * .1 + golpeReciente * .34, 0, 1);
}
