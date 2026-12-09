# Etapa 10 · Audio de Herbarium

El jardín suena como un lugar nocturno de escala pequeña. Las plantas ocupan poco espacio en la mezcla. Los insectos ganan presencia cuando actúan y la central tiene una señal propia. Las pausas entre motivos dejan oír el conjunto. La música acompaña una partida larga con frases abiertas, sombras armónicas y transiciones que siguen los hechos del jardín.

## Uso

En la versión independiente, «Comenzar» sirve como gesto válido para activar Web Audio. El audio espera una interacción confiable del navegador. Pausa → Sonido reúne el interruptor general y los volúmenes general, de música y de efectos. Música incluye el ambiente sostenido. Efectos incluye las señales de interfaz y ritual. Los valores iniciales son 65 %, 55 % y 70 %, respectivamente. En `localStorage` se guarda solo el interruptor y esos tres niveles, bajo `herbarium:audio`. La energía, el combate y los sorteos se ejecutan con las mismas reglas.

Los rótulos y las barras de Sonido se dibujan en la posición de sus controles. El desplazamiento del diálogo los lleva consigo. El control de volumen de cada fila es un rango nativo y anuncia el valor en porcentaje.

Desde `npm start`, abrí [lab-audio.html](../lab-audio.html) en el servidor del juego. Permite aislar voces y capas, comparar variantes y reproducir secuencias con la misma síntesis y mezcla que usa la partida.

## Herramientas evaluadas

