# Hoja de ruta: lo que falta

> Escrito el 2 nov 2026 al cerrar la sesión del rediseño, para retomar en otra sesión sin redescubrir nada.
> El estado corto vive en la tabla «Estado» de `CLAUDE.md`; aquí está el **detalle de cada paso pendiente**: qué hacer, dónde, cómo y cómo comprobarlo.
> Al terminar un paso, márcalo aquí (✅ y fecha) y actualiza `CLAUDE.md`.

## 0. Al abrir la próxima sesión

1. `git status` y `git log --oneline -5`. El remoto va por SSH: `git push` funciona también desde la terminal de Claude, pero solo cuando el usuario lo pide.
   - **Estado (11 dic 2026, último commit `dbea940`): las fases 8 y 9 están construidas enteras.** Commits del día: 9c `34af2a5`, 9d `a5161a1`, 9e `370c859` (con el arreglo del panel, que no cargaba la grabadora del 9d), 9f `f29c55f`, 8d `62f6950`, 9h `60c14f5` y 9g `dbea940`. Ninguna herramienta se ha probado aún en un navegador de verdad (micrófono, cámara, sonido, clics): solo con `pnpm probar` (33 pruebas), `verificar`, `astro check` y `auditar`.
   - **14 dic 2026: talentos automáticos.** «Primera semana», «Constancia» y «Los 90 días» se dan y se quitan solos al guardar o deshacer días (lo pidió el usuario para no depender de su palabra). 4 pruebas nuevas en `pnpm probar` (37 en total). **Probar en producción:** completar una semana entera y ver el aviso «Talento conseguido» al guardar el último día; deshacer un día y ver que el talento se va del árbol. Falta su visto bueno.
   - **14 dic 2026 (commits `be9f82e`, `1606f05`, `f5ee286`): instrucciones paso a paso.** El usuario no entendió el bloque de teoría del día 1. Todos los bloques de `dias.json`, `arranque.json` y `semanas.json` tienen ahora `actividad` + `pasos` + `meta`; los métodos se explican en la web con `InstruccionesBloque` y `src/lib/metodos.ts`; `pnpm verificar` lo exige. Corregidos de paso: Do5 con el índice (día 12) y la fecha vieja de la semana 0. El Do#5 del día 29 quedó neutro («míralo en el afinador»): contrastar con el libro de Wye. **Falta su visto bueno** al usarlo en sus sesiones.
   - **Falta su visto bueno** (qué probar y dónde):

     | Paso | Qué | Dónde probarlo |
     |---|---|---|
     | 9c | Afinador (libre, a ciegas, notas largas) | `/herramientas/afinador`; `/dias/41` (talento). Antes de la flauta, silbando o con la guitarra |
     | 9d | Grabadora (audio y video, A/B, aviso en el panel) | `/herramientas/grabadora` en computadora y teléfono; `/dias/20` y luego `/dias/34` (pone en A la toma del día 20); cerrar el panel a mitad de una toma |
     | 9e | Lectura de notas y primera vista | `/dias/1` (test inicial, su día 1); `/dias/13` (meta 60 s con talento); `/herramientas/primera-vista` |
     | 9f | Intervalos y dictado | `/dias/9`; `/dias/47` (talento «Oído afinado»); `/herramientas/dictado` |
     | 9h | Editor de transcripción | `/herramientas/editor`; `/dias/17` |
     | 9g | Digitaciones | `/herramientas/digitaciones`; tocar una nota en cualquier partitura (también transportada) |
     | 8d | Cancioneros, transportista, piezas cortas | `/repertorio` (sección «Piezas cortas del plan»), `/arbol`, `docs/plan.md` |

   - **Decisiones tomadas por mí en estos pasos** (revisables): las piezas cortas no cuentan para «Repertorio de cinco» (propuesta del diseño, §11.4 de la fase 8); digitaciones estándar sin el libro y sin tercera octava (él pidió «hazlo de una vez»); los días 20 y 23 cambiaron el metrónomo por primera vista (la partitura trae metrónomo); el día 1 pide 30 notas en vez de «2 min».
   - **Por dónde seguir:** arreglar lo que salga al usar las herramientas en su práctica. Cuando tenga el libro de Wye: contrastar `src/data/digitaciones.json` con su tabla, añadir la tercera octava y ajustar las referencias del plan a su orden de notas. El plan empieza el **lunes 14 dic 2026** (día 1, con «Retomar»; el 11 dic no llegó a empezar). La flauta llegó el 14 dic y se toca desde el día 5 (viernes 18 dic).
   - La web está publicada (fase 5) en https://sanssouci.eduardo-jes-angeles-hdz.workers.dev. Pendiente desde la fase 5: antes de compartirla, cambiar las imágenes ajenas (§2, punto 7).
   - Comprobaciones al cerrar cada paso: `pnpm verificar`, `pnpm probar`, `pnpm astro check`, `pnpm auditar` y prueba en el navegador con el `pnpm dev` del usuario (solo si él lo encendió; si cambian colecciones o esquemas, él debe reiniciarlo).
