# Arquitectura del frontend y convenciones de código

> Documento escrito a mano (no generado). Si cambias la estructura o una convención, actualízalo en el mismo commit.

## Estructura de carpetas

```
src/
├── assets/imagenes/ Imágenes que Astro optimiza al compilar (ver «Imágenes»).
├── config/          Configuración del sitio (nombre, navegación, horario) e
│                    imagenes.ts (catálogo de imágenes: alt y a qué zona/jefe/ruta van).
├── data/            Contenido del juego en JSON: la fuente de verdad.
├── content.config.ts  Esquemas (Zod) de las colecciones de src/data.
├── lib/             Lógica en TypeScript, sin interfaz:
│   ├── contenido.ts   acceso a las colecciones (solo servidor)
│   ├── youtube.ts     URLs de YouTube: urlYoutube, urlEmbedYoutube, miniaturaYoutube (puras)
│   ├── canciones.ts   resumirCancion → CancionResumen (datos planos para las islas)
│   ├── catalogo.ts    filtros del catálogo: filtrarCanciones, filtrosDesdeURL… (puras, van al navegador)
│   ├── plan.ts        el ritmo del plan sin fechas: semanaDelDia, posicionEnSemana,
│   │                  esDiaDeDescanso, DIAS_DEL_PLAN (puras; también las usan los scripts)
│   ├── fechas.ts      utilidades de fechas: diaDelPlan, hoyIso (hoy en una zona horaria),
│   │                  diaDelPlanHoy, fechaDelDia (tu fecha del día N), fechaLarga… (puras, van al navegador)
│   ├── progreso.ts    reglas del progreso: Progreso, estadoLogro, ordenZonaActual, racha, sesionAtrasada… (puras)
│   ├── mapa.ts        datos del sendero: construirSendero, siguientePaso
│   ├── logros.ts      logrosConEstado, usosDeLogros (qué abre cada logro), avancePorCategoria
│   ├── logros-automaticos.ts  talentos que dan tus días: LOGROS_AUTOMATICOS, logrosAutomaticosCumplidos,
│   │                  cambiosDeLogrosAutomaticos (puras, sin imports; probadas en pnpm probar)
│   ├── jefes.ts       jefesEnOrden, diaDelJefe
│   ├── calendario.ts  semanasDelPlan, minutosDelDia, hitosDelDia, primerDiaConFlauta,
│   │                  sesionDeReferencia (qué sesión enseñar «hoy») (puras)
│   ├── formato.ts     formato para mostrar: duracion, sumarMinutos (puras)
│   ├── partitura.ts   los 90 días como partitura: componerPartitura (pura, va al navegador)
│   ├── notas.ts       notas de la flauta (fase 8): CALENDARIO_NOTAS, notasHastaDia, y lectura de ABC:
│   │                  notasDeAbc, rangoDeAbc, tonalidadDeAbc, detallesDeAbc, notasQueFaltan,
│   │                  diaEnQueCabe (puras, sin imports;
│   │                  las usan los scripts y van al navegador)
│   ├── arbol.ts       nodos y disposición del árbol: construirNodosArbol, posicionarArbol
│   ├── supabase.ts    crearClienteServidor, usuarioActual, rutaInterna (solo servidor)
│   ├── progreso-usuario.ts  progreso real desde Supabase: cargarProgreso, progresoDeVisita
│   │                  (con tu día 1 y «hoy»), hoyDelPlan, cargarProgresoUsuario (panel), PROGRESO_VACIO (solo servidor)
│   ├── estado-cancion.ts  ESTADOS_CANCION (pendiente/aprendiendo/dominada) (pura, va al navegador)
│   ├── perfil.ts      validarPerfil: el formulario de /perfil (solo servidor)
│   ├── cuenta.ts      correo y contraseña: validarCredenciales, validarCorreo,
│   │                  validarContrasenaNueva, mensajeErrorAuth, urlEntrar (puras)
│   ├── tipos-supabase.ts  tipos de las tablas (GENERADO desde la base de datos)
│   │   — Fase 9, herramientas de práctica (ver «Herramientas de práctica»): —
│   ├── herramientas.ts  esquema del campo `herramienta` de los bloques, HERRAMIENTAS_LISTAS, nombres
│   ├── metodos.ts     glosario de métodos de práctica («Trozos», «Regla de 3»…): METODOS, metodosCitados
│   │                  (puras, sin imports; lo usan la misión y scripts/verificar-datos.mjs)
│   ├── abc.ts         manipular ABC: compasesDeAbc, extraerCompases, tonalidadTranspuesta (puras, sin imports)
│   ├── afinacion.ts   afinador: detectarAltura (YIN), notaDeFrecuencia, seguirNotaLarga (puras, sin imports)
│   ├── ejercicios.ts  ejercicios con semilla: azar, serieDeNotas, melodiaPrimeraVista,
│   │                  intervaloAleatorio, abcDeIntervalo, abcDeNegras (puras, sin imports)
│   ├── tomas.ts       tomas de la grabadora: puras (tomasSinEscuchar, tomaDelDia…) + IndexedDB
│   ├── borradores.ts  editor de transcripción: PLANTILLA_ABC, paleta, insertarEn (puras) + localStorage
│   ├── digitaciones.ts  llaves de la flauta y describirDigitacion (datos en data/digitaciones.json)
│   ├── cargar-abcjs.ts  descarga abcjs una vez, al necesitarla (navegador)
│   ├── pantalla.ts    mantenerPantallaEncendida (Wake Lock, navegador)
│   └── audio/         solo navegador: contexto.ts (un AudioContext), metronomo.ts, microfono.ts,
│                      grabador.ts (MediaRecorder), tocar-abc.ts (ABC con sonido de flauta)
├── components/      Componentes agrupados por DOMINIO (de qué tratan):
│   ├── layout/        Cabecera, PiePagina, Logo
│   ├── ui/            genéricos, sin conocer el juego: AnilloProgreso, AvisoProgreso, MigasDePan,
│   │                  EncabezadoSeccion, NavegacionVecinos, ReproductorYoutube, FondoPortada, isla Estallido
│   ├── mapa/          HudMapa (marcador); MundoMapa → FilaCamino + RegionZona + PuertaJefe; MiniMapa;
│   │                  SenderoPortada (el sendero en horizontal, con imágenes)
│   ├── niveles/       TemarioZona
│   ├── jefes/         CabeceraJefe; Server Island ArenaConProgreso; islas VidaJefe, LlavesPuerta,
│   │                  FaltanDias y CombateJefe (comparten estado en combate.ts);
│   │                  AnuncioJefe (el jefe como puerta)
│   ├── canciones/     TarjetaCancion, ChipRuta, Dificultad (.tsx: sirven en páginas e islas), rareza.ts,
│   │                  isla IndiceRutas (rutas con imagen que sigue al cursor),
│   │   │              ListaVersiones, usos.ts
│   │   └── catalogo/    isla CatalogoCanciones → PanelFiltros
│   ├── logros/        TarjetaLogro, ChipLogro, AvanceCategorias, ListaMisiones, BarraMisiones, categorias.ts
│   │   └── arbol/       isla ArbolTalentos y sus piezas (LienzoArbol, ListaRama,
│   │                    PestanasRamas, DetalleTalento, Hexagono, AvisoDesbloqueo, estilos.ts)
│   ├── calendario/    SemanaCalendario → CeldaDia; RecorridoPlan; isla PartituraNoventaDias; hitos.ts
│   ├── cuenta/        lo que se ve en /panel, /entrar, /perfil y /contrasena: PantallaPanel;
│   │                  PantallaCuenta (marco común); TarjetaEntrar + estado-entrar.ts;
│   │                  TarjetaPerfil; TarjetaContrasena; isla CampoContrasena (mostrar u ocultar)
│   ├── melodias/      isla Partitura (abcjs: dibuja, toca y sigue las piezas cortas y tus partituras;
│   │                  bucles, regla de 3, transportar y digitación de la nota tocada)
│   ├── herramientas/  PanelHerramienta (el <dialog> de la misión, carga cada una con import());
│   │                  Metronomo, Afinador, Grabadora, LectorNotas, PrimeraVista, Intervalos, Dictado,
│   │                  EditorAbc; BotonLogro, RecordatorioTomas (panel), FlautaDigitacion (SVG)
│   └── sesion/        isla MisionDelDia (cronómetro) → InstruccionesBloque (pasos, «Listo cuando»
│                      y «¿Cómo se hace?» de los métodos); ResumenSesion; bloques.ts
├── layouts/         Esqueletos de página (Base.astro)
├── middleware.ts    Sesión de cada petición de servidor y protección de RUTAS_PRIVADAS
├── env.d.ts         Tipos de Astro.locals (supabase, usuario)
├── pages/           Rutas: cada archivo es una URL (ver «Páginas»)
│   └── auth/          endpoints de sesión: confirmar (GET, enlaces de los correos), salir (POST)
├── scripts/         JavaScript de página entera, sin componente: movimiento.ts (ver «Movimiento»)
└── styles/
    ├── tokens.css     colores y fuentes: el único sitio para cambiar la paleta
    └── global.css     conecta Tailwind con los tokens; estilos base y clases comunes
```