| Herramienta | Aporte y decisión | Licencia o referencia |
| --- | --- | --- |
| ZzFX | Genera efectos compactos con parámetros de síntesis y permite conservar muestras precalculadas. Sirvió como referencia para separar timbre y reproducción. Herbarium mantiene nombres y parámetros propios para sus familias. | MIT, Frank Force. [Repositorio](https://github.com/KilledByAPixel/ZzFX) · [Licencia](https://github.com/KilledByAPixel/ZzFX/blob/master/LICENSE) |
| ZzFXM | Organiza instrumentos, canales y patrones de forma similar a un tracker y usa una variante de ZzFX. El diseño conserva la edición por notas y bloques. Herbarium agenda los compases según la presión durante la partida. | MIT, Keith Clark. [Repositorio](https://github.com/keithclark/ZzFXM) · [Licencia](https://github.com/keithclark/ZzFXM/blob/master/LICENSE) |
| jsfxr | Ofrece exploración con controles de envolvente, onda, filtro y barrido, además de exportar muestras. Sus presets son una referencia de las señales arcade que la etapa quería evitar. | The Unlicense, versión mantenida por Chris McCormick a partir del port de Eric Fredricksen. [Repositorio](https://github.com/chr15m/jsfxr) · [Licencia](https://github.com/chr15m/jsfxr/blob/master/UNLICENSE) |
| Web Audio API | Proporciona agendado, buses, rampas de ganancia, paneo, compresión, reproducción local y render offline con el mismo grafo. | API nativa. [Especificación](https://www.w3.org/TR/webaudio/) · [Desbloqueo con gesto](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Best_practices#autoplay_policy) |

ZzFX, ZzFXM y jsfxr quedaron como referencias. El código de síntesis, los presets, la partitura y las muestras de la etapa se hicieron para Herbarium. El navegador genera el material desde módulos ES locales con Web Audio API. Las muestras WAV sirven para revisión.

## Paleta sonora

| Familia | Material y gesto | Límite de uso |
| --- | --- | --- |
| Central | Resonancia suave para un brote de energía, ataque grave para daño y transición oscura al marchitarse. | La generación normal queda mayormente en silencio. El daño a la central conserva prioridad aunque esté lejos de cámara. |
| Cerbatana | Aire corto y seco al lanzar, contacto más pequeño al impactar y timbre separado para coraza. | En grupos, los disparos e impactos se representan con una parte de los ataques reales. |
| Espino | Madera seca y una resonancia de cuerpo duro al reflejar, roce leve al atraer. | La atracción se representa como transición. |
| Campanilla | Armónicos suaves y espaciados, asociados al inicio de la ralentización. | Reduce la repetición cuando el borde del área cambia de ocupantes seguido. |
| Hongo | Textura filtrada de aire y esporas, con ataque más blando que el de la Cerbatana. | El pulso de esporas identifica el área sin multiplicarse por enemigo afectado. |
| Insectos | Escarabajo grave y duro, pulgón ligero, oruga más áspera y pesada. | Señales en acciones perceptibles, con voces compartidas por familia. |
| Interfaz | Ataques cortos y parcos para selección, compra, pala, saldo recuperado, error, menú y reinicio. La pala con reembolso conserva el roce de tierra y suma dos notas. | La retirada se representa con un solo efecto. El puntero, la cámara y las actualizaciones de texto permanecen silenciosos. |
| Oleada y premio | El aviso abre espacio antes del ataque. El cierre resuelve y el premio usa una firma breve para energía, tarot o resultado vacío. | Suenan los cambios de estado y la revelación efectiva. |
| Tarot | Entrada tenue y espacio para leer. La respuesta, el giro y la incorporación son momentos distintos. | Una invertida comparte el motivo del arcano y cambia su color tímbrico. |
| Derrota y contemplación | Desaparecen pulso y tensión. El jardín final tiene espacio y escasa actividad sonora. | Los eventos de combate dejan de sonar al morir la central. |

La dirección favorece ondas suaves y pulsos filtrados, con ruido modelado para los gestos físicos. Se dejaron de lado la cuadrada brillante sostenida, los barridos agresivos, las colas largas en ataques frecuentes y la percusión que se repite al ritmo de la producción de energía. El laboratorio incluye alternativas de timbre y articulación para daño de la central, disparo, plantado, esporas y revelación. Las variantes apartadas de la mezcla en juego permiten comparar forma y duración sin perder los diseños explorados.

## Integración y mezcla

- `src/audio/diseno.js` reúne los efectos, instrumentos y material de la partitura. Los parámetros pueden editarse sin exportar assets para el juego.
- `src/audio/motor.js` reúne la mezcla común y el transporte en vivo. Música, ambiente, organismos, interfaz y ritual tienen rutas de ganancia antes del control general.
- `src/juego.js` traduce estados y eventos reales a audio. `src/interfazOleadas.js`, `src/interfazTarot.js` y `src/pausa.js` marcan las transiciones cuya duración controla la interfaz.
- Cada familia tiene un intervalo mínimo. El mezclador admite hasta 16 voces de efectos, con dos plazas reservadas para prioridades altas, y hasta 18 voces musicales. Al llenarse, una voz alta puede sustituir a otra de menor prioridad con una salida corta. La multiplicación por densidad reduce las voces de prioridad normal y la última etapa comprime con una rodilla suave y una razón de 2,8:1.
- Las fuentes visibles pierden volumen y agudos al alejarse del centro del cuadro y se apagan progresivamente antes de cruzar el borde. El paneo llega como máximo a ±0,54 desde el juego. Las señales críticas de la central quedan centradas. La mezcla espacial recibe datos de presentación, sin leer la cola futura de oleadas.

### Partitura

Dos frases de cuatro compases a 64 BPM en Re dórico. La primera recorre Re menor con novena añadida, Sol, Fa mayor séptima y La menor séptima. La segunda vuelve a Re menor con novena y pasa por Do mayor séptima y Sol suspendido antes de resolver en Re suspendido. El Si natural sobre el paisaje menor abre espacio sin romper el carácter nocturno.

| Capa | Instrumento | Función |
| --- | --- | --- |
| Ambiente | Niebla, seno con un parcial casi octavado y ataque lento. | Pedales espaciados. Queda una presencia tenue en recompensa, tarot, mazo y contemplación. |
| Motivo | Junco, triangular redondeada con pocos parciales impares. | Figuras cortas separadas por silencios. La semilla de audio cambia su disposición por frase y el acento de cada nota. |
| Pulso | Madera, tres parciales y un ataque seco. | Aparece con presión de combate y suma subdivisiones gradualmente. |
| Tensión | Cristal, modulación de fase que cae durante la nota. | Introduce notas largas en presión alta. |

El arcano derecho presenta Re, La y Mi. La invertida conserva esas clases de altura con Mi al frente, La más grave y Re de cierre. Cada efecto tiene tres variantes reproducibles con pequeñas diferencias de afinación, intensidad o ruido. Los soplos se filtran mediante la diferencia de dos pasos bajos para elegir su banda.

La presión utiliza enemigos visibles, proximidad a la central y daño reciente. El secuenciador usa constantes de 4,5 s al subir y 8 s al bajar, con umbrales separados de entrada y salida de tensión (0,62 y 0,42). El arreglo nuevo se toma al planear un compás. El audio se agenda con hasta 160 ms de anticipación y los compases vencidos se descartan tras una suspensión.

El montaje mantiene su contexto y restringe la reproducción al estado visible y habilitado. Al ocultar la pestaña se descarta material pendiente y se detiene audio. El regreso vuelve al estado actual. Pausa y ritual pueden aceptar sonidos de controles mientras el reloj de combate está detenido. Reiniciar actualiza la escena sonora en el mismo contexto y conserva preferencias. Destruir el montaje libera el audio.

## Verificación y muestras

```sh
npm test
npm start
```

Con el servidor arriba, Playwright para Python y Chromium disponibles, ejecutá en otra terminal:

```sh
python scripts/visual-audio.py --salida RUTA
python scripts/verificar-audio-juego.py --salida RUTA/juego
```

El render usa `OfflineAudioContext` y la mezcla del juego. Sirve para comparar WAV estéreo, picos, RMS, clipping, espectro y densidad. Revisá también la partida real con semilla y decisiones fijas, las transiciones de pausa y visibilidad, el silencio y la destrucción del montaje. La emulación móvil comprueba el layout y los controles. La respuesta de auriculares, parlantes y teléfonos físicos se comprueba por separado.

### Evidencia de la etapa

- Chromium y Firefox con viewport táctil emulado a 390 × 844 y DPR 3. El montaje creó un contexto tras un gesto real del navegador, ajustó Música con el teclado, conservó mute y volumen al recargar, volvió a activar el sonido desde los ajustes y cerró el contexto al destruir el montaje. La prueba de suspensión y reanudación forzó `document.hidden` y despachó `visibilitychange`.
- La regresión de Sonido comprueba la primera apertura, el desplazamiento con 288 px de alto y el regreso al tamaño original antes de interactuar con los rangos.
- Firefox también abrió el ritual del juego con un fixture de navegador. Al forzar visibilidad oculta entre la respuesta y el giro, el contexto se suspendió, el giro avanzó sin emitir el sonido y el combate conservó su tiempo. Al volver se programó la señal de incorporación después de confirmarla, con el aviso de giro descartado.
- WebKit de Playwright para Windows, a 390 × 844 y DPR 3. El entorno carecía de constructor `AudioContext` y de su variante prefijada. El juego abrió Pausa y mantuvo los controles de sonido operativos sin errores de página. Esta ejecución verifica el funcionamiento en silencio cuando Web Audio falta.
- La síntesis aislada a 48 kHz produjo 40 efectos con tres variantes reproducibles cada uno y diez alternativas de diseño repartidas entre cinco señales. Todos los PCM de esa prueba fueron finitos, empezaron y terminaron en cero y alcanzaron un pico máximo de 0,574 en amplitud lineal. En una muestra de 32 compases con semilla fija hubo 113 notas en preparación y 264 en combate de presión alta.
- En cinco configuraciones de Chromium se probaron los ajustes, recompensas, giro derecho e invertido con sus propias semillas y consulta del mazo. El ensayo de escritorio incluyó pala, derrota con la central fuera de cámara y reinicio. Con 361 plantas y 30 enemigos sembrados inicialmente, el montaje alcanzó 11 voces de efectos y el mezclador descartó 150 solicitudes repetidas o de menor prioridad. La partida con la misma semilla y las mismas decisiones produjo el mismo estado con audio activo y silenciado.
- Se exportaron seis WAV estéreo PCM a 44,1 kHz y 16 bits. La mezcla sintética de combate recibió 1.268 solicitudes, omitió 997 y alcanzó 11 voces de efectos, con pico de −8,24 dBFS y RMS de −27,00 dBFS. Las pruebas offline verificaron ausencia de clipping y de muestras no finitas en estéreo y mono. Al liberar el mezclador quedaron en cero los nodos de voz y las cachés medidas.
- Las regresiones de escena cubren timbres de combate, supresión de fuentes fuera de cámara, paneo estéreo y presión acotada. Las pruebas del motor cubren sus propios límites y ciclo de vida.
- La escucha artística de la mezcla y el comportamiento en teléfonos físicos quedan para validación con las muestras. Abrir un contexto y medir su salida no equivale a escucharla.

Para una escucha comparativa, igualá el volumen de las muestras, alterná voces aisladas y mezcla, y escuchá el jardín en preparación, combate denso, recompensa, tarot y contemplación. La señal de daño de la central debe leerse a volumen bajo. La mezcla también debe sostenerse en mono. Las mediciones cuantitativas y la revisión artística responden preguntas distintas.