2. ✅ (3 nov 2026) El usuario aprobó todo el rediseño: `/niveles/[id]`, `/logros`, `/canciones`, `/canciones/[id]`, `/panel` y `/entrar`.
   - **No ejecutes `pnpm dev` tú.**

## 0--. Fase 9 (10–11 dic 2026): caja de herramientas (construida entera; faltan vistos buenos)

Diseño en `docs/diseno-fase-9.md`, **aprobado** el 10 dic 2026. **9a ✅ hecho** (metrónomo en `/herramientas/metronomo` y dentro de la misión, campo `herramienta` en 26 bloques de los días 1–34 y la semana 0). **8c ✅ hecho** (ver fase 8). **9b ✅ hecho** (trozos en bucle eligiendo compases con un toque o con números, regla de 3 con memoria del tempo en el navegador, transportar con tonalidad, rango y día en que cabe; `src/lib/abc.ts` y las primeras pruebas automáticas, `pnpm probar`; probado en el navegador con la Canción de cuna, que tiene anacrusa; commit `2078472`). Falta que el usuario lo use en su práctica real; si algo falla, se corrige entonces. **9c ✅ hecho** (11 dic: afinador libre, a ciegas y notas largas en `/herramientas/afinador` y dentro de la misión; `src/lib/afinacion.ts` con YIN y 6 pruebas nuevas en `pnpm probar`, entre ellas La4 ±2 cents a 48 y 44,1 kHz, todo el rango Do4–Do7 con La4 = 442 y la flauta grave con el segundo armónico más fuerte; `src/lib/audio/microfono.ts`; botón «Conseguir el talento» en las pruebas de los días 41 y 78). Falta el visto bueno del usuario con el micrófono real. **9d ✅ hecho** (11 dic: grabadora de audio y video en `/herramientas/grabadora` y dentro de la misión, con cuenta atrás, medidor de nivel que avisa si satura, tomas en IndexedDB (`src/lib/tomas.ts`), escuchar, comparar A/B, descargar y borrar; la misión guarda el día del plan con la toma y `compararCon` pone esa toma en A; aviso «tomas sin escuchar» en el panel (`RecordatorioTomas`); grabadora en 7 bloques de los días 5–34 y 16 de las semanas tipo; `verificar` comprueba `compararCon`; 8 pruebas nuevas en `pnpm probar`). Falta su visto bueno. **9e ✅ hecho** (11 dic: test de lectura en `/herramientas/lectura` y dentro de la misión, con cronómetro, teclas 1–7, notas falladas, meta de tiempo, historial en el navegador y talento con `BotonLogro`; primera vista en `/herramientas/primera-vista`, con melodías generadas con las notas del día y pintadas con `Partitura`; `src/lib/ejercicios.ts` con semilla y 5 pruebas nuevas; `cargarAbcjs` común; lectura en los tests de los días 1, 6, 13, 19 y 27 y talentos en los días 13, 66 y 90; primera vista en los días 12, 20, 23, 29 y 33 y en 3 semanas tipo; el día 72, en 3/4; video de postura del día 13 con grabadora; `verificar` exige meta de tiempo a los talentos de lectura). Falta su visto bueno. **9f ✅ hecho** (11 dic: intervalos en `/herramientas/intervalos` y en la misión, 10 por test, subiendo, bajando o a la vez, con sonido de flauta (`src/lib/audio/tocar-abc.ts`, abcjs sin dibujar), oír el intervalo que dijiste desde la misma nota, canción para recordarlo, historial y talento con `BotonLogro`; dictado en `/herramientas/dictado` y en la misión, en negras, con la primera nota dada, lo escrito dibujado y audible, comprobación nota a nota y escuchas contadas; `intervaloAleatorio`, `abcDeIntervalo` y `abcDeNegras` en `ejercicios.ts`, con becuadro cuando dos notas comparten letra (si no, «^c c» suena dos veces Do#); 3 pruebas nuevas que leen las alturas que abcjs manda al sintetizador; intervalos en los días 9 y 15 y dictado en la semana tipo de la zona 4). Falta su visto bueno. **8d ✅** (ver fase 8). **9h ✅ hecho** (11 dic: editor de transcripción en `/herramientas/editor` y en la misión (tipo `editor`, sin opciones), con paleta de notas y figuras que escribe en el cursor, partitura que se dibuja y suena 700 ms después de escribir (dentro de una barrera de errores), avisos de abcjs en texto, borradores en el navegador, descarga en `.abc` y guía rápida de ABC; `src/lib/borradores.ts` con 2 pruebas nuevas; editor en 7 bloques de transcripción (días 17–68) y 3 semanas tipo; lectura en los drills de los días 3 y 10). Falta su visto bueno. **9g ✅ hecho** (11 dic: tabla en `/herramientas/digitaciones` (Do4–Do#6, sistema Boehm con pata de Do, día del plan de cada nota, aviso «por contrastar con el libro») y la digitación al tocar una nota de cualquier `Partitura`; `src/data/digitaciones.json`, `src/lib/digitaciones.ts`, `FlautaDigitacion`; 2 pruebas nuevas). Falta su visto bueno y contrastarlo con el libro. **Fase 9 construida entera.** Orden: 9a (metrónomo) → 8c → 9b → 9c → 9d → 9e → 9f → 8d → 9g → 9h.

## 0-. Fase 8 (10 dic 2026): plan más activo (8a–8d hechos)

Diseño en `docs/diseno-fase-8.md`, **aprobado** el 10 dic 2026 (Always With Me en Do mayor). Pasos 8a–8d en su §10.

- ✅ **8a (10 dic):** calendario de notas y lector de ABC (`src/lib/notas.ts`), `melodias.json` (7 piezas), `bloque.melodia`, regla 4 de `pnpm verificar`, días 8–34 reescritos, `docs/piezas-cortas.md`. Verificado: `verificar`, `astro check` (0 errores), `build`.
- ✅ **8b (10 dic):** abcjs instalado; isla `Partitura` en `/dias/[n]` y enlace desde el bloque de la misión. Verificado: `astro check`, `auditar` (274 páginas) y las 7 partituras sin avisos de abcjs. El 10 dic, tras reiniciar `pnpm dev` (las colecciones nuevas no se ven hasta reiniciar), el usuario vio `/partituras` y dijo «por ahora todo bien». Si algo falla al usarlo (sonido, tempo, metrónomo, nota iluminada), se revisa entonces.
- `docs/plan.md` («Cómo practicar una pieza», el libro, la rotación del calentamiento y las clases) pasó a 8d.
- ✅ **Extra (10 dic): `/partituras`**, las partituras que comparte el usuario (`partituras.json`), con la isla `Partitura`. Primera: *Snowman* (Sia, fragmento), original en Sib menor y transportada a La menor. El usuario decidió publicarlas en la web como cualquier página («hazlo normal»), aunque se le avisó de que *Snowman* tiene derechos de autor. Para añadir otra: leer la imagen (o mejor, un MusicXML), escribir el ABC, comprobarlo con `abcjs.parseOnly` y `pnpm verificar`.
- ✅ **8c (10 dic):** días 36–90 reescritos: calendario de notas de la fase 8 (Mi5 día 38, Fa#5 43, Sol5 44, La5 51, Fa5 64), Wellerman en Mi menor y Always With Me en Do mayor (transportado el día 64), técnicas de práctica con nombre y meta medible en cada bloque de repertorio, calentamiento que rota, oído, teoría y lectura tocando cada semana, clases sugeridas en los días 48 y 76, y concierto grabado el día 87. **Tope de soplido** respetado (30 min en la semana 6, 35 desde la 7; los días de jefe llevan pausas entre tomas). Cada bloque trae su `herramienta` (178 en total; la misión solo enseña las ya construidas). 6 piezas nuevas en `melodias.json` (Estrellita, Drunken Sailor, La mañana, Canción de cuna, Canon, Gymnopédie nº 1 y Sakura Sakura). *Cielito lindo* se cambió por *Sakura Sakura*: no pude confirmar su melodía sin una fuente fiable. Jefes 1 y 2 con `arreglo` (versión del plan) y `revancha` (original, zona 4), que se ven en `/jefes/[id]` (`VersionesJefe`); regla 4b de `pnpm verificar` (el arreglo cabe en las notas del día del jefe). Logros conservados; se añadieron «Oído afinado» (día 47) y «Luces, cámara…» (día 62) como posibles. Verificado: `verificar`, `astro check`, `auditar` (277 páginas). **Aprobado** por el usuario el 10 dic 2026 («ok, continúa»).
- ✅ **8d (11 dic):** talentos nuevos «Cancionero I» (6 piezas cortas, día 33), «Cancionero II» (12, día 87) y «Transportista» (transportar y tocar, días 34 y 64); las piezas cortas no cuentan para «Repertorio de cinco». `/repertorio` tiene la sección «Piezas cortas del plan» (las 14, con el día en que llegan y enlace a su partitura, y el estado de los cancioneros). `docs/plan.md`: «Cómo practicar una pieza» (técnicas y dónde están en la web), calentamiento que rota, clases sugeridas (días 15–20, ≈ 48 y ≈ 76), el libro de Wye y las herramientas de la web en lugar de las apps. Verificado: `verificar`, `probar`, `astro check`, `auditar`; `/repertorio` es de servidor y no la ve `auditar` (revisada a mano: encabezados en orden). Falta su visto bueno.

## 0a. Fase 7 (10 dic 2026): plan sin fechas, hecha y aprobada

Decidido con el usuario el 10 dic 2026: el plan va **por días, no por fechas**; cada persona elige su día 1; los descansos son los días 4 y 7 de cada semana del plan; «Retomar donde lo dejé» corre el día 1 si falta. Su progreso se reinició y su **día 1 = viernes 11 dic 2026** (ya guardado en Supabase). La flauta llega el **martes 15 dic = día 5**. Diseño y porqués: `docs/diseno-fase-7.md`.

Hecho:
- **7a–7c (commit `2e1cc43`):** datos sin fechas (`dias.json`, `arranque.json`, `semanas.json`; los festivos de los días 47 y 54 son ahora sesiones normales), `src/lib/plan.ts`, `verificar` y `generar-docs` sin fechas, `pnpm reprogramar` retirado, migraciones `inicio_opcional` y `flauta_sin_limite` aplicadas y tipos regenerados, `progresoDeVisita` con `inicio` y `hoy`, todas las páginas con tu día 1, `ControlPlan` («Empezar hoy / mañana», «Retomar») y acciones `empezarPlan` / `retomarPlan`.
- **7d:** días 5 a 34 reescritos con la flauta desde el día 5 (bloque corto que crece; Si-La-Sol en las semanas 2–3; técnico el día 12; videos de postura los días 13 y 33; los jefes no se mueven). El calendario no pinta un acto vacío. Documentación al día (`CLAUDE.md` §5, `docs/plan.md`, este archivo, `docs/arquitectura.md`, `docs/supabase.md`).
- Verificado: `pnpm verificar`, `pnpm astro check` (0 errores), `pnpm auditar` (248 páginas) y las páginas de servidor sin sesión (200).

**Falta:**
1. ✅ (10 dic 2026) Visto bueno del usuario a las sesiones de flauta (días 5–34).
2. Que pruebe con sesión: el panel (el 10 dic debe decir «Empiezas mañana»), `/calendario` con sus fechas, la página de un jefe (fecha y cuenta atrás) y «Retomar» cuando falte un día.
3. Que revoque el *access token* de Supabase que se usó para las migraciones.

Límites conocidos: la página de cada día (`/dias/[n]`) es estática y no enseña tu fecha (solo «Día N de 90»); la del jefe sí (por `estadoJefe`). Las sesiones de la semana 0 y de la rutina siguen sin guardarse en el progreso.

## 0b. Fase 6 (3 nov 2026): hecha, falta el visto bueno del usuario

Diseño y decisiones en `docs/diseno-fase-6.md`. **Ojo:** las fechas y los pasos de «día 1 = 9 nov» de esta sección quedaron sustituidos por la fase 7 (§0a); se dejan como registro. Lo hecho:

- **6.0 Arranque:** plan movido a **día 1 = lunes 9 nov 2026** (`pnpm reprogramar`), semana 0 en `arranque.json` + `/arranque`, aviso en la portada y en el panel, `/perfil` avisa si la fecha no coincide, `verificar` sin fechas fijas, `/calendario` calcula sus fechas.
- **6.1 + 6.2 Sin maestro y mejoras:** protocolo de autoevaluación, estudios por defecto, señales para parar (`docs/plan.md`); 18 logros nuevos (postura, afinación, repertorio vivo, oído por zona, Gariboldi, Moyse, Köhler, Andersen, terceras, arpegios, resistencia); criterios sin «el maestro lo aprueba»; afinador en el calentamiento y oído en la fase con flauta (`dias.json`).
- **6.4 Clásicas:** 21 obras nuevas (Grieg, Dvořák, Händel, Gluck, Fauré, Mozart, Debussy, Chaminade…) con 31 videos.
- **6.5 «¿Cuándo puedo tocarla?»:** `/repertorio` (nuevo enlace en la cabecera), «Tus próximas canciones» en el panel y el aviso del árbol con las canciones que se abren.
- **6.3 Después del día 90:** `semanas.json` (semana tipo por zona 1–8 y revisión cada 4 semanas) y `/rutina`.

**Lo que tiene que hacer el usuario:**

1. En `/perfil`, poner **día 1 = 9 nov 2026**. Si en las pruebas marcó días como hechos, desmarcarlos en cada día.
2. Probar en `pnpm dev`: `/`, `/panel`, `/arranque`, `/repertorio`, `/rutina` y el aviso del árbol al conseguir un logro. **Reiniciar `pnpm dev`** si ya estaba en marcha (colecciones nuevas).
3. Auditar las páginas de servidor nuevas (`/repertorio`, `/rutina`) como dice `docs/arquitectura.md` «Accesibilidad».

**Límites conocidos:**
- Las sesiones de la semana 0 y de la rutina no se guardan en el progreso (la tabla solo tiene los 90 días). Si hace falta, sería una tabla nueva en Supabase.
- ~~Las fechas de la rutina cuentan desde el día 90 de `dias.json`~~: resuelto en la fase 7 (todo cuenta desde tu día 1).

## 1. Fase 4: terminar el progreso real

El login funciona (desde el paso g, con correo y contraseña). Las tablas existen con RLS (`supabase/migrations/`): `perfiles`, `dias_completados`, `logros_obtenidos`, `victorias_jefe` y `estado_canciones`. **Falta todo lo que escribe** en ellas y que las páginas lean el progreso real.

### Decisión 1: cómo se escribe (recomendado: Astro Actions)

**Astro Actions** (`src/actions/index.ts`, `defineAction` + `astro/zod`):

- **Qué son:** funciones del servidor que una isla llama como si fueran funciones normales (`await actions.marcarDia({ … })`).
- **Por qué encajan aquí:**
  - Se ejecutan en el worker con `context.locals.supabase`, que ya trae la sesión de la cookie, así que RLS aplica sola.
  - Validan la entrada con Zod antes de tocar la base de datos.
  - No exponen nada nuevo en el navegador.
  - Funcionan aunque la página que contiene la isla sea estática: la acción vive en su propia ruta de servidor.
- **Alternativa:** un cliente de Supabase en el navegador (`createBrowserClient` de `@supabase/ssr`). También es seguro gracias a RLS, pero reparte la lógica entre el servidor y el cliente.

**Comprobado al compilar (3 nov 2026):** las Actions y las Server Islands compilan con `@astrojs/cloudflare` y la salida estática; el código de servidor no llega al navegador. En `pnpm dev`: sin sesión, la isla responde con `private, no-store` y la acción da 401; con sesión, el usuario comprobó que guarda y deshace.

### Decisión 2: cómo leen el progreso las páginas (✅ decidida el 3 nov 2026)

**Decisión: Server Islands (`server:defer`) en las 9 páginas.**
- La página sigue siendo estática: la portada, las imágenes (AVIF, varios tamaños) y el contenido se generan al compilar.
- Solo los trozos que dependen del progreso son componentes `server:defer`, que el worker genera en cada visita con la sesión de la cookie. «Hoy» se calcula en cada visita.
- **Por qué no el modo servidor (A) a secas:** una página con `prerender = false` se genera en el worker, y ahí no existe sharp (es nativo). El adaptador sirve entonces la imagen original sin optimizar (`imageService: "compile"` → *passthrough* en ejecución). Cloudflare Images también lo resolvería, pero hay que activarlo en la cuenta.
- **Sin sesión:** progreso **vacío** (zona 1 abierta, nada conseguido) y el aviso «entra para llevar tu progreso». `PROGRESO_EJEMPLO` se borra cuando ninguna página lo use.
- **Fechas por usuario:** por ahora no se desplazan (el único usuario empieza el 2 nov 2026, como `dias.json`). Queda anotado para cuando haya más usuarios.
- Se empieza por el paso **a** (marcar días), que estrena la primera Server Island en `/dias/[n]` y la primera Action.
- **Ajuste en el paso f** (3 nov 2026, elegido por el usuario): `/`, `/mapa`, `/logros`, `/niveles/[id]` y `/calendario` pasaron a **páginas de servidor** (`prerender = false`). Casi todo lo que pintan depende del progreso (o de «hoy»), así que una Server Island habría sido casi la página entera. Sus imágenes ya vienen optimizadas a mano, que era el motivo para no hacerlo. Siguen con Server Islands las páginas donde el progreso es solo un trozo: `/arbol`, `/canciones`, `/canciones/[id]`, `/jefes/[id]` y `/dias/[n]`.
- **Imágenes dentro de islas** (3 nov 2026): en `/mapa`, `/niveles/[id]` y la portada las imágenes dependen del progreso (fondo de tu zona, niebla, jefes), así que van dentro de la isla y el worker las sirve sin transformar. El usuario eligió **optimizar los archivos a mano** (`pnpm optimizar-imagenes`, versiones grande y `-mini`) en vez de Cloudflare Images o URLs precalculadas. Ver `docs/arquitectura.md`, «Imágenes».

Lo que se comparó (para el registro):

Al decidir, 9 páginas usaban `PROGRESO_EJEMPLO` (progreso inventado, `src/lib/ejemplo.ts`): `/`, `/mapa`, `/arbol`, `/logros`, `/canciones`, `/canciones/[id]`, `/jefes/[id]`, `/dias/[n]` y `/niveles/[id]`. Solo `/panel` lee el real.

| Opción | Cómo | A favor | En contra |
|---|---|---|---|
| **A. Modo servidor** | `export const prerender = false` y `cargarProgresoUsuario` (vacío o de ejemplo si no hay sesión), como `/panel`. | Poco código: las páginas ya reciben un `Progreso`, solo cambia de dónde sale. «Hoy» se calcula en cada visita. | Cada visita hace consultas a Supabase. En servidor las imágenes **no se optimizan** (el worker no tiene `sharp`). Pesan poco: todas menos dos ≤ 240 KB; `anime-dorada.webp` 393 KB y `anime-cian.webp` (la de la portada) 840 KB. Se pierden AVIF y tamaños. |
| **B. Estático + progreso en el navegador** | Las páginas siguen estáticas; una isla pide el progreso al cargar (Action `leerProgreso`) y repinta. | Imágenes optimizadas, páginas rápidas. | Mucho trabajo: buena parte del mapa, los logros y las zonas son `.astro` sin JavaScript y habría que pasarlos a islas. Parpadeo de «ejemplo → real». |

**Recomendación:**
- **A** para las páginas con mucho progreso (`/mapa`, `/arbol`, `/logros`, `/niveles/[id]`, `/jefes/[id]`, `/dias/[n]`).
- `/canciones` y la portada pueden quedarse estáticas y enseñar el progreso de ejemplo con su aviso. O pasar también a A, por coherencia.

Cuida que la página sin sesión siga funcionando (contenido para todos, progreso vacío o de ejemplo con el aviso «entra para llevar el tuyo»).

### Pasos, por orden

| # | Paso | Dónde | Cómo comprobarlo | Estado |
|---|---|---|---|---|
| a | **Marcar un día como hecho** (minutos y notas opcionales). Al llegar a «¡Misión cumplida!» en `MisionDelDia`, botón «Guardar en mi progreso»; si no hay sesión, enlace a `/entrar?siguiente=/dias/n`. Upsert en `dias_completados` (la clave `(user_id, dia_id)` lo permite). Opción de deshacer. | `src/actions/` (`marcarDia`, `desmarcarDia`), `components/sesion/MisionDelDia.tsx`, `pages/dias/[n].astro` | Marcar un día → en `/panel` sube «sesiones hechas», la racha y la nota de la partitura. | ✅ 3 nov 2026: `src/actions/index.ts`, `sesion/MisionConProgreso.astro` (Server Island), `sesion/RegistroDia.tsx`. Probado por el usuario con su sesión. |
| b | **Conseguir logros** (y quitarlos, por si fue un error). Hoy el árbol solo tiene una demo que no guarda (`alternar` en `ArbolTalentos.tsx`). Conectar ese botón y el de la ficha (`DetalleTalento`) a una Action. Respetar `requiere`: el servidor no deja conseguir un logro bloqueado (`estadoLogro`). Opcional: `evidencia_url` (https). | `src/actions/` (`conseguirLogro`, `quitarLogro`), `logros/arbol/ArbolTalentos.tsx`, `DetalleTalento.tsx` | Conseguir uno → celebración + aparece en `/logros`, `/panel` y el mapa (llaves). | ✅ 3 nov 2026, probado por el usuario: Actions `conseguirLogro` / `quitarLogro`, Server Island `logros/arbol/ArbolConProgreso.astro`, `cargarProgreso` y `PROGRESO_VACIO` en `lib/progreso-usuario.ts`. Sin `evidencia_url` por ahora. `/logros` y el mapa seguirán con el ejemplo hasta el paso f. |
| c | **Vencer a un jefe.** Al completar los golpes en `CombateJefe` («¡Victoria!»), formulario con el enlace del video (obligatorio, https: grabar es parte de la victoria) y el tempo logrado (20–300). Solo si la puerta está abierta (todas sus llaves). | `src/actions/` (`registrarVictoria`), `jefes/CombateJefe.tsx`, `pages/jefes/[id].astro` | La puerta del mapa pasa a «derrotado» y la zona siguiente se abre. | ✅ 3 nov 2026, probado por el usuario: Actions `registrarVictoria` / `anularVictoria`, Server Island `jefes/ArenaConProgreso.astro`, islas `VidaJefe` y `LlavesPuerta` leen `estadoJefe`. El mapa seguirá con el ejemplo hasta el paso f. |
| d | **Estado de cada canción:** pendiente / aprendiendo / dominada. Control en la ficha de la canción; un sello en la carta (`TarjetaCancion`) y, quizá, un filtro en el catálogo. | `src/actions/` (`estadoCancion`), `pages/canciones/[id].astro`, `TarjetaCancion.tsx`, `lib/canciones.ts` (añadir `estado` a `CancionResumen`) | Cambiar el estado → se ve en la ficha y en la carta. | ✅ 3 nov 2026, probado por el usuario: Action `cambiarEstadoCancion`, `lib/estado-cancion.ts`, `SelectorEstado`, Server Islands `CartaConProgreso` y `CatalogoConProgreso`, sello en `TarjetaCancion` y filtro «Mi avance». Con esto `/canciones` y `/canciones/[id]` ya leen el progreso real (adelanta parte del paso f). |
| e | **`/perfil`** (ya está en `RUTAS_PRIVADAS`): nombre, `fecha_inicio` y `fecha_llegada_flauta`. **Ojo:** `fecha_inicio` tiene por defecto el día en que se creó la cuenta; la del usuario debe ser **2026-11-02**. Formulario HTML con `method="post"`, como `/entrar`. | `pages/perfil.astro` (servidor), componente en `components/cuenta/` | Cambiar la fecha de inicio → «Día N de 90» del panel cambia. | ✅ 3 nov 2026, probado por el usuario: `pages/perfil.astro`, `cuenta/TarjetaPerfil.astro`, `lib/perfil.ts` (`validarPerfil`), enlace «Perfil y fechas» en el panel. |
| f | **Que las páginas lean el progreso real** (Decisión 2). Si una página pasa a servidor: `prerender = false`, `cargarProgresoUsuario` y fallback sin sesión. Borrar `PROGRESO_EJEMPLO` cuando ninguna página lo use (o dejarlo solo para quien no ha entrado). | las 9 páginas de la lista, `lib/ejemplo.ts` | Sin sesión: todo se ve. Con sesión: tu progreso en todas las páginas. | ✅ 3 nov 2026: `/`, `/mapa`, `/logros`, `/niveles/[id]` y `/calendario` son de servidor con `progresoDeVisita` (`lib/progreso-usuario.ts`) y `AvisoProgreso` (`ui/`); `/dias/[n]` pasa sus «Recompensas posibles» a la isla `MisionConProgreso`; `/jefes/[id]` calcula «faltan N días» en el navegador (`FaltanDias`). «Hoy» con `diaDelPlanHoy` (`lib/fechas.ts`). Borrados `lib/ejemplo.ts` y `ui/Aviso.astro`. |
| g | ~~Login con Google~~ → **correo y contraseña** (el usuario descartó Google el 3 nov 2026; registro abierto, sin enlace mágico). `/entrar` con tres modos (entrar, crear cuenta, recuperar) y `/contrasena` (privada) para ponerla o cambiarla. | `pages/entrar.astro`, `pages/contrasena.astro`, `lib/cuenta.ts`, `cuenta/TarjetaEntrar.astro`, `TarjetaContrasena.astro`, `CampoContrasena.tsx`, `PantallaCuenta.astro` | Crear una cuenta con otro correo → llega el correo → entrar. Recuperar → `/contrasena`. La cuenta del usuario pone su contraseña en `/contrasena`. | ✅ 3 nov 2026, probado por el usuario. Cerrar sesión también en `/perfil`. |

**Fechas por usuario (a tener en cuenta en e y f):**
- `dias.json` tiene fechas fijas (día 1 = 2 nov 2026). El panel ya calcula «hoy» con la `fecha_inicio` del perfil.
- Si alguien empieza otro día, las páginas que enseñan fechas (calendario, días) deberían desplazarlas.
- Si la flauta llega tarde, la fase con flauta se recorre por número de sesión (`docs/diseno-tecnico.md` §5).
- Decidir con el usuario cuánto de esto hace falta, porque por ahora el único usuario es él.

**Reglas que no cambian:**
- Cada migración nueva activa RLS y crea sus reglas.
- Solo se usa la clave *publishable*.
- Toda escritura se valida en el servidor (Zod en la Action) aunque el formulario ya valide.
- Accesibilidad: `pnpm auditar` al terminar cada página.

## 2. Fase 5: despliegue en Cloudflare Workers

**Decidido el 3 nov 2026:** Workers Builds conectado a GitHub (cada push a `main` compila y publica). Guía completa: `docs/despliegue.md`.

1. ✅ Ensayo local (`pnpm wrangler deploy --dry-run`): worker de 629 KB comprimido (límite gratis: 3 MB), 570 archivos estáticos, recursos `ASSETS` y `SESSION`. Versiones fijadas para la compilación en Cloudflare: `.node-version` y `packageManager`. Script `pnpm desplegar` para publicar a mano.
2. ✅ (3 nov 2026, la web publicada ya entra con contraseña) El usuario conecta el repositorio en Cloudflare con la configuración de `docs/despliegue.md` y las dos *build variables* de Supabase (son públicas y se meten en el código al compilar: no son secretos del worker). Nunca la clave *secret*.
3. ✅ (3 nov 2026) Supabase → Authentication → URL Configuration: dirección pública (https://sanssouci.eduardo-jes-angeles-hdz.workers.dev) en Site URL y Redirect URLs.
4. ✅ (3 nov 2026, el usuario: «funciona bien») Probar en producción: entrar con correo y contraseña, marcar un día, cerrar sesión. Recuperar la contraseña (el enlace del correo debe llevar a la dirección pública).
5. ✅ Guía para el usuario: `docs/despliegue.md`.
6. ✅ (3 nov 2026) Comprobado en producción: `/arbol`, `/canciones`, `/jefes/…` y `/dias/…` responden 200 sin redirección 307 (`build.format: "file"`, commit `8adf53f`).
7. Antes de compartir la web con otras personas: **cambiar las imágenes ajenas** (ver `docs/arquitectura.md` «Imágenes»).

## 3. Datos que solo sabe el usuario

- ~~Fecha real de llegada de la flauta~~: martes 15 dic 2026, día 5 de su plan (dicho el 10 dic 2026). Que la anote en `/perfil` el día que la tenga.
- Técnico para revisar la flauta dentro del plazo de devolución (el maestro casi no existirá: ver `docs/plan.md`, autoevaluación).
- Canciones nuevas: clasificarlas con `docs/clasificar-cancion.md`, añadir el video a `canciones.txt` y pasar `pnpm verificar`.

## 4. Ideas aplazadas (no hacer sin que el usuario lo pida)

- Rarezas de carta, rangos o niveles de personaje con más efectos (sonido, animaciones de subida de rango).
- Estadísticas por semana en el panel (minutos por día, gráfica).
- Recordatorio de la sesión (notificaciones): requiere más infraestructura.
