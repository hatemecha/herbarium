# Herbarium v1.0.0-rc.1

**Base de trabajo** `7cc7bae`. La candidata se ejecuta en el juego principal. No se necesita acceso a red para jugar una vez servidos los archivos locales.

## Qué cambió

- La planta central aparece antes del inicio. «Comenzar» arranca el reloj y sirve de gesto para Web Audio. La indicación inicial explica el origen de la energía y cambia al elegir una planta. Desaparece tras cultivar. Pausa → Cómo jugar permite volver a leer las reglas, omitir la indicación o reactivarla.
- El catálogo informa la función aun con saldo insuficiente. La ficha de pausa consulta un ejemplar vivo de la especie, cuando existe, e indica su casilla, vida máxima efectiva, ataque y modificador de daño por mordida. Se ajustó la descripción del Espino para explicar el desvío y la respuesta a las mordidas. El tablero permite seleccionar casillas con flechas y actuar con Enter. Puntero, teclado y tacto usan las mismas reglas de alcance, precio y adyacencia. En táctil se conserva la confirmación en dos toques.
- El resumen explica la derrota de la central y permite abrir el mazo final, contemplar el jardín congelado y volver a las cifras. La partida se reinicia desde el resumen o desde Pausa.
- Una caché del perímetro cultivable invalida su geometría al nacer, desaparecer o retirar una planta. La energía y los descuentos se vuelven a comprobar en cada consulta.
- La geometría local de la iluminación de la central se precalcula para reutilizar distancias y ángulos. La ondulación, el pulso y el tramado conservan su cálculo.
- La configuración de producción solo cambia la garantía del primer tarot. Plantas, insectos, oleadas, economía, arcanos, preguntas, partitura y mezcla conservan sus parámetros.
- La revisión artística posterior redibujó las 22 láminas simbólicas en una grilla de 32 × 48. El ritual, el mazo y el catálogo usan la misma baraja con los acentos de la paleta activa. El propietario indicó que el resultado visual no lo dejó conforme. La dirección artística del tarot sigue pendiente de aprobación.

