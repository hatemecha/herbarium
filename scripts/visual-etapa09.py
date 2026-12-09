import json
from io import BytesIO
from PIL import Image
from runpy import run_path
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path.cwd()
out = Path(os.environ.get('HERBARIUM_CAPTURAS', root / 'docs/capturas/tarot-completo'))
out.mkdir(parents=True, exist_ok=True)
comprobar = run_path(str(root / '.agents/skills/herbarium-visual-review/scripts/comprobar_bloques.py'))['comprobar']
base = os.environ.get('HERBARIUM_URL', 'http://localhost:4189')
juego = root.joinpath('src/juego.js').read_text(encoding='utf-8')
juego = juego.replace('const semilla = semillaNueva();', 'const semilla = window.semillaPrueba;')
juego = juego.replace('  function dibujar() {', """  window.escenaTarot = { tablero, director, jardin, estado, combate, simular, dibujar, sincronizarAudio };
  function dibujar() {""")
juego = juego.replace('raf = requestAnimationFrame(bucle);\n  }\n\n  function detener', '/* reloj conducido por la prueba */\n  }\n\n  function detener')
juego = juego.replace(
    'tarot: crearTarot(semilla, Object.keys(ARCANOS).map(Number)),',
    "tarot: (() => { const t = crearTarot(semilla, Object.keys(ARCANOS).map(Number));"
    " return { ...t, mazo: () => window.mazoPrueba ?? t.mazo() }; })(),",
)

avanzar = """async (politica) => {
  const { ESTRATEGIAS } = await import('/src/estrategias.js');
  const { crearAleatorio } = await import('/src/aleatorio.js');
  const s = escenaTarot;
  window.azarPrueba ??= crearAleatorio(window.semillaPrueba + 2);
  for (let i = 0; i < 6000 && !document.querySelector('.tarot-dialogo[open]') && !s.combate.derrota(); i++) {
    if (i % 30 === 0 && !s.director.enRecompensa()) {
      const accion = ESTRATEGIAS[politica]?.({ t: s.combate.tiempo(), ...s, enemigos: s.combate.enemigos, aleatorio: window.azarPrueba });
      if (accion) s.jardin.plantar(accion.id, accion);
    }
    s.simular(1/60);
  }
  s.dibujar();
  return { tiempo:s.combate.tiempo(), numero:s.director.vista().numero, caido:s.combate.derrota() };
}"""
def siguiente(pagina, politica):
  for _ in range(8):
    info = pagina.evaluate(avanzar, politica)
    if pagina.locator('.tarot-dialogo[open]').count() or info['caido']: return info
  return info

