import { useSignal } from "@preact/signals";
import { useEffect, useRef } from "preact/hooks";
import { LoaderCircle, Music, Square } from "lucide-preact";
import type { MidiBuffer, NoteTimingEvent, TimingCallbacks, TuneObject } from "abcjs";
import { activarAudio } from "@/lib/audio/contexto";
import { campoAbc } from "@/lib/notas";

type Abcjs = typeof import("abcjs");

interface Props {
  /** Id de la melodía: el ancla de la página es `#pieza-<id>`. */
  id: string;
  /** Título que se enseña encima de la partitura. */
  titulo: string;
  /** Autor o procedencia («Beethoven, 1824»). */
  origen: string;
  /** Texto pequeño encima del título («Pieza corta · desde el día 10»). */
  etiqueta: string;
  /** Tonalidad, compás y rango ya calculados («Sol mayor · 4/4 · Re4–Re5»). */
  detalles: string;
  /** La partitura en notación ABC. */
  abc: string;
  /** Consejo para tocarla. */
  nota?: string;
  /** Nivel del título: 3 (dentro de una sección, por defecto) o 2 (en una página que solo tiene partituras). */
  nivelTitulo?: 2 | 3;
}

/** Instrumento General MIDI de la flauta (numerado desde 0). */
const PROGRAMA_FLAUTA = 73;

// abcjs pesa: se descarga una sola vez y solo en las páginas que tienen partitura.
let promesaAbcjs: Promise<Abcjs> | undefined;
function cargarAbcjs(): Promise<Abcjs> {
  // abcjs es CommonJS: según el empaquetador, las funciones llegan en `default` o sueltas.
  promesaAbcjs ??= import("abcjs").then((m) => ((m as { default?: Abcjs }).default ?? m) as Abcjs);
  return promesaAbcjs;
}

/**
 * Tempo (negras por minuto) escrito en la partitura (`Q:1/4=60`).
 *
 * @param abc Partitura en ABC.
 * @returns El tempo, o 60 si no lo trae.
 */
function tempoDeAbc(abc: string): number {
  const q = campoAbc(abc, "Q")?.split("=")[1];
  return q ? Number(q) || 60 : 60;
}

/**
 * Patrón de metrónomo de abcjs para un compás: el primer tiempo más fuerte.
 *
 * @param tiempos Tiempos por compás (4 en 4/4).
 * @example patronMetronomo(3) // → "ddd 76 77 77 100 70 70"
 */
function patronMetronomo(tiempos: number): string {
  const resto = tiempos - 1;
  return `${"d".repeat(tiempos)} 76${" 77".repeat(resto)} 100${" 70".repeat(resto)}`;
}

/**
 * @component Partitura (isla: `client:visible`)
 * Una partitura (una pieza corta del plan o una tuya): dibuja su partitura (ABC) con **abcjs**, la toca con sonido
 * de flauta al tempo que elijas, con metrónomo opcional (con un compás de entrada), e
 * ilumina cada nota mientras suena para que puedas seguirla o tocar encima.
 *
 * El dibujo y el sonido solo existen en el navegador: abcjs se importa dentro de un
 * `useEffect` (nunca en el servidor). El sonido de flauta se descarga la primera vez que
 * le das a «Escuchar» (lo sirve abcjs desde internet). El navegador solo deja sonar audio
 * después de un clic, por eso el sintetizador se crea al pulsar el botón.
 *
 * Accesibilidad: el dibujo lleva `aria-label` (un lector de pantalla no puede leer un SVG
 * de notas); los detalles (tonalidad, compás, rango) van en texto; los controles tienen
 * etiqueta y el estado se anuncia con `aria-live`. El texto ABC se puede copiar.
 */
