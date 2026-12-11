import { useComputed, useSignal } from "@preact/signals";
import { useEffect, useRef } from "preact/hooks";
import { Circle, Download, Eye, Headphones, Mic, Square, Trash2, Video } from "lucide-preact";
import { activarAudio } from "@/lib/audio/contexto";
import { abrirEntrada, empezarGrabacion, ErrorGrabadora, puedeGrabar, type Entrada, type Grabacion } from "@/lib/audio/grabador";
import { duracion } from "@/lib/formato";
import { mantenerPantallaEncendida } from "@/lib/pantalla";
import {
  borrarToma,
  cambiarToma,
  cuandoSeGrabo,
  guardarToma,
  listarTomas,
  nombreDeArchivo,
  pedirPersistencia,
  tamanoLegible,
  tomaDelDia,
  type ModoToma,
  type Toma,
} from "@/lib/tomas";

interface Props {
  /** Modo con el que abre. Por defecto, audio. */
  modo?: ModoToma;
  /** Nombre que lleva la toma («Toma: Wellerman completa»). Se puede cambiar antes de grabar. */
  etiqueta?: string;
  /** Día del plan cuya toma se pone en «A» para comparar con la de hoy. */
  compararCon?: number;
  /** Día del plan desde el que se graba (lo pasa la misión): se guarda con la toma. */
  dia?: number;
}

type Fase = "quieta" | "preparando" | "cuenta" | "grabando" | "guardando";

/** Segundos de la cuenta atrás: tiempo de dejar el teléfono en el atril y tomar la flauta. */
const CUENTA = 5;
/** Pico a partir del cual el sonido satura (se recorta). */
const SATURA = 0.98;

/** Clases de un botón de opción según esté elegido o no (igual que en el metrónomo). */
const claseOpcion = (activa: boolean) =>
  `inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-[3px] border px-3 py-2 text-sm font-semibold transition-colors disabled:opacity-40 ${
    activa ? "border-acento bg-acento-suave text-acento-claro" : "border-borde text-tenue hover:border-borde-fuerte hover:text-texto"
  }`;

const reloj = (s: number) => duracion(Math.floor(s)) ?? "0:00";

/**
 * @component Grabadora (isla: `client:load` en su página; dentro de `PanelHerramienta` en la misión)
 * La «toma del día»: graba audio o video, la guarda **solo en este navegador** (IndexedDB) y
 * deja escucharla, compararla con otra (A/B), descargarla o borrarla.
 *
 * - Antes de grabar se ve la cámara (en video) y un medidor de nivel que avisa si satura.
 * - Cuenta atrás de 5 s opcional, para tener tiempo de colocarse.
 * - Desde la misión, la toma se guarda con su día del plan; si el bloque pide comparar con
 *   otro día (`compararCon`), esa toma queda en «A» y la nueva en «B».
 * - Una toma sin escuchar se marca así hasta que se reproduce (el panel lo recuerda al día
 *   siguiente con `RecordatorioTomas`).
 *
 * Mientras graba, la pantalla no se apaga (si el navegador lo permite). Si se cierra el panel
 * a mitad, la toma se guarda igual.
 *
 * Accesibilidad: el estado (preparando, cuenta, grabando, guardada) se anuncia en una región
 * `aria-live`; el medidor es un `role="meter"` con su aviso de saturación en texto; los modos
 * y la elección A/B usan `aria-pressed`. Borrar pide una segunda pulsación (sin `confirm()`).
 */
