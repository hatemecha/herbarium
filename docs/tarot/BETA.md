# Tarot completo · configuración de beta

La ruleta entrega los 22 arcanos mayores y sus 44 manifestaciones. Cada repetición sube el nivel de esa orientación. La baraja activa se conserva hasta que termina la partida. El índice del mazo permite saltar a cualquier carta obtenida. El Herbario conserva entre partidas los identificadores de las orientaciones que se descubrieron. [Todas las manifestaciones y sus valores de nivel uno](MANIFESTACIONES.md).

## Composición y decisiones

Los valores viven en `src/config.js`. Los modificadores ordinarios crecen por `1 + 0,75 × (nivel − 1) / (nivel + 2)`. Las duraciones fijas se expresan aparte y los efectos repetidos se someten a sus propios topes. El alcance se consulta desde la misma regla en la selección de blancos, las áreas, los proyectiles y la previsualización del jardín. Los efectos de vecindad se actualizan al cambiar ocupantes y al adquirir una carta. El Mundo cuenta sectores con al menos dos plantas a partir de tres casillas de la central.

El mayor aporte positivo de daño se conserva entero. Los grupos positivos adicionales aportan el 55% y las penalizaciones se aplican completas. El resultado queda entre 0,25 y 3 veces el daño base. El Emperador invertido aporta 24% de vida en formación, encarece el ingreso y añade 11% de espera entre ataques en esa formación. Se mantienen amenaza, cupos, frente vivo y pesos de la ruleta. En la beta registrada, la garantía de tarot era de cuatro cierres. Para el primer hallazgo en RC1, ver [el informe de la candidata](../RELEASE_CANDIDATE.md).

Justicia devuelve como máximo el 80% de lo efectivamente pagado. Las tres primeras compras de una región exterior quedan gastadas incluso si la planta se retira. El Juicio renace sin precio pagado, tarda seis segundos y pierde su lugar si se vuelve a comprar allí. Un organismo puede renacer una sola vez. La Torre distingue mordidas, pala y daño secundario. Sus bajas secundarias quedan fuera de Torre, Muerte y Juicio. Las plantas mantienen su fracción de vida al cambiar de formación. La Luna y el Colgado usan estados acotados por insecto. La Rueda tira al preparar la invasión. Rueda, Luna y Juicio tienen secuencias de azar independientes.

## Afinidad contextual

Se conservan las 120 preguntas y los doce pares explícitos. Se añadieron once analogías justificadas en `ANALOGIAS_TAROT`. Su peso contextual es 0,65. Con un antecedente vigente y no inmediato, la selección reserva 28% de probabilidad para profundizar en situaciones comparables disponibles. Las demás tiradas favorecen variedad y poca exposición. El signo de la respuesta previa no condiciona la elección de la siguiente pregunta.

