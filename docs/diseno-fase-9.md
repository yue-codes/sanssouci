# Fase 9: caja de herramientas (salir lo menos posible de la web)

> Propuesta del 10 dic 2026, **aprobada el mismo día** (orden, recomendaciones y las decisiones de abajo). Se construye por pasos (§ «Pasos»). **Construida entera el 11 dic 2026** (9a–9h); faltan los vistos buenos del usuario y contrastar las digitaciones con el libro de Wye.
> Pidió: «con la nueva herramienta [abcjs], ¿qué podemos hacer en las clases para salir lo menos posible de la web? Planéalo bien para implementarlo».

## Decisiones del usuario (10 dic 2026)

| Tema | Decisión |
|---|---|
| Orden | El propuesto: 9a → 8c → 9b → 9c → 9d → 9e → 9f → 8d → 9g → 9h. |
| Grabaciones | **Solo en el navegador** («no quiero gastar»). Se descargan para subirlas él mismo a YouTube. |
| Video | Como YouTube no acepta solo audio, la grabadora tiene **modo video** (cámara) además del de audio: así graba los jefes en la web y descarga el `.webm`. Subirlo lo hace él. |
| Dispositivo | **Teléfono y computadora**: las dos se cuidan igual. |
| La4 | 440 Hz por defecto, ajustable (442). |
| Historial | En el navegador; los logros, en su cuenta con la acción que ya existe. |

## Por qué

En sus bloques, el plan de 90 días manda fuera de la web así (recuento del 10 dic):

| Herramienta externa | Bloques |
|---|---|
| Metrónomo (app) | 52 |
| Afinador (app) | 31 |
| Grabar con el teléfono | 21 |
| musictheory.net (lectura de notas) | 10 |
| MuseScore (escribir, transportar) | 6 |
| teoria.com (intervalos) | 4 |
| Tabla de digitaciones del método | 2 |

Todo eso puede vivir en la web, **dentro del bloque que lo pide y ya preparado**: el bloque «palmea a 60» abre el metrónomo a 60; el de «notas largas con el afinador» abre el afinador en modo notas largas. Lo que no se sustituye: la guitarra (es física), una clase con alguien y escuchar grabaciones de otros (ya se ven los videos de YouTube en la web).

## Las herramientas

| # | Herramienta | Qué hace | Tecnología |
|---|---|---|---|
| 1 | **Metrónomo** | Tempo, compás (2/4, 3/4, 4/4) con el primer tiempo marcado, subdivisión (negras, corcheas, semicorcheas), «tap» para medir un tempo, pulso visual. Espacio = arrancar/parar. | Web Audio (sin abcjs) |
| 2 | **Trozos en bucle** (dentro de `Partitura`) | Eliges compases (p. ej. 5–6) y suenan en bucle con el tempo que quieras. Con la **regla de 3**: tras cada pasada pulsas «Limpia» o «Fallé»; con 3 limpias seguidas sube 4 bpm, con un fallo baja 4. Los compases elegidos se resaltan en la partitura. | abcjs |
| 3 | **Transportar** (dentro de `Partitura`) | Sube o baja la partitura por semitonos; dice la tonalidad nueva y desde qué día del plan caben sus notas. | abcjs + `notas.ts` |
| 4 | **Afinador** | Con el micrófono: nota, cents y una aguja. Tres modos: **libre**; **ciego** (tocas, dices «alto / bajo / bien» y luego ves el resultado: ejercicio del día 54); **notas largas** (mide si la nota se mantiene dentro de ±N cents durante S segundos: la prueba de «Afinado» y «Notas largas»). La 4 de referencia, 440 Hz por defecto y ajustable. | Web Audio + micrófono (sin abcjs) |
| 5 | **Grabadora** | La «toma del día»: grabas (**audio** o **video con la cámara**), escuchas, comparas dos tomas (A/B, p. ej. día 20 contra día 34), descargas o borras. **Se guarda solo en tu navegador**, nunca se sube; para YouTube, se descarga y la sube él (YouTube no acepta solo audio: para eso está el modo video). El panel recuerda «tienes una toma de ayer sin escuchar». | MediaRecorder + IndexedDB (sin abcjs) |
| 6 | **Lectura de notas** | Una nota en el pentagrama y respondes (botones o teclado). Cronómetro, aciertos, errores y en qué notas fallas. Rango y cantidad configurables: la prueba exacta de los logros («Clave de sol»: 20 notas en < 40 s; «Las agudas ya no asustan»: Do4–Do7 en < 60 s). | abcjs |
| 7 | **Primera vista** | Genera melodías de 4–8 compases **solo con las notas que ya sabes ese día** (calendario de `notas.ts`). Primero la lees o la tocas; luego «Comprobar» la hace sonar. | abcjs + `notas.ts` |
| 8 | **Intervalos** | Suena un intervalo (subiendo, bajando o a la vez) y dices cuál es. Lista de intervalos según el día (2ª y 3ª; 4ª y 5ª…). 8 de 10 = prueba de «Oído afinado». | abcjs |
| 9 | **Dictado** | Suenan 2–4 compases con tus notas; los escribes pulsando notas y compara. Primero solo alturas (ritmo fijo en negras); el ritmo, más adelante. | abcjs |
| 10 | **Digitaciones** | Clic en una nota de cualquier partitura → dibujo de la flauta con las llaves que se pulsan. Y una tabla con todas. | SVG propio + datos |
| 11 | **Editor de transcripción** | Escribes ABC y la partitura se dibuja y suena mientras escribes, para compararla con lo que oyes. Borradores guardados en el navegador y descarga en `.abc`. | abcjs (`Editor`) |