La entrada usa la flor, una acción y espacio oscuro. Conserva la baja densidad gráfica y el texto raster que se examinaron en las referencias. La ayuda aplica una tarea a la vez y el protocolo observa dónde se detiene una persona antes de intervenir. [MEK.txt](https://mektxt.com/) · [DOS-AGE](https://dos-age.com/) · [Equipo de Portal sobre su proceso de playtesting](https://media.gdcvault.com/GD_Mag_Archives/GDM_January_2008.pdf)

## Balance seleccionado

Primer tarot al segundo cierre como máximo. Los siguientes conservan el límite de cuatro cierres, los pesos energía/tarot/vacío de 50/30/20 y la protección contra dos vacíos consecutivos. Hace falta completar una invasión para optar a cualquier premio.

En calibración con 30 semillas emparejadas desde 94057, la política principiante obtuvo tarot en 15 partidas con el límite histórico y en 22 con el límite de dos en toda la secuencia. Ese piloto combinaba un cambio temprano y otro acumulativo. La validación independiente desde 98101 cambió **solo** el primer límite y encontró el efecto siguiente.

| Política principiante, 100 semillas por opción, 15 min totales | Límite inicial 4 | Límite inicial 2 |
| --- | ---: | ---: |
| Reciben algún tarot | 46 | 63 |
| Derrotas sin tarot | 54 | 37 |
| P10 / mediana / P90 activo al primer tarot entre quienes lo reciben | 1:07 / 1:13 / 4:10 | 1:09 / 2:30 / 2:34 |
| Mediana de supervivencia activa observada | 3:04 | 3:04 |
| Alcanzan el horizonte total de 15 min | 1 | 3 |

La mediana condicional sube porque más partidas reciben el premio al segundo cierre. La cola del tiempo de espera se acorta. Las políticas son reglas de simulación y sus dificultades o resultados no estiman cómo jugará una persona.

El piloto de puestos avanzados mantuvo un núcleo antes de favorecer posiciones con apoyo mutuo a tres a seis casillas de distancia. Con 30 semillas y el límite histórico, su mediana activa fue 23:02, contra 23:42 de la mixta y 29:25 observados de la compacta. Llegaron al horizonte 2, 2 y 23 respectivamente. Las censuras del jardín compacto impiden estimar su mediana de derrota con ese piloto. Se descartó obligar a expandir o agregar bonificaciones espaciales con esta evidencia. Las revisiones de daño acumulado, ablaciones, orientaciones y banco de preguntas de la [beta](tarot/BETA.md) siguen como antecedentes, con los límites muestrales indicados allí.

En una ablación emparejada de seis semillas, llegaron a 30 minutos cinco con mazo completo, tres sin la familia económica, tres sin resistencia y cinco sin posición. Dos barridos con una semilla por manifestación llegaron al horizonte de 15 minutos en las 44 variantes. Son pruebas de funcionamiento y sensibilidad gruesa, con resolución insuficiente para ordenar cartas o valorar la competitividad individual. El escenario de estrés con amenaza reducida y las 44 manifestaciones al nivel 10.000 completó 60:10 activos.

Para reproducir los cortes de 100 semillas con el simulador real:

```sh
node scripts/medir-etapa09.mjs 100 98101 principiante solo-mazo 15 4
node scripts/medir-etapa09.mjs 100 98101 principiante solo-mazo 15 2
node scripts/medir-etapa09.mjs 100 98101 todas solo-mazo 30 2
node scripts/medir-etapa09.mjs 100 98101 avanzada solo-mazo 30 2
```

Los umbrales de 5, 10, 15, 30 y 60 minutos se calculan sobre el reloj total instrumentado. Los percentiles de tiempo activo y primer tarot se informan por separado. Las partidas vivas al horizonte están censuradas y su duración observada es un límite inferior.

## Validación y rendimiento

Corte de producción con 100 semillas por política desde 98101. Todas las políticas de la tabla recibieron al menos un tarot en las 100 partidas. La primera compra mediana fue a 10,3 s activos. La mediana al primer tarot quedó aproximadamente en 2:30 y el P90 entre 2:35 y 2:36, según política.

| Política | P10 / mediana / P90 activo observado | Alcanzan 10 / 15 / 30 min totales | Invasiones superadas, media |
| --- | --- | ---: | ---: |
| Compacta | 25:49 / 29:25 / 29:25 | 100 / 100 / 60 | 13,42 |
| Con pala | 25:14 / 28:39 / 29:25 | 100 / 100 / 40 | 12,96 |
| Especializada | 21:14 / 24:13 / 28:01 | 100 / 100 / 3 | 11,43 |
| Mixta reactiva | 20:53 / 23:50 / 28:27 | 100 / 100 / 7 | 11,34 |
| Solo Cerbatanas | 18:20 / 20:56 / 23:39 | 100 / 100 / 1 | 10,27 |
| Puestos avanzados | 16:42 / 23:43 / 29:25 | 98 / 93 / 12 | 10,93 |

La compacta conserva su ventaja. Los puestos avanzados superaron el horizonte en cinco semillas más que la mixta y también perdieron antes en el extremo bajo. La pala automatizada hizo 13.526 retiradas en 100 partidas. Tomá su resultado como caso de uso intensivo de reposición. En las seis políticas salieron 2.855 cartas, 290 invertidas y 68 repeticiones de una manifestación. El corte histórico de la [beta](tarot/BETA.md) usa otras semillas y sirve como referencia descriptiva. Allí llegaron a 30 minutos 66 compactas, 41 con pala, 6 especializadas, 4 mixtas y 3 monocultivos de 100. La réplica a 60 minutos de esa configuración (100 semillas desde 94157) tuvo 63, 48, 11, 10 y 2 partidas al minuto 30, y tres compactas al minuto 60. En el piloto RC1 de 60 minutos (12 semillas nuevas por política desde 99101), cuatro compactas y una reactiva llegaron a 30 minutos. Una compacta llegó a 60.

- `npm test` cubre 132 regresiones, incluidas la garantía temprana, su límite posterior y la invalidación de la frontera al retirar.
- Chromium recorrió el ritual con reloj conducido, partidas simuladas dentro del montaje real, respuestas por los controles, mazo final de 44 manifestaciones y 22 imágenes invertidas comparadas píxel a píxel con su giro. Hubo vista vertical, horizontal, DPR de 1 a 3 incluyendo 1,25 y 1,5, movimiento reducido, táctil emulado y paleta alternativa. La escala se verificó sobre el raster de la carta para cada densidad.
- Firefox y WebKit de escritorio pasaron entrada, generación de energía, pausa, ayuda y redimensionamiento con almacenamiento ilegible y Web Audio ausente. El alcance de ese ensayo es menor que el de Chromium.
- En Chromium, el laboratorio renderizó efectos aislados, variantes, música, combate, ritual y final con el sintetizador de producción. El pico más alto fue el de combate, −8,24 dBFS en estéreo y −10,23 dBFS en mono. Hubo cero muestras con clipping. La prueba de juego comparó estados deterministas con audio activo y sin contexto, y ejercitó gesto, mute, volúmenes persistentes, pérdida de visibilidad, derrota, reinicio y cierre del contexto.
- El montaje bajo `/herbarium/` conservó fuente, recursos y paleta. Tres montajes y desmontajes de un mismo contenedor preservaron sus variables heredadas y el color configurado por el anfitrión.
- En un recorrido automatizado a velocidad normal con semilla fija, el agente usó los controles de puntero para hacer 17 compras y una retirada, encontró el primer tarot a los 2:30 activos y consultó el mazo. La partida seguía viva en combate de la cuarta invasión al cerrar la observación a los 6 min. En una partida natural sin cultivos la central cayó a los 34 s activos y se verificaron el resumen, la contemplación y el reinicio. El recorrido con reloj acelerado también llegó a la derrota por combate después de dejar de reponer plantas. Una sesión natural separada completó la primera compra con teclado.
- La caché de luz se verificó contra 40 salidas de la versión anterior con coincidencia píxel a píxel. En un perfil de llamada, el paso de iluminación bajó de 6,08 a 4,70 ms con unas 25 plantas y de 6,89 a 6,28 ms con unas 500. El dibujo total de 500 plantas sigue variando por encima de 16,7 ms en escritorio.
- Consultar candidatas sobre un jardín sin cambios topológicos pasó de 0,045/0,151/0,397/0,701/1,029 ms a 0,003/0,005/0,007/0,009/0,011 ms por llamada con 25/100/250/400/500 plantas, respectivamente. Es una media de 2.500 consultas en Node 24. El ensayo de navegador mide por separado un paso de simulación, la presentación sonora en JavaScript, el dibujo con interfaz y la suma de paso y dibujo. No mide el audio en su hilo ni equivale a FPS.

Medias en Chromium de escritorio, 1280 × 800 y DPR 1. Jardines sembrados en preparación, con la cámara centrada. Las columnas se midieron en tandas independientes, con la resolución temporal del navegador.

| Plantas | Paso de simulación (ms) | Dibujo e interfaz (ms) | Paso + dibujo (ms) |
| ---: | ---: | ---: | ---: |
| 25 | 0,250 | 12,24 | 10,48 |
| 100 | 0,068 | 14,75 | 12,70 |
| 250 | 0,115 | 16,60 | 14,81 |
| 400 | 0,077 | 17,22 | 16,54 |
| 500 | 0,075 | 18,65 | 23,52 |

El agendado de presentación de audio en preparación estuvo cerca de la resolución del reloj, 0–0,001 ms por llamada. Esa cifra excluye el audio en su hilo y el procesamiento de voces en combate. Para repetir la evidencia con Chrome, Playwright y Pillow, ejecutá `scripts/visual-etapa09.py`, `scripts/verificar-audio-juego.py` y `scripts/visual-audio.py` contra el servidor local. Usá `HERBARIUM_CAPTURAS` para guardar las capturas nuevas aparte del registro histórico.

Quedan pendientes la escucha comparativa, la validación con lector de pantalla y dispositivos físicos, las sesiones humanas y una partida larga a velocidad normal que llegue del tarot a la derrota. La ficha detallada de pausa conserva en HTML el texto de lectura larga. La ventaja compacta y el coste de dibujo de un jardín denso siguen siendo los principales puntos que conviene observar.

## Ejecución y publicación estática

1. Con Node 24, ejecutá `npm test` y `npm start`. Abrí `http://localhost:4173/`.
2. El paquete estático usa `index.html`, `styles.css`, `src/`, `assets/fonts/` (con su licencia) y, para GitHub Pages, `.nojekyll`. Serví estos archivos conservando rutas relativas. Los scripts, capturas, WAV, pruebas y el laboratorio no se necesitan en producción.
3. Para una futura integración, cargá el CSS y la fuente junto a la carpeta del juego. Llamá a `montarHerbario(contenedor, { presentarEntrada: true })` desde el ciclo de montaje y a `destruir()` desde su cleanup. El anfitrión decide la altura del espacio y debe probar el scroll alrededor del tablero, que captura gestos dentro de su superficie. La página independiente conserva el diseño a altura de viewport.
4. Comprobá el paquete en el subdirectorio definitivo antes de publicarlo. La prueba local de RC1 se sirvió bajo `/herbarium/`.

### Checklist de publicación

- [x] Versión del paquete y guía de ejecución actualizadas.
- [x] Revisados el montaje bajo subdirectorio, el cierre del contexto sonoro y el reinicio.
- [x] Preparados el recorrido y el formulario de observación con jugadores nuevos.
- [ ] Evaluar el arte, la escucha y el aprendizaje en sesiones humanas de escritorio y teléfono.
- [ ] Revisar las plataformas objetivo y el paquete final antes de autorizar etiqueta y despliegue.

## Protocolo breve con jugadores nuevos

Invitá a iniciar una partida sin explicaciones previas. Dejá que la persona explore. Marcá tiempos en una planilla local y anotá dudas espontáneas. Si pide asistencia, registrá primero dónde se trabó y qué intentó. Dejá que descubra al menos un cierre y el ritual si la partida lo permite. Anotá qué ocurrió si pierde antes.

| Durante la partida | Registrar |
| --- | --- |
| Entrada y primera compra | Qué cree que está cuidando, cuándo planta y cómo explica la energía y la adyacencia. |
| Amenaza y defensa | Si advierte la invasión, qué plantas distingue, qué decide frente a cada insecto y si descubre pala, vista y zoom sin ayuda. |
| Recompensa y ritual | Cuándo encuentra el primer arcano, qué entendió de la pregunta y cómo aplicaría el efecto recibido. |
| Cierre | Qué cree que provocó la derrota, si encuentra el mazo y la contemplación y si inicia otra partida. |

**Formulario posterior**. ¿Qué intentabas proteger? ¿En qué momento no supiste qué hacer? ¿Qué cambiarías en otra partida? Si recibiste un arcano, ¿qué cambió en el jardín? ¿Qué se volvió repetitivo o molestó a la vista o al oído? ¿Volverías a jugar y por qué? Pedí el dispositivo y si jugó con audio. No anotes las respuestas del ritual.
