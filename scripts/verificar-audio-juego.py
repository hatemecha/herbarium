"""Ejercita el montaje y Web Audio reales en Chromium con reloj de prueba."""

import argparse
import json
from pathlib import Path

from playwright.sync_api import sync_playwright


raiz = Path(__file__).resolve().parents[1]
opciones = argparse.ArgumentParser()
opciones.add_argument('--url', default='http://localhost:4173/')
opciones.add_argument('--salida', type=Path, required=True)
args = opciones.parse_args()
args.salida.mkdir(parents=True, exist_ok=True)

juego = (raiz / 'src/juego.js').read_text(encoding='utf-8')
juego = juego.replace('const semilla = semillaNueva();', 'const semilla = window.semillaAudioPrueba;')
juego = juego.replace('    simular,\n    dibujar,', '    simular,\n    dibujar,\n    prueba: { jardin, estado, combate, director, camara },')
juego = juego.replace('  iniciarPartida();\n  audio.visibilidad', '''
  iniciarPartida();
  window.pruebaAudio = { audio, get partida() { return partida; }, reiniciar };
  window.gestosSonoros = [];
  const sonar = audio.sonar;
  audio.sonar = (id, lugar) => {
    window.gestosSonoros.push([id, lugar]);
    return sonar(id, lugar);
  };
  audio.visibilidad''')
juego = juego.replace('raf = requestAnimationFrame(bucle);\n  }\n\n  function detener',
                      '/* reloj conducido por la prueba */\n  }\n\n  function detener')
main = (raiz / 'src/main.js').read_text(encoding='utf-8')
main = main.replace('montarHerbario(document', 'window.montajePrueba = montarHerbario(document')

def abrir(pagina):
    pagina.goto(args.url)
    pagina.wait_for_function('window.pruebaAudio')
    pagina.evaluate("document.fonts.ready")


def contexto(navegador, ancho, alto, dpr, tactil, semilla=94085):
    pagina = navegador.new_page(viewport={'width': ancho, 'height': alto},
                                device_scale_factor=dpr, is_mobile=tactil, has_touch=tactil)
    pagina.route('**/src/juego.js', lambda r: r.fulfill(body=juego, content_type='text/javascript'))
    pagina.route('**/src/main.js', lambda r: r.fulfill(body=main, content_type='text/javascript'))
    pagina.add_init_script(f'window.semillaAudioPrueba = {semilla};')
    pagina.add_init_script('''window.contextos = [];
    const Nativo = window.AudioContext;
    window.AudioContext = class extends Nativo {
      constructor(...args) { super(...args); contextos.push(this); }
    };''')
    errores = []
    pagina.on('pageerror', lambda error: errores.append(str(error)))
    abrir(pagina)
    return pagina, errores


def pulsar(control, tactil):
    if tactil:
        control.tap()
    else:
        control.click()


RASTER_EN_SU_LUGAR = """() => {
  const vista = document.querySelector('[data-vista="sonido"]:not([hidden])');
  if (!vista) return false;
  const lienzos = [...vista.querySelectorAll('.pixel-posicion > canvas')];
  const tolerancia = Math.max(1, 1 / devicePixelRatio);
  return lienzos.length === 12 && lienzos.every(lienzo => {
    const actual = lienzo.getBoundingClientRect();
    const caja = lienzo.parentElement.getBoundingClientRect();
    return ['x', 'y', 'width', 'height'].every(eje => Math.abs(actual[eje] - caja[eje]) <= tolerancia);
  });
}"""


def verificar_panel(pagina, ancho, alto, tactil):
    pulsar(pagina.get_by_role('button', name='Sonido'), tactil)
    assert pagina.evaluate(RASTER_EN_SU_LUGAR), 'El raster se separó al abrir Sonido'
    pagina.set_viewport_size({'width': ancho, 'height': 288})
    dialogo = pagina.get_by_role('dialog', name='Sonido')
    dialogo.evaluate('d => { d.scrollTop = d.scrollHeight; }')
    assert dialogo.evaluate('d => d.scrollTop > 0')
    assert pagina.evaluate(RASTER_EN_SU_LUGAR), 'El raster se separó al desplazar Sonido'
    pagina.set_viewport_size({'width': ancho, 'height': alto})
    dialogo.evaluate('d => { d.scrollTop = 0; }')
    pagina.wait_for_function(RASTER_EN_SU_LUGAR)