with sync_playwright() as pw:
  browser = pw.chromium.launch(channel='chrome')
  informe = {}
  for nombre, ancho, alto, dpr, tactil, seed, reducido in [
    ('escritorio', 1280, 800, 1, False, 94085, False),
    ('vertical', 390, 844, 1.25, True, 94058, True),
    ('horizontal', 844, 390, 2, True, 94059, False),
    ('dpr-15', 1024, 768, 1.5, False, 94057, True),
    ('dpr-3', 390, 844, 3, True, 94058, False),
  ]:
    page = browser.new_page(viewport={'width': ancho, 'height': alto}, device_scale_factor=dpr, has_touch=tactil,
                           is_mobile=tactil, reduced_motion='reduce' if reducido else 'no-preference')
    page.add_init_script(f'window.semillaPrueba={seed};')
    page.route('**/src/juego.js', lambda route: route.fulfill(body=juego, content_type='text/javascript'))
    main = root.joinpath('src/main.js').read_text(encoding='utf-8')
    main = main.replace('montarHerbario(document', 'window.montaje = montarHerbario(document')
    if nombre == 'horizontal':
      main = '''document.documentElement.style.setProperty('--brand', '#619de2');
      document.documentElement.style.setProperty('--spark', '#e8bb67');
      ''' + main
    page.route('**/src/main.js', lambda route: route.fulfill(body=main, content_type='text/javascript'))
    errores = []
    page.on('pageerror', lambda error: errores.append(str(error)))
    page.goto(base)
    page.wait_for_function("typeof escenaTarot !== 'undefined'")
    page.evaluate("document.fonts.ready")
    assert page.evaluate("document.fonts.check('12px Terminus')")
    page.screenshot(path=out / f'{nombre}-entrada.png', scale='device')
    antes = page.evaluate("escenaTarot.combate.tiempo()")
    comenzar = page.get_by_role('button', name='Comenzar')
    assert comenzar.is_visible() and antes == 0
    if tactil: comenzar.tap()
    else: comenzar.press('Enter')
    assert comenzar.is_hidden()
    assert page.evaluate('''async () => {
      const { ilustrarArcano, ANCHO_TAROT, ALTO_TAROT } = await import('/src/sprites/tarot.js');
      const { ARCANOS } = await import('/src/efectosTarot.js');
      for (const id of Object.keys(ARCANOS)) {
        const normal = ilustrarArcano(id, false).getContext('2d').getImageData(0, 0, ANCHO_TAROT, ALTO_TAROT).data;
        const invertida = ilustrarArcano(id, true).getContext('2d').getImageData(0, 0, ANCHO_TAROT, ALTO_TAROT).data;
        for (let i = 0; i < normal.length; i++) {
          const espejo = normal.length - (i - i % 4) - 4 + i % 4;
          if (normal[i] !== invertida[espejo]) return false;
        }
      }
      return true;
    }''')
    cartas = []
    bloques = []
    tiempos = []
    cuadros = []
    for turno in range(7 if nombre == 'escritorio' else 2):
      info = siguiente(page, 'compacta' if not tactil else 'reactivo')
      if info['caido'] or not page.locator('.tarot-dialogo[open]').count(): break
      ritual = page.locator('.tarot-dialogo')
      ritual.locator('[data-fase=pregunta]').wait_for()
      antes = page.evaluate("JSON.stringify([escenaTarot.estado,escenaTarot.combate.tiempo()])")
      page.evaluate("for(let i=0;i<180;i++) escenaTarot.simular(1/60)")
      assert antes == page.evaluate("JSON.stringify([escenaTarot.estado,escenaTarot.combate.tiempo()])")
      if turno == 0:
        page.evaluate('''() => {
          Object.defineProperty(document, 'hidden', { value: true, configurable: true });
          document.dispatchEvent(new Event('visibilitychange'));
          document.querySelector('.tarot-opciones button').click();
          delete document.hidden;
          document.dispatchEvent(new Event('visibilitychange'));
        }''')
        assert ritual.locator('[data-fase=pregunta]').is_visible()
        toma = page.screenshot(path=out / f'{nombre}-pregunta.png', animations='disabled')
        if nombre == 'escritorio':
          cuadros.append((Image.open(BytesIO(toma)).convert('RGB'), 850))
      opcion = ritual.locator('.tarot-opciones button').nth(turno % 3)
      anterior = opcion.element_handle()
      if tactil: opcion.tap()
      else: opcion.focus(); page.keyboard.press('Enter')
      ritual.locator('[data-fase=carta]').wait_for()
      if turno == 0 and nombre == 'escritorio':
        for _ in range(7):
          toma = page.screenshot(scale='css')
          cuadros.append((Image.open(BytesIO(toma)).convert('RGB'), 48))
        cuadros[-1] = (cuadros[-1][0], 1200)
        cuadros[0][0].save(out/'ritual.gif', save_all=True,
                          append_images=[toma for toma, _ in cuadros[1:]],
                          duration=[duracion for _, duracion in cuadros], loop=0)
      anterior.evaluate('elemento => elemento.click()')
      if turno == 0:
        page.wait_for_timeout(320)
        lamina = ritual.locator('.tarot-lamina')
        escala = int(lamina.get_attribute('data-escala-pixel'))
        rect = lamina.bounding_box()
        fisico = Image.open(BytesIO(page.screenshot(scale='device')))
        erroresBloques, _ = comprobar(fisico, round(rect['x'] * dpr), round(rect['y'] * dpr), 32, 48, escala)
        bloques.append({'escala': escala, 'distintos': erroresBloques})
        assert erroresBloques == 0, (nombre, erroresBloques)
      assert ritual.locator('[data-fase=carta]').is_visible()
      carta = ritual.locator('h2').inner_text()
      nivel = ritual.get_by_text('Nivel 2', exact=True)
      cartas.append(carta + (' · Nivel 2' if nivel.count() else ''))
      if nivel.count() and nombre == 'escritorio':
        page.screenshot(path=out/'escritorio-repetida.png', animations='disabled')
      if turno == 0 or ('Invertida' in cartas[-1] and not any('Invertida' in c for c in cartas[:-1])):
        sufijo = '-invertida' if 'Invertida' in cartas[-1] else '-carta'
        page.screenshot(path=out / f'{nombre}{sufijo}.png', animations='disabled')
      continuar = ritual.get_by_role('button', name='Volver al jardín')
      if tactil:
        page.wait_for_timeout(250)
        continuar.tap()
      else: continuar.press('Enter')
      ritual.wait_for(state='hidden')
      assert page.evaluate("escenaTarot.director.vista().fase") == 'preparacion'
      if turno == 0:
        page.get_by_role('button',name='Mazo',exact=True).click()
        assert ritual.locator('[data-fase=mazo]').is_visible()
        antes = page.evaluate("escenaTarot.combate.tiempo()")
        page.evaluate("escenaTarot.simular(1)")
        assert antes == page.evaluate("escenaTarot.combate.tiempo()")
        if nombre == 'escritorio': page.screenshot(path=out / 'escritorio-mazo.png', animations='disabled')
        page.keyboard.press('Escape')
        assert ritual.is_hidden()
    assert cartas, (nombre, info, errores)
    if nombre == 'escritorio':
      # La partida sigue al dejar de reponer cultivos. La central cae por combate.
      for _ in range(10):
        info = siguiente(page, 'sin-reposicion')
        if info['caido']: break
        ritual = page.locator('.tarot-dialogo')
        ritual.locator('.tarot-opciones button').first.click()
        ritual.get_by_role('button', name='Volver al jardín').click()
        ritual.wait_for(state='hidden')
      assert info['caido'], info
      page.evaluate("for(let i=0;i<180;i++) escenaTarot.simular(1/60); escenaTarot.dibujar()")
      assert page.locator('.derrota-datos').is_visible()
      page.get_by_role('button', name='Mazo final').click()
      assert page.locator('.tarot-dialogo [data-fase=mazo]').is_visible()
      page.keyboard.press('Escape')
      page.screenshot(path=out/'escritorio-derrota.png', animations='disabled')
      page.evaluate('''() => {
        window.mazoPrueba = Array.from({ length: 22 }, (_, id) =>
          [false, true].map(invertida => ({ id, invertida, nivel: 2 }))).flat();
      }''')
      page.get_by_role('button', name='Mazo final').click()
      selector = page.get_by_role('combobox', name='Elegir arcano activo')
      assert selector.locator('option').count() == 44
      selector.select_option('43')
      assert page.locator('.tarot-dialogo').get_by_text('XXI · El Mundo · Invertida · Nivel 2', exact=True).count()
      page.screenshot(path=out/'escritorio-mazo-completo.png', animations='disabled')
      page.keyboard.press('Escape')
      page.evaluate('delete window.mazoPrueba')
      antes = page.evaluate("JSON.stringify([escenaTarot.estado,escenaTarot.combate.tiempo()])")
      page.evaluate("for(let i=0;i<180;i++) escenaTarot.simular(1/60)")
      assert antes == page.evaluate("JSON.stringify([escenaTarot.estado,escenaTarot.combate.tiempo()])")
      assert page.locator('.energia').is_hidden() and page.locator('.catalogo').is_hidden()
      assert page.locator('.derrota-marco').count() == 4
      page.get_by_role('button', name='Contemplar el jardín').click()
      assert page.locator('.derrota').is_hidden()
      page.keyboard.press('Tab')
      page.get_by_role('button', name='Centrar jardín').click()
      page.get_by_role('button', name='Volver al resumen').click()
      assert page.locator('.derrota-datos').is_visible()
      assert antes == page.evaluate("JSON.stringify([escenaTarot.estado,escenaTarot.combate.tiempo()])")
      page.get_by_role('button', name='Volver a jugar').click()
      assert page.locator('.derrota').is_hidden()
    page.locator('.pausa-boton').click()
    page.locator('[data-accion=catalogo]').click()
    page.locator('[data-grupo=tarot]').click()
    assert page.locator('.registro-ficha .tarot-lamina').is_visible()
    if nombre == 'escritorio': page.screenshot(path=out / 'escritorio-catalogo.png', animations='disabled')
    page.keyboard.press('Escape')
    page.locator('[data-accion=confirmar]').click()
    page.locator('[data-accion=reiniciar]').click()
    assert page.locator('.tarot-mazo').is_hidden()
    assert page.evaluate("escenaTarot.director.vista().numero") == 1
    datos = page.evaluate("JSON.parse(localStorage.getItem('herbarium:descubrimientos'))")
    assert set(datos) == {'tarot','plantas','enemigos'}
    assert all(':' in clave for clave in datos['tarot'])
    if nombre == 'escritorio':
      tiempos = page.evaluate('''() => {
        const e = escenaTarot;
        const especies = ['cerbatana', 'campanilla', 'espino', 'hongo'];
        const celdas = Array.from({ length: 575 }, (_, i) => ({
          x: i % 25 - 12, y: Math.floor(i / 25) - 11,
        })).filter(({ x, y }) => x || y).sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y));
        let total = 1;
        const informe = {};
        const medir = (fn, veces) => {
          const inicio = performance.now();
          for (let i = 0; i < veces; i++) fn();
          return (performance.now() - inicio) / veces;
        };
        for (const tamaño of [25, 100, 250, 400, 500]) {
          while (total < tamaño) {
            e.jardin.sembrar(especies[total % 4], celdas[total - 1]);
            total++;
          }
          e.dibujar();
          informe[tamaño] = {
            simulacion: medir(() => e.simular(1/60), 60),
            dibujoConInterfaz: medir(e.dibujar, 25),
            audioPresentacion: medir(e.sincronizarAudio, 100),
            pasoYDibujo: medir(() => { e.simular(1/60); e.dibujar(); }, 25),
          };
        }
        return informe;
      }''')
      page.screenshot(path=out/'500-plantas.png', animations='disabled')
    page.evaluate('montaje.destruir()')
    assert page.locator('.tarot-dialogo, .tarot-mazo').count() == 0
    assert not errores, errores
    informe[nombre] = {'viewport': [ancho, alto], 'dpr': dpr, 'tactilEmulado': tactil, 'movimientoReducido': reducido, 'paletaAlternativa': nombre == 'horizontal', 'cartas': cartas, 'bloquesFisicos': bloques, 'preparacionMsPorLlamada': tiempos}
    print(nombre, cartas, flush=True)
    page.close()
  atlas = browser.new_page(viewport={'width':1200,'height':1020})
  atlas.goto(base)
  atlas.get_by_role('button', name='Comenzar').click()
  atlas.evaluate('''async () => {
    const { ilustrarArcano } = await import('/src/sprites/tarot.js');
    const { ARCANOS } = await import('/src/efectosTarot.js');
    const fila = document.createElement('main');
    fila.style.cssText = 'position:fixed;inset:0;z-index:10;display:grid;grid-template-columns:repeat(6,148px);place-content:center;gap:16px;background:#0b0d11;color:#e8eaef';
    for (const [id, arcano] of Object.entries(ARCANOS)) {
      const figura = document.createElement('figure');
      figura.style.cssText = 'width:132px;margin:0;text-align:center';
      const lamina = ilustrarArcano(id, false);
      lamina.style.cssText = 'width:128px;height:192px;image-rendering:pixelated';
      const titulo = document.createElement('figcaption');
      titulo.style.cssText = 'margin-top:8px;font:16px Terminus,monospace';
      titulo.textContent = arcano.nombre;
      figura.append(lamina, titulo);
      fila.append(figura);
    }
    document.body.append(fila);
  }''')
  atlas.screenshot(path=out/'atlas.png', animations='disabled')
  atlas.evaluate('''async () => {
    const { ilustrarArcano } = await import('/src/sprites/tarot.js');
    const superficie = document.querySelector('main');
    superficie.replaceChildren();
    superficie.style.cssText += ';grid-template-columns:repeat(3,216px);gap:24px;';
    for (const id of [2, 16]) for (const escala of [2, 4, 6]) {
      const figura = document.createElement('figure');
      figura.style.cssText = 'margin:0;text-align:center';
      const lamina = ilustrarArcano(id, false);
      lamina.style.cssText = 'width:'+(lamina.width*escala)+'px;height:'+(lamina.height*escala)+'px;image-rendering:pixelated';
      const titulo = document.createElement('figcaption');
      titulo.textContent = escala + '×';
      figura.append(lamina, titulo);
      superficie.append(figura);
    }
  }''')
  atlas.screenshot(path=out/'densidades.png', animations='disabled')
  atlas.close()
  (out/'verificacion.json').write_text(json.dumps(informe, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')



