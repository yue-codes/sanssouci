import { useSignal } from "@preact/signals";
import { useEffect, useRef } from "preact/hooks";
import { Hand, Minus, Play, Plus, Square } from "lucide-preact";
import { activarAudio } from "@/lib/audio/contexto";
import { Metronomo as Motor, tempoDeToques, type Pulso } from "@/lib/audio/metronomo";
import { COMPASES, NOMBRE_SUBDIVISION, SUBDIVISIONES, TEMPO_MAXIMO, TEMPO_MINIMO } from "@/lib/herramientas";
import { mantenerPantallaEncendida } from "@/lib/pantalla";

type Compas = (typeof COMPASES)[number];
type Subdivision = (typeof SUBDIVISIONES)[number];

interface Props {
  /** Tempo inicial (negras por minuto). Por defecto, 60. */
  bpm?: number;
  /** Compás inicial. Por defecto, 4/4. */
  compas?: Compas;
  /** Subdivisión inicial. Por defecto, negras. */
  subdivision?: Subdivision;
  /**
   * Atajos de teclado en toda la página (en `/herramientas/metronomo`). Dentro del panel de
   * una misión van solo cuando el foco está en el metrónomo, para no robarle teclas a la página.
   */
  atajosGlobales?: boolean;
}

/** Nombre italiano del tempo: lo que verás escrito en las partituras. */
function nombreDelTempo(bpm: number): string {
  if (bpm < 60) return "Largo";
  if (bpm < 66) return "Larghetto";
  if (bpm < 76) return "Adagio";
  if (bpm < 108) return "Andante";
  if (bpm < 120) return "Moderato";
  if (bpm < 168) return "Allegro";
  if (bpm < 200) return "Presto";
  return "Prestissimo";
}

const limitar = (n: number) => Math.min(TEMPO_MAXIMO, Math.max(TEMPO_MINIMO, Math.round(n)));

/** Clases de un botón de opción (compás, subdivisión) según esté elegido o no. */
const claseOpcion = (activa: boolean) =>
  `min-h-11 min-w-11 rounded-[3px] border px-3 py-2 text-sm font-semibold transition-colors ${
    activa ? "border-acento bg-acento-suave text-acento-claro" : "border-borde text-tenue hover:border-borde-fuerte hover:text-texto"
  }`;

/**
 * @component Metronomo (isla: `client:load` en su página; dentro de `PanelHerramienta` en la misión)
 * Metrónomo con tempo (de 30 a 240), compás con el primer tiempo marcado, subdivisión
 * (negras, corcheas, semicorcheas), «tap» para medir un tempo dando golpes y un pulso
 * visual por tiempo. El sonido lo programa `@/lib/audio/metronomo` con el reloj de audio,
 * así que no se desfasa. Mientras suena, la pantalla no se apaga (si el navegador lo permite).
 *
 * Atajos: espacio (empezar o parar), flechas arriba/abajo (±1; con Mayús, ±5) y T (tap).
 * Accesibilidad: el estado y el tempo se anuncian (`aria-live`), pero no cada golpe; los
 * botones de opción usan `aria-pressed`; el pulso visual solo cambia de color.
 */