def completar_oleada(pagina):
    return pagina.evaluate('''() => {
      const p = pruebaAudio.partida;
      const { director } = p.prueba;
      director.avanzar(999, 0);
      for (let i = 0; i < 150 && !director.enRecompensa(); i++) director.avanzar(999, 0);
      p.dibujar();
      if (!director.enRecompensa()) throw Error('No terminó la invasión');
      return director.vista().resultado.tipo;
    }''')


def paso(pagina, dt):
    pagina.evaluate('(dt) => { pruebaAudio.partida.simular(dt); pruebaAudio.partida.dibujar(); }', dt)


def modos(pagina, tactil):
    recompensas = []
    for _ in range(4):
        tipo = completar_oleada(pagina)
        recompensas.append(tipo)
        pulsar(pagina.get_by_role('button', name='Ver resultado'), tactil)
        paso(pagina, 1)
        if tipo != 'tarot':
            continue
        ritual = pagina.get_by_role('dialog', name='Tarot')
        pulsar(ritual.locator('.tarot-opciones button').first, tactil)
        pagina.wait_for_function("gestosSonoros.at(-1)?.[0] === 'arcano' || gestosSonoros.at(-1)?.[0] === 'arcanoInvertido'")
        pagina.wait_for_timeout(35)
        pulsar(ritual.get_by_role('button', name='Volver al jardín'), tactil)
        ritual.wait_for(state='hidden')
        mazo = pagina.get_by_role('button', name='Mazo', exact=True)
        pulsar(mazo, tactil)
        pagina.get_by_role('dialog', name='Arcanos activos').get_by_role('button', name='Cerrar mazo').click()
        break
    assert 'tarot' in recompensas, recompensas
    return recompensas


def retiro_y_derrota(pagina):
    punto = pagina.evaluate('''() => {
      const p = pruebaAudio.partida;
      const { director, jardin, estado, camara } = p.prueba;
      while (director.vista().numero < 3) {
        director.avanzar(999, 0);
        for (let i = 0; i < 150 && !director.enRecompensa(); i++) director.avanzar(999, 0);
        if (!director.enRecompensa()) throw Error('No terminó la invasión');
        const premio = director.presentar(3, estado);
        if (premio.tipo === 'tarot') director.finalizarTarot(premio);
      }
      estado.energia = 100;
      const c = jardin.central.celda;
      const celda = { x: c.x + 1, y: c.y };
      if (!jardin.plantar('cerbatana', celda)) throw Error('No se pudo preparar la planta');
      p.dibujar();
      return camara.pantalla({ x: (celda.x + .5) * 16, y: (celda.y + .5) * 16 });
    }''')
    pagina.get_by_role('button', name='Pala, retirar planta').click()
    pagina.mouse.click(punto['x'], punto['y'])
    assert pagina.evaluate("gestosSonoros.at(-1)[0] === 'recuperar'")
    pagina.evaluate('''async () => {
      const p = pruebaAudio.partida;
      const { jardin, combate, camara } = p.prueba;
      const centro = jardin.central.celda;
      const { area, escala } = camara.vista();
      camara.enfocar(escala + 1, jardin.central.nucleo, { x: area.left - 48, y: area.top + 48 });
      const { ENEMIGOS } = await import('/src/catalogo.js');
      jardin.central.vida = .01;
      const bicho = combate.aparecerEn(centro.x + .5, centro.y + .5, ENEMIGOS.oruga);
      bicho.objetivo = jardin.central;
      for (let i = 0; i < 360; i++) p.simular(1/60);
      p.dibujar();
    }''')
    pagina.locator('.derrota:not([hidden]) button').first.wait_for()
    assert pagina.evaluate("['centralDanada','derrota'].every(tipo => gestosSonoros.some(([id, lugar]) => id === tipo && Object.keys(lugar).length === 0))")
    pagina.get_by_role('button', name='Mazo final', exact=True).or_(
        pagina.get_by_role('button', name='Mazo', exact=True)).click()
    pagina.get_by_role('dialog', name='Arcanos activos').get_by_role('button', name='Cerrar mazo').click()