## Cómo encaja en la web

### En cada bloque del día (lo principal)

Un campo nuevo y opcional en el bloque (`dias.json`, `arranque.json`, `semanas.json`): **`herramienta`**, que dice cuál abrir y cómo. Decidirlo en los datos (y no adivinarlo leyendo el texto) hace que sea exacto y que `pnpm verificar` lo pueda comprobar.

```jsonc
{ "tipo": "ritmo", "minutos": 15, "actividad": "Palmea líneas de 4 compases con metrónomo a 60.",
  "herramienta": { "tipo": "metronomo", "bpm": 60, "compas": "4/4" } }

{ "tipo": "lectura", "minutos": 15, "actividad": "TEST INICIAL: …",
  "herramienta": { "tipo": "lectura", "desde": "Do4", "hasta": "Do7", "cantidad": 20, "logro": "logro-lectura-agudas" } }
```

Tipos y opciones (unión discriminada de Zod, `tipo` manda):

| `tipo` | Opciones |
|---|---|
| `metronomo` | `bpm`, `compas?` (`"2/4"`, `"3/4"`, `"4/4"`), `subdivision?` (1, 2, 4) |
| `afinador` | `modo?` (`libre`, `ciego`, `notas-largas`), `segundos?`, `tolerancia?` (cents), `logro?` |
| `grabadora` | `modo?` (`audio`, `video`), `etiqueta?` (nombre de la toma, p. ej. «Referencia día 20»), `compararCon?` (día cuya toma comparar) |
| `lectura` | `desde`, `hasta` (notas), `cantidad`, `segundos?` (límite), `logro?` |
| `primera-vista` | `compases` (4–8), `tempo?` |
| `intervalos` | `intervalos` (p. ej. `["2m","2M","3m","3M"]`), `direccion?` (`sube`, `baja`, `junto`), `logro?` |
| `dictado` | `compases` (2–4) |
| `editor` | (sin opciones; añadido en 9h para los bloques de transcripción) |

- En la misión, el bloque enseña un botón **«Abrir metrónomo (♩ = 60)»** que abre un panel (un `<dialog>`; a pantalla completa en el teléfono) con la herramienta ya preparada. Se puede seguir el cronómetro de la misión mientras.
- Las piezas (`melodia`) ya abren su partitura; los trozos y transportar van dentro de ella.
- **`logro`:** si la prueba se cumple (p. ej. 20 notas en 38 s), sale **«¡Cumples el criterio de “Clave de sol”! Conseguirlo»**, que usa la acción `conseguirLogro` que ya existe (con sesión). El logro solo se ofrece; lo confirma él.

### Página `/herramientas`

