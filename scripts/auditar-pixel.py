"""Auditoría local del raster y las escenas de Herbarium."""
import argparse
import json
import math
import subprocess
import sys
from base64 import b64decode
from contextlib import contextmanager
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
from runpy import run_path
from threading import Thread
from urllib.parse import urlparse

from PIL import Image, ImageDraw
from playwright.sync_api import Error as ErrorNavegador, sync_playwright

RAIZ = Path(__file__).resolve().parent.parent
CACHE = RAIZ / '.cache'
REVISION = 'df2693e1665f41de9f924bfe3332fbe48580fd68'
SEMILLA = 94085
ESCENA = RAIZ / 'scripts/auditoria-pixel-escena.js'
BLOQUES = RAIZ / '.agents/skills/herbarium-visual-review/scripts/comprobar_bloques.py'
comprobar = run_path(str(BLOQUES))['comprobar']
CONFIGURACIONES = [
    ('escritorio', 1280, 800, 1, False, 'original', False),
    ('pequeno', 320, 568, 2, True, 'original', True),
    ('vertical', 390, 844, 3, True, 'brezo', False),
    ('horizontal', 844, 390, 2, True, 'lunar', False),
    ('fraccionario', 390, 844, 1.25, True, 'original', True),
    ('fraccionario-15', 1024, 768, 1.5, False, 'lunar', True),
]
INICIO = """
let ahora = 0, id = 0;
const cola = new Map();
Object.defineProperty(performance, 'now', { value: () => ahora });
window.requestAnimationFrame = callback => { cola.set(++id, callback); return id; };
window.cancelAnimationFrame = id => cola.delete(id);
window.pasosPixel = (cuadros = 1) => {
  for (let i = 0; i < cuadros; i++) {
    ahora += 1000 / 60;
    const pendientes = [...cola.values()];
    cola.clear();
    pendientes.forEach(callback => callback(ahora));
  }
};
"""


class ErrorAuditoria(RuntimeError):
    pass


def exigir(condicion, mensaje):
    if not condicion:
        raise ErrorAuditoria(mensaje)


@contextmanager
def servidor_local(url):
    if url:
        direccion = urlparse(url)
        exigir(direccion.scheme == 'http' and direccion.hostname in ('localhost', '127.0.0.1', '::1'),
               '--url requiere un servidor HTTP en loopback')
        yield url.rstrip('/')
        return

    class ServidorEstatico(SimpleHTTPRequestHandler):
        extensions_map = {**SimpleHTTPRequestHandler.extensions_map, '.js': 'text/javascript'}

        def __init__(self, *args, **kwargs):
            super().__init__(*args, directory=RAIZ, **kwargs)

        def log_message(self, formato, *args):
            pass

    with ThreadingHTTPServer(('127.0.0.1', 0), ServidorEstatico) as servidor:
        hilo = Thread(target=servidor.serve_forever, daemon=True)
        hilo.start()
        try:
            yield f'http://127.0.0.1:{servidor.server_port}'
        finally:
            servidor.shutdown()
            hilo.join()


class PixelWright:
    def __init__(self):
        carpeta = CACHE / 'pixelwright'
        self.cli = carpeta / 'skills/pixelwright/scripts/pxw.py'
        exigir(self.cli.is_file(), 'Falta PixelWright. Ver instalación en docs/ART_DIRECTION.md.')
        revision = subprocess.check_output(['git', '-C', str(carpeta), 'rev-parse', 'HEAD'], text=True).strip()
        exigir(revision == REVISION, f'Revisión de PixelWright inesperada: {revision}')
        self.doctor = self.ejecutar('doctor')
        exigir(self.doctor['version'] == '0.31.0' and self.doctor['ok'], 'PixelWright doctor falló')

    def ejecutar(self, *args, resultado_fallido=False):
        proceso = subprocess.run([sys.executable, str(self.cli), *map(str, args)],
                                 capture_output=True, encoding='utf-8', errors='replace', check=False)
        if proceso.returncode and (not resultado_fallido or not proceso.stdout.strip()):
            raise ErrorAuditoria(f'PixelWright {args[0]} ({proceso.returncode}): {proceso.stderr or proceso.stdout}')
        return json.loads(proceso.stdout)