export default function Metronomo({ bpm: bpmInicial = 60, compas: compasInicial = "4/4", subdivision: subInicial = 1, atajosGlobales = false }: Props) {
  const raiz = useRef<HTMLDivElement>(null);
  const motor = useRef<Motor | undefined>(undefined);
  const soltarPantalla = useRef<() => void>(() => {});
  const toques = useRef<number[]>([]);

  const bpm = useSignal(limitar(bpmInicial));
  const compas = useSignal<Compas>(compasInicial);
  const subdivision = useSignal<Subdivision>(subInicial);
  const acento = useSignal(true);
  const enMarcha = useSignal(false);
  const pulso = useSignal<Pulso | null>(null);

  const tiempos = Number(compas.value.split("/")[0]);
  // Se leen de las signals en el momento (no del render): los atajos de teclado guardan
  // funciones del primer render y, si no, arrancarían con ajustes viejos.
  const ajustes = () => ({ bpm: bpm.value, tiempos: Number(compas.value.split("/")[0]), subdivision: subdivision.value, acento: acento.value });

  // Los cambios de ajustes llegan al motor aunque esté sonando.
  useEffect(() => {
    if (motor.current) motor.current.ajustes = ajustes();
  }, [bpm.value, compas.value, subdivision.value, acento.value]);

  async function empezar() {
    const ctx = await activarAudio();
    motor.current ??= new Motor(ctx, ajustes(), (p) => (pulso.value = p));
    motor.current.ajustes = ajustes();
    motor.current.empezar();
    enMarcha.value = true;
    soltarPantalla.current = await mantenerPantallaEncendida();
  }

  function parar() {
    motor.current?.parar();
    enMarcha.value = false;
    pulso.value = null;
    soltarPantalla.current();
  }

  const alternar = () => (enMarcha.value ? parar() : void empezar());
  const cambiarTempo = (n: number) => (bpm.value = limitar(n));

  function tap() {
    const ahora = performance.now();
    // Si pasaron más de 2 s desde el último golpe, se empieza a medir de nuevo.
    if (ahora - (toques.current.at(-1) ?? 0) > 2000) toques.current = [];
    toques.current.push(ahora);
    const t = tempoDeToques(toques.current);
    if (t) cambiarTempo(t);
  }

  // Atajos de teclado. Si el foco está en un control (botón, deslizador), se respeta lo suyo.
  useEffect(() => {
    const destino: HTMLElement | Document | null = atajosGlobales ? document : raiz.current;
    if (!destino) return;
    const alPulsar = (e: Event) => {
      const ev = e as KeyboardEvent;
      const t = ev.target as HTMLElement;
      const enControl = t.closest("button, input, select, textarea, a");
      if (ev.key === " " && !enControl) {
        ev.preventDefault();
        alternar();
      } else if ((ev.key === "ArrowUp" || ev.key === "ArrowDown") && !t.closest("input")) {
        ev.preventDefault();
        cambiarTempo(bpm.value + (ev.key === "ArrowUp" ? 1 : -1) * (ev.shiftKey ? 5 : 1));
      } else if (ev.key.toLowerCase() === "t" && !t.closest("input, textarea")) {
        tap();
      }
    };
    destino.addEventListener("keydown", alPulsar);
    return () => destino.removeEventListener("keydown", alPulsar);
  }, [atajosGlobales]);

  // Al volver a la pestaña el navegador suelta la pantalla encendida: se vuelve a pedir.
  useEffect(() => {
    const alCambiar = async () => {
      if (document.visibilityState === "visible" && enMarcha.value) soltarPantalla.current = await mantenerPantallaEncendida();
    };
    document.addEventListener("visibilitychange", alCambiar);
    return () => {
      document.removeEventListener("visibilitychange", alCambiar);
      motor.current?.parar();
      soltarPantalla.current();
    };
  }, []);

  return (
    <div ref={raiz} class="grid gap-6">
      {/* Pulso visual: un punto por tiempo; el primero, con el color del acento. */}
      <div class="flex items-center justify-center gap-3 sm:gap-4" aria-hidden="true">
        {Array.from({ length: tiempos }, (_, i) => {
          const suena = pulso.value?.tiempo === i;
          const fuerte = suena && pulso.value?.sub === 0;
          return (
            <span
              class={`size-6 rounded-full border-2 transition-colors duration-75 sm:size-8 ${
                fuerte ? (i === 0 && acento.value ? "border-acento bg-acento" : "border-texto bg-texto") : suena ? "border-texto bg-texto/40" : "border-borde-fuerte"
              }`}
            />
          );
        })}
      </div>

      {/* Tempo */}
      <div class="text-center">
        <p class="font-mono text-6xl tabular-nums sm:text-7xl">
          <span class="align-middle text-3xl tracking-tighter text-tenue sm:text-4xl">♩=</span> {bpm.value}
        </p>
        <p class="mt-1 font-display text-xl text-tenue italic">{nombreDelTempo(bpm.value)}</p>
      </div>

      <div class="flex items-center justify-center gap-2">
        <button type="button" onClick={() => cambiarTempo(bpm.value - 5)} class={claseOpcion(false)} aria-label="Bajar 5">−5</button>
        <button type="button" onClick={() => cambiarTempo(bpm.value - 1)} class={claseOpcion(false)} aria-label="Bajar 1">
          <Minus size={16} aria-hidden="true" />
        </button>
        <input
          type="range"
          min={TEMPO_MINIMO}
          max={TEMPO_MAXIMO}
          value={bpm.value}
          onInput={(e) => cambiarTempo(Number(e.currentTarget.value))}
          class="w-full max-w-64 accent-[var(--acento)]"
          aria-label="Tempo"
          aria-valuetext={`${bpm.value} negras por minuto`}
        />
        <button type="button" onClick={() => cambiarTempo(bpm.value + 1)} class={claseOpcion(false)} aria-label="Subir 1">
          <Plus size={16} aria-hidden="true" />
        </button>
        <button type="button" onClick={() => cambiarTempo(bpm.value + 5)} class={claseOpcion(false)} aria-label="Subir 5">+5</button>
      </div>

      {/* Empezar / parar y tap */}
      <div class="flex items-center justify-center gap-3">
        <button type="button" onClick={alternar} class="boton min-w-40 justify-center py-4 text-base">
          {enMarcha.value ? <Square size={18} aria-hidden="true" /> : <Play size={18} aria-hidden="true" />}
          {enMarcha.value ? "Parar" : "Empezar"}
        </button>
        <button type="button" onClick={tap} class="boton-borde py-4" title="Da golpes al ritmo que quieras medir (tecla T)">
          <Hand size={18} aria-hidden="true" /> Tap
        </button>
      </div>

      {/* Compás, subdivisión y acento */}
      <div class="grid gap-4 border-t border-borde pt-5 sm:grid-cols-2">
        <fieldset>
          <legend class="eyebrow mb-2">Compás</legend>
          <div class="flex flex-wrap gap-2">
            {COMPASES.map((c) => (
              <button type="button" aria-pressed={compas.value === c} onClick={() => (compas.value = c)} class={claseOpcion(compas.value === c)}>
                {c}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend class="eyebrow mb-2">Subdivisión</legend>
          <div class="flex flex-wrap gap-2">
            {SUBDIVISIONES.map((s) => (
              <button type="button" aria-pressed={subdivision.value === s} onClick={() => (subdivision.value = s)} class={claseOpcion(subdivision.value === s)}>
                {NOMBRE_SUBDIVISION[s]}
              </button>
            ))}
          </div>
        </fieldset>
        <label class="flex items-center gap-2 text-sm sm:col-span-2">
          <input type="checkbox" checked={acento.value} onChange={(e) => (acento.value = e.currentTarget.checked)} class="size-4 accent-[var(--acento)]" />
          Marcar el primer tiempo del compás
        </label>
      </div>

      <p class="sr-only" aria-live="polite">
        {enMarcha.value ? `Metrónomo en marcha a ${bpm.value}, compás ${compas.value}.` : "Metrónomo parado."}
      </p>
      <p class="hidden text-center text-xs text-tenue sm:block">
        Teclado: <kbd class="font-mono">espacio</kbd> empezar o parar · <kbd class="font-mono">↑ ↓</kbd> tempo (con Mayús, de 5 en 5) · <kbd class="font-mono">T</kbd> tap
      </p>
    </div>
  );
}