def combate_denso(pagina):
    pagina.evaluate('''async () => {
      const p = pruebaAudio.partida;
      const { jardin, combate, director } = p.prueba;
      const tipos = ['cerbatana', 'espino', 'campanilla', 'hongo'];
      const x0 = jardin.central.celda.x;
      const y0 = jardin.central.celda.y;
      for (let y = -9; y <= 9; y++) {
        for (let x = -9; x <= 9; x++) {
          if (x || y) jardin.sembrar(tipos[(Math.abs(x + 2 * y)) % tipos.length], { x: x0 + x, y: y0 + y });
        }
      }
      const { ENEMIGOS } = await import('/src/catalogo.js');
      director.avanzar(999, 0);
      for (let i = 0; i < 30; i++) {
        const y = y0 - 8.5 + i % 18;
        combate.aparecerEn(x0 + 10 + i * .03, y, Object.values(ENEMIGOS)[i % 3]);
      }
      p.dibujar();
    }''')
    for _ in range(24):
        pagina.evaluate('''() => {
          const p = pruebaAudio.partida;
          for (let i = 0; i < 5; i++) p.simular(1/60);
          p.dibujar();
        }''')
        pagina.wait_for_timeout(50)
    resultado = pagina.evaluate('''() => {
      const { jardin, combate } = pruebaAudio.partida.prueba;
      return { plantas: jardin.plantas.length, enemigos: combate.enemigos.length, audio: pruebaAudio.audio.diagnostico() };
    }''')
    assert resultado['plantas'] >= 300 and resultado['audio']['picoVoces'] <= 16, resultado
    assert resultado['audio']['descartadas'] > 0, resultado
    return resultado


def estado_determinista(pagina, activo):
    pagina.evaluate('''activo => {
      pruebaAudio.audio.configurar({ activo });
      pruebaAudio.partida.prueba.estado.energia = 120;
    }''', activo)
    pagina.locator('.carta[data-tipo="cerbatana"]').click()
    punto = pagina.evaluate('''() => {
      const { camara, jardin } = pruebaAudio.partida.prueba;
      const { x, y } = jardin.central.nucleo;
      return camara.pantalla({ x: x + 16, y });
    }''')
    pagina.mouse.click(punto['x'], punto['y'])
    return pagina.evaluate('''() => {
      const p = pruebaAudio.partida;
      const { jardin, director, combate, estado } = p.prueba;
      for (let i = 0; i < 3900; i++) {
        if (director.enRecompensa()) break;
        p.simular(1/60);
      }
      p.dibujar();
      return {
        saldo: estado.energia, vida: jardin.central.vida,
        director: director.vista(), historia: director.historial(),
        plantas: jardin.plantas.map(p => [p.id, p.celda.x, p.celda.y, p.vida]),
        enemigos: combate.enemigos.map(e => [e.tipo.id, e.x, e.y, e.vida]),
      };
    }''')