def validar_png(imagen, dimensiones, permitidos, id):
    exigir(imagen.format == 'PNG' and imagen.size == dimensiones, f'Tamaño o formato incorrecto en {id}')
    colores = imagen.convert('RGBA').getcolors(imagen.width * imagen.height)
    exigir(all(a in (0, 255) for _, (_, _, _, a) in colores), f'Alfa intermedio en {id}')
    opacos = {(r, g, b) for _, (r, g, b, a) in colores if a}
    exigir(opacos, f'PNG vacío en {id}')
    if permitidos is not None:
        extras = opacos.difference(map(tuple, permitidos))
        exigir(not extras, f'Color fuera de paleta en {id}: {sorted(extras)}')
    return len(opacos)


def atlas_png(entrada, destino, escala):
    cartas = sorted(entrada.glob('arcano-*-0.png'))
    exigir(len(cartas) == 22, f'Atlas incompleto: {len(cartas)} cartas')
    w, h = 37 * escala, 55 * escala
    atlas = Image.new('RGBA', (6*w, 4*h), '#0b0d11')
    numeros = ImageDraw.Draw(atlas)
    for i, archivo in enumerate(cartas):
        with Image.open(archivo) as imagen:
            x, y = (i % 6) * w + 2 * escala, (i // 6) * h + escala
            atlas.alpha_composite(imagen.resize((32*escala, 48*escala), Image.Resampling.NEAREST), (x, y))
            if escala > 1:
                numeros.text((x, y+49*escala), str(i).zfill(2), fill='#a0a6b2')
    atlas.save(destino)


def auditar_nativos(herramienta, pagina, carpeta, referencia):
    entrada = carpeta / 'nativos'
    entrada.mkdir(parents=True, exist_ok=True)
    recetas = []
    inventario = []
    for item in pagina.evaluate('auditoriaPixel.nativos()'):
        id = item['id']
        archivo = entrada / f'{id}.png'
        archivo.write_bytes(b64decode(item['png']))
        permitidos = item['colores']
        exigir(referencia or permitidos is not None, f'Faltan roles de paleta de {id}')
        with Image.open(archivo) as imagen:
            cantidad = validar_png(imagen, (item['ancho'], item['alto']), permitidos, id)
        inventario.append({'id': id, 'grupo': item['grupo'], 'dimensiones': [item['ancho'], item['alto']],
                          'colores': cantidad, 'roles_comprobados': permitidos is not None})
        receta = {'id': id, 'input': str(archivo), 'snap': False, 'background': False, 'clean': False}
        if permitidos:
            receta['budget'] = len({tuple(color) for color in permitidos})
        recetas.append(receta)
    ruta = carpeta / 'recetas.json'
    ruta.write_text(json.dumps(recetas), encoding='utf-8')
    datos = herramienta.ejecutar('make', ruta, carpeta / 'pixelwright', '--no-aw', resultado_fallido=True)
    exigir(datos['ok'] and len(datos['sprites']) == len(inventario), 'PixelWright rechazó los PNG nativos')
    if carpeta.name == 'original':
        for id in ('central-0-0', 'arcano-00-0', 'arcano-02-0', 'arcano-16-0'):
            rejilla = herramienta.ejecutar('grid', entrada / f'{id}.png', carpeta / f'{id}-grilla.png',
                                          '--step', 1)
            item = next(item for item in inventario if item['id'] == id)
            exigir(rejilla['ok'] and rejilla['size'] == item['dimensiones'], f'Grilla inesperada en {id}')
    atlas_png(entrada, carpeta / 'atlas-1x.png', 1)
    atlas_png(entrada, carpeta / 'atlas-3x.png', 3)
    return inventario


def medir(imagen, rect, zona=(0, 0, 1, 1), *, nativo=None):
    k, ancho, alto, x, y, w, h, dpr, recorte = rect
    exigir((k >= 2 or (k == 1 and nativo is not None)) and not ancho % k and not alto % k,
           f'Escala o backing inválido: {rect[:-1]}')
    x, y, w, h = (dato * dpr for dato in (x, y, w, h))
    origen = round(x), round(y)
    exigir(abs(w - ancho) < .08 and abs(h - alto) < .08, f'Remuestreo del backing: {w} × {h} vs {ancho} × {alto}')
    exigir(max(abs(x - origen[0]), abs(y - origen[1])) < .08, f'Origen físico desplazado: {x:.3f}, {y:.3f}')
    x, y = origen
    arriba, derecha, abajo, izquierda = recorte
    min_x = max(0, x+izquierda, x+ancho*zona[0])
    min_y = max(0, y+arriba, y+alto*zona[1])
    max_x = min(imagen.width, x+ancho-derecha, x+ancho*zona[2])
    max_y = min(imagen.height, y+alto-abajo, y+alto*zona[3])
    inicio_x = x + math.ceil((min_x-x)/k)*k
    inicio_y = y + math.ceil((min_y-y)/k)*k
    fin_x = x + math.floor((max_x-x)/k)*k
    fin_y = y + math.floor((max_y-y)/k)*k
    logico = (fin_x-inicio_x)//k, (fin_y-inicio_y)//k
    exigir(min(logico) > 0, 'Falta área visible para verificar bloques completos')
    caja = inicio_x, inicio_y, fin_x, fin_y
    recortada = imagen.crop(caja)
    exigir(len(recortada.getcolors(recortada.width * recortada.height)) > 1, 'Recorte sin detalle')
    excluidos = 0
    if k == 1:
        fuente = nativo.crop((inicio_x-x, inicio_y-y, fin_x-x, fin_y-y))
        opacos = [(i, esperado[:3]) for i, esperado in enumerate(fuente.getdata()) if esperado[3] == 255]
        exigir(opacos, 'Sin píxeles opacos para comparar a 1×')
        destino = list(recortada.convert('RGB').getdata())
        distintos = [i for i, rgb in opacos if rgb != destino[i]]
        errores = len(distintos)
        ejemplos = [(i % logico[0], i // logico[0]) for i in distintos[:8]]
    else:
        muestra = recortada
        if nativo is not None:
            # Las esquinas transparentes dejan ver la grilla del mundo, que tiene otro origen.
            muestra = recortada.copy()
            fuente = nativo.getchannel('A')
            for j in range(logico[1]):
                for i in range(logico[0]):
                    sx, sy = inicio_x-x+i*k, inicio_y-y+j*k
                    if fuente.crop((sx, sy, sx+k, sy+k)).getextrema() == (0, 0):
                        px, py = i*k, j*k
                        muestra.paste(muestra.getpixel((px, py)), (px, py, px+k, py+k))
                        excluidos += 1
        errores, ejemplos = comprobar(muestra, 0, 0, *logico, k)
    return {'k': k, 'origen': origen, 'recorte': caja, 'logico': logico,
            'bloques': math.prod(logico)-excluidos, 'bloques_transparentes': excluidos,
            'inconsistentes': errores, 'ejemplos': ejemplos}, recortada


RECTANGULO = r"""(c) => {
  const b = c.getBoundingClientRect();
  const inset = getComputedStyle(c).clipPath.match(/^inset\((.*)\)$/);
  const conUnidad = inset ? inset[1].split(' ') : ['0px'];
  if (conUnidad.some(v => !v.endsWith('px'))) throw Error('Recorte físico no reconocido');
  const [a,borde=a,abajo=a,izquierda=borde] = conUnidad.map(parseFloat);
  return [+c.dataset.escalaPixel, c.width, c.height, b.x, b.y, b.width, b.height,
          devicePixelRatio, [a,borde,abajo,izquierda]];
}"""


def toma(pagina, carpeta, id, registros, superficies=()):
    archivo = carpeta / f'{id}.png'
    datos = pagina.screenshot(path=archivo, scale='device', animations='disabled')
    with Image.open(BytesIO(datos)) as imagen:
        for nombre, selector, *zona in superficies:
            registro = {'superficie': nombre, 'captura': archivo.name, 'resultado': 'ok'}
            try:
                localizar = pagina.locator(selector).filter(visible=True).first
                exigir(localizar.count(), f'Falta la superficie {selector}')
                rect = localizar.evaluate(RECTANGULO)
                if nombre in ('ficha', 'volumen', 'deslizador'):
                    caja = localizar.evaluate('''c => {
                      const p = c.parentElement.getBoundingClientRect();
                      return [Math.round(p.x * devicePixelRatio), Math.round(p.y * devicePixelRatio)];
                    }''')
                    exigir(tuple(caja) == tuple(round(pos * rect[7]) for pos in rect[3:5]),
                           'El dibujo quedó separado de su caja en el flujo')
                nativo = None
                carta = nombre.startswith('catalogo') and '.carta' in selector
                if carta or nombre in ('pala', 'mazo-herramienta') or (rect[0] == 1 and nombre == 'ficha'):
                    png = localizar.evaluate("c => c.toDataURL().split(',')[1]")
                    nativo = Image.open(BytesIO(b64decode(png))).convert('RGBA')
                medidas, recortada = medir(imagen, rect, *zona, nativo=nativo)
                registro.update(medidas)
                recortada.resize((recortada.width*2, recortada.height*2), Image.Resampling.NEAREST).save(
                    carpeta / f'{id}-{nombre}-detalle.png')
                exigir(not medidas['inconsistentes'], f"{medidas['inconsistentes']} bloques inconsistentes")
            except (ErrorAuditoria, ErrorNavegador, ValueError) as error:
                registro.update(resultado='error', error=str(error))
            registros.append(registro)
    return datos


def pagina_juego(navegador, url, configuracion, errores):
    _, ancho, alto, dpr, tactil, paleta, reducido = configuracion
    pagina = navegador.new_page(viewport={'width': ancho, 'height': alto}, device_scale_factor=dpr,
                                has_touch=tactil, is_mobile=tactil, reduced_motion='reduce' if reducido else 'no-preference')
    pagina.set_default_timeout(5000)
    pagina.on('pageerror', lambda error: errores.append(str(error)))
    pagina.add_init_script(INICIO + f"""
    localStorage.setItem('herbarium:paleta', '{paleta}');
    localStorage.setItem('herbarium:descubrimientos', JSON.stringify({{
      plantas: ['central','cerbatana','espino','campanilla','hongo'],
      enemigos: ['escarabajo','pulgon','oruga'],
      tarot: Array.from({{length: 22}}, (_, id) => [id + ':0', id + ':1']).flat()
    }}));
    """)

    def instrumentar(ruta):
        respuesta = ruta.fetch()
        juego = respuesta.text().replace('\r\n', '\n')
        inicio = '  actualizarEnergia();\n\n  return {'
        tarot = 'tarot: crearTarot(semilla, Object.keys(ARCANOS).map(Number)),'
        exigir(inicio in juego and tarot in juego and 'const semilla = semillaNueva();' in juego,
               'La instrumentación del juego perdió su entrada')
        juego = juego.replace('const semilla = semillaNueva();', f'const semilla = {SEMILLA};', 1)
        juego = juego.replace(inicio, '  globalThis.escenaPixel = { jardin, camara, estado, combate, director,'
                              ' tarotUI, simular, dibujar };\n' + inicio, 1)
        juego = juego.replace(tarot, """tarot: (() => {
          const tarot = crearTarot(semilla, Object.keys(ARCANOS).map(Number));
          return { ...tarot, mazo: () => globalThis.auditoriaPixel?.cartas ?? tarot.mazo(),
            responder: (...args) => {
              const respuesta = tarot.responder(...args);
              return respuesta && (globalThis.cartaPixel ?? respuesta);
            } };
        })(),""", 1)
        ruta.fulfill(response=respuesta, body=juego)

    pagina.route('**/src/juego.js', instrumentar)
    pagina.route('**/__auditoria_pixel__.js', lambda ruta: ruta.fulfill(
        path=ESCENA, content_type='text/javascript'))
    pagina.goto(url)
    pagina.add_script_tag(type='module', url=url + '/__auditoria_pixel__.js')
    pagina.wait_for_function('globalThis.auditoriaPixel && globalThis.escenaPixel')
    pagina.evaluate('document.fonts.ready')
    pagina.evaluate('pasosPixel(2)')
    return pagina


def pulsar(control, tactil):
    if tactil:
        control.tap()
    else:
        control.click()


def avanzar(pagina, pasos):
    pagina.evaluate('(n) => auditoriaPixel.avanzar(n)', pasos)


def animacion(pagina, carpeta, nombre, cuadros, pasos):
    imagenes = []
    for _ in range(cuadros):
        pagina.evaluate('(n) => pasosPixel(n)', pasos)
        datos = pagina.screenshot(scale='css', animations='disabled')
        imagenes.append(Image.open(BytesIO(datos)).convert('RGB'))
    imagenes[0].save(carpeta / f'{nombre}.gif', save_all=True, append_images=imagenes[1:],
                     duration=round(pasos * 1000 / 60), loop=0, optimize=False)


def escenas(pagina, carpeta, configuracion, registros):
    nombre, _, _, _, tactil, _, reducido = configuracion
    capturar = lambda id, *sup: toma(pagina, carpeta, id, registros, sup)
    tablero = ('tablero', '.tablero', (.36, .35, .64, .64))
    energia = ('energia', '.energia-lienzo')
    carta = ('catalogo', '.catalogo .carta-lienzo')
    lamina = ('lamina', '.tarot-dialogo .tarot-lamina')
    capturar('entrada', ('entrada', '.herbario-entrada h1 canvas'), ('comenzar', '.herbario-entrada button canvas'))
    comenzar = pagina.get_by_role('button', name='Comenzar')
    if tactil:
        comenzar.tap()
    else:
        comenzar.press('Enter')
        pagina.mouse.move(1, 1)
    avanzar(pagina, 30)
    capturar('jardin', tablero, energia, carta, ('pausa-boton', '.pausa-boton canvas'))

    pagina.evaluate('escenaPixel.estado.energia = 40')
    avanzar(pagina, 2)
    pulsar(pagina.locator('.catalogo .carta').first, tactil)
    punto = pagina.evaluate("""() => {
      const {x, y} = escenaPixel.jardin.central.celda;
      return escenaPixel.camara.pantalla({x:(x+1.5)*16, y:(y+.5)*16});
    }""")
    if tactil:
        pagina.touchscreen.tap(punto['x'], punto['y'])
        capturar('seleccion')
        pagina.touchscreen.tap(punto['x'], punto['y'])
    else:
        pagina.mouse.move(punto['x'], punto['y'])
        capturar('seleccion')
        pagina.mouse.click(punto['x'], punto['y'])
        pagina.mouse.move(1, 1)
    avanzar(pagina, 12)
    exigir(pagina.evaluate('escenaPixel.jardin.plantas.length') == 2, 'Falló la compra en el juego')
    capturar('compra', tablero, energia)
    k = pagina.locator('.tablero').get_attribute('data-escala-pixel')
    pagina.locator('.tablero').press('+')
    pagina.evaluate('pasosPixel(2)')
    exigir(int(pagina.locator('.tablero').get_attribute('data-escala-pixel')) > int(k), 'El zoom no cambió de escala')
    capturar('zoom', tablero)
    pulsar(pagina.get_by_role('button', name='Centrar jardín'), tactil)

    avanzar(pagina, 60)
    pagina.evaluate('auditoriaPixel.jardinDenso()')
    avanzar(pagina, 19)
    # Las motas hacia el HUD componen una grilla propia sobre el eje central.
    capturar('combate', ('tablero', '.tablero', (.38, .35, .48, .64)), energia)
    capturar('catalogo-plantas', *(('catalogo-' + tipo, f'.catalogo .carta[data-tipo="{tipo}"] canvas')
                                  for tipo in ('cerbatana', 'espino', 'campanilla', 'hongo')))
    if nombre == 'escritorio':
        animacion(pagina, carpeta, 'combate', 26, 5)
    pagina.evaluate('auditoriaPixel.recompensa()')
    capturar('recompensa', ('premio', '.recompensa canvas[data-escala-pixel]'),
             ('aviso', '.escenario-evento canvas'))

    pausa = pagina.locator('.pausa-dialogo')
    pulsar(pagina.locator('.pausa-boton'), tactil)
    capturar('pausa', ('pausa', '.pausa-dialogo [data-vista=menu] h2 canvas'))
    for accion, vista in [('paleta', 'paleta'), ('sonido', 'sonido'), ('ayuda', 'ayuda'), ('catalogo', 'catalogo')]:
        pulsar(pausa.locator(f'[data-accion={accion}]'), tactil)
        selector = f'.pausa-dialogo [data-vista={vista}]'
        superficies = [(vista, f'{selector} h2 canvas')]
        if vista == 'sonido':
            superficies.extend([('volumen', f'{selector} .sonido-nivel canvas'),
                                 ('deslizador', f'{selector} .sonido-control canvas')])
            control = pagina.get_by_role('slider', name='Volumen general')
            valor = control.input_value()
            control.press('ArrowRight')
            exigir(int(control.input_value()) == int(valor) + 1, 'El volumen no responde al teclado')
            control.press('ArrowLeft')
            capturar('sonido-teclado')
            pagina.locator(f'{selector} [data-accion=volver]').focus()
        capturar(vista, *superficies)
        if vista == 'catalogo':
            for grupo in ('enemigos', 'tarot'):
                pulsar(pausa.locator(f'[data-grupo={grupo}]'), tactil)
                tipo = '.tarot-lamina' if grupo == 'tarot' else 'canvas'
                capturar('herbario-' + grupo, ('ficha', '.registro-ficha ' + tipo))
            if tactil:
                pausa.locator('.registro-contenido').evaluate('(e) => { e.scrollTop = e.scrollHeight; }')
                pagina.evaluate('pasosPixel(2)')
                capturar('herbario-scroll')
        pulsar(pausa.locator(f'[data-vista={vista}] [data-accion=volver]'), tactil)
    pulsar(pausa.locator('[data-accion=reanudar]'), tactil)

    pagina.evaluate('escenaPixel.tarotUI.abrir(() => {})')
    dialogo = pagina.locator('.tarot-dialogo')
    capturar('ritual-pregunta', ('pregunta', '.tarot-dialogo h2 canvas'))
    pulsar(dialogo.locator('.tarot-opciones button').first, tactil)
    dialogo.locator('.tarot-lamina').wait_for()
    if nombre == 'escritorio':
        animacion(pagina, carpeta, 'ritual', 14, 4)
    pagina.evaluate('pasosPixel(45)')
    capturar('ritual-carta', lamina)
    pulsar(dialogo.get_by_role('button', name='Volver al jardín'), tactil)
    dialogo.wait_for(state='hidden')

    pagina.evaluate('escenaPixel.tarotUI.consultar()')
    capturar('mazo', lamina)
    pulsar(dialogo.get_by_role('button', name='Cerrar mazo'), tactil)

    pagina.evaluate('auditoriaPixel.habilitarPala()')
    pala = pagina.locator('.catalogo .pala')
    pulsar(pala, tactil)
    pagina.evaluate('escenaPixel.dibujar()')
    exigir(pala.get_attribute('aria-pressed') == 'true', 'La Pala no se activó')
    capturar('herramientas', ('pala', '.catalogo .pala canvas'), ('mazo-herramienta', '.catalogo .tarot-mazo canvas'))
    pulsar(pala, tactil)
    pagina.evaluate('escenaPixel.dibujar()')

    # El combate real resuelve la última mordida. El director sale de recompensa primero.
    pagina.evaluate("""() => {
      const s = escenaPixel;
      const premio = s.director.presentar(10, s.estado);
      if (premio?.tipo === 'tarot') s.director.finalizarTarot(premio);
      auditoriaPixel.derrota();
    }""")
    pagina.locator('.derrota-datos').wait_for()
    capturar('derrota', ('derrota', '.derrota > h2 canvas'))
    pulsar(pagina.get_by_role('button', name='Contemplar el jardín'), tactil)
    capturar('contemplacion', tablero, ('volver', '.derrota-volver canvas'))


def auditar_orientaciones(navegador, url):
    configuracion = ('orientaciones', 1280, 800, 1, False, 'original', True)
    errores = []
    pagina = pagina_juego(navegador, url, configuracion, errores)
    try:
        pagina.get_by_role('button', name='Comenzar').press('Enter')
        pagina.evaluate("""() => {
          for (let i = 0; i < 44; i++) {
            cartaPixel = auditoriaPixel.cartas[i];
            escenaPixel.tarotUI.abrir(() => {});
            document.querySelector('.tarot-opciones button').click();
            if (!auditoriaPixel.comprobarLamina('.tarot-dialogo .tarot-lamina', i)) {
              throw Error('La lámina del ritual no coincide en ' + i);
            }
            [...document.querySelectorAll('.tarot-dialogo button')].find(
              b => b.textContent.includes('Volver al jardín')).click();
          }
          delete globalThis.cartaPixel;
          escenaPixel.tarotUI.consultar();
          for (let i = 0; i < 44; i++) {
            const selector = document.querySelector('.tarot-indice');
            selector.value = i;
            selector.dispatchEvent(new Event('change', { bubbles: true }));
            if (!auditoriaPixel.comprobarLamina('.tarot-dialogo .tarot-lamina', i)) {
              throw Error('La lámina del mazo no coincide en ' + i);
            }
          }
        }""")
        pagina.get_by_role('button', name='Cerrar mazo').click()
        pagina.locator('.pausa-boton').click()
        pagina.locator('[data-accion=catalogo]').click()
        pagina.locator('[data-grupo=tarot]').click()
        pagina.evaluate("""() => {
          const botones = [...document.querySelectorAll('button[data-arcano]')];
          if (botones.length !== 44) throw Error('Faltan orientaciones en el herbario');
          botones.forEach((boton, i) => {
            boton.click();
            if (!auditoriaPixel.comprobarLamina('.registro-ficha .tarot-lamina', i)) {
              throw Error('La lámina del herbario no coincide en ' + i);
            }
          });
        }""")
        exigir(not errores, '\n'.join(errores))
        return {'ritual': 44, 'mazo': 44, 'herbario': 44}
    finally:
        pagina.close()


def auditar_laboratorio(navegador, url, salida):
    for nombre, ancho, alto in [('escritorio', 1280, 800), ('pequeno', 320, 568)]:
        pagina = navegador.new_page(viewport={'width': ancho, 'height': alto})
        try:
            pagina.goto(url + '/lab-audio.html')
            pagina.evaluate('document.fonts.ready')
            exigir(pagina.get_by_role('heading', name='Laboratorio sonoro').is_visible(), 'Falta el laboratorio')
            exigir(pagina.get_by_role('slider').count() == 1, 'Falta el control de volumen del laboratorio')
            exigir(pagina.evaluate('document.documentElement.scrollWidth === innerWidth'),
                   'El laboratorio desborda horizontalmente')
            pagina.screenshot(path=salida / f'laboratorio-{nombre}.png', full_page=True)
        finally:
            pagina.close()


def calibrar(salida):
    muestra = Image.new('RGBA', (8, 4), (15, 20, 25, 255))
    for y in range(4):
        for x in range(4, 8):
            muestra.putpixel((x, y), (225, 240, 240, 255))
    ruta = salida / 'control.png'
    muestra.save(ruta)
    with Image.open(ruta) as png:
        validar_png(png, (8, 4), [(225, 240, 240), (15, 20, 25)], 'control')
        rect = [2, 8, 4, 0, 0, 8, 4, 1, [0, 0, 0, 0]]
        exigir(medir(png, rect)[0]['inconsistentes'] == 0, 'Falló el control positivo')
        def rechaza(prueba, parte):
            try:
                prueba()
            except ErrorAuditoria as error:
                exigir(parte in str(error), str(error))
                return
            raise ErrorAuditoria('La calibración no rechazó ' + parte)
        rechaza(lambda: validar_png(png, (8, 4), [(225, 240, 240)], 'control'), 'fuera de paleta')
        desplazado = rect[:]
        desplazado[3] = .25
        rechaza(lambda: medir(png, desplazado), 'Origen físico desplazado')
    muestra.putpixel((1, 1), (0, 0, 0, 255))
    exigir(medir(muestra, rect)[0]['inconsistentes'] == 1, 'El verificador dejó pasar un bloque alterado')
    return ['bloque alterado', 'origen desplazado', 'color fuera de paleta']


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url', help='Servidor local de referencia. Por defecto usa el árbol actual en loopback.')
    parser.add_argument('--salida', type=Path, default=CACHE/'auditoria-pixel/actual')
    parser.add_argument('--referencia', action='store_true', help='Acepta el inventario antiguo del tarot sin catálogo de tintas.')
    args = parser.parse_args()
    salida = args.salida.resolve()
    exigir(salida.is_relative_to(CACHE.resolve()), 'Guardá los resultados en .cache/.')
    salida.mkdir(parents=True, exist_ok=True)
    herramienta = PixelWright()
    informe = {'semilla': SEMILLA, 'referencia': args.referencia, 'pixelwright': herramienta.doctor,
               'calibracion': calibrar(salida), 'nativos': {}, 'escenas': {}, 'errores': []}

    def verificar(etiqueta, funcion):
        try:
            return funcion()
        except (ErrorAuditoria, ErrorNavegador, ValueError, OSError) as error:
            mensaje = f'{etiqueta}: {error}'
            informe['errores'].append(mensaje)
            print(mensaje, file=sys.stderr, flush=True)
            return None

    with servidor_local(args.url) as url, sync_playwright() as playwright:
        navegador = playwright.chromium.launch(channel='chrome')
        informe['chrome'] = navegador.version
        for configuracion in CONFIGURACIONES:
            nombre, ancho, alto, dpr, tactil, paleta, reducido = configuracion
            errores = []
            pagina = verificar(nombre, lambda: pagina_juego(navegador, url, configuracion, errores))
            if pagina is None:
                continue
            carpeta = salida / nombre
            carpeta.mkdir(exist_ok=True)
            registros = []
            try:
                if paleta not in informe['nativos']:
                    resultado = verificar('nativos ' + paleta, lambda: auditar_nativos(
                        herramienta, pagina, salida / paleta, args.referencia))
                    if resultado:
                        informe['nativos'][paleta] = resultado
                verificar(nombre, lambda: escenas(pagina, carpeta, configuracion, registros))
            finally:
                pagina.close()
            informe['escenas'][nombre] = {'viewport': [ancho, alto], 'dpr': dpr, 'tactil_emulado': tactil,
                                          'paleta': paleta, 'movimiento_reducido': reducido, 'superficies': registros}
            informe['errores'].extend(f'{nombre}: {error}' for error in errores)
            fallos = [f"{nombre}/{r['captura']}/{r['superficie']}: {r['error']}" for r in registros if r['resultado'] != 'ok']
            informe['errores'].extend(fallos)
            print(f'{nombre}: {len(registros)-len(fallos)}/{len(registros)} superficies', flush=True)
        informe['orientaciones'] = verificar('orientaciones', lambda: auditar_orientaciones(navegador, url))
        verificar('laboratorio', lambda: auditar_laboratorio(navegador, url, salida))
        navegador.close()

    archivo = salida / 'informe.json'
    archivo.write_text(json.dumps(informe, ensure_ascii=False, indent=2)+'\n', encoding='utf-8')
    for error in informe['errores']:
        if '/' in error:
            print(error, file=sys.stderr)
    print(f"{len(informe['errores'])} errores. Informe: {archivo}", flush=True)
    return bool(informe['errores'])


if __name__ == '__main__':
    try:
        sys.exit(main())
    except (ErrorAuditoria, ErrorNavegador, OSError, subprocess.CalledProcessError) as error:
        sys.exit(str(error))