export default function Partitura({ id, titulo, origen, etiqueta, detalles, abc, nota, nivelTitulo = 3 }: Props) {
  const Titulo = nivelTitulo === 2 ? "h2" : "h3";
  const papel = useRef<HTMLDivElement>(null);
  const tune = useRef<TuneObject | undefined>(undefined);
  const synth = useRef<MidiBuffer | undefined>(undefined);
  const cursor = useRef<TimingCallbacks | undefined>(undefined);
  const marcadas = useRef<HTMLElement[]>([]);

  const tempoOriginal = tempoDeAbc(abc);
  const tiempos = Number(campoAbc(abc, "M")?.split("/")[0]) || 4;
  const estado = useSignal<"dibujando" | "lista" | "preparando" | "sonando" | "error">("dibujando");
  const mensaje = useSignal("");
  const tempo = useSignal(tempoOriginal);
  const metronomo = useSignal(true);

  function limpiarMarcas() {
    marcadas.current.forEach((el) => el.classList.remove("nota-sonando"));
    marcadas.current = [];
  }

  function parar() {
    synth.current?.stop();
    cursor.current?.stop();
    synth.current = undefined;
    cursor.current = undefined;
    limpiarMarcas();
    if (estado.value === "sonando" || estado.value === "preparando") estado.value = "lista";
  }

  /** Ilumina las notas que suenan ahora; `null` = terminó la pieza. */
  function seguir(ev: NoteTimingEvent | null): "continue" {
    limpiarMarcas();
    if (!ev) {
      parar();
      return "continue";
    }
    const elementos = ev.elements?.flat() ?? [];
    elementos.forEach((el) => el.classList.add("nota-sonando"));
    marcadas.current = elementos;
    return "continue";
  }

  // Dibuja la partitura al montarse (la isla es `client:visible`: al acercarse a la pantalla).
  useEffect(() => {
    let vivo = true;
    cargarAbcjs()
      .then((abcjs) => {
        if (!vivo || !papel.current) return;
        // El título y el autor ya están en el HTML: no se dibujan dos veces.
        const sinCabecera = abc.split("\n").filter((l) => !/^[TC]:/.test(l)).join("\n");
        const [t] = abcjs.renderAbc(papel.current, sinCabecera, {
          responsive: "resize",
          add_classes: true,
          foregroundColor: "currentColor",
          ariaLabel: `Partitura de ${titulo}`,
          paddingtop: 0,
          paddingleft: 0,
          paddingright: 0,
        });
        tune.current = t;
        estado.value = "lista";
      })
      .catch((e) => {
        console.error("[Partitura]", e);
        estado.value = "error";
        mensaje.value = "No se pudo dibujar la partitura. Abajo tienes el texto ABC.";
      });
    return () => {
      vivo = false;
      parar();
    };
  }, [abc]);

  async function escuchar() {
    const t = tune.current;
    if (!t) return;
    const abcjs = await cargarAbcjs();
    if (!abcjs.synth.supportsAudio()) {
      mensaje.value = "Este navegador no puede reproducir audio.";
      return;
    }
    estado.value = "preparando";
    mensaje.value = "Cargando el sonido de flauta…";
    try {
      const ctx = await activarAudio();
      const s = new abcjs.synth.CreateSynth();
      const conMetronomo = metronomo.value;
      await s.init({
        // El mismo reloj de audio que el metrónomo y las demás herramientas.
        audioContext: ctx,
        visualObj: t,
        options: {
          program: PROGRAMA_FLAUTA,
          qpm: tempo.value,
          ...(conMetronomo ? { drum: patronMetronomo(tiempos), drumIntro: 1 } : {}),
        },
      });
      await s.prime();
      // Si se paró mientras cargaba, no arranca.
      if (estado.value !== "preparando") return;
      const c = new abcjs.TimingCallbacks(t, {
        qpm: tempo.value,
        extraMeasuresAtBeginning: conMetronomo ? 1 : 0,
        eventCallback: seguir,
      });
      synth.current = s;
      cursor.current = c;
      s.start();
      c.start();
      estado.value = "sonando";
      mensaje.value = conMetronomo ? "Sonando (un compás de metrónomo antes de empezar)." : "Sonando.";
    } catch (e) {
      console.error("[Partitura]", e);
      estado.value = "lista";
      mensaje.value = "No se pudo cargar el sonido. ¿Tienes conexión a internet?";
    }
  }

  const ocupada = estado.value === "sonando" || estado.value === "preparando";

  return (
    <figure id={`pieza-${id}`} class="scroll-mt-24 rounded-md border border-borde bg-superficie p-5 sm:p-7">
      <figcaption>
        <p class="eyebrow flex items-center gap-2">
          <Music size={13} aria-hidden="true" /> {etiqueta}
        </p>
        <Titulo class="mt-2 text-3xl">{titulo}</Titulo>
        <p class="mt-1 text-sm text-tenue">
          {origen} · <span class="font-mono text-xs">{detalles}</span>
        </p>
        {nota && <p class="mt-3 max-w-[65ch] text-sm leading-relaxed">{nota}</p>}
      </figcaption>

      {estado.value === "dibujando" && <p class="mt-5 text-sm text-tenue">Dibujando la partitura…</p>}
      {/* Sin hijos de Preact a propósito: abcjs reemplaza todo lo que hay dentro. */}
      <div ref={papel} class="mt-5 text-texto [&_.nota-sonando]:text-acento [&_svg]:w-full" />

      <div class="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-borde pt-4 text-sm">
        {ocupada ? (
          <button type="button" onClick={parar} class="boton-borde px-3 py-2">
            {estado.value === "preparando" ? (
              <LoaderCircle size={15} class="animate-spin motion-reduce:animate-none" aria-hidden="true" />
            ) : (
              <Square size={15} aria-hidden="true" />
            )}
            Parar
          </button>
        ) : (
          <button type="button" onClick={escuchar} disabled={estado.value !== "lista"} class="boton px-3 py-2 disabled:opacity-50">
            <Music size={15} aria-hidden="true" /> Escuchar
          </button>
        )}

        <label class="flex items-center gap-3">
          <span>Tempo</span>
          <input
            type="range"
            min={30}
            max={Math.max(120, tempoOriginal)}
            step={2}
            value={tempo.value}
            disabled={ocupada}
            onInput={(e) => (tempo.value = Number(e.currentTarget.value))}
            class="w-32 accent-[var(--acento)]"
            aria-valuetext={`${tempo.value} negras por minuto`}
          />
          <output class="font-mono text-xs tabular-nums">♩ = {tempo.value}</output>
        </label>

        <label class="flex items-center gap-2">
          <input
            type="checkbox"
            checked={metronomo.value}
            disabled={ocupada}
            onChange={(e) => (metronomo.value = e.currentTarget.checked)}
            class="size-4 accent-[var(--acento)]"
          />
          Metrónomo
        </label>

        <p class="text-tenue" aria-live="polite">{mensaje.value}</p>
      </div>

      <details class="mt-4 text-sm">
        <summary class="cursor-pointer text-tenue hover:text-texto">Texto ABC (para copiarlo a otro programa)</summary>
        <pre class="mt-2 overflow-x-auto rounded-[3px] bg-fondo p-3 font-mono text-xs leading-relaxed">{abc}</pre>
      </details>
    </figure>
  );
}