**Por qué por dominio y no por tipo:** cuando trabajas en los logros, todo lo de logros está en una carpeta. Separar por tipo (`islas/` frente a `ui/`) obliga a saltar entre carpetas para una misma función. Que un componente sea isla se decide **al usarlo** (`client:load`, `client:visible`), no por su carpeta. Por eso cada isla lo dice en su cabecera: `@component ArbolTalentos (isla: client:load)`.

**Dónde va cada cosa nueva:**
- ¿Es una regla del juego o un cálculo? → función pura en `src/lib/`.
- ¿Muestra algo de un dominio (canciones, jefes…)? → `src/components/<dominio>/`.
- ¿Es una pieza visual que serviría en cualquier web (botón, barra, anillo)? → `src/components/ui/`.
- ¿Es un texto o enlace que se repite en la interfaz? → `src/config/`.

## Imports

- Entre carpetas: alias **`@/`** → `src/` (configurado en `tsconfig.json`; Astro lo lee de ahí).
  `import { cargarContenido } from "@/lib/contenido";`
- Dentro de la misma carpeta: **`./`**. `import Dificultad from "./Dificultad.astro";`
- Nunca `../`: si lo necesitas, usa `@/`.

### Qué puede importar una isla

Una isla se ejecuta **también en el navegador**, así que todo lo que importe (y lo que eso importe) viaja al navegador. `@/lib/contenido` depende de `astro:content`, que **solo existe en el servidor**: si una isla lo importa, aunque sea indirectamente, el build falla con `ServerOnlyModule`.

- Una isla recibe **datos planos** por props (p. ej. `CancionResumen`), calculados en la página.
- Solo puede importar módulos «seguros»: `@/lib/catalogo`, `@/lib/youtube`, `@/lib/progreso`… Si un módulo seguro necesita tipos de `contenido`, usa **`import type`**, que TypeScript borra al compilar.
- Si una función pura vive junto a código de servidor y la necesita una isla, se saca a su propio archivo (así nacieron `youtube.ts` y `catalogo.ts`).
- `@/lib/supabase` también es solo de servidor (usa las cookies de Astro). Una isla que necesite Supabase usará un cliente de navegador aparte (`createBrowserClient`), aún no creado.

## Sesión y páginas de servidor (fase 4)

- **Por defecto, todo se prerenderiza.** Una página que dependa de quién visita declara `export const prerender = false`; solo esas pasan por `src/middleware.ts` en cada visita.
- **El middleware** crea un cliente de Supabase por petición y deja `Astro.locals.supabase` y `Astro.locals.usuario`. Si la ruta está en `RUTAS_PRIVADAS` (`src/config/sitio.ts`) y no hay sesión, redirige a `/entrar?siguiente=…`.
- **Quién visita se sabe con `getClaims()`**, que verifica la firma del token. Nunca con `getSession()` en el servidor: lee la cookie sin verificarla.
- **Cabeceras anti-caché:** cuando Supabase escribe cookies de sesión, el middleware añade `Cache-Control: private, no-store…` para que ningún CDN sirva la sesión de alguien a otra persona.
- **Redirecciones tras entrar:** siempre pasan por `rutaInterna()`, que solo acepta rutas del propio sitio (evita la «redirección abierta»).
- **Formularios:** HTML normal con `method="post"`, sin JavaScript (`/entrar`, `/perfil`). La validación va en una función pura de `src/lib/` (p. ej. `validarPerfil` en `lib/perfil.ts`) y, si sale bien, la página redirige con 303 (POST → redirección → GET: recargar no reenvía el formulario). Astro rechaza los POST que vienen de otro dominio (`security.checkOrigin`, activo por defecto), lo que protege contra CSRF. Cerrar sesión es un POST, nunca un enlace.
- **«Hoy» en el servidor:** Cloudflare funciona en UTC. Usa siempre `hoyIso(SITIO.zonaHoraria)`, nunca `new Date()` a secas, y el día del plan sale de `perfil.fecha_inicio`.
- **Plan sin fechas (fase 7):** el contenido no tiene fechas. El ritmo (semana del plan, días de descanso 4 y 7) sale del número de día con `src/lib/plan.ts`, y las fechas de cada persona con `fechaDelDia(inicio, n)`. En las páginas de servidor, `progresoDeVisita` ya trae `inicio` y `hoy` (`hoyDelPlan`); `hoy === null` significa «sin sesión o sin día 1»: se enseña el plan desde el día 1, sin fechas ni cuentas atrás. En las estáticas, la fecha va en una Server Island (p. ej. la del jefe llega por `estadoJefe.inicio` a `FaltanDias`). «Empezar» y «Retomar» son formularios del panel que llaman a las acciones `empezarPlan` y `retomarPlan` (`accept: "form"`) y la página redirige con 303.
- **Progreso real:** `cargarProgreso(Astro.locals.supabase)` devuelve un `Progreso` (logros y jefes vencidos), el mismo tipo que reciben las funciones de `src/lib/`; `cargarProgresoUsuario` añade perfil, días y racha para el panel. No filtres por `user_id`: lo hace RLS.
- **Variables de entorno:** se declaran y validan en `env.schema` (`astro.config.mjs`) y se importan de `astro:env/client`. Si falta una, el build falla.
- **Leer el progreso en una página estática: Server Islands** (decidido el 3 nov 2026). El trozo que depende de quién visita es un `.astro` que se usa con `server:defer` (con un `slot="fallback"` de esqueleto). La página se sigue compilando una vez, con las imágenes optimizadas; el trozo se pide a `/_server-islands/…` en cada visita, pasa por el middleware y tiene `Astro.locals.usuario`. Reglas: props pocas y pequeñas (viajan cifradas en la URL; lo demás se lee dentro), `Cache-Control: private, no-store` en la respuesta, y si Supabase falla se pinta igual con un aviso (si la isla lanza, el esqueleto se queda para siempre). Por qué no `prerender = false` en toda la página: el worker no tiene sharp y las imágenes saldrían sin optimizar. Ejemplos: `components/sesion/MisionConProgreso.astro`, `components/logros/arbol/ArbolConProgreso.astro` `components/jefes/ArenaConProgreso.astro`, `components/canciones/CartaConProgreso.astro` y `components/canciones/catalogo/CatalogoConProgreso.astro`. **Si el progreso se ve en varios sitios de la página** (como en los jefes: barra y llaves en la portada, combate abajo), usa UNA isla de servidor y que su isla de Preact publique el progreso en un `signal` de módulo que leen las islas pequeñas de la parte estática (`jefes/combate.ts` → `estadoJefe`); mientras llega, esas islas enseñan un hueco discreto. Para leer logros y jefes vencidos: `progresoDeVisita(Astro.locals)` (`lib/progreso-usuario.ts`; nunca lanza) y `AvisoProgreso` para el aviso sin sesión o con error. **Ojo en `pnpm dev`:** una Server Island nueva no se registra en caliente; hay que reiniciar el servidor («Could not find server component name…»).
- **Páginas públicas de servidor** (paso f, 3 nov 2026; `/repertorio` y `/rutina` desde la fase 6): `/`, `/mapa`, `/logros`, `/niveles/[id]`, `/calendario`, `/repertorio` y `/rutina` llevan `prerender = false`, porque casi todo lo que pintan depende del progreso (o de «hoy»): una Server Island habría sido la página entera. Patrón (cópialo de `pages/mapa.astro`):
  ```astro
  export const prerender = false;
  const { progreso, sesion, fallo } = await progresoDeVisita(Astro.locals);
  Astro.response.headers.set("Cache-Control", "private, no-store");
  …
  <AvisoProgreso sesion={sesion} fallo={fallo} volver="/mapa" que="el mapa" />
  ```
  `progresoDeVisita` nunca lanza: sin sesión devuelve `PROGRESO_VACIO`; si Supabase falla, vacío y `fallo: true` (la página se ve igual, con un aviso de error). `AvisoProgreso` (`ui/`) dice «estás viendo esto sin progreso» con un enlace a `/entrar?siguiente=…`, o el error. Una ruta con parámetro (`/niveles/[id]`) ya no tiene `getStaticPaths`: busca el id y, si no existe, devuelve `404`. Sus imágenes salen sin transformar (ver «Imágenes»), por eso están optimizadas a mano.