export default function Grabadora({ modo: modoInicial = "audio", etiqueta: etiquetaInicial, compararCon, dia }: Props) {
  const entrada = useRef<Entrada | undefined>(undefined);
  const grabacion = useRef<Grabacion | undefined>(undefined);
  const previa = useRef<HTMLVideoElement>(null);
  const soltarPantalla = useRef<() => void>(() => {});
  const cuadro = useRef(0);
  const temporizador = useRef(0);
  const inicio = useRef(0);
  const montada = useRef(true);

  const modo = useSignal<ModoToma>(modoInicial);
  const etiqueta = useSignal(etiquetaInicial ?? "Toma");
  const conCuenta = useSignal(true);
  const fase = useSignal<Fase>("quieta");
  const cuenta = useSignal(CUENTA);
  const transcurrido = useSignal(0);
  const bytes = useSignal(0);
  const nivel = useSignal(0);
  const saturo = useSignal(false);
  const error = useSignal("");
  const anuncio = useSignal("");

  const tomas = useSignal<Toma[] | null>(null);
  const abierta = useSignal<string | null>(null);
  const idA = useSignal<string | null>(null);
  const idB = useSignal<string | null>(null);
  const porBorrar = useSignal<string | null>(null);
  const ahora = useSignal(Date.now());

  const ocupado = useComputed(() => fase.value !== "quieta");
  const totalBytes = useComputed(() => (tomas.value ?? []).reduce((s, t) => s + t.bytes, 0));
  const tomaA = useComputed(() => tomas.value?.find((t) => t.id === idA.value));
  const tomaB = useComputed(() => tomas.value?.find((t) => t.id === idB.value));
  const delDiaComparado = useComputed(() => (compararCon && tomas.value ? tomaDelDia(tomas.value, compararCon) : undefined));

  async function recargar() {
    try {
      tomas.value = await listarTomas();
      ahora.value = Date.now();
    } catch (e) {
      console.error("[Grabadora]", e);
      error.value = "No se pudieron leer las tomas guardadas. ¿El navegador está en modo privado?";
      tomas.value = [];
    }
  }

  /** Suelta cámara, micrófono, pantalla y temporizadores. */
  function soltarTodo() {
    cancelAnimationFrame(cuadro.current);
    clearInterval(temporizador.current);
    entrada.current?.cerrar();
    entrada.current = undefined;
    if (previa.current) previa.current.srcObject = null;
    soltarPantalla.current();
    soltarPantalla.current = () => {};
    nivel.value = 0;
  }

  /** Bucle de cada cuadro: nivel (con caída suave, para que se pueda leer) y cronómetro. */
  function medir() {
    const e = entrada.current;
    if (!e) return;
    const pico = e.nivel();
    nivel.value = Math.max(pico, nivel.value * 0.92);
    if (pico >= SATURA) saturo.value = true;
    if (fase.value === "grabando" && grabacion.current) {
      transcurrido.value = (performance.now() - inicio.current) / 1000;
      bytes.value = grabacion.current.bytes();
    }
    cuadro.current = requestAnimationFrame(medir);
  }

  async function preparar() {
    error.value = "";
    saturo.value = false;
    fase.value = "preparando";
    anuncio.value = modo.value === "video" ? "Abriendo la cámara y el micrófono…" : "Abriendo el micrófono…";
    try {
      const contexto = await activarAudio();
      entrada.current = await abrirEntrada(modo.value, contexto);
    } catch (e) {
      fase.value = "quieta";
      error.value = e instanceof ErrorGrabadora ? e.message : "No se pudo empezar a grabar.";
      anuncio.value = "";
      return;
    }
    if (previa.current) previa.current.srcObject = entrada.current.flujo;
    soltarPantalla.current = await mantenerPantallaEncendida();
    cuadro.current = requestAnimationFrame(medir);

    if (!conCuenta.value) return arrancar();
    fase.value = "cuenta";
    cuenta.value = CUENTA;
    anuncio.value = `Empieza a grabar en ${CUENTA} segundos.`;
    temporizador.current = window.setInterval(() => {
      cuenta.value -= 1;
      if (cuenta.value <= 0) {
        clearInterval(temporizador.current);
        arrancar();
      }
    }, 1000);
  }

  function arrancar() {
    if (!entrada.current) return;
    try {
      grabacion.current = empezarGrabacion(entrada.current, modo.value);
    } catch (e) {
      console.error("[Grabadora]", e);
      soltarTodo();
      fase.value = "quieta";
      error.value = "El navegador no pudo empezar la grabación.";
      return;
    }
    inicio.current = performance.now();
    transcurrido.value = 0;
    bytes.value = 0;
    fase.value = "grabando";
    anuncio.value = "Grabando.";
  }

  /** Para: si aún era la cuenta atrás, cancela; si grababa, guarda la toma. */
  async function parar() {
    if (fase.value === "cuenta" || fase.value === "preparando") {
      soltarTodo();
      fase.value = "quieta";
      anuncio.value = "Cancelado.";
      return;
    }
    const g = grabacion.current;
    if (fase.value !== "grabando" || !g) return;
    fase.value = "guardando";
    const segundos = (performance.now() - inicio.current) / 1000;
    const datos = await g.parar();
    grabacion.current = undefined;
    soltarTodo();

    const toma: Toma = {
      id: crypto.randomUUID(),
      etiqueta: etiqueta.value.trim() || "Toma",
      modo: modo.value,
      tipo: g.tipo,
      datos,
      segundos,
      bytes: datos.size,
      creada: Date.now(),
      ...(dia ? { dia } : {}),
      escuchada: false,
    };
    try {
      await guardarToma(toma);
      void pedirPersistencia();
    } catch (e) {
      console.error("[Grabadora]", e);
      if (montada.current) {
        error.value = "No se pudo guardar la toma (¿falta espacio?). Bórrate tomas viejas o descarga los videos.";
        fase.value = "quieta";
      }
      return;
    }
    if (!montada.current) return;
    fase.value = "quieta";
    anuncio.value = `Toma guardada: ${toma.etiqueta}, ${reloj(segundos)}.`;
    // Si había una toma en A (p. ej. la del día a comparar), la nueva va a B.
    if (idA.value) idB.value = toma.id;
    await recargar();
  }

  async function escuchada(t: Toma) {
    if (t.escuchada) return;
    await cambiarToma(t.id, { escuchada: true });
    tomas.value = (tomas.value ?? []).map((x) => (x.id === t.id ? { ...x, escuchada: true } : x));
  }

  async function borrar(t: Toma) {
    if (porBorrar.value !== t.id) {
      porBorrar.value = t.id;
      return;
    }
    porBorrar.value = null;
    await borrarToma(t.id);
    if (abierta.value === t.id) abierta.value = null;
    if (idA.value === t.id) idA.value = null;
    if (idB.value === t.id) idB.value = null;
    anuncio.value = `Toma borrada: ${t.etiqueta}.`;
    await recargar();
  }

  function elegir(lado: "A" | "B", id: string) {
    const [este, otro] = lado === "A" ? [idA, idB] : [idB, idA];
    este.value = este.value === id ? null : id;
    if (otro.value === id) otro.value = null;
  }

  /**
   * Descarga una toma. La dirección temporal del archivo se crea al pulsar (no al pintar la
   * lista: cada una ocupa memoria hasta que se suelta) y se suelta al poco.
   */
  function descargar(t: Toma) {
    const enlace = document.createElement("a");
    enlace.href = URL.createObjectURL(t.datos);
    enlace.download = nombreDeArchivo(t);
    enlace.click();
    setTimeout(() => URL.revokeObjectURL(enlace.href), 60_000);
  }

  useEffect(() => {
    montada.current = true;
    if (!puedeGrabar()) error.value = "Este navegador no puede grabar. Prueba con Chrome, Firefox o Safari actualizados.";
    void recargar().then(() => {
      // Desde la misión: la toma del día a comparar va en A.
      const t = delDiaComparado.value;
      if (t) idA.value = t.id;
    });
    const alCambiar = async () => {
      if (document.visibilityState === "visible" && fase.value === "grabando") soltarPantalla.current = await mantenerPantallaEncendida();
    };
    document.addEventListener("visibilitychange", alCambiar);
    return () => {
      document.removeEventListener("visibilitychange", alCambiar);
      montada.current = false;
      // Si se cierra el panel a mitad de una toma, se guarda igual.
      if (fase.value === "grabando") void parar();
      else soltarTodo();
    };
  }, []);

  const grabando = fase.value === "grabando";
  const pct = Math.min(100, Math.round(nivel.value * 100));

  return (
    <div class="grid gap-6">
      <p class="sr-only" aria-live="polite">
        {anuncio.value}
      </p>

      {/* Ajustes de la toma */}
      <div class="grid gap-3">
        <fieldset>
          <legend class="sr-only">Qué grabar</legend>
          <div class="flex flex-wrap justify-center gap-2">
            {(["audio", "video"] as const).map((m) => (
              <button type="button" aria-pressed={modo.value === m} disabled={ocupado.value} onClick={() => (modo.value = m)} class={claseOpcion(modo.value === m)}>
                {m === "audio" ? <Mic size={16} aria-hidden="true" /> : <Video size={16} aria-hidden="true" />}
                {m === "audio" ? "Audio" : "Video"}
              </button>
            ))}
          </div>
        </fieldset>
        <label class="grid gap-1 text-sm">
          <span class="text-tenue">Nombre de la toma</span>
          <input
            type="text"
            value={etiqueta.value}
            onInput={(e) => (etiqueta.value = e.currentTarget.value)}
            disabled={ocupado.value}
            maxLength={80}
            class="min-h-11 rounded-[3px] border border-borde bg-fondo px-3 py-2 text-texto disabled:opacity-60"
          />
        </label>
        <label class="flex min-h-11 items-center gap-2 text-sm text-tenue">
          <input type="checkbox" checked={conCuenta.value} disabled={ocupado.value} onChange={(e) => (conCuenta.value = e.currentTarget.checked)} class="size-5 accent-acento" />
          Cuenta atrás de {CUENTA} s antes de grabar
        </label>
      </div>

      {/* Cámara (solo en video) y estado */}
      <div class="grid justify-items-center gap-3">
        {modo.value === "video" && (
          <div class={`relative aspect-video w-full overflow-hidden rounded-md border bg-fondo ${grabando ? "border-peligro" : "border-borde"}`}>
            {/* Espejo, como en una videollamada: así es más fácil colocarse. El archivo no va en espejo. */}
            <video ref={previa} autoplay muted playsInline class="size-full -scale-x-100 object-cover" aria-label="Vista de la cámara" />
            {!ocupado.value && <p class="absolute inset-0 grid place-items-center p-4 text-center text-sm text-tenue">La cámara se enciende al pulsar «Grabar».</p>}
          </div>
        )}

        {fase.value === "cuenta" ? (
          <p class="font-mono text-7xl tabular-nums text-acento" aria-hidden="true">
            {cuenta.value}
          </p>
        ) : (
          <p class={`font-mono text-5xl tabular-nums ${grabando ? "text-peligro" : "text-tenue"}`}>
            {grabando && <Circle size={18} class="mr-2 inline fill-current align-middle motion-safe:animate-pulse" aria-hidden="true" />}
            {reloj(transcurrido.value)}
          </p>
        )}
        {grabando && <p class="font-mono text-xs text-tenue tabular-nums">{tamanoLegible(bytes.value)}</p>}

        {/* Nivel */}
        {ocupado.value && (
          <div class="w-full max-w-sm">
            <div
              role="meter"
              aria-label="Nivel del micrófono"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={pct}
              class="h-2.5 overflow-hidden rounded-full bg-borde"
            >
              <div class={`h-full rounded-full ${nivel.value >= SATURA ? "bg-peligro" : nivel.value > 0.7 ? "bg-acento" : "bg-exito"}`} style={{ width: `${pct}%` }} />
            </div>
            <p class={`mt-1 text-center text-xs ${saturo.value ? "text-peligro" : "text-tenue"}`} role={saturo.value ? "alert" : undefined}>
              {saturo.value ? "El sonido saturó: aleja un poco el teléfono de la flauta." : "Toca fuerte un momento: la barra no debe llegar al final."}
            </p>
          </div>
        )}

        <button
          type="button"
          onClick={() => (ocupado.value ? void parar() : void preparar())}
          disabled={fase.value === "guardando"}
          class={`boton min-w-44 justify-center py-4 text-base ${grabando ? "bg-peligro!" : ""}`}
        >
          {ocupado.value ? <Square size={18} aria-hidden="true" /> : <Circle size={18} class="fill-current" aria-hidden="true" />}
          {{ quieta: "Grabar", preparando: "Cancelar", cuenta: "Cancelar", grabando: "Parar y guardar", guardando: "Guardando…" }[fase.value]}
        </button>
        {!ocupado.value && !error.value && (
          <p class="max-w-sm text-center text-xs text-tenue">
            Las tomas se guardan solo en este navegador: no se suben a ningún sitio. Si borras los datos del navegador, se pierden;
            descarga las que quieras conservar.
          </p>
        )}
        {error.value && (
          <p role="alert" class="max-w-sm text-center text-sm text-peligro">
            {error.value}
          </p>
        )}
      </div>

      {/* Comparar A/B */}
      {compararCon && tomas.value && !delDiaComparado.value && (
        <p class="rounded-md border border-borde bg-superficie/60 p-4 text-sm text-tenue">
          Este bloque compara con tu toma del día {compararCon}, pero en este navegador no hay ninguna de ese día. Elige otra con los botones «A» y «B».
        </p>
      )}
      {(tomaA.value || tomaB.value) && (
        <section aria-label="Comparar dos tomas" class="grid gap-3 border-t border-borde pt-5">
          <p class="eyebrow">Comparar</p>
          <p class="text-sm text-tenue">Escucha A y luego B, fijándote en una sola cosa cada vez: sonido, afinación o ritmo.</p>
          <div class="grid gap-3 sm:grid-cols-2">
            {(
              [
                ["A", tomaA.value],
                ["B", tomaB.value],
              ] as const
            ).map(([lado, t]) => (
              <div class="rounded-md border border-borde p-3">
                <p class="font-mono text-xs text-acento">
                  {lado} · {t ? `${t.etiqueta}${t.dia ? ` (día ${t.dia})` : ""}` : "elige una toma"}
                </p>
                {t && <Reproductor toma={t} alEscuchar={() => void escuchada(t)} />}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Tus tomas */}
      <section aria-labelledby="titulo-tomas" class="grid gap-3 border-t border-borde pt-5">
        <div class="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="titulo-tomas" class="eyebrow">
            Tus tomas
          </h2>
          {tomas.value && tomas.value.length > 0 && (
            <p class="font-mono text-xs text-tenue">
              {tomas.value.length} · {tamanoLegible(totalBytes.value)} en este navegador
            </p>
          )}
        </div>
        {tomas.value === null ? (
          <p class="text-sm text-tenue">Cargando…</p>
        ) : tomas.value.length === 0 ? (
          <p class="text-sm text-tenue">Aún no hay tomas en este navegador.</p>
        ) : (
          <ul class="grid gap-2">
            {tomas.value.map((t) => (
              <li class="rounded-md border border-borde bg-superficie/60 p-3">
                <div class="flex flex-wrap items-start justify-between gap-2">
                  <div class="min-w-0">
                    <p class="font-semibold">
                      {t.etiqueta}
                      {!t.escuchada && <span class="ml-2 rounded-[3px] border border-resalte/50 px-1.5 py-0.5 align-middle font-mono text-[0.625rem] tracking-[0.06em] text-resalte uppercase">Sin escuchar</span>}
                    </p>
                    <p class="font-mono text-xs text-tenue">
                      {cuandoSeGrabo(t.creada, ahora.value)}
                      {t.dia ? ` · día ${t.dia}` : ""} · {t.modo === "video" ? "video" : "audio"} · {reloj(t.segundos)} · {tamanoLegible(t.bytes)}
                    </p>
                  </div>
                  <div class="flex flex-wrap gap-1.5">
                    <button type="button" aria-expanded={abierta.value === t.id} onClick={() => (abierta.value = abierta.value === t.id ? null : t.id)} class={claseOpcion(abierta.value === t.id)}>
                      {t.modo === "video" ? <Eye size={15} aria-hidden="true" /> : <Headphones size={15} aria-hidden="true" />}
                      <span class="sr-only">{t.modo === "video" ? "Ver" : "Escuchar"} {t.etiqueta}</span>
                    </button>
                    {(["A", "B"] as const).map((lado) => (
                      <button type="button" aria-pressed={(lado === "A" ? idA : idB).value === t.id} onClick={() => elegir(lado, t.id)} class={claseOpcion((lado === "A" ? idA : idB).value === t.id)}>
                        {lado}
                        <span class="sr-only"> para comparar: {t.etiqueta}</span>
                      </button>
                    ))}
                    <button type="button" onClick={() => descargar(t)} class={claseOpcion(false)}>
                      <Download size={15} aria-hidden="true" />
                      <span class="sr-only">Descargar {t.etiqueta}</span>
                    </button>
                    <button type="button" onClick={() => void borrar(t)} onBlur={() => porBorrar.value === t.id && (porBorrar.value = null)} class={`${claseOpcion(false)} ${porBorrar.value === t.id ? "border-peligro! text-peligro!" : ""}`}>
                      <Trash2 size={15} aria-hidden="true" />
                      {porBorrar.value === t.id ? "¿Borrar?" : <span class="sr-only">Borrar {t.etiqueta}</span>}
                    </button>
                  </div>
                </div>
                {abierta.value === t.id && <Reproductor toma={t} alEscuchar={() => void escuchada(t)} />}
              </li>
            ))}
          </ul>
        )}
        {tomas.value?.some((t) => t.modo === "video") && (
          <p class="text-xs text-tenue">Los videos ocupan mucho: cuando los subas, descárgalos y bórralos de aquí.</p>
        )}
      </section>
    </div>
  );
}

interface PropsReproductor {
  /** La toma a reproducir. */
  toma: Toma;
  /** Se llama al empezar a reproducirla (para marcarla como escuchada). */
  alEscuchar: () => void;
}

/**
 * @component Reproductor (dentro de `Grabadora`)
 * `<audio>` o `<video>` nativo con los controles del navegador (accesibles por teclado).
 * Crea la dirección temporal del archivo al montarse y la suelta al desmontarse.
 */
function Reproductor({ toma, alEscuchar }: PropsReproductor) {
  const url = useSignal<string | null>(null);
  useEffect(() => {
    const u = URL.createObjectURL(toma.datos);
    url.value = u;
    return () => URL.revokeObjectURL(u);
  }, [toma.id]);

  /**
   * Los `.webm` de MediaRecorder no traen la duración y Chrome enseña «Infinity»: saltar al
   * final una vez obliga al navegador a calcularla.
   */
  function arreglarDuracion(e: Event) {
    const m = e.currentTarget as HTMLMediaElement;
    if (Number.isFinite(m.duration)) return;
    m.currentTime = 1e9;
    m.addEventListener("timeupdate", () => (m.currentTime = 0), { once: true });
  }

  if (!url.value) return null;
  const comun = { src: url.value, controls: true, preload: "metadata" as const, onLoadedMetadata: arreglarDuracion, onPlay: alEscuchar, class: "mt-3 w-full" };
  return toma.modo === "video" ? <video {...comun} playsInline aria-label={toma.etiqueta} class="mt-3 w-full rounded-md" /> : <audio {...comun} aria-label={toma.etiqueta} />;
}