La respuesta actual y el historial regularizado conservan pesos 0,5625 y 0,4375. La distribución combina 80% de softmax y 20% uniforme antes de ajustar repeticiones. La probabilidad de invertir empieza en 10%. Solo la tensión en un eje de la firma puede aumentarla. Todas las inferencias se limitan a la partida. La referencia sobre dependencia del contexto orienta la mecánica simbólica. [Mischel y Shoda](https://pubmed.ncbi.nlm.nih.gov/7740090/).

Se ensayaron 8.000 rituales por perfil sintético, con ocho rituales y mil semillas por perfil. Hubo entre 994 y 1.009 encuentros con un antecedente comparable. El perfil consistente y el extremo estable produjeron cero tensiones y 814 invertidas cada uno. El perfil deliberadamente opuesto produjo 994 tensiones y 988 invertidas. En 200 de esos 994 rituales tensos salió una invertida. Los conteos por pregunta y arcano están en [afinidades-beta.jsonl](afinidades-beta.jsonl). Las políticas describen entradas sintéticas del sistema.

## Balance

Primero se compararon doce semillas emparejadas desde 94057. Llegaron a 30 minutos 0 sin tarot, 11 con el mazo de ocho y 10 con el completo antes del ajuste de composición. Ampliar el mazo por sí solo siguió favoreciendo la geometría compacta. Se prefirió limitar la acumulación de daño y hacer permanente el coste ofensivo del Emperador invertido en su formación. La reducción de acumulación conserva el daño de una fuente aislada.

La validación de la configuración elegida usa cien semillas independientes desde 96101 por política. Los percentiles son de tiempo activo observado. El horizonte de 30 minutos totales censura las partidas que llegan hasta él.

| Política | P10 activo | Mediana activa | P90 activo | Alcanzan 15 min | Alcanzan 30 min |
|---|---:|---:|---:|---:|---:|
| Compacta | 25:12 | 29:25 | 29:25 | 100 | 66 |
| Cerbatanas | 18:10 | 20:40 | 23:32 | 99 | 3 |
| Mixta reactiva | 20:38 | 23:59 | 27:31 | 100 | 4 |
| Especializada | 19:23 | 23:32 | 28:11 | 100 | 6 |
| Pala | 24:44 | 28:40 | 29:25 | 100 | 41 |

Salieron 2.163 cartas, 259 invertidas y 32 repeticiones de la misma manifestación. El jardín compacto recibió 5 arcanos por partida en media y la política de Cerbatanas, 3,7. La muestra del corte anterior dejó 92 de 100 jardines compactos al horizonte, con otras semillas. En la validación actual la geometría compacta aún sobresale. [Resultados y distribución de los cinco grupos](simulacion-beta.json).

En la ablación corta de seis semillas emparejadas, llegaron al horizonte cinco con el mazo completo, tres al omitir la familia económica, cuatro sin resistencia y cinco sin efectos de posición. La omisión conserva los sorteos y elimina solo el efecto adquirido. Esta muestra orienta la revisión de combinaciones, con resolución insuficiente para ordenar la potencia de los 22 arcanos. [Resultados de ablación](ablaciones-beta.jsonl).

A 60 minutos de producción, cuatro de seis semillas compactas superaron 30 minutos. Ninguna llegó a 60. En un ensayo separado de laboratorio con menor amenaza y las 44 manifestaciones iniciales al nivel 10.000, el motor superó 60 minutos activos y 28 invasiones. Sirve como prueba de acumulación, no como resultado de dificultad de producción. [Muestra de 60 minutos](horizonte60-beta.jsonl).

Las cinco semillas especializadas con orientación forzada dieron 24:26 de mediana activa tanto en derechas como en invertidas. La mezcla dio 25:20. El [piloto por arcano](individuales-beta.jsonl) usa una semilla emparejada y 15 minutos. Orientaciones e individuales son ensayos exploratorios. La muestra no permite afirmar competitividad de cada invertida por separado. [Corridas por orientación](orientaciones-beta.jsonl).

Las políticas simples de expansión y ramificación murieron tempranamente en las cuatro semillas ensayadas, con medianas de 2:02 y 3:05 respectivamente. Ambas priorizan ocupar puntas y sirven como contraste con el núcleo compacto. Ahorro alcanzó 15 minutos en cuatro de cuatro. La política que intenta retirar y recomprar también llegó en cuatro de cuatro y no encontró una retirada que cumpliese su umbral. Las regresiones cubren el saldo de una compra con descuento, reembolso posterior y el consumo de cupo regional. [Expansión](expandida-beta.jsonl), [ramificación](ramificada-beta.jsonl), [ahorro](ahorro-beta.jsonl), [recompra](explotadora-beta.jsonl).

## Arte, ritual y cierre

Se recuperaron las cuatro skills originales y su puerta de revisión desde `06df28e`. Se actualizó su referencia tipográfica a Terminus y su descripción del jardín a coordenadas expansibles. Las láminas usan composición propia inspirada en los atributos de Pamela Colman Smith. El archivo de sprites conserva la grilla de 48 × 72 y permite producir muestras de comparación de 64 × 96, 80 × 120 y 96 × 144. Se mantuvo 48 × 72 para que el arte y el texto puedan leerse juntos en un teléfono. El raster del reverso se contrae por cuadros y deja paso a la ilustración. La salida corta se omite con movimiento reducido. [Referencia histórica de Waite](https://en.wikisource.org/wiki/The_Pictorial_Key_to_the_Tarot).

La derrota presenta una instantánea rasterizada. Abrir el mazo final o contemplar el jardín conserva esa instantánea. El jardín final permite mover la cámara, acercar, centrar y seleccionar supervivientes tras la marchitez. El mundo queda congelado. Se omitió la lectura narrativa final.

El [atlas](../capturas/tarot-completo/atlas.png), la [comparación de densidades](../capturas/tarot-completo/densidades.png), la [grabación](../capturas/tarot-completo/ritual.gif) y el [registro técnico](../capturas/tarot-completo/verificacion.json) documentan la revisión. Obscura denegó localhost. La prueba se ejecutó en Chrome. La prueba automatizada usa Chrome y un reloj acelerado para recorrer invasiones. Los fotogramas del ritual se toman del juego en ejecución. Se instrumenta una mordida final cuando hace falta llegar a la contemplación. Un mazo de prueba con 44 orientaciones comprueba el acceso directo a la última ficha. Las cinco densidades cubren DPR 1, 1,25, 1,5, 2 y 3. La validación comprueba rotación exacta de las 22 láminas, bloques físicos uniformes en una carta revelada por densidad, teclado, tacto emulado, movimiento reducido, visibilidad sintetizada, reinicio y desmontaje. Con 400 plantas sembradas para medir el dibujo, la mediana de 30 llamadas fue 8,40 ms en el escritorio de prueba. La medición cubre el coste de la llamada JavaScript y no equivale a FPS ni a rendimiento en móvil físico. La verificación excluye teléfono físico, Safari y sesiones humanas completas.

```sh
npm test
node scripts/medir-afinidades.mjs
node scripts/medir-etapa09.mjs 12 94057 compacta comparacion 30
node scripts/medir-etapa09.mjs 100 96101 compacta solo-mazo 30
node scripts/medir-etapa09.mjs 6 94057 compacta ablacion 30
node scripts/medir-etapa09.mjs 6 97101 compacta solo-mazo 60
node scripts/medir-etapa09.mjs 1 220624 compacta estres-completo
python scripts/visual-etapa09.py
```

La reproducción visual espera Chrome, Python Playwright y Pillow. El servidor de prueba usa `HERBARIUM_URL` o `http://localhost:4189`.