Todas, sueltas, para usarlas fuera del plan (calentar, practicar una pieza tuya). Una página por herramienta (`/herramientas/metronomo`…) para tener enlaces directos y guardarlas en el teléfono. Enlace en la cabecera.

### Teléfono

Lo más probable es que practique con el teléfono en el atril:
- Botones grandes, todo usable con una mano.
- **Pantalla siempre encendida** mientras suena el metrónomo o escucha el afinador (Screen Wake Lock API, si el navegador la tiene).
- El metrónomo y el afinador no se tapan con el teclado ni con la barra del navegador.

## Arquitectura

### Archivos nuevos

| Archivo | Qué | Puro |
|---|---|---|
| `src/lib/afinacion.ts` | `detectarAltura(muestras, frecuencia)` (algoritmo YIN: robusto con instrumentos de viento), `notaDeFrecuencia(hz, la4)` → `{ midi, cents }`. | Sí |
| `src/lib/ejercicios.ts` | Generadores: `notaAleatoria`, `melodiaPrimeraVista`, `intervaloAleatorio`, `dictadoAleatorio`. Con **semilla** (`azar(semilla)`) para que se puedan reproducir y probar. Devuelven ABC o notas MIDI. | Sí |
| `src/lib/abc.ts` | Manipular ABC: `compasesDeAbc`, `extraerCompases(abc, desde, hasta)` (con su cabecera y respetando la anacrusa), `tonalidadTranspuesta`. Lo que hoy lee ABC en `notas.ts` (`campoAbc`, `notasDeAbc`…) se queda allí. | Sí |
| `src/lib/audio/contexto.ts` | Un solo `AudioContext` para toda la página (metrónomo, afinador, grabadora y abcjs, que lo acepta en `init({ audioContext })`). Se activa en el primer clic. | No (navegador) |
| `src/lib/audio/metronomo.ts` | Programador de clics con antelación (patrón «lookahead»: programa los golpes unos 100 ms antes con el reloj de audio). Así el pulso no se tuerce aunque la página esté ocupada; `setInterval` solo no basta. Sonido sintetizado (sin archivos). | No |
| `src/lib/tomas.ts` | Guardar, listar, leer y borrar tomas en IndexedDB (sin dependencia). Pide almacenamiento persistente (`navigator.storage.persist()`), así el navegador no las borra para hacer sitio. | No |
| `src/data/digitaciones.json` | Llaves pulsadas por nota (sistema Boehm, Do4–Do7), con esquema Zod. | Datos |
| `src/components/herramientas/` | `Metronomo`, `Afinador`, `Grabadora`, `LectorNotas`, `PrimeraVista`, `Intervalos`, `Dictado`, `Digitacion`, `EditorAbc` y `PanelHerramienta` (el `<dialog>` que carga cada una al abrirla). | Islas |
| `src/pages/herramientas/` | `index.astro` y una página por herramienta. | — |
| `scripts/probar.mjs` (`pnpm probar`) | Primeras pruebas automáticas del proyecto, solo para la lógica pura nueva. Por ejemplo, genera una onda de 440 Hz y comprueba que `detectarAltura` diga La4 ±2 cents, o que `extraerCompases` corte bien con anacrusa. Sin librería de tests: `node:assert`, como ya hacen los scripts con Node. | — |

### Reglas

- **Carga perezosa:** cada herramienta se descarga al abrirla (`import()`), no con la misión. La misión no se vuelve pesada.
- **Una isla no importa `@/lib/contenido`** (regla de siempre). Los presets llegan por props desde los datos del bloque.
- **Privacidad:**
  - **El audio del micrófono nunca sale del dispositivo.** El afinador lo analiza en vivo y no lo guarda.
  - **Las tomas se quedan en el navegador.** Si borras los datos del navegador o cambias de teléfono, se pierden: la grabadora lo avisa y ofrece descargarlas.
  - El permiso del micrófono se pide al pulsar «Empezar» (nunca al cargar la página), explicando para qué es.
  - Para afinar se piden **sin** cancelación de eco, supresión de ruido ni ganancia automática, que deforman la altura.