- **«Hoy» en una página estática:** no se puede calcular al compilar (sería la fecha del build). Además, «hoy» depende de TU día 1, que solo conoce el servidor con tu sesión. O la página es de servidor (`progresoDeVisita` → `hoy`, como `/calendario`), o una Server Island trae tu día 1 y una isla pequeña calcula «hoy» en el navegador (`jefes/FaltanDias.tsx`, que lo recibe por `estadoJefe` y no pinta nada hasta entonces).
- **Escribir el progreso: Astro Actions** (`src/actions/index.ts`). Una isla llama `await actions.marcarDia({ … })` y recibe `{ data, error }`. Cada acción valida con Zod, exige sesión (`exigirSesion` → `UNAUTHORIZED`), comprueba las reglas del contenido (un descanso no se marca; un logro solo se consigue con todo lo que `requiere` y no se quita si otro conseguido depende de él) y devuelve datos planos para repintar sin recargar. Errores como `ActionError`, con mensaje para la persona; el detalle técnico va a `console.error` del servidor.

## Colores, tipografía y tema

**Dirección visual «Nocturno», paleta «Cian»** (2 nov 2026): la web es la hora de practicar, de 8 a 10 de la noche. Los colores salen de la imagen principal (`anime-cian.webp`): noche azul índigo, texto rosa pálido, el cian como luz principal, lavanda, cielo y el rosa fuerte de sus cintas. Imágenes grandes y grano de película. Los 90 días se leen como una partitura; el lenguaje de juego (sendero, puertas, niebla) vive en el mapa y el árbol.

**El mapa del mundo (`/mapa`):** se sube de abajo (inicio) arriba (cumbre). En el HTML va en el orden del viaje y `flex-col-reverse` le da la vuelta solo a la vista, para que el lector de pantalla lo lea en orden. Cada fila (`FilaCamino`) tiene dos mitades de camino: andado (luz cian que fluye), pendiente (discontinuo) o en niebla (punteado). Los jefes son puertas con tres estados: cerrada (faltan llaves = logros que pide), abierta (late) y derrotado. La niebla (`.niebla`) espesa con la distancia y se sale por los lados, por eso su sección lleva `overflow-x-clip`. El anillo de cada zona se dibuja al entrar en pantalla (`data-trazar`).

**El árbol de talentos (`/arbol`):** un mapa de estrellas con los mismos colores que el mapa (menta conseguido, lavanda disponible). Cada rama lleva su avance en segmentos; el jugador tiene un rango decorativo (`rangoTalentos`). Al pasar el ratón (o el foco del teclado) por un talento, o al elegirlo, se resalta en cian su ruta de requisitos (`ancestrosDe`) y en lavanda lo que abre. El filtro «¿Qué puedo hacer ya?» deja encendido solo lo disponible y lo que lo abrió. Las llaves de jefe (`llaveDe` en `NodoTalento`) son más grandes y llevan anillo rosa. Al entrar en pantalla las líneas se dibujan de arriba abajo (`clip-path` animado en un div, no en el `<svg>`) y los talentos aparecen por filas; lo conseguido lleva una luz que corre por la línea (`animate-trazo`). Conseguir y quitar se guardan (Actions `conseguirLogro` / `quitarLogro`; la isla espera al servidor antes de mover el árbol y enseña su error en la ficha; sin sesión, «Entra para conseguirlo»). El árbol es la Server Island `ArbolConProgreso`. Al conseguir uno hay celebración: `Estallido` (chispas con `motion`, nada si se pide menos movimiento), marca «nuevo» en lo que se abre y `AvisoDesbloqueo` (región `aria-live`). El árbol se ve entero y a todo el ancho desde `lg`: el lienzo se escala (`transform: scale`, medido con `ResizeObserver`, entre 0,65 y 1,35) para llenar el ancho, y la ficha del talento es una barra `sticky` abajo que se puede minimizar (el aviso de desbloqueo sale arriba para no taparla). En pantallas más chicas, pestañas y lista con la ficha desplegada bajo el talento.

**Talentos automáticos** (14 dic 2026): «Primera semana», «Constancia» y «Los 90 días» no se marcan a mano: los calcula `logrosAutomaticosCumplidos` (`src/lib/logros-automaticos.ts`) con los días completados y las semanas del plan (`semanaDelDia`), respetando la cadena del árbol (cada uno requiere el anterior). `marcarDia` y `desmarcarDia` llaman a `sincronizarLogrosAutomaticos` (en `src/actions/index.ts`): da los que cumples y quita los que dejaste de cumplir al deshacer un día, así que un día marcado por error no deja un talento regalado. `marcarDia` devuelve sus nombres (`RegistroGuardado.logrosNuevos`) y `RegistroDia` los anuncia con enlace al árbol. `conseguirLogro` y `quitarLogro` los rechazan, y la ficha (`DetalleTalento`) dice «Se consigue solo al guardar tus sesiones» en vez del botón. Los demás talentos siguen siendo a mano (los de sonido o técnica no se pueden medir desde los datos). `pnpm verificar` comprueba que los ids existan y que su cadena coincida con la de `logros.json`. Bitácora y Repertorio vivo también son de hábito, pero dependen de lo que escribes o tocas: siguen a mano.

