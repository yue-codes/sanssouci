# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

# Proyecto: Sanssouci (antes «Camino del Flautista»; plan de 90 días + mapa de niveles y jefes + web en Astro)

> Empezó como traspaso de una conversación en claude.ai. Todo lo de aquí ya fue decidido con el usuario salvo la sección "Pendiente".
> El diseño técnico aprobado (fases 1–5) está en `docs/diseno-tecnico.md`.
> Se trabaja **por fases y con pausa de revisión al final de cada una**: no adelantes fases sin el visto bueno del usuario.
> **Lo que falta, paso a paso (empieza por aquí al retomar): `docs/hoja-de-ruta.md`.**

## Estado (actualízalo al cerrar cada fase)

| Fase | Estado |
|---|---|
| 1. Datos (`src/data`, esquemas, `pnpm verificar`) | ✅ hecha (commit `a70629b`) |
| 2. Documentos (`docs/`, `pnpm generar-docs`) | ✅ hecha (commit `5a31193`) |
| 3. Base de la web (Tailwind, Preact, layout, páginas de contenido) | ✅ hecha (pasos 0–6 y cierre, commits `ed4e419` a `457049d`). Dirección visual A + C, paleta «Bosque». Todas las páginas de contenido están hechas; `/panel`, `/entrar` y `/perfil` son de la fase 4. El adaptador de Cloudflare se instala cuando haga falta el modo servidor. |
| 4. Login y progreso (Supabase, migraciones, middleware, islas que guardan) | ✅ **hecha** (3 nov 2026, probada por el usuario en local y en producción). Supabase con RLS (`docs/supabase.md`); sesión en cookies con middleware (`src/lib/supabase.ts`, `src/middleware.ts`); cuentas con **correo y contraseña** (`/entrar` con modos entrar / registro / recuperar, `/contrasena`, `lib/cuenta.ts`; Google descartado); escritura con **Astro Actions** (`src/actions/index.ts`: días, logros, victorias, canciones) y `/perfil`; lectura con **Server Islands** donde el progreso es un trozo (`/arbol`, `/canciones`, `/canciones/[id]`, `/jefes/[id]`, `/dias/[n]`) y **páginas de servidor** donde es casi todo (`/`, `/mapa`, `/logros`, `/niveles/[id]`, `/calendario`) con `progresoDeVisita` y `AvisoProgreso`. Detalle de cada paso (a–g) en `docs/hoja-de-ruta.md` §1; reglas en `docs/arquitectura.md` «Sesión y páginas de servidor». |
| Rediseño «Nocturno» (paleta «Cian») | ✅ **hecho y aprobado** (vistos buenos del 3 nov 2026). Base: tokens, solo tema oscuro, fuentes, imágenes con `astro:assets`, `motion` + Lenis, cabecera y pie. Las portadas con imagen usan `FondoPortada` (`components/ui/`). Detalle en `docs/arquitectura.md` («Colores, tipografía y tema», «Imágenes», «Movimiento» y una nota por página). |
| 5. Despliegue en Cloudflare Workers | ✅ **publicada** (3 nov 2026) en https://sanssouci.eduardo-jes-angeles-hdz.workers.dev con Workers Builds conectado a GitHub (cada push a `main` publica). Supabase con la dirección pública; probada por el usuario en producción. Guía en `docs/despliegue.md`. `build.format: "file"` quitó las redirecciones 307 (comprobado). Pendiente: cambiar las imágenes ajenas antes de compartir la web. |
| 6. Sin maestro, después del día 90 y «¿cuándo puedo tocarla?» | ✅ **hecha y aprobada** (3 nov 2026; visto bueno confirmado el 10 dic 2026). Diseño y detalle en `docs/diseno-fase-6.md`. Plan movido: **día 1 = lunes 9 nov 2026** con una **semana 0** (`/arranque`) el 4, 6 y 7 nov; metodología sin maestro (autoevaluación, estudios por defecto, 18 logros nuevos); 21 clásicas nuevas; `/repertorio`, «Tus próximas canciones» en el panel y aviso de canciones al conseguir un logro; rutina después del día 90 (`/rutina`, `semanas.json`). |
| 7. Plan sin fechas (por días) | ✅ **hecha y aprobada** (10 dic 2026). Diseño en `docs/diseno-fase-7.md`. Hecho: el contenido ya no tiene fechas (`fecha`, `diaSemana`, `semana` y los festivos fuera de los JSON); el ritmo vive en `src/lib/plan.ts` (descanso = días 4 y 7 de cada semana del plan); cada persona tiene su día 1 (`perfiles.fecha_inicio`, vacío = aún no empieza) y todas las páginas calculan «hoy» con `progresoDeVisita` (`hoy`, `inicio`); botones «Empezar hoy / mañana» y «Retomar donde lo dejé» en el panel (acciones `empezarPlan` / `retomarPlan`); migraciones `inicio_opcional` y `flauta_sin_limite`; `pnpm reprogramar` retirado. Progreso del usuario reiniciado; su día 1 = **viernes 11 dic 2026**. Días 5 a 34 reescritos: la flauta entra el día 5 (llega el martes 15 dic) con un bloque corto que crece; los jefes no se mueven. |
| 8. Plan más activo | ✅ **hecha** (8a–8c aprobados el 10 dic; 8d hecho el 11 dic 2026, falta su visto bueno: talentos «Cancionero I y II» y «Transportista», piezas cortas en `/repertorio`, `docs/plan.md` con «Cómo practicar una pieza», calentamiento, clases y el libro); **8a, 8b y 8c hechos** (calendario de notas; 14 piezas cortas; días 8–90 reescritos; partituras con abcjs que se ven, suenan e iluminan la nota en `/dias/[n]`; jefes 1 y 2 con `arreglo` y `revancha` en `/jefes/[id]`). 8c aprobado el 10 dic. 8d hecho. Diseño en `docs/diseno-fase-8.md`: jefes transportados (Wellerman en Mi menor, Always With Me en Do mayor) con revancha en la original, notas más rápido con el mismo tiempo de soplido, picado desde el día 8, una pieza corta de dominio público por semana (abcjs), técnicas de práctica y calentamiento que rota, libro de Trevor Wye (*Beginner's Book*, Part One). **Los pasos 8a y 8b deben estar antes del día 8 (18 dic).** |
| 9. Caja de herramientas | ✅ **construida entera** (11 dic 2026; faltan sus vistos buenos y contrastar las digitaciones con el libro de Wye) · **diseño aprobado** (10 dic 2026; grabaciones solo en el navegador, con modo video para los jefes); **9a a 9h hechos** (metrónomo, campo `herramienta`, `PanelHerramienta`, `/herramientas`; trozos en bucle, regla de 3 y transportar dentro de `Partitura`, con `src/lib/abc.ts` y `pnpm probar`; afinador libre, a ciegas y de notas largas con `src/lib/afinacion.ts` (YIN), 11 dic; grabadora de audio y video con tomas solo en el navegador (IndexedDB, `src/lib/tomas.ts`), comparar A/B y aviso de tomas sin escuchar en el panel, 11 dic; test de lectura y primera vista con `src/lib/ejercicios.ts` (azar con semilla), 11 dic; intervalos y dictado con sonido de flauta (`src/lib/audio/tocar-abc.ts`), 11 dic; editor de transcripción en ABC con borradores en el navegador (`src/lib/borradores.ts`), 11 dic; tabla de digitaciones Do4–Do#6 (`src/data/digitaciones.json`, por contrastar con el libro) y digitación al tocar una nota de cualquier partitura, 11 dic; a 9c–9h les falta su visto bueno). Diseño en `docs/diseno-fase-9.md`: metrónomo, trozos en bucle con la regla de 3, transportar, afinador (libre, ciego, notas largas), grabadora en el navegador, lectura de notas, primera vista, intervalos, dictado, digitaciones y editor ABC; cada bloque del día abre su herramienta ya preparada (campo `herramienta`). |
| Talentos automáticos | ✅ **hecho** (14 dic 2026; falta su visto bueno). «Primera semana», «Constancia» y «Los 90 días» se dan y se quitan solos al marcar o deshacer días (`src/lib/logros-automaticos.ts`, `sincronizarLogrosAutomaticos` en las Actions); en el árbol ya no tienen botón. Los demás talentos siguen a mano. Detalle en `docs/arquitectura.md` («Talentos automáticos»). |
| Instrucciones paso a paso | ✅ **hecho** (14 dic 2026, commits `be9f82e`, `1606f05`, `f5ee286`; falta su visto bueno). Cada bloque de los 90 días, la semana 0 y la rutina lleva `actividad`, `pasos` y `meta` («Listo cuando…»); los métodos se citan entre «» y la web los explica (`src/lib/metodos.ts`, `InstruccionesBloque`). Reglas en `docs/plan.md` «Cómo se escribe un bloque»; `pnpm verificar` las exige. |

## 0. Estado técnico del repo y comandos

- **Astro 7** (`astro ^7.4.4`, Node `>=22.23.4`), TypeScript `strict`. **TypeScript 6** a propósito: `astro check` no admite TS 7 todavía.
- Comandos (no existe linter; las pruebas automáticas son `pnpm probar`):
  - `pnpm build`: compila; es la verificación principal.
  - `pnpm astro check`: tipos y validación de los esquemas del contenido (incluidas las referencias rotas entre JSON).
  - `pnpm verificar`: reglas entre archivos que Zod no ve (cada video de `canciones.txt` aparece una sola vez, 90 días, 65 sesiones de 45 a 60 min, descanso en los días 4 y 7 de cada semana del plan y solo en esos, una semana tipo de 45 a 60 min por zona 1–8, jefe ↔ nivel que cada pieza corta de `melodias.json` use solo notas ya aprendidas en su día, según `src/lib/notas.ts`, que cada partitura de `partituras.json` se pueda leer y, para las herramientas de los bloques, que los rangos de lectura vayan de grave a agudo, que los logros existan y los de lectura con meta lleven `segundos`, que `compararCon` apunte a un día anterior con grabadora y que cada bloque de los 90 días, de la semana 0 y de la rutina tenga `pasos` y `meta` (regla de redacción en `docs/plan.md`, «Cómo se escribe un bloque»)).
  - `pnpm probar`: pruebas automáticas de la lógica pura (`scripts/probar.mjs`, con `node:test`; desde la fase 9). Pásalo al tocar `src/lib/abc.ts`, `notas.ts`, `afinacion.ts`, `tomas.ts`, `ejercicios.ts`, `borradores.ts`, `logros-automaticos.ts`, `plan.ts` o `digitaciones.json`.
  - `pnpm auditar`: compila y revisa la accesibilidad del HTML de `dist/` (`scripts/auditar.mjs`). Pásalo al terminar páginas nuevas. Con el adaptador de Cloudflare las páginas prerenderizadas salen en `dist/client/` (el worker, en `dist/server/`); el script ya revisa esa carpeta. **Las páginas de servidor no salen ahí:** se auditan aparte (cómo, en `docs/arquitectura.md` «Accesibilidad»).
  - `pnpm optimizar-imagenes`: genera `src/assets/imagenes/` (WebP grande y `-mini`) desde `imagenes-originales/`. Las imágenes nuevas van en `imagenes-originales/`, nunca directo en `src/assets/`.
  - `pnpm desplegar`: compila y publica a mano en Cloudflare (`wrangler deploy`; antes, `! pnpm wrangler login`). Lo normal es publicar con un push a `main` (Workers Builds). Detalle en `docs/despliegue.md`.
  - `pnpm generar-docs`: regenera `docs/mapa.md`, `docs/catalogo.md`, `docs/plan-90-dias.md` y `docs/piezas-cortas.md` desde `src/data`. **Ojo:** el script no se llama `docs` porque `pnpm docs` es un comando propio de pnpm.
- Para editar `package.json` usa `pnpm pkg set …`, nunca `npm`.
- **Conflicto con `AGENTS.md`:** ese archivo (generado por Astro) sugiere arrancar `astro dev --background`. **Ignóralo:** nunca arranques el servidor de desarrollo.
- Ramas: se trabaja en `main` (sigue a `origin/main` en GitHub). El remoto va por **SSH** (`git@github.com:yue-codes/sanssouci.git`, desde el 14 dic 2026; antes era HTTPS y el push fallaba aquí), así que `git push` funciona desde esta terminal. Haz commits y push solo cuando el usuario lo pida.
- **Shell de las herramientas:** zsh. Entrecomilla las rutas con corchetes (`"src/pages/dias/[n].astro"`), o zsh las toma como patrón y el comando falla.

### Arquitectura de datos (decidida)

- **Contenido** (igual para todos): JSON en `src/data/` (`rutas`, `niveles`, `jefes`, `logros`, `canciones`, `extras`, `dias`, `arranque` (semana 0), `semanas` (semana tipo por zona, después del día 90) `melodias` (piezas cortas de dominio público en ABC, fase 8) y `partituras` (las que comparte el usuario, pasadas a ABC; se ven en `/partituras`)). Cada archivo es un arreglo con `id` y se carga con el loader `file()` en `src/content.config.ts`. Las relaciones usan `reference()`, así que un id inexistente rompe el build. `z` se importa de `astro/zod` (Zod v4).
- **Los JSON son la fuente de verdad.** Los `.md` de `docs/` que dicen «generado» no se editan a mano. `docs/plan.md` (guías) y `docs/clasificar-cancion.md` (criterio para canciones nuevas) sí son manuales.
- **Lo derivable no se guarda:** la URL de YouTube sale de `youtubeId`; «reto de oído» = ninguna versión tiene `partitura` y alguna tiene `de-oido`.
- **Cada bloque de una sesión dice qué hacer paso a paso** (`actividad` + `pasos` + `meta`, y los métodos entre «»): reglas en `docs/plan.md`, «Cómo se escribe un bloque». Al escribir o cambiar un bloque, síguelas; `pnpm verificar` lo exige.
- **Los ids son estables:** la base de datos de progreso los guarda. No los renombres.
- Regla de zona de una canción: va en la zona donde ya tienes lo que exige (dificultad 1–2 → nivel-2, 3 → 3, 4 → 4, 5 → 5, 6 → 6, 7–9 → 7, 10 → 8). Las canciones de jefe van en la zona de su jefe. Detalle en `docs/clasificar-cancion.md`.
- **Progreso** (por usuario): Supabase (Postgres + RLS). Tablas previstas: `perfiles` (incluye `fecha_inicio` y `fecha_llegada_flauta`), `dias_completados`, `logros_obtenidos`, `victorias_jefe` y `estado_canciones`, con migraciones en `supabase/migrations/`.

## 1. Sobre el usuario y cómo trabajar con él

- Tiene 30 años, habla español. Responde siempre en español.
- Es **principiante en programación y quiere aprender**: explica el **porqué** de cada decisión técnica y las buenas prácticas que apliques, sin volverlo un tutorial interminable.
- Sistema: Linux CachyOS, shell **fish** (ojo: la sintaxis de fish difiere de bash).
- Stack: **Astro (prioridad), Tailwind CSS y Preact.**
- Gestor de paquetes: **pnpm siempre**, nunca npm ni yarn.
- **NUNCA ejecutes `pnpm dev`** salvo que él lo pida expresamente (y entonces no lo apagues hasta que lo diga). Para verificar, usa `pnpm build` / `pnpm astro check`. En Astro 7, `pnpm dev` deja el servidor **en segundo plano** (no se para con `Ctrl+C`): `pnpm astro dev stop` lo detiene, `pnpm astro dev status` dice si está encendido y `pnpm astro dev logs` enseña su salida.
- Filosofía **DRY**: componentes pequeños y modulares, lógica reutilizable (hooks, utilidades), datos separados de la presentación.
- Diseño: moderno, profesional y equilibrado. Rico pero limpio, sin minimalismo extremo que dañe la usabilidad. Buenas prácticas actuales de UX/UI y accesibilidad.

## 2. Perfil musical y contexto

- De niño tocó lo básico de **saxofón alto** (ya no tiene el saxofón). En **guitarra** sabe acordes base y rasgueos básicos y la tiene a mano.
- **Lectura de partitura: casi desde cero.** Conoce los nombres de las notas pero lee muy despacio y olvidó las notas agudas. **Teoría desde cero.**
- 100% **autodidacta** (al principio pensaba buscar un maestro semanal; ver la línea siguiente).
- **Maestro: casi no habrá** (decidido el 3 nov 2026: «tú te encargas de todo»). El plan funciona sin él: autoevaluación con grabación, afinador y metrónomo (protocolo en `docs/plan.md`) y estudios por defecto (Gariboldi, Moyse, Köhler, Andersen). Se le recomienda, como opcional, una **clase suelta de chequeo** de embocadura y postura (logro «Clase de chequeo») y la **revisión de la flauta por un técnico** dentro del plazo de devolución (semana 2, día 12).
- Quiere aprender a **transcribir de oído usando la guitarra**.
- Quiere **grabar y publicar videos** (grabar es parte de cada jefe). **El equipo de grabación (cámara, micrófono, ajustes, manuales) queda fuera del proyecto: lo investiga él. No gastes recursos en eso.**
- Meta: ser un gran flautista traversa. Gusta de clásica, Ghibli, anime (openings, Vocaloid, Ado), videojuegos (Hollow Knight, Nier, Octopath, Tetris, Clair Obscur), folk (Wellerman, Bella Ciao).

### Horario (decidido)
- Práctica **5 días por semana**, de **8:00 a 10:00 pm**, sesiones de **45 a 60 min**.
- **Descanso: días 4 y 7 de cada semana del plan** (desde el 10 dic 2026 el plan va por días, no por fechas: ver fase 7). Con su día 1 en lunes, descansa **jueves y domingo**.
- **Inicio: lunes 14 de diciembre de 2026 = Día 1** (decidido el 14 dic 2026: no llegó a empezar el 11 dic y usa «Retomar donde lo dejé»). La flauta **llegó el lunes 14 dic** (un día antes de lo previsto; ese día hizo la revisión); el plan la usa desde el **día 5 = viernes 18 dic**. Jefe 0 el sábado 9 ene, jefe 1 el sábado 13 feb y el día 90 el **sábado 13 de marzo de 2027**. El día 12 (técnico) cae el 25 dic: la revisión se adelanta según el plazo de devolución. La **semana 0** (`arranque.json`, `/arranque`) es opcional y sin fecha.
- Zona horaria: America/Mexico_City.

### Flauta (decidido)
- **Jean Paul FL-430** (~$7,000 MXN), con garantía y devolución. **Llegó el lunes 14 dic 2026 (día 1 de su plan); se toca desde el día 5.**
- Datos verificados: plateada, agujeros abiertos con tapones (se toca con los tapones puestos), llave de sol desfasada y mecanismo de Mi dividido. Reseñas: buena relación precio-calidad pero con variación entre unidades (algún caso de zapatillas que no sellan y mecanismo algo lento).
- Plan: que un técnico (o la tienda) la revise al recibirla (sellado, ajuste, afinación), dentro del plazo de devolución. Piensa **cambiarla en unos años** (señal típica: entre el año 2 y 3, según su progreso).
- Se evaluaron Yamaha YFL-222HD y Jupiter JFL700R (~$15,000 MXN cada una); descartadas por precio por ahora.

## 3. Qué hay que producir

### 3.1 Plan y catálogo (hecho)
- `docs/plan.md`: reglas del juego, cuidado del cuerpo, guía de la FL-430 con las preguntas para la primera clase, y libros.
- `docs/mapa.md`, `docs/plan-90-dias.md`, `docs/catalogo.md` y `docs/piezas-cortas.md`: generados desde `src/data`.
- Catálogo: 171 obras a partir de los 248 videos de `canciones.txt` (cifras al 10 dic 2026, con las 21 clásicas «de regla» y la lista «Flaute para aprender» añadidas; crecen al añadir canciones) (metadatos sacados con `yt-dlp`). Lo que no es pieza para flauta traversa va en `extras.json`. Canciones nuevas: seguir `docs/clasificar-cancion.md`.

### 3.2 La web (fases 3–5)
- Decidido con el usuario: **Supabase** (login con **correo y contraseña**, registro abierto con confirmación por correo; el 3 nov 2026 sustituyó al enlace mágico y se descartó Google; Postgres con RLS), **Cloudflare Workers** (`@astrojs/cloudflare`, Astro en modo servidor) y **varios usuarios** (cada uno con su propio progreso).
- **El rendimiento no es prioridad:** usa **Preact a fondo** (páginas interactivas como componentes completos) y `@preact/signals` para el estado compartido entre islas.
- **Diseño:** el usuario quiere que impresione, con Tailwind (v4). La dirección visual ya está aprobada (ver 3.3). Para cambios visuales grandes, enséñale antes una muestra y espera su aprobación.
- Páginas: `/`, `/entrar`, `/panel`, `/mapa`, `/arbol`, `/niveles/[id]`, `/jefes/[id]`, `/calendario`, `/dias/[n]`, `/logros`, `/canciones`, `/canciones/[id]`, `/perfil`, `/contrasena`, `/arranque` (semana 0), `/repertorio` («¿cuándo puedo tocarla?»), `/partituras` (las partituras que comparte el usuario, con la isla `Partitura`), `/herramientas` (metrónomo y demás herramientas de la fase 9) y `/rutina` (después del día 90). Middleware de sesión para las rutas privadas. Funciones puras en `src/lib/` (`estaDesbloqueado`, `estadoLogro`, `ordenZonaActual` y `racha`). Las páginas de cuenta (`/panel`, `/entrar`, `/perfil`, `/contrasena`) solo cargan datos; lo que se ve está en `src/components/cuenta/`.
- Las claves de Supabase van en `.env` (fuera de git; plantilla en `.env.example`: `PUBLIC_SUPABASE_URL` y `PUBLIC_SUPABASE_PUBLISHABLE_KEY`) y en los secretos de Cloudflare. Solo se usa la clave *publishable*; la *secret* nunca. RLS automática activada en el panel, pero cada migración activa RLS y crea sus reglas explícitamente. Detalle en `docs/supabase.md`.

### 3.3 Arquitectura del frontend (fase 3, ya en el código)

**Detalle completo y convenciones en `docs/arquitectura.md`** (estructura de carpetas, imports, tokens, documentación y nombres). Síguelo y actualízalo si cambia algo. Lo esencial:

- **Instalado:** Tailwind v4 (plugin de Vite en `astro.config.mjs`, sin `tailwind.config`), `@astrojs/preact` (Preact 11), `@preact/signals`, `lucide-preact` (iconos), `motion` + `lenis` (animación y scroll suave, vía `src/scripts/movimiento.ts`), `abcjs` (partituras de las piezas cortas: isla `Partitura`, ver «Partituras» en `docs/arquitectura.md`), `sharp` (imágenes al compilar) y fuentes de **Fontsource instaladas con `pnpm add`** (nunca Google Fonts): Instrument Serif (títulos, solo peso 400), Bricolage Grotesque (texto), Martian Mono (cifras y etiquetas) y Pixelify Sans (solo títulos cortos del árbol, clase `font-pixel`).
- **Imágenes:** originales en `imagenes-originales/`, optimizadas a mano con `pnpm optimizar-imagenes` hacia `src/assets/imagenes/` (cada una con su `mini`), catalogadas (alt, zona, jefe, ruta) en `src/config/imagenes.ts`; se pintan con `<Picture>` (AVIF + respaldo WebP).
- **Carpetas por dominio:** `src/components/{layout,ui,mapa,niveles,jefes,canciones,logros,calendario,sesion,cuenta,melodias,herramientas}`, lógica pura en `src/lib/`, scripts de página entera en `src/scripts/`, configuración del sitio (nombre, navegación, horario) en `src/config/sitio.ts`. Que un componente sea isla se decide al usarlo (`client:*`) y se indica en su cabecera.
- **Imports con alias `@/`** (→ `src/`, en `tsconfig.json`). `./` solo dentro de la misma carpeta; nunca `../`.
- **Dirección visual «Nocturno»** (elegida el 2 nov 2026 entre cuatro maquetas; sustituye a «Bosque») con **paleta «Cian»**, sacada de la imagen principal `anime-cian.webp` (el usuario la pidió así): noche índigo, texto rosa pálido, **cian como marca**, lavanda para lo disponible, menta para lo conseguido, rosa fuerte para los jefes. Las fotos cálidas llevan un velo cobalto (`.velo`). **Solo tema oscuro** (sin selector de tema). Toda la paleta en `src/styles/tokens.css`: paleta con nombre → semánticos.
- **Documentación del código:** cabecera `@file` / `@component` en cada archivo (en los `.tsx`, el JSDoc `@component` va justo encima de la función del componente), JSDoc (`@param`, `@returns`, `@example`) en todo lo exportado y comentario en cada prop. Comentarios internos solo para el porqué.
- **Funciones clave:** `cargarContenido()` en `src/lib/contenido.ts` (úsalo en vez de `getCollection` en cada página; tipo `Contenido`), `Progreso`, `estadoLogro`, `ordenZonaActual` y `estadoZona` en `src/lib/progreso.ts`, `construirSendero` / `siguientePaso` en `src/lib/mapa.ts`, `construirNodosArbol` en `src/lib/arbol.ts`, `logrosConEstado`, `usosDeLogros` y `avancePorCategoria` en `src/lib/logros.ts`, `logrosAutomaticosCumplidos` / `cambiosDeLogrosAutomaticos` en `src/lib/logros-automaticos.ts` (los talentos de constancia que se dan solos al guardar días), `jefesEnOrden` / `diaDelJefe` en `src/lib/jefes.ts`, `semanaDelDia` / `posicionEnSemana` / `esDiaDeDescanso` en `src/lib/plan.ts` (el ritmo del plan, sin fechas), `semanasDelPlan` / `hitosDelDia` / `sesionDeReferencia` en `src/lib/calendario.ts`, `resumirCancion` en `src/lib/canciones.ts`, `diasEstimadosDeLogros` / `alcanceDeCanciones` / `proximasCanciones` / `cancionesQueSeAbren` / `cuandoSeAbre` en `src/lib/desbloqueos.ts` (cuándo se abre cada canción), `semanaDeZona` / `sesionDeRutina` en `src/lib/rutina.ts`, `METODOS` / `metodosCitados` en `src/lib/metodos.ts` (glosario de métodos de práctica que la web explica debajo de cada bloque, con `InstruccionesBloque`), `esquemaHerramienta` / `HERRAMIENTAS_LISTAS` en `src/lib/herramientas.ts` (el campo `herramienta` de los bloques; el audio del navegador en `src/lib/audio/`, con el micrófono en `microfono.ts`), `detectarAltura` / `notaDeFrecuencia` / `seguirNotaLarga` en `src/lib/afinacion.ts` (el afinador), `listarTomas` / `guardarToma` / `tomasSinEscuchar` / `tomaDelDia` en `src/lib/tomas.ts` (las tomas de la grabadora, en IndexedDB), `azar` / `serieDeNotas` / `melodiaPrimeraVista` / `intervaloAleatorio` en `src/lib/ejercicios.ts` (ejercicios con semilla), `tocarAbc` en `src/lib/audio/tocar-abc.ts` (hacer sonar ABC sin dibujarlo), `insertarEn` / `leerBorradores` en `src/lib/borradores.ts` (el editor de transcripción), `describirDigitacion` / `digitacionDe` en `src/lib/digitaciones.ts` (datos en `src/data/digitaciones.json`, que no es colección), `cargarAbcjs` en `src/lib/cargar-abcjs.ts`, `CALENDARIO_NOTAS` / `notasHastaDia` / `notasQueFaltan` / `rangoDeAbc` en `src/lib/notas.ts` (qué notas se saben cada día y qué notas pide una partitura ABC; sin imports, la usan los scripts), filtros del catálogo en `src/lib/catalogo.ts`, URLs de YouTube en `src/lib/youtube.ts`, fechas en `src/lib/fechas.ts` y `duracion` en `src/lib/formato.ts`. **Una isla no puede importar (ni indirectamente) `@/lib/contenido`**, porque usa `astro:content`, que solo existe en el servidor: recibe datos planos por props (ver «Qué puede importar una isla» en `docs/arquitectura.md`). Progreso real: `progresoDeVisita(Astro.locals)` en `src/lib/progreso-usuario.ts` (nunca lanza; sin sesión, `PROGRESO_VACIO`) y el aviso `AvisoProgreso`; «hoy» con `diaDelPlanHoy` (`src/lib/fechas.ts`).
- **Estructura visual (de la fase 3, se mantiene): A + C.** `/mapa` como mapa del mundo que se sube de abajo arriba (zona → jefe como puerta con llaves → zona; lo cercano con detalle, lo lejano «en niebla») y `/arbol` como árbol de talentos estilo RPG (ramas = categorías de logro, líneas = `requiere`). En la portada, los 90 días son una partitura (`PartituraNoventaDias`).
- **Signals:** dentro de un componente usa `useSignal` y `useComputed`, no `signal` y `computed`.
- **«Hoy»:** en una página estática sería la fecha del build. Por eso lo que depende de «hoy» va en páginas de servidor (`diaDelPlanHoy`) o en una isla que lo calcula en el navegador (`FaltanDias`). Detalle en `docs/arquitectura.md` («Sesión y páginas de servidor»).
- **Accesibilidad mínima en cada componente:** foco visible, textos `sr-only` en los gráficos, `aria-*` en los controles y respeto de `prefers-reduced-motion`. Reglas completas en la sección «Accesibilidad» de `docs/arquitectura.md`.

## 4. Diseño del sistema estilo videojuego

- **Niveles (zonas)** de lo básico a lo avanzado, con **requisitos para pasar** de uno a otro.
- Cada nivel termina en un **jefe**: una canción de su lista con **condición de victoria clara**, por ejemplo tocarla completa y limpia con metrónomo a cierto tempo **y grabar el video** (grabar es parte de la victoria; los jefes incluyen grabación).
- **Logros** de técnica y hábitos: nombres de notas, primera octava, escalas, doble picado, tercera octava, vibrato, rachas de práctica, transcribir una melodía de oído, etc.
- Cada canción indica **qué desbloquear antes** (técnica o conocimiento).
- Debajo del juego hay un **temario serio**: lectura, teoría, respiración, sonido (embocadura), escalas, estudios y repertorio. El juego organiza el temario, no lo sustituye.
- **Jefes finales:** La Campanella y el Capricho 24 de Paganini, en un horizonte realista de **4 a 5+ años** (el mapa los pone en la zona 8).
- Ideas de rutas: clásicas, Ghibli, videojuegos, anime/Vocaloid/Ado. Pueden ser ramas del mapa que se cruzan.

### Estructura de cada sesión (45 a 60 min)
Calentamiento (aire/sonido) → escalas y técnica → estudios → repertorio motivador. Mientras el bloque de flauta es corto (semanas 1 a 4), el resto de la sesión es lectura, teoría, respiración, oído y guitarra.

## 5. Fases de los primeros 90 días

El plan va por días (fase 7): las fechas salen de su día 1 (14 dic 2026). Detalle y porqués en `docs/diseno-fase-7.md`.

- **Semana 0 (opcional, sin fecha):** arranque (herramientas, respiración, conocer la web); no cuenta para los 90 días.
- **Días 1 a 4, sin flauta:** test inicial de lectura de notas (con foco en agudas), pentagrama, ritmo y escala mayor.
- **Día 5: llega la flauta** (en su caso llegó el día 1; el día 5 es el viernes 18 dic). Revisión al recibirla y **solo la cabeza**, en bloques de 2 min.
- **Semanas 1 a 4, con un bloque de flauta corto que crece (10–12 → 15–20 min):** cabeza sola, armado y postura; desde la fase 8, más notas en los mismos minutos (calendario en `src/lib/notas.ts`): Si (día 8), La (9), Sol (10), Do5 (12), Re5 (15), Fa (16), Mi (17), Re4 (22), Fa# (23), con picado «tu» desde la primera nota y **una pieza corta por semana** (`melodias.json`, `docs/piezas-cortas.md`); técnico en la semana 2 (día 12); primer video de postura (día 13); audio de referencia (día 20). El resto de la sesión sigue igual que en el plan sin flauta: lectura desde cero con metrónomo, teoría (escalas mayores, armaduras, intervalos, ritmo), respiración, oído y transcripción con la guitarra, escuchar flautistas (Galway, Pahud, Rampal). Jefe 0 (día 27): de oído y en guitarra.
- **Semana 5 (días 29–34):** consolidación de Re4–Re5, Do#5 (29) y Sib4 (30), segundo video de postura, escala de Re mayor grave y, el día 34, transportar Wellerman a Mi menor en MuseScore.
- **Semanas 6 a 13** (reescritas en el paso 8c): segunda octava (Mi5 hacia el día 38, Fa#5 y Sol5 en la semana 7, La5 en la 8, Fa5 en la 10), registro grave, escalas, picado y primeras piezas de su lista (p. ej. Always With Me, Bella Ciao, Wellerman). **Tres jefes en los 90 días**, todos con grabación: jefe 0 (día 27), jefe 1 Wellerman (día 62) y jefe 2 Always With Me (día 90). Con la flauta desde el día 5 llega a Wellerman con 57 días de flauta (antes eran 33). Fase 8: los jefes 1 y 2 se tocan **transportados** (Wellerman en Mi menor, Re4–Mi5; Always With Me en Do mayor, compases 1–33, Sol4–La5, sin trinos) y la versión original queda como **revancha** opcional (`docs/diseno-fase-8.md` §2).
- Libro más adelante: Taffanel & Gaubert.

## 6. Reglas para producir el plan (importante)

- **Sé honesto con los tiempos.** Del día 91 en adelante, el camino se define por **criterios de paso** (por ejemplo "escala de Re mayor a X tempo con sonido limpio"), con **estimaciones** de tiempo, **no fechas inventadas**. Su progreso real lo cambiará todo.
- No prometas que logrará lo muy avanzado en poco tiempo. Es realista que tarde años.
- Cuida el cuerpo: sesiones sin forzar labios ni respiración al inicio; no más de lo recomendado.
- Casi no habrá maestro: los criterios se comprueban con **autoevaluación** (grabación, afinador, metrónomo). Si toma una clase suelta, lo que diga esa persona manda sobre el plan.
- Del día 91 en adelante, la rutina es la **semana tipo de su zona** (`semanas.json`), con revisión cada 4 semanas.
- Si un dato es incierto, dilo.

## 7. Pendiente

Detalle técnico de lo que falta: `docs/hoja-de-ruta.md`. Datos que solo sabe el usuario:

- Anotar en `/perfil` que la flauta llegó el 14 dic y pulsar «Retomar donde lo dejé» en el panel (día 1 = 14 dic).
- Buscar un técnico (o confirmar con la tienda) para revisar la flauta dentro del plazo de devolución.
- Cuando tenga el libro de Trevor Wye: contrastar las digitaciones (`src/data/digitaciones.json`, `/herramientas/digitaciones`) con su tabla y decirme su orden de notas.
- Horario después del día 90 y si quiere tocar con otros: aún no lo sabe (las semanas tipo se ajustan si cambia).
- Lista de canciones: el usuario puede agregar más; clasificarlas con el mismo criterio.
