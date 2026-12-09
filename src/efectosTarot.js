import { crearAleatorio } from './aleatorio.js';
import { ENERGIA, TAROT_ARCANOS as ARCANOS } from './config.js';
import { claveCelda } from './tablero.js';

export { ARCANOS };

const orden = Object.keys(ARCANOS).map(Number);
const limitar = (valor, min, max) => Math.max(min, Math.min(max, valor));
export const factorTarot = nivel => 1 + 0.75 * (nivel - 1) / (nivel + 2);

function aporte(carta) {
  return Object.entries(ARCANOS[carta.id].efectos[Number(carta.invertida)]).map(([clave, valor]) =>
    [clave, ['rearme', 'frenoDuracion'].includes(clave) ? valor : valor * factorTarot(carta.nivel)]);
}

export function describirArcano(carta) {
  const porcentaje = valor => Math.round(Math.abs(valor) * 1000) / 10 + '%';
  const frases = {

    expansion: v => '−' + porcentaje(v) + ' en las primeras tres compras de cada región exterior.',
    broteFragil: v => 'Las plantas compradas con ese descuento nacen con ' + porcentaje(v) + ' menos de vida.',
    aviso: v => 'El aviso de invasión se adelanta ' + Number(v.toFixed(1)) + ' s. Anticipa el frente principal.',
    alcance: v => '−' + porcentaje(v) + ' de alcance ofensivo.',
    misma: v => '+' + porcentaje(v) + ' de daño con al menos dos vecinas de la misma especie.',
    costeMisma: v => '+' + porcentaje(v) + ' al plantar junto a dos vecinas de la misma especie.',
    vinculo: v => '+' + porcentaje(v) + ' de vida máxima junto a otra especie en un lateral.',
    sinVinculo: v => '−' + porcentaje(v) + ' de vida máxima sin un vínculo lateral.',
    avanzada: v => '+' + porcentaje(v) + ' de alcance ofensivo a cuatro casillas o más de la central.',
    vidaAvanzada: v => '−' + porcentaje(v) + ' de vida máxima en avanzada.',
    defensa: v => '−' + porcentaje(v) + ' de daño de mordida a las plantas compradas.',
    vida: v => '−' + porcentaje(v) + ' de vida máxima en las plantas compradas.',
    rueda: v => '+' + porcentaje(v) + ' al daño, la resistencia a mordidas o la generación, sorteado al comenzar cada ciclo.',
    ruedaFuerte: v => '+' + porcentaje(v) + ' al daño, la resistencia a mordidas o la generación, sorteado al comenzar cada ciclo.',
    ruedaCoste: v => '−' + porcentaje(v) + ' a otra de esas propiedades durante el mismo ciclo.',
    recuperar: v => '+' + porcentaje(v) + ' del coste pagado al retirar. Tope del reembolso: 80%.',
    rearmePala: v => '+' + porcentaje(v) + ' al tiempo de rearme que deja cada retirada.',
    freno: v => 'Una planta mordida bajo media vida frena al atacante un ' + porcentaje(v) + ' una vez.',
    frenoDuracion: v => 'El freno dura ' + v + ' s.',
    mordidaFragil: v => '+' + porcentaje(v) + ' de daño de mordida bajo media vida.',
    explosion: v => 'Cada pérdida por mordida causa ' + Number(v.toFixed(1)) + ' de daño a insectos a dos casillas.',
    explosionAliada: v => 'La explosión también causa ' + Number(v.toFixed(1)) + ' de daño a plantas vecinas compradas.',
    desvio: v => porcentaje(v) + ' de probabilidad de desorientar a cada insecto durante 1 s.',
    desvioFuerte: v => porcentaje(v) + ' de probabilidad de desorientar a cada insecto durante 1,5 s.',
    carrera: v => 'El insecto desorientado recupera el rumbo con +' + porcentaje(v) + ' de velocidad durante 2 s.',
    nucleo: v => '+' + porcentaje(v) + ' de daño a tres casillas o menos de la central.',
    danoLejos: v => '−' + porcentaje(v) + ' de daño fuera del núcleo.',
    renacer: v => porcentaje(v) + ' de probabilidad de renacer al 50% de vida tras 6 s si la casilla sigue libre.',
    renacerFuerte: v => porcentaje(v) + ' de probabilidad de renacer al 30% de vida tras 6 s, con rearme de 4 s.',
    mundo: v => '+' + porcentaje(v) + ' de daño por sector con dos plantas avanzadas.',
    concentracion: v => '−' + porcentaje(v) + ' de daño en un sector que reúna más de la mitad de las plantas avanzadas.',
    dano: v => '+' + porcentaje(v) + ' de daño directo y de área.',
    intervalo: v => '+' + porcentaje(v) + ' de espera entre ataques.',
    generacion: v => '+' + porcentaje(v) + ' de energía pasiva mientras se genera.',
    coste: v => '+' + porcentaje(v) + ' al coste de compra.',
    agrupacion: v => '+' + porcentaje(v) + ' de vida máxima con al menos tres plantas vecinas.',
    intervaloAgrupado: v => '+' + porcentaje(v) + ' de espera entre ataques en la formación.',
    costeAgrupado: v => '+' + porcentaje(v) + ' al coste si plantás junto a tres o más plantas.',
    sola: v => '+' + porcentaje(v) + ' de daño sin vecinas.',
    una: v => '+' + porcentaje(v) + ' de daño con una vecina.',
    junta: v => '−' + porcentaje(v) + ' de daño con dos o más vecinas.',
    reposicion: v => '−' + porcentaje(v) + ' en la próxima compra en una casilla perdida por mordidas. Vence al cerrar la siguiente invasión.',
    rearme: v => 'Una reposición con descuento tarda al menos ' + v + ' s en rearmarse.',
    diversa: v => '+' + porcentaje(v) + ' de daño por especie vecina distinta de la propia, hasta tres.',
    uniforme: v => '−' + porcentaje(v) + ' de daño sin una especie vecina distinta.',
    reserva: v => 'Hasta +' + porcentaje(v) + ' de daño con reservas altas. Con 100 de energía se alcanza la mitad del efecto.',
    consumo: v => 'En combate consume hasta ' + Number(v.toFixed(2)) + ' de energía por segundo según tus reservas.',
    cura: v => 'Al cerrar una invasión, recupera ' + porcentaje(v) + ' de la vida faltante, incluida la central.',
    mordida: v => '+' + porcentaje(v) + ' de daño de mordidas a las plantas compradas.',
  };
  return aporte(carta).map(([clave, valor]) => frases[clave](valor));
}