**Los jefes (`/jefes/[id]`):** pantalla de combate. Arriba, el enemigo con su barra de vida (un segmento por condición de victoria, más la grabación) y su ficha (tempo, dificultad, llaves, ruta, cuándo). Abajo, la arena: el video de referencia y las condiciones como golpes; el último siempre es grabar. La barra (`VidaJefe`) y los golpes (`CombateJefe`) son **dos islas que comparten estado** con un `signal` a nivel de módulo (`jefes/combate.ts`): las islas de Astro se montan por separado, pero un módulo importado por las dos es el mismo. Al vencer, «¡Victoria!» con `Estallido` (en `ui/`, lo usa también el árbol) y el formulario para guardarla: enlace al video (obligatorio, `https`) y tempo opcional (Actions `registrarVictoria` / `anularVictoria`; el servidor exige todas las llaves). La arena y las llaves son la Server Island `ArenaConProgreso`; `CombateJefe` publica tu progreso en `estadoJefe`, que leen `VidaJefe` (barra y sello de la puerta) y `LlavesPuerta` en la portada estática.

**Los días (`/dias/[n]`):** cada día es una «misión». Portada con la imagen de su zona (`zonaDelDia`), la del jefe en su día o una tranquila en los descansos; el objetivo; y `RecorridoPlan`, los 90 días en una línea con este día brillando. La sesión es la isla `MisionDelDia`, servida por la Server Island `MisionConProgreso`: etapas sobre un camino y **cronómetro** por etapa (cuenta atrás; al llegar a cero avisa «¡Tiempo!» y tú decides cuándo darla por hecha). Al completar todas, «¡Misión cumplida!» y `RegistroDia` guarda el día (Actions `marcarDia` / `desmarcarDia`, con notas opcionales y «Deshacer»); sin sesión, invita a entrar y volver. Si el día ya estaba guardado, la misión empieza cumplida y sin estallido. Los descansos son un «campamento» con enlace a la próxima misión.

**Las instrucciones de cada etapa** (14 dic 2026) las pinta `InstruccionesBloque`: la `actividad` (qué y para qué), los `pasos` como lista numerada, la `meta` tras «Listo cuando:» y, en un `<details>` cerrado, la explicación de los métodos que el bloque cita entre «» (glosario en `src/lib/metodos.ts`, detectados con `metodosCitados`). La explicación vive en un solo sitio para no repetirla en 300 bloques. La misma isla sirve a `/arranque` y `/rutina`. Cómo se redacta un bloque: `docs/plan.md`, «Cómo se escribe un bloque»; `pnpm verificar` exige pasos y meta en los tres archivos (`dias`, `arranque`, `semanas`). `ResumenSesion` sigue enseñando solo la `actividad` (por eso es corta).

**El calendario (`/calendario`):** «La campaña» en dos actos (sin flauta / con flauta, separados por la semana en que llega la flauta). Cada semana es una fila (`SemanaCalendario`) de casillas (`CeldaDia`) con tono por estado (`data-tono`: hoy, jefe, flauta, descanso, normal) y una línea cian en los días que ya pasaron. Tras la semana de cada jefe, una puerta dice a qué zona se pasa (`zonaDelDia`). Arriba, `RecorridoPlan` (sin su leyenda, porque la página tiene la suya) y la próxima misión.

**Las zonas (`/niveles/[id]`):** como entrar a una región. Portada con su imagen (con niebla si está lejos), el `MiniMapa` de las 9 zonas (tu posición con «TÚ», la zona vista con anillo, los jefes como rombos) y un marcador con `BarraMisiones`. Debajo: las misiones para pasar (`ListaMisiones`, la misma lista que usa el mapa), el temario, el guardián (`AnuncioJefe`; «???» si la zona está en la niebla), las canciones y las misiones secundarias (logros opcionales).

**Los logros (`/logros`):** la sala de trofeos. Portada con el rango (`rangoTalentos`, el mismo del árbol) y `AvanceCategorias` como estandartes con una casilla por logro. Luego «Al alcance ahora» y las vitrinas por zona: `TarjetaLogro` usa la medalla `Hexagono` del árbol (con anillo de llave si abre un jefe). El filtro por estado no usa JavaScript: radios nativos + CSS `:has()` en un `<style is:global>` de la página (global porque las tarjetas son de otro componente).

**Las canciones (`/canciones`, `/canciones/[id]`):** el repertorio como un mazo de cartas. La rareza sale de la dificultad (`rarezaDe` en `components/canciones/rareza.ts`: común 1–3, rara 4–6, épica 7–8, legendaria 9–10) y colorea el borde de la carta y las barras de `Dificultad`. `resumirCancion(c, s, obtenidos)` añade `faltan` (requisitos que no tienes; la carta sale bloqueada si es > 0) y `jefe`. El catálogo filtra «¿Qué puedo tocar ya?» (`soloListas`, `?listas=1`). La ficha usa `ListaMisiones` para «Para desbloquearla» y «Lo que entrena», y `AnuncioJefe` si es canción de jefe. **Tu avance** con cada canción (pendiente / aprendiendo / dominada; `lib/estado-cancion.ts`, módulo sin imports para que lo usen las islas) se elige en el panel «Tu carta» de la ficha (`SelectorEstado`, Action `cambiarEstadoCancion`; «pendiente» borra la fila) y sale como sello en la carta y en el filtro «Mi avance» del catálogo (`?estado=`). Lo que depende del progreso es Server Island: `CartaConProgreso` (el panel y las listas; el sello «lista / bloqueada» salió de la portada a ese panel) y `CatalogoConProgreso`. La portada de `/canciones` solo enseña cifras del mazo; «puedes tocar ya» pasó al botón del filtro.

**El panel (`/panel`), la entrada (`/entrar`), `/perfil` y `/contrasena`:** son páginas de servidor, así que **la página solo carga los datos y un componente de `components/cuenta/` pinta** (`PantallaPanel`, `TarjetaEntrar`). Así se pueden probar sin iniciar sesión: una página temporal (no se sube) que les pase un `Progreso` hecho a mano (o `PROGRESO_VACIO`), compilar y mirar. El panel es la pantalla del personaje: día del plan, racha, rango, `MiniMapa` con tu posición, la sesión de hoy, un marcador (sesiones, tiempo, logros, jefes) y debajo la partitura, tus misiones y el próximo jefe. `/entrar` es «Continúa tu partida»: imagen a sangre y la tarjeta con sus tres caras. `/entrar`, `/perfil` y `/contrasena` comparten el marco `PantallaCuenta` (imagen a sangre, el porqué a la izquierda y la tarjeta a la derecha). Las cuentas son de **correo y contraseña** (decidido el 3 nov 2026; detalle y ajustes del panel en `docs/supabase.md` §7): `/entrar?modo=registro|recuperar` cambia de cara, el error al entrar no dice si falló el correo o la contraseña, los campos llevan `autocomplete` (`email`, `current-password`, `new-password`) para el gestor de contraseñas, y la isla `CampoContrasena` añade el botón de mostrarla (sin JavaScript es un campo normal).

- **Solo tema oscuro**, a propósito: no hay `light-dark()`, ni selector de tema, ni `data-theme`.
- **Dos capas** en `src/styles/tokens.css`:
  1. **Paleta** con nombre propio (`--noche-*`, `--perla-*`, `--bruma-*`, `--cian-*`, `--lavanda-*`, `--cielo-*`, `--menta-*`, `--rosa-*`, `--cobalto-*`). No se usan en componentes.
  2. **Semánticos** (`--fondo`, `--acento`…): el papel del color.
- En componentes, solo utilidades semánticas de Tailwind: `bg-superficie`, `text-acento`, `border-borde/60`. **Nunca** colores literales (`#…`, `bg-green-500`).
- Los nombres semánticos describen la **función**, no el color:

| Token | Para qué |
|---|---|
| `fondo`, `superficie`, `superficie-2`, `borde`, `borde-fuerte` | Capas de la interfaz |
| `texto`, `tenue` | Texto principal y secundario |
| `acento`, `acento-claro`, `acento-suave` | Marca (cian): botones, hoy, la zona actual |
| `secundario` | Acento discreto (cielo); también las sesiones con flauta en la partitura |
| `resalte` | Lo que ya se puede hacer (lavanda): logros disponibles |
| `exito` | Lo completado (menta) |
| `peligro` | Jefes y errores (rosa) |
| `tinte` | Color del velo que entona las fotos (cobalto; clase `.velo`) |

- La excepción son los colores de **ruta** (`rutas.json`): son datos del contenido, no del diseño.
- **Contraste:** todos los colores de texto cumplen WCAG AA (≥ 4.5:1) sobre `fondo`, `superficie` y `superficie-2`.
- **Fuentes** (Fontsource, instaladas con `pnpm add`): **Instrument Serif** para títulos (solo existe en peso 400: los `h1`–`h3` nunca van en negrita y llevan `font-synthesis: none`), **Bricolage Grotesque** para el texto y **Martian Mono** para cifras, fechas y etiquetas (`font-mono`, clase `.eyebrow`). Pixelify Sans, solo en `/arbol`.
- **Clases comunes** en `global.css`: `.contenedor` (ancho y márgenes de página), `.tarjeta`, `.eyebrow`, `.boton`, `.boton-borde`, `.enlace-flecha` y `.velo` (tiñe una imagen con la paleta; se retira con `group-hover:opacity-0`).
- **Páginas a sangre:** `<Base ancho="completo">` quita el contenedor de `<main>`; la página pone `.contenedor` en cada sección.

## Imágenes

- Viven en `src/assets/imagenes/` (no en `public/`), para que Astro las optimice **al compilar**: AVIF con respaldo WebP, en varios tamaños, con `width`/`height` y nombre con hash. El adaptador de Cloudflare va con `imageService: "compile"` (usa `sharp`); sin eso usaría Cloudflare Images, un servicio aparte.
- **Catálogo único:** `src/config/imagenes.ts` las importa, les da su `alt` y su punto de enfoque, y dice qué imagen va con cada zona (`IMAGEN_ZONA`), jefe (`imagenDeJefe`) y ruta (`IMAGEN_RUTA`). Los componentes las piden ahí; no importan imágenes sueltas.
- En componentes `.astro`: `<Picture src={img.src} widths={[…]} sizes="…" formats={["avif"]} fallbackFormat="webp" />`. El respaldo en WebP es a propósito: con una fuente WebP, Astro usaría PNG como respaldo, de varios MB.
- **Portadas con imagen a sangre:** usa `FondoPortada` (`components/ui/`) dentro de una `<section class="relative isolate overflow-hidden …">`. Pinta la imagen con zoom lento, el velo y los dos degradados; se ajusta con `velo`, `lateral`, `base` y `apagada`, y las capas propias de la página (niebla, brillo de jefe) van en su slot. No copies esas capas a mano en una página nueva.
- **En una isla** no se puede usar `<Picture>`: la página llama a `getImage()` y le pasa la URL ya optimizada (ver `IndiceRutas`).
- **Optimizadas a mano antes de compilar** (decidido el 3 nov 2026): los originales están en `imagenes-originales/` (fuera de `src`, no se tocan) y `pnpm optimizar-imagenes` (`scripts/optimizar-imagenes.mjs`) escribe en `src/assets/imagenes/` dos WebP por imagen: hasta 1920 px (calidad 82) y `-mini` de 640 px (calidad 78). Total: de 2.8 MB a 1.4 MB. Para añadir una: déjala en `imagenes-originales/`, pasa el script y regístrala en `config/imagenes.ts` con su `mini`. Nunca edites ni pongas imágenes a mano en `src/assets/imagenes/`.
- **Por qué:** lo que genera el worker (páginas de servidor como `/`, `/mapa`, `/niveles/[id]`, `/panel` o `/perfil`, y las Server Islands) no puede transformar imágenes (no hay `sharp`) y sirve el archivo tal cual. Con los archivos ya ligeros, eso no pesa. En miniaturas usa `img.mini` (`PuertaJefe`, la miniatura de `RegionZona`, las paradas lejanas de `SenderoPortada`): así el worker no sirve 1920 px para pintar 80.
- Casi todas son imágenes ajenas: sirven mientras la web es personal; antes de compartirla, hay que cambiarlas.

## Movimiento

Instalado: **motion** (animaciones; su versión para el DOM funciona con Preact) y **Lenis** (scroll suave). Todo pasa por `src/scripts/movimiento.ts`, que `Base.astro` carga en cada página y que funciona con atributos:

| Atributo | Efecto |
|---|---|
| `data-revelar` | El elemento sube y aparece al entrar en pantalla |
| `data-revelar="hijos"` | Igual, con cada hijo uno detrás de otro |
| `data-crecer` | Los hijos crecen de izquierda a derecha (barras) |
| `data-paralaje` (+ `data-marco` en su contenedor) | La imagen se mueve más lento que la página |
| `data-cabecera` | Recibe `data-desplazado` al bajar (la cabecera gana fondo) |
| `data-lenis-prevent-horizontal` | Zonas con desplazamiento horizontal propio: Lenis deja el gesto horizontal (trackpad, Mayús + rueda) al navegador y sigue moviendo la página con la rueda vertical. No uses `data-lenis-prevent-wheel`: le quita toda la rueda a Lenis y, con el `overscroll-behavior: contain` que le pone su CSS, la página deja de bajar con el cursor encima. |

- **Nunca queda contenido oculto:** el estado inicial (opacidad 0) solo se aplica si `<html>` tiene la clase `movimiento`, que pone un script en `<head>` cuando el sistema no pide menos movimiento. Si `movimiento.ts` no carga en 2,5 s, la clase se quita.
- Las islas que animan (`PartituraNoventaDias`, `IndiceRutas`) comprueban esa misma clase antes de animar.
- **Cambio de página:** View Transitions nativas entre documentos (`@view-transition` en `global.css`), sin router de JavaScript.

## Partituras (abcjs)

Instalado el 10 dic 2026 (fase 8): **abcjs**, que dibuja una partitura escrita en notación ABC (texto) y la toca en el navegador. Las piezas cortas viven en `src/data/melodias.json` (campo `abc`); la tonalidad, el compás y el rango salen del ABC con `@/lib/notas`, no se guardan.

