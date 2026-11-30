"""Renderiza las muestras del laboratorio y mide la salida estéreo de Web Audio."""

import argparse
import base64
import json
import os
from pathlib import Path
from urllib.parse import urljoin
import wave

from playwright.sync_api import Error, sync_playwright


ESCENAS = ("efectos", "variantes", "musica", "combate", "tarot", "final")
PANTALLAS = (
    ("escritorio", 1280, 800, 1, False),
    ("compacto", 320, 568, 1, True),
    ("vertical", 390, 844, 3, True),
    ("horizontal", 844, 390, 2, True),
    ("fraccional", 960, 700, 1.25, False),
)


def comprobar_lab(navegador, url, salida):
    pantallas = []
    for nombre, ancho, alto, dpr, tactil in PANTALLAS:
        pagina = navegador.new_page(
            viewport={"width": ancho, "height": alto}, device_scale_factor=dpr,
            has_touch=tactil, is_mobile=tactil, reduced_motion="reduce",
        )
        errores = []
        pagina.on("pageerror", lambda error: errores.append(str(error)))
        pagina.goto(url)
        pagina.evaluate("document.fonts.ready")
        pagina.locator("[data-efecto] option").first.wait_for(state="attached")
        assert pagina.evaluate("document.documentElement.scrollWidth === innerWidth"), nombre
        assert pagina.evaluate(
            "Array.from(document.querySelectorAll('.lab button')).filter(b=>!b.hidden).every(b => b.offsetHeight >= 44)"
        ), nombre
        pagina.locator("[data-efecto]").select_option("plantar")
        boton = pagina.get_by_role("button", name="Variante B")
        if tactil:
            boton.tap()
        else:
            boton.press("Enter")
        pagina.wait_for_function("document.querySelector('[data-estado]').textContent.includes('Variante B')")
        pagina.wait_for_function(
            """() => /Pico -[0-9]+ dBFS/.test(
                    document.querySelector('[data-medicion]').value
                )"""
        )
        pagina.locator("[data-detener]").click()
        alternativa = pagina.locator("[data-alternativas] button").first
        etiqueta = alternativa.inner_text()
        alternativa.click()
        pagina.wait_for_function(
            "etiqueta => document.querySelector('[data-estado]').textContent === etiqueta", arg=etiqueta
        )
        pagina.locator("[data-detener]").click()
        pagina.locator("[data-volumen]").press("Home")
        assert pagina.locator("[data-porcentaje]").inner_text() == "0 %", nombre
        pagina.locator("[data-volumen]").press("End")
        assert pagina.locator("[data-porcentaje]").inner_text() == "100 %", nombre
        pagina.locator("[data-volumen]").fill("65")
        pagina.locator("[data-fase]").select_option("combate")
        pagina.locator("[data-capa]").select_option("pulso")
        pagina.get_by_role("button", name="Escuchar frase").click()
        pagina.wait_for_function("document.querySelector('[data-estado]').textContent.includes('Pulso')")
        pagina.locator("[data-detener]").click()
        pagina.screenshot(path=salida / f"lab-{nombre}.png", full_page=True)
        assert not errores, errores
        pantallas.append({"nombre": nombre, "ancho": ancho, "alto": alto, "dpr": dpr, "tactoEmulado": tactil})
        pagina.close()
        print(f"Laboratorio · {nombre} {ancho}×{alto} DPR {dpr}", flush=True)
    return pantallas


def renderizar(navegador, url, salida):
    pagina = navegador.new_page()
    pagina.goto(url)
    muestras = {}
    for escena in ESCENAS:
        resultado = pagina.evaluate(
            """async (id) => {
                const laboratorio = await import('./src/audio/laboratorio.js');
                const {archivo, mediciones} = await laboratorio.renderizarMuestra(id);
                const datos = await new Promise((resolve, reject) => {
                    const lector = new FileReader();
                    lector.onload = () => resolve(lector.result.split(',')[1]);
                    lector.onerror = () => reject(lector.error);
                    lector.readAsDataURL(archivo);
                });
                return {datos, mediciones};
            }""",
            escena,
        )
        destino = salida / f"{escena}.wav"
        destino.write_bytes(base64.b64decode(resultado["datos"], validate=True))
        mediciones = resultado["mediciones"]
        assert mediciones["noFinitas"] == 0, (escena, mediciones)
        assert mediciones["clipping"] == 0, (escena, mediciones)
        assert 0 < mediciones["pico"] < 1, (escena, mediciones)
        assert mediciones["mono"]["noFinitas"] == mediciones["mono"]["clipping"] == 0, escena
        assert mediciones["mono"]["pico"] > 0, escena
        assert mediciones["antes"]["picoVoces"] <= mediciones["limiteVocesEfectos"], escena
        assert mediciones["liberado"]["nodosVoz"] == mediciones["liberado"]["bytesCache"] == 0, escena
        if escena == "combate":
            assert mediciones["antes"]["descartadas"] > 0, escena
        if escena in ("efectos", "variantes"):
            assert mediciones["antes"]["descartadas"] == 0, escena
        with wave.open(str(destino), "rb") as wav:
            assert wav.getsampwidth() == 2 and wav.getnchannels() == 2, escena
            assert wav.getframerate() == mediciones["tasa"], escena
            assert wav.getnframes() / wav.getframerate() == mediciones["duracion"], escena
        muestras[escena] = {**mediciones, "archivo": destino.name, "bytesWav": destino.stat().st_size}
        print(f"{escena}.wav · {mediciones['duracion']:.2f} s · {mediciones['picoDbfs']:.1f} dBFS", flush=True)
    efectos = pagina.evaluate(
        """async () => (await import('./src/audio/laboratorio.js')).medirEfectos()"""
    )
    for id_efecto, variantes in efectos.items():
        for variante in variantes:
            assert variante["noFinitas"] == variante["clipping"] == 0, (id_efecto, variante)
            assert 0 < variante["pico"] < 1, (id_efecto, variante)
    pagina.close()
    return muestras, efectos


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--url", default=os.environ.get("HERBARIUM_URL", "http://localhost:4173"))
    parser.add_argument("--salida", type=Path, required=True)
    args = parser.parse_args()
    args.salida.mkdir(parents=True, exist_ok=True)
    url = urljoin(args.url.rstrip("/") + "/", "lab-audio.html")
    with sync_playwright() as pw:
        try:
            navegador = pw.chromium.launch(channel="chrome")
        except Error:
            navegador = pw.chromium.launch()
        pantallas = comprobar_lab(navegador, url, args.salida)
        muestras, efectos = renderizar(navegador, url, args.salida)
        informe = {
            "navegador": navegador.version,
            "url": url,
            "bandasHz": [[0, 200], [200, 1500], [1500, 5000], [5000, 22050]],
            "pantallas": pantallas,
            "muestras": muestras,
            "efectos": efectos,
        }
        (args.salida / "mediciones.json").write_text(
            json.dumps(informe, indent=2, ensure_ascii=False, allow_nan=False) + "\n", encoding="utf-8"
        )
        navegador.close()


if __name__ == "__main__":
    main()