export function crearEfectosTarot(estado, semilla = 0) {
  const cicloAzar = crearAleatorio(semilla ^ 0x18920d11);
  const lunaAzar = crearAleatorio(semilla ^ 0x197be391);
  const juicioAzar = crearAleatorio(semilla ^ 0x203ed4d7);
  const regiones = new Map();
  const area = ({ x, y }) => claveCelda(Math.floor((x + 4) / 9), Math.floor((y + 4) / 9));
  const campo = celda => celda ? area(celda) : '0,0';
  const centro = { x: 0, y: 0 };
  const ruedaAtributos = ['daño', 'resistencia', 'generación'];
  let rueda = [0, 0, 0];
  let sector = [0, 0, 0, 0];
  const indiceSector = celda => Number(celda.x < centro.x) + 2 * Number(celda.y < centro.y);
  const distancia = celda => Math.hypot(celda.x - centro.x, celda.y - centro.y);
  const valor = nombre => bonos[nombre] ?? 0;
  const creditos = new Map();
  const activos = new Map();
  let bonos = {};
  let completadas = 0;
  let danoMayor = 0;
  const cache = new WeakMap();
  const reserva = () => estado.energia / (100 + estado.energia);
  const clave = celda => claveCelda(celda.x, celda.y);

  const generacion = (genera, base = ENERGIA.porSegundo) => genera ? base * (1 + valor('generacion') + rueda[2]) : 0;

  function ataque(planta) {
    const base = planta.tipo.ataque ?? planta.tipo.area;
    if (!base || !activos.size) return base;
    const celda = planta.celda;
    const local = cache.get(planta)?.dano ?? 0;
    const d = celda ? distancia(celda) : 0;
    const total = sector.reduce((suma, cantidad) => suma + cantidad, 0);
    const mundial = valor('mundo') * sector.filter(cantidad => cantidad >= 2).length
      + (celda && d >= 3 && sector[indiceSector(celda)] > total / 2 ? valor('concentracion') : 0);
    const aportes = [danoMayor, valor('dano') - danoMayor, local, valor('reserva') * reserva(),
      rueda[0], d <= 3 ? valor('nucleo') : valor('danoLejos'), mundial];
    let mayor = 0;
    let positivos = 0;
    let negativos = 0;
    for (const aporte of aportes) {
      if (aporte > 0) {
        positivos += aporte;
        mayor = Math.max(mayor, aporte);
      } else negativos += aporte;
    }
    const dano = base.dano * limitar(1 + mayor + .55 * (positivos - mayor) + negativos, .25, 3);
    return { ...base, dano, intervalo: Math.max(.25, base.intervalo * (1 + valor('intervalo') + (cache.get(planta)?.agrupada ? valor('intervaloAgrupado') : 0))),
      alcance: alcance(planta), alcanceMaximo: base.alcanceMaximo && base.alcanceMaximo * factorAlcance(celda) };
  }
  function factorAlcance(celda) {
    return limitar(1 + valor('alcance') + (celda && distancia(celda) >= 4 ? valor('avanzada') : 0), .65, 1.65);
  }
  function alcance(planta) {
    const base = planta.tipo.ataque ?? planta.tipo.area;
    return base && base.alcance * factorAlcance(planta.celda);
  }
  function nueva(celda) {
    return campo(celda) !== '0,0' && (regiones.get(campo(celda)) ?? 0) < 3;
  }

  const fragilidad = celda => nueva(celda) && bonos.expansion ? Math.min(.55, valor('broteFragil')) : 0;
  const rearmeReposicion = celda => creditos.has(clave(celda)) ? valor('rearme') : 0;

  return {
    fragilidad,
    rearmeReposicion,
    adquirir(carta) {
      activos.set(carta.id + ':' + Number(carta.invertida), carta);
      bonos = {};
      danoMayor = 0;
      for (const id of orden) {
        for (const orientacion of [0, 1]) {
          const activa = activos.get(id + ':' + orientacion);
          if (!activa) continue;
          for (const [clave, valor] of aporte(activa)) {
            bonos[clave] = (bonos[clave] ?? 0) + valor;
            if (clave === 'dano') danoMayor = Math.max(danoMayor, valor);
          }
        }
      }
    },
    situar(celda) { Object.assign(centro, celda); },
    ciclo() {
      rueda = [0, 0, 0];
      if (bonos.rueda) rueda[Math.floor(cicloAzar() * 3)] += bonos.rueda;
      if (bonos.ruedaFuerte) {
        const indice = Math.floor(cicloAzar() * 3);
        rueda[indice] += bonos.ruedaFuerte;
        rueda[(indice + 1 + Math.floor(cicloAzar() * 2)) % 3] -= bonos.ruedaCoste;
      }
    },
    mensajeCiclo: () => rueda.map((v, i) => v ? ruedaAtributos[i] + ' ' + (v > 0 ? '+' : '−') + Math.round(Math.abs(v) * 100) + '%' : '').filter(Boolean).join(' · '),
    aviso: () => valor('aviso'),
    alcance,
    mundo: () => Boolean(bonos.mundo),
    actualizarSectores(plantas) {
      sector = [0, 0, 0, 0];
      for (const planta of plantas) if (!planta.muerta && planta.tipo.comprable && distancia(planta.celda) >= 3) sector[indiceSector(planta.celda)]++;
    },
    espacial: () => Boolean(bonos.agrupacion || bonos.sola || bonos.diversa || bonos.misma || bonos.vinculo || bonos.vida || bonos.vidaAvanzada),
    precioLocal: () => Boolean(bonos.costeAgrupado || bonos.costeMisma),
    hayReposiciones: () => creditos.size > 0 || Boolean(bonos.expansion),
    actualizarPlanta(planta, vecinas) {
      if (!planta.tipo.comprable || planta.muerta) return;
      const distintas = new Set(vecinas.map(p => p.id).filter(id => id !== planta.id)).size;
      const dano = (vecinas.length === 0 ? bonos.sola : vecinas.length === 1 ? bonos.una : bonos.junta) ?? 0;
      const iguales = vecinas.filter(p => p.id === planta.id).length;
      const vinculada = vecinas.some(p => p.id !== planta.id
        && Math.abs(p.celda.x - planta.celda.x) + Math.abs(p.celda.y - planta.celda.y) === 1);
      cache.set(planta, { agrupada: vecinas.length >= 3, dano: dano + (distintas ? Math.min(3, distintas) * valor('diversa') : valor('uniforme'))
        + (iguales >= 2 ? valor('misma') : 0) });
      const max = Math.max(1, planta.tipo.vida * limitar(1 + valor('vida')
        + (vecinas.length >= 3 ? valor('agrupacion') : 0) + (vinculada ? valor('vinculo') : valor('sinVinculo'))
        + (distancia(planta.celda) >= 4 ? valor('vidaAvanzada') : 0), .45, 2));
      if (planta.vidaMax === max) return;
      planta.vida *= max / planta.vidaMax;
      planta.vidaMax = max;
    },
    ataque,
    precio(base, celda, agrupada, misma) {
      if (!activos.size || !base) return base;
      const descuento = celda && creditos.has(clave(celda)) ? bonos.reposicion ?? 0 : 0;
      const factor = 1 + (bonos.coste ?? 0) + (agrupada ? bonos.costeAgrupado ?? 0 : 0) + (misma ? valor('costeMisma') : 0) - descuento - (nueva(celda) ? valor('expansion') : 0);
      return Math.max(1, Math.ceil(base * limitar(factor, .25, 2)));
    },
    registrarCompra(planta) {
      planta.vida *= 1 - fragilidad(planta.celda);
      const region = campo(planta.celda);
      if (region !== '0,0' && (regiones.get(region) ?? 0) < 3) regiones.set(region, (regiones.get(region) ?? 0) + 1);
    },
    reembolso: base => bonos.recuperar ? Math.min(.8, base + bonos.recuperar) : base,
    rearmePala: base => base * (1 + valor('rearmePala')),
    freno: () => ({ proporcion: Math.min(.65, valor('freno')), duracion: Math.min(4, valor('frenoDuracion')) }),
    explosion: () => ({ dano: valor('explosion'), aliada: valor('explosionAliada') }),
    renacer() {
      const fuerte = valor('renacerFuerte');
      if (!fuerte && !bonos.renacer) return null;
      if (juicioAzar() >= Math.min(.65, fuerte + valor('renacer'))) return null;
      return { vida: fuerte ? .3 : .5, rearme: fuerte ? 4 : 0 };
    },
    desvio() {
      const fuerte = valor('desvioFuerte');
      if (!fuerte && !bonos.desvio) return null;
      if (lunaAzar() >= Math.min(.65, fuerte + valor('desvio'))) return null;
      return { duracion: fuerte ? 1.5 : 1, sentido: lunaAzar() < .5 ? -1 : 1, carrera: valor('carrera') };
    },
    descontar(celda) {
      const rearme = rearmeReposicion(celda);
      creditos.delete(clave(celda));
      return rearme;
    },
    perdida(planta) {
      if (bonos.reposicion && planta.tipo.comprable) creditos.set(clave(planta.celda), completadas + 2);
    },
    cerrarInvasion(plantas) {
      completadas++;
      for (const [celda, vence] of creditos) if (vence <= completadas) creditos.delete(celda);
      if (!bonos.cura) return;
      let senal;
      let mayor = 0;
      for (const planta of plantas) {
        if (planta.muerta) continue;
        const cantidad = (planta.vidaMax - planta.vida) * Math.min(.6, bonos.cura);
        planta.vida += cantidad;
        if (cantidad > mayor) {
          mayor = cantidad;
          senal = planta;
        }
      }
      return senal;
    },
    multiplicadorMordida: planta => planta.tipo.comprable ? limitar(1 + valor('mordida') - valor('defensa') - rueda[1]
      + (planta.vida <= planta.vidaMax / 2 ? valor('mordidaFragil') : 0), .45, 2) : 1,
    generacion,
    energia(dt, genera, combate, base) {
      const produccion = generacion(genera, base);
      const consumo = combate ? Math.min(estado.energia / dt, (bonos.consumo ?? 0) * reserva()) : 0;
      return produccion - consumo;
    },
  };
}