- **Isla `Partitura`** (`client:visible`): importa abcjs con `import()` dentro de un `useEffect`, porque solo funciona en el navegador. Así va en un archivo aparte que solo descargan las páginas con partitura.
- **No le pongas hijos de Preact al `div` donde dibuja abcjs:** lo reemplaza entero y Preact se confundiría al volver a pintar.
- **Colores:** se dibuja con `foregroundColor: "currentColor"`, así hereda el color del texto del tema. La nota que suena recibe la clase `nota-sonando` (con `TimingCallbacks`) y se pinta con `[&_.nota-sonando]:text-acento`.
- **Sonido:** `synth.CreateSynth` con el instrumento 73 (flauta), el tempo elegido (`qpm`) y metrónomo opcional (`drum` + `drumIntro: 1`, con `extraMeasuresAtBeginning: 1` en el cursor para que vayan a la par). El sintetizador se crea al pulsar «Escuchar», porque los navegadores solo dejan sonar audio después de un clic. **El sonido de flauta se descarga de los servidores de abcjs** la primera vez (sin conexión, la partitura se ve pero no suena).
- **Accesibilidad:** `ariaLabel` en el SVG, detalles en texto, controles con etiqueta y estado en `aria-live`. El texto ABC va en un `<details>` para copiarlo.
- **Ojo en `pnpm dev`:** Astro registra las colecciones al arrancar. Si se añade una colección nueva a `content.config.ts`, el servidor no la ve (la página sale vacía, sin errores) hasta que se reinicia; añadir entradas a una colección que ya existe sí se recarga solo.
- **Tus partituras** (`src/data/partituras.json`, página `/partituras`): las que comparte el usuario (de una imagen o un MusicXML), pasadas a ABC a mano. Una entrada por versión (original y transportada). No son del plan: la página calcula con `diaEnQueCabe` desde qué día conoce todas sus notas, o cuáles no enseña el plan. Las notas se nombran con bemoles si la armadura los lleva (Lab4, no Sol#4).
- **Trozos, regla de 3 y transportar (fase 9, paso 9b):**
  - Los compases se cuentan como texto con `compasesDeAbc` (`@/lib/abc`), sobre el ABC **sin** las líneas `T:`/`C:` (el mismo texto que se dibuja), para que las posiciones coincidan con las de abcjs. Si hay anacrusa (`tune.getPickupLength() > 0`), es el compás 0, igual que las clases `abcjs-mm{n}` de abcjs.
  - Un trozo suena desde una **copia invisible** con solo sus compases (`extraerCompases`), dibujada en un `div` fuera de la pantalla: abcjs necesita dibujarla para medir sus tiempos. La nota que suena se ilumina en la partitura completa traduciendo su posición con `trozo.original(pos)` y `tune.getElementFromChar`.
  - **El transporte visual (`visualTranspose`) no cambia el sonido** (comprobado): el sintetizador necesita además `midiTranspose`.
  - abcjs pinta de rojo la nota pulsada: `selectionColor: "currentColor"` la deja del color de su compás.
  - El tempo al que llegas en cada trozo se guarda en `localStorage` (`sanssouci:trozo:<id>:<desde>-<hasta>`).
- **`pnpm verificar`** comprueba que cada pieza use solo notas que ya se tocan en su `desdeDia` (`notasQueFaltan`) y que cada partitura se pueda leer (tonalidad en `ARMADURAS`; si llega una nueva, añádela allí y en `NOMBRE_TONALIDAD`). Para revisar una partitura a mano en Node: `abcjs.parseOnly(abc)[0].warnings`.

## Documentación del código

- **Cabecera de cada archivo:** `@file` en módulos `.ts` y `@component` / `@layout` en componentes, con qué hace y, si no es obvio, **por qué** está hecho así. En los `.astro` va al principio del frontmatter; en los `.tsx`, justo encima de la función del componente (después de los imports). Las islas lo indican: `@component ArbolTalentos (isla: client:load)`.
- **Páginas:** comentario al principio del frontmatter con la ruta, qué muestra y de dónde salen sus datos.
- **JSDoc en todo lo exportado:** descripción, `@param`, `@returns` y un `@example` cuando ayude.
- **Props documentadas:** un comentario `/** … */` sobre cada prop de la interfaz `Props`. El editor lo muestra al pasar el ratón.
- **Comentarios dentro del código:** solo para el **porqué** (una decisión, una trampa). El **qué** debe leerse en el propio código.
- Idioma: español, como el resto del proyecto.

## Nombres

- Componentes: `PascalCase` (`MiniMapa.astro`, `ArbolTalentos.tsx`).
- Módulos de `lib/` y `config/`: minúsculas (`progreso.ts`).
- Funciones y variables: `camelCase` en español (`estaDesbloqueado`, `diasRestantes`).
- Constantes de módulo: `MAYUSCULAS` (`NAVEGACION`, `ORDEN_RAMAS`).
- Ids del contenido: `kebab-case`, **estables** (la base de datos los guardará).

## Islas de Preact

- Solo son islas los componentes que necesitan interactividad; el resto se renderiza como HTML fijo.
- A una isla se le pasan **datos planos** (solo lo que necesita), porque todo lo que recibe se escribe en el HTML.
- Estado: `useSignal` / `useComputed` dentro de componentes (no `signal` / `computed`, que crearían uno nuevo en cada render).
- Para reutilizar trozos de JSX, usa un **componente definido al nivel del módulo** (como `Relacionados` en `DetalleTalento.tsx`) o una función auxiliar llamada como función (`{lista(...)}`). Nunca un componente definido *dentro* de otro: Preact lo consideraría nuevo en cada render y lo volvería a montar.

**Una isla grande, en piezas:** cuando una isla crece (como el árbol), solo el componente raíz guarda estado (signals); las piezas hijas reciben datos y avisan con callbacks (`onElegir`, `onAlternar`). Así cada pieza se entiende sola y el estado vive en un único sitio.

## Separar datos y presentación

Una página no calcula: pide los datos ya preparados a `src/lib/` y se los pasa a los componentes. Por ejemplo, `/mapa` llama a `construirSendero(contenido, progreso)` y solo pinta el resultado. Ventajas: la lógica se puede probar sin interfaz, y en la fase 4 solo cambia de dónde sale `progreso`, no las páginas ni los componentes.

## Páginas de detalle (`[id].astro`)

Las rutas con corchetes son dinámicas: `src/pages/niveles/[id].astro` genera `/niveles/nivel-0`, `/niveles/nivel-1`… Como el sitio es estático, Astro necesita saber al compilar qué ids existen, y eso es lo que devuelve `getStaticPaths()`. Se genera desde la colección, así que una zona o un jefe nuevo en los JSON tiene su página sin tocar código. Todas las páginas de detalle siguen el mismo esqueleto: `MigasDePan` → cabecera → secciones con `EncabezadoSeccion` → `NavegacionVecinos`.

## Mapas de etiquetas (`Record<Tipo, …>`)

Cuando un valor del esquema (una categoría de logro, un uso de versión, un tipo de bloque, un hito) necesita nombre e icono en la interfaz, se define **una vez** en un archivo `.ts` junto a los componentes de su dominio:

| Archivo | Qué traduce |
|---|---|
| `logros/categorias.ts` | Categoría de logro → icono, nombre y orden de las ramas |
| `canciones/usos.ts` | Uso de una versión (partitura, referencia…) → nombre e icono |
| `sesion/bloques.ts` | Tipo de bloque de una sesión → nombre e icono |
| `calendario/hitos.ts` | Hito de un día (jefe, clase…) → nombre, icono y color |

Se escriben como `Record<Tipo, …>`, con el tipo sacado del esquema (por ejemplo, `Dia["data"]["bloques"][number]["tipo"]`). Así, si el esquema gana un valor nuevo y falta aquí, `astro check` da error en vez de mostrar un hueco en la página.

## Accesibilidad

Reglas que cumple cada página. **`pnpm auditar`** comprueba sobre el HTML generado las que se pueden ver leyendo el código; lo demás (teclado, lector de pantalla) se prueba a mano.

**Ojo: `pnpm auditar` solo ve las páginas prerenderizadas** (`dist/client/`). Las de servidor (`/`, `/mapa`, `/logros`, `/niveles/[id]`, `/calendario`, `/repertorio`, `/rutina`, `/entrar`) se auditan bajando su HTML con `pnpm dev` en marcha (`curl -s http://localhost:4321/mapa -o carpeta/mapa.html`, una por página) y pasando `node scripts/auditar.mjs carpeta`. `/panel` y `/perfil` redirigen sin sesión (cuerpo vacío): no las bajes así.

- **Un solo `<h1>` por página y sin saltos de nivel** (h1 → h2 → h3). Quien usa lector de pantalla navega por encabezados; si una sección no necesita título visible, lleva un `<h2 class="sr-only">`.
- **Imágenes:** `alt=""` si son decorativas (la miniatura de un video junto a su título); texto en `alt` si aportan información.
- **Controles con nombre:** cada `<input>`/`<select>` tiene su `<label>` (visible o `sr-only`), y cada botón o enlace solo con icono, `aria-label`. Los iconos llevan `aria-hidden="true"`.
- **`aria-label` solo en elementos con papel:** en un `<div>` o `<span>` sin `role` se ignora. Una zona desplazable con `tabindex="0"` lleva `role="region"` + `aria-label`.
- **Gráficos** (anillos, barras, tiras de días): el dato también está en texto (visible o `sr-only`); el dibujo va con `aria-hidden`.
- **Plegables:** `<details>` nativo antes que JavaScript. Controles propios: `aria-expanded`, `aria-pressed`, `aria-controls` o el patrón de pestañas de WAI-ARIA.
- **Movimiento:** la regla global de `global.css` anula animaciones y transiciones con `prefers-reduced-motion`; no hace falta `motion-reduce:` en cada clase. El desplazamiento suave por JavaScript sí debe comprobarlo (ver `ListaRama`).
- **Foco visible** global (`:focus-visible` en `global.css`) y enlace «Saltar al contenido» en `Base`.
- **Contraste:** mínimo 4.5 : 1 en texto; los pares de `tokens.css` se comprobaron sobre los fondos del tema oscuro.

## Páginas

| Ruta | Archivo | Datos |
|---|---|---|
| `/` | `pages/index.astro` (servidor) | `progresoDeVisita` → `AvisoProgreso`; `sesionDeReferencia`, `diasParaPartitura` → isla `PartituraNoventaDias`, `construirSendero`, `diaDelJefe`, rutas con `getImage` → isla `IndiceRutas` |
| `/mapa` | `pages/mapa.astro` (servidor) | `progresoDeVisita`; `construirSendero` (zonas, jefes con llaves, `abierto` y `dia`) → `HudMapa` (con `AvisoProgreso` en su slot `aviso`) + `MundoMapa` |
| `/arbol` | `pages/arbol.astro` | Server Island `ArbolConProgreso`: `construirNodosArbol` → isla `ArbolTalentos` (usa `ancestrosDe` y `rangoTalentos`) |
| `/niveles/[id]` | `pages/niveles/[id].astro` (servidor; 404 si el id no existe) | `progresoDeVisita`, `cargarEstadosCanciones`; `construirSendero` (todas las zonas, para el `MiniMapa`), `logrosConEstado` (misiones secundarias) |
| `/jefes/[id]` | `pages/jefes/[id].astro` | `jefesEnOrden`, `diaDelJefe` → `CabeceraJefe` (islas `VidaJefe`, `LlavesPuerta`, `FaltanDias`) + Server Island `ArenaConProgreso` (isla `CombateJefe`) |
| `/calendario` | `pages/calendario.astro` (servidor: tu día 1 y «hoy») | `progresoDeVisita` (`inicio`, `hoy`), `semanasDelPlan` (semanas del plan, no de lunes a domingo; columnas con tus días de la semana o «Día 1… Día 7»), `hitosDelDia`, `zonaDelDia` (puertas tras cada jefe) → `RecorridoPlan` + `SemanaCalendario` → `CeldaDia`. Los actos («sin flauta» / «con flauta») se parten por el primer día con flauta; un acto vacío no se pinta |
| `/dias/[n]` | `pages/dias/[n].astro` | `hitosDelDia`, `zonaDelDia` → `RecorridoPlan`, `AnuncioJefe`; Server Island `MisionConProgreso` (isla `MisionDelDia` y «Recompensas posibles» con `logrosConEstado`) |
| `/canciones` | `pages/canciones/index.astro` | Server Island `CatalogoConProgreso`: `resumirCancion` (con el progreso: `faltan` y `estado`) → isla `CatalogoCanciones` (filtros en la URL: `?ruta=…&zona=…&max=…&oido=1&partitura=1&listas=1&estado=…&q=…&orden=…`); leyenda con `RAREZAS` |
| `/canciones/[id]` | `pages/canciones/[id].astro` | Server Island `CartaConProgreso` (sello, `SelectorEstado`, `ListaMisiones`), `rarezaDe`, `diaDelJefe` → `AnuncioJefe`; vecinos dentro de la misma ruta, por dificultad |
| `/logros` | `pages/logros.astro` (servidor) | `progresoDeVisita` → `AvisoProgreso`; `logrosConEstado`, `usosDeLogros`, `avancePorCategoria`, `rangoTalentos`; vitrinas por `nivelSugerido`, filtro con `:has()` |
| `/panel` | `pages/panel.astro` (servidor) | `cargarProgresoUsuario` (Supabase) → `PantallaPanel` (`racha`, `rangoTalentos`, `construirSendero` → `MiniMapa` + `ListaMisiones`, `sesionDeReferencia` → `ResumenSesion`, isla `PartituraNoventaDias`, `AnuncioJefe`; `ControlPlan` con «Empezar» sin día 1 y «Retomar» si `sesionAtrasada`) |
| `/entrar` | `pages/entrar.astro` (servidor) | `?modo=` entrar (`signInWithPassword`), registro (`signUp`) o recuperar (`resetPasswordForEmail`), validados con `lib/cuenta.ts` → `TarjetaEntrar` (formulario, «revisa tu correo» o «ya estás dentro») |
| `/contrasena` | `pages/contrasena.astro` (servidor, privada) | `validarContrasenaNueva` → `updateUser({ password })` → redirección 303 a `?guardada=1` → `TarjetaContrasena` |
| `/perfil` | `pages/perfil.astro` (servidor, privada) | formulario `method="post"` → `validarPerfil` → `perfiles` y redirección 303 a `?guardado=1` → `TarjetaPerfil`; `fecha_inicio` vacía = aún no empiezas |
| `/arranque` | `pages/arranque.astro` | `c.arranque` (semana 0, antes del día 1) → isla `MisionDelDia` sin `numero` (se juega, no se guarda). La portada y el panel enseñan `AvisoArranque` cuando no hay día 1 o aún no llega (`hoy === null || hoy < 1`) |
| `/repertorio` | `pages/repertorio.astro` (servidor) | `progresoDeVisita`; `diasEstimadosDeLogros` + `alcanceDeCanciones` (`lib/desbloqueos.ts`): abiertas, piezas cortas del plan (`c.melodias`, enlace al primer día que trae cada una, estado de «Cancionero I y II»), línea de tiempo por día estimado y, después del día 90, `<details>` por zona. El panel enseña lo mismo en pequeño (`ProximasCanciones`) y el árbol avisa de las canciones que abre cada talento (`cancionesQueSeAbren` en `AvisoDesbloqueo`) |
| `/rutina` | `pages/rutina.astro` (servidor) | `progresoDeVisita` → zona actual; `semanaDeZona` + `sesionDeRutina` (`lib/rutina.ts`, datos de `semanas.json`); `?zona=nivel-N` enseña otra zona. Desde el día 91, la portada y el panel enseñan `AvisoRutina`. No se guarda en el progreso |
| `/herramientas` y `/herramientas/*` | `pages/herramientas/` (estáticas) | `index.astro` con las tarjetas; una página por herramienta (`metronomo`, `afinador`, `grabadora`, `lectura`, `primera-vista`, `intervalos`, `dictado`, `editor`, `digitaciones`), cada una con su isla `client:load` sin ajustes del plan (los del plan llegan por `PanelHerramienta` desde la misión). `digitaciones` no lleva JavaScript |

## Herramientas de práctica (fase 9)

Diseño completo en `docs/diseno-fase-9.md`.

- **Datos:** un bloque puede llevar `herramienta` (p. ej. `{ "tipo": "metronomo", "bpm": 60, "compas": "4/4" }`). El esquema vive en `src/lib/herramientas.ts` y no en `content.config.ts`, para que las islas importen su tipo sin arrastrar `astro:content`. `pnpm verificar` comprueba lo que Zod no ve (que el `logro` exista, el rango de lectura).
- **Herramienta nueva:** añádela al esquema y a `NOMBRE_HERRAMIENTA` (`herramientas.ts`), a `HERRAMIENTAS_LISTAS` (si no, la misión no enseña su botón), a `CARGAR` y a `ICONO` en `PanelHerramienta.tsx` (la descarga con `import()` solo al abrirla), a su página en `src/pages/herramientas/` y a la tarjeta de `index.astro`. **Ojo:** si falta en `CARGAR`, el botón no sale y nada avisa (pasó en el 9d): búscala con `grep -n "tipo\b" PanelHerramienta.tsx` tras añadirla.
- **Audio:** un solo `AudioContext` para todo (`src/lib/audio/contexto.ts`), también para abcjs. Se activa con `activarAudio()` **desde un gesto real** (clic o tecla): los navegadores no dejan sonar audio sin él. Por eso un clic simulado con JavaScript no arranca el metrónomo.
- **Metrónomo:** `src/lib/audio/metronomo.ts` programa los golpes con unos 100 ms de antelación en el reloj de audio («A Tale of Two Clocks»): `setInterval` solo se retrasa si la página está ocupada.
- **Afinador:** `src/lib/afinacion.ts` (puro, probado en `pnpm probar`) detecta la altura con **YIN** y no con el pico de la FFT, porque en la flauta grave el segundo armónico puede sonar más fuerte que la nota y la FFT diría la octava de arriba. `src/lib/audio/microfono.ts` abre el micrófono **sin** cancelación de eco, supresión de ruido ni ganancia automática y lo lee con un `AnalyserNode` que no se conecta a los altavoces; el audio no se guarda ni se envía. La isla lee una vez por cuadro (`requestAnimationFrame`), suaviza con la **mediana** de las últimas 7 lecturas y recuerda el La4 elegido en `localStorage` (`sanssouci:la4`). En «notas largas» el seguimiento es `seguirNotaLarga` (perdona fallos de menos de 0,25 s) y, si el bloque trae `logro`, enseña «Conseguir el talento» (acción `conseguirLogro`). Un micrófono no se puede probar sin una persona: el clic de «Empezar» tiene que ser real.
- **Grabadora:** las tomas viven **solo en el navegador**, en IndexedDB (base `sanssouci-tomas`, almacén `tomas`), con `src/lib/tomas.ts`: arriba, funciones puras probadas en `pnpm probar` (formato, nombre del archivo, `tomasSinEscuchar`, `tomaDelDia`); abajo, guardar, listar, cambiar y borrar con la API nativa en promesas (sin librería). `localStorage` no sirve: solo guarda texto y unos 5 MB. Tras la primera toma se pide `navigator.storage.persist()` para que el navegador no las borre. `src/lib/audio/grabador.ts` separa **abrir** (micrófono y cámara, con vista previa y medidor de nivel antes de grabar) de **grabar** (MediaRecorder en trozos de 1 s); el micrófono va sin supresión de ruido, que apagaría las notas largas. El formato se elige con `MediaRecorder.isTypeSupported` (WebM/Opus en Chrome y Firefox, MP4 en Safari). Los `.webm` no traen duración: se guarda la medida al grabar y el reproductor salta al final una vez para que el navegador la calcule. Desde la misión, `PanelHerramienta` pasa el **día del plan** y la toma lo guarda: así `compararCon` encuentra la toma de ese día (A) y la nueva va a B. El aviso del panel es la isla `RecordatorioTomas` (`client:idle`): las tomas de antes de hoy sin escuchar (una toma cuenta como escuchada al darle a reproducir).
- **Lectura y primera vista:** los ejercicios salen de `src/lib/ejercicios.ts` (puro, sin imports, probado en `pnpm probar`) con un **azar con semilla** (`azar`, mulberry32): la misma semilla da el mismo ejercicio, así una prueba puede repetir un caso. `LectorNotas` dibuja cada nota con abcjs (solo notas naturales: se trata de reconocer la línea o el espacio), responde con botones o teclas 1–7 y guarda los resultados en `localStorage` (`sanssouci:lectura`) para comparar tests. `PrimeraVista` genera la melodía (`melodiaPrimeraVista`: grados conjuntos, algún salto, acaba en la tónica con nota larga; la tonalidad es la que más notas del día aprovecha; con menos de 5 notas, Do mayor Do4–Do5 para cantar) y la pinta con **`Partitura`**, así hereda sonido, bucles y transportar. La prueba de `pnpm probar` comprueba que `notasDeAbc` lea en cada melodía las mismas notas que se generaron (armadura incluida). abcjs se carga con `cargarAbcjs` (`src/lib/cargar-abcjs.ts`), compartido con `Partitura`. «Conseguir el talento» es el componente común `BotonLogro` (afinador, lectura e intervalos).
- **Intervalos y dictado:** suenan con `tocarAbc` (`src/lib/audio/tocar-abc.ts`): abcjs lee el ABC sin dibujarlo (`renderAbc("*", …)`) y lo toca con sonido de flauta en el `AudioContext` compartido; la respuesta no se ve antes de oírla. Los ejercicios salen de `ejercicios.ts`: `intervaloAleatorio` (nota de partida natural entre La3 y La5) y `abcDeIntervalo`, que pone **becuadro** a la nota natural cuando las dos comparten letra, porque en ABC una alteración vale para todo el compás. El dictado es `melodiaPrimeraVista` con `soloNegras` (primero solo alturas); se da la primera nota, los botones son las notas de su tonalidad (`escala`) y lo escrito se dibuja con `abcDeNegras` en la misma armadura. La prueba de los intervalos comprueba las alturas que abcjs manda al sintetizador (`setUpAudio`), no las de `notasDeAbc`.
- **Editor de transcripción:** `EditorAbc` es un `<textarea>` con ABC más una paleta de botones (`TECLAS_NOTAS`, `TECLAS_FIGURAS` e `insertarEn` en `src/lib/borradores.ts`, puro y probado) que escriben en el cursor. Se dibuja con **`Partitura`** 700 ms después de la última tecla (`key` = el texto, así se rehace entera), dentro de una **barrera de errores** (`useErrorBoundary`): con el ABC a medio escribir, un fallo al leerlo no tumba el editor. Los avisos de abcjs (`parseOnly`) se enseñan en texto. Los borradores se guardan solos en `localStorage` (`sanssouci:borradores`) y se descargan en `.abc`.
- **Digitaciones:** los datos están en `src/data/digitaciones.json` (sistema Boehm, pata de Do, Do4–Do#6; **por contrastar con el libro de Wye**). No es una colección: lo importan directamente la isla `Partitura` y la página `/herramientas/digitaciones`, y `pnpm probar` lo valida (notas en orden sin huecos, nombres iguales a los de `nombreDeNota`, llaves conocidas, la segunda octava igual a la primera salvo Re5 y Mib5). `src/lib/digitaciones.ts` (puro) tiene las llaves con su posición en el dibujo y `describirDigitacion`. `FlautaDigitacion` es el dibujo (SVG sin estado: en la tabla se pinta al compilar). Al tocar una nota de `Partitura`, su altura sale de `midiPitches` (por eso se llama `setUpAudio` tras dibujar) más el transporte, porque `visualTranspose` no cambia las alturas de audio.
- **Teléfono:** `mantenerPantallaEncendida()` (`src/lib/pantalla.ts`) usa la Screen Wake Lock API si existe; el navegador la suelta al cambiar de pestaña, así que se vuelve a pedir al volver.