- **Historial:** los resultados (mejor tiempo de lectura, aciertos de intervalos…) se guardan en el navegador (`localStorage`) en esta fase. Los logros sí van a tu cuenta, con la acción que ya existe. Pasar el historial a Supabase queda como idea para después.
- **Accesibilidad:**
  - **Metrónomo:** el pulso visual no se anuncia en cada golpe (sería insoportable con lector de pantalla); el estado (en marcha, tempo) sí. Atajos de teclado, con su ayuda en pantalla.
  - **Afinador:** además de la aguja, da la lectura en texto («La4, 12 cents alto»).
  - **Movimiento reducido:** los ejercicios no dependen de animaciones; con movimiento reducido, el pulso cambia de color sin moverse.
- **`pnpm verificar`:** valida los presets de los bloques:
  - el `bpm` está entre 30 y 240;
  - las notas de `lectura` existen y `desde < hasta`;
  - los intervalos son válidos;
  - el `logro` existe y es coherente con la herramienta.

## Riesgos

| Riesgo | Cómo se trata |
|---|---|
| Micrófono del teléfono con ruido o eco | Detección con umbral de claridad: si no hay nota clara, la aguja se queda quieta en vez de saltar. Consejo en pantalla: acercar el teléfono y alejarse de ruidos. |
| Safari (iPhone) y MediaRecorder o Wake Lock | Se comprueba si el navegador los tiene (`MediaRecorder.isTypeSupported`, `"wakeLock" in navigator`); si no, se avisa y la herramienta funciona sin eso. |
| abcjs y el metrónomo con relojes distintos | Comparten `AudioContext` (`contexto.ts`); en los trozos en bucle el metrónomo es el de abcjs (`drum`), no el nuestro. |
| Digitaciones mal dibujadas | Solo las notas del calendario al principio (Re4–La5), en una tabla que el usuario contrasta con el libro de Wye; el resto, cuando las vaya a usar. |
| Las tomas ocupan mucho | Audio en Opus (~1 MB por minuto); el video, mucho más (decenas de MB por minuto): la grabadora enseña el espacio usado, recuerda descargar y borrar los videos y deja borrar las tomas viejas. |

## Pasos (con pausa de revisión en cada uno)

| Paso | Qué | Para qué días |
|---|---|---|
| **9a** ✅ | Base de audio (`contexto.ts`), **metrónomo**, campo `herramienta` (esquema, `verificar`), `PanelHerramienta` en la misión, `/herramientas`. Marcar con `herramienta` los bloques de los días 1–34 que piden metrónomo. | Lo usa desde el día 2 |
| **8c** ✅ | (De la fase 8.) Días 35–90 y jefes, **ya con `herramienta`** en sus bloques. | Antes del día 29 |
| **9b** ✅ | `Partitura`: **trozos en bucle + regla de 3** y **transportar**. `src/lib/abc.ts` y `pnpm probar`. | Las piezas desde el día 10 |
| **9c** ✅ | **Afinador** (libre, ciego, notas largas) con `afinacion.ts` probado; botón de logro. | El afinador aparece desde el día 12 |
| **9d** ✅ | **Grabadora** (IndexedDB), comparar A/B, recordatorio en el panel. | Primera toma el día 13 |
| **9e** ✅ | **Lectura de notas** y **primera vista**. | Los tests de lectura (días 1, 6, 13, 19, 27) |
| **9f** ✅ | **Intervalos** y **dictado**. | Oído desde el día 9 |
| **8d** | (De la fase 8.) Logros nuevos, piezas en `/repertorio`, `docs/plan.md`. | — |
| **9g** ✅ | **Digitaciones** (datos contrastados con el libro) y clic en nota. Hecho el 11 dic con las digitaciones estándar (Do4–Do#6), **por contrastar con el libro**; la tercera octava, cuando esté. | Cuando tenga el libro |
| **9h** ✅ | **Editor de transcripción.** | Transcripción semanal |

Al terminar cada paso: `pnpm verificar`, `pnpm probar`, `pnpm astro check`, `pnpm auditar` y prueba en `pnpm dev` (el usuario, o yo si me lo pide).

## Preguntas abiertas

Resueltas el 10 dic 2026 (ver «Decisiones del usuario»).