informe = {}
with sync_playwright() as playwright:
    navegador = playwright.chromium.launch(channel='chrome')
    for nombre, ancho, alto, dpr, tactil in [
        ('escritorio', 1280, 800, 1, False),
        ('angosto', 320, 568, 1, True),
        ('vertical', 390, 844, 3, True),
        ('horizontal', 844, 390, 2, True),
        ('fraccional', 1024, 768, 1.25, False),
    ]:
        invertida = nombre == 'horizontal'
        pagina, errores = contexto(navegador, ancho, alto, dpr, tactil, 94118 if invertida else 94085)
        assert pagina.evaluate('contextos.length') == 0
        pulsar(pagina.get_by_role('button', name='Comenzar'), tactil)
        pulsar(pagina.get_by_role('button', name='Pausa'), tactil)
        pagina.wait_for_function("contextos.length === 1 && contextos[0].state === 'running'")
        pulsar(pagina.get_by_role('button', name='Catálogo'), tactil)
        pulsar(pagina.get_by_role('button', name='Volver'), tactil)
        verificar_panel(pagina, ancho, alto, tactil)
        volumen = pagina.get_by_role('slider', name='Volumen general')
        if tactil:
            caja = volumen.bounding_box()
            pagina.touchscreen.tap(caja['x'] + caja['width'] * .75, caja['y'] + caja['height'] * .5)
            assert .68 <= pagina.evaluate('pruebaAudio.audio.ajustes().general') <= .82
        volumen.press('Home')
        for _ in range(7):
            volumen.press('ArrowRight')
        assert pagina.evaluate('pruebaAudio.audio.ajustes().general') == .07
        pagina.screenshot(path=args.salida / f'ajustes-{nombre}.png', scale='device')
        pulsar(pagina.get_by_role('button', name='Audio', exact=True), tactil)
        assert pagina.evaluate('pruebaAudio.audio.ajustes().activo') is False
        pulsar(pagina.get_by_role('button', name='Audio', exact=True), tactil)
        assert pagina.evaluate('pruebaAudio.audio.ajustes().activo') is True
        pulsar(pagina.get_by_role('button', name='Volver'), tactil)
        pulsar(pagina.get_by_role('button', name='Reanudar'), tactil)
        premios = modos(pagina, tactil)
        estres = None
        if nombre == 'escritorio':
            retiro_y_derrota(pagina)
            pagina.evaluate('''() => {
              Object.defineProperty(document, 'hidden', { value: true, configurable: true });
              document.dispatchEvent(new Event('visibilitychange'));
            }''')
            pagina.wait_for_function("contextos[0].state === 'suspended'")
            pagina.evaluate('''() => {
              delete document.hidden;
              document.dispatchEvent(new Event('visibilitychange'));
            }''')
            pagina.wait_for_function("contextos[0].state === 'running'")
            pagina.evaluate('pruebaAudio.reiniciar()')
            assert pagina.evaluate('contextos.length') == 1
            assert pagina.evaluate('pruebaAudio.audio.ajustes().general') == .07
            estres = combate_denso(pagina)
        sonidos = pagina.evaluate('gestosSonoros.map(([id]) => id)')
        assert ('arcanoInvertido' if invertida else 'arcano') in sonidos
        for id in ['pausaAbrir', 'herbarioAbrir', 'herbarioCerrar', 'pausaCerrar', 'cierre',
                   'confirmar', 'premioTarot', 'ritualEntrada', 'respuesta', 'incorporar', 'mazo']:
            assert id in sonidos, (id, sonidos)
        pagina.evaluate('montajePrueba.destruir()')
        pagina.wait_for_function("contextos[0].state === 'closed'")
        abrir(pagina)
        assert pagina.evaluate('pruebaAudio.audio.ajustes().general') == .07
        assert not errores, errores
        informe[nombre] = dict(viewport=[ancho, alto], dpr=dpr, emulado=tactil, recompensas=premios, sonidos=sonidos)
        if estres:
            informe[nombre]['combate_denso'] = estres
        pagina.close()
        print(nombre, 'correcto', flush=True)
    activo, errores_activo = contexto(navegador, 1280, 800, 1, False)
    mudo, errores_mudo = contexto(navegador, 1280, 800, 1, False)
    activo.get_by_role('button', name='Comenzar').click()
    mudo.evaluate("document.querySelector('.herbario-entrada button').click()")
    A = estado_determinista(activo, True)
    B = estado_determinista(mudo, False)
    assert A == B and len(A['plantas']) > 1, (A, B)
    assert activo.evaluate('contextos.length') == 1 and mudo.evaluate('contextos.length') == 0
    assert not errores_activo and not errores_mudo
    informe['misma_partida_con_y_sin_audio'] = True
    navegador.close()

(args.salida / 'juego-audio.json').write_text(json.dumps(informe, ensure_ascii=False, indent=2), encoding='utf-8')
