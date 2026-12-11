import { useSignal } from "@preact/signals";
import { useEffect, useRef } from "preact/hooks";
import { Check, LoaderCircle, Minus, Music, Plus, Repeat, Square, X } from "lucide-preact";
import type { AbcElem, MidiBuffer, NoteTimingEvent, TimingCallbacks, TuneObject } from "abcjs";
import { activarAudio } from "@/lib/audio/contexto";
import { compasesDeAbc, extraerCompases, tonalidadTranspuesta, type Compas, type Trozo } from "@/lib/abc";
import { campoAbc, diaEnQueCabe, nombreDeNota, rangoDeAbc } from "@/lib/notas";
import { digitacionDe, type Digitacion } from "@/lib/digitaciones";
import DIGITACIONES from "@/data/digitaciones.json";
import FlautaDigitacion from "@/components/herramientas/FlautaDigitacion";
import { cargarAbcjs } from "@/lib/cargar-abcjs";

interface Props {
  /** Id de la melodía: el ancla de la página es `#pieza-<id>` y la memoria del navegador la usa de clave. */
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
/** Cuánto sube o baja el tempo la regla de 3. */
const PASO_REGLA = 4;
const TEMPO_MIN = 30;
/** Tonalidades con bemoles en la armadura cuyo nombre no lleva «♭». */
const CON_BEMOLES_SIN_NOMBRE = ["Fa mayor", "Re menor", "Sol menor", "Do menor", "Fa menor"];

/** Tempo (negras por minuto) escrito en la partitura (`Q:1/4=60`), o 60. */
function tempoDeAbc(abc: string): number {
  const q = campoAbc(abc, "Q")?.split("=")[1];
  return q ? Number(q) || 60 : 60;
}

/**
 * Patrón de metrónomo de abcjs para un compás: el primer tiempo más fuerte.
 *
 * @example patronMetronomo(3) // → "ddd 76 77 77 100 70 70"
 */
function patronMetronomo(tiempos: number): string {
  const resto = tiempos - 1;
  return `${"d".repeat(tiempos)} 76${" 77".repeat(resto)} 100${" 70".repeat(resto)}`;
}

/**
 * Lo que se usa de un elemento de abcjs (nota, silencio, barra): su posición en el texto y
 * sus figuras SVG. Los tipos de abcjs lo declaran de forma muy genérica; esta forma mínima
 * es la que el código necesita.
 */
interface Dibujado {
  startChar?: number;
  abselem?: { elemset?: SVGElement[] };
}

/** Las figuras dibujadas (SVG) de cada nota, silencio o barra de la partitura, con su posición en el texto. */
function elementosDibujados(t: TuneObject): { inicio: number; svg: SVGElement[] }[] {
  return t.lines.flatMap((l) =>
    (l.staff ?? []).flatMap((s) =>
      ((s.voices ?? []).flat() as Dibujado[]).flatMap((e) =>
        e?.startChar !== undefined && e.abselem?.elemset ? [{ inicio: e.startChar, svg: e.abselem.elemset }] : [],
      ),
    ),
  );
}

/** Lo que el navegador recuerda de cada trozo: el tempo al que llegaste con la regla de 3. */
const claveMemoria = (id: string, desde: number, hasta: number) => `sanssouci:trozo:${id}:${desde}-${hasta}`;

/**
 * @component Partitura (isla: `client:visible`)
 * Una partitura (una pieza corta del plan o una tuya): la dibuja (ABC) con **abcjs**, la
 * toca con sonido de flauta al tempo que elijas, con metrónomo opcional (con un compás de
 * entrada), e ilumina cada nota mientras suena. Además (fase 9, paso 9b):
 *
 * - **Trozos en bucle:** eliges compases (tocando una nota de la partitura o con los
 *   números) y suenan una y otra vez, con un compás de metrónomo entre pasadas para respirar.
 *   Se puede quitar la melodía y dejar solo el metrónomo para tocar encima.
 * - **Regla de 3:** tras cada pasada dices «Limpia» o «Fallé»; con 3 limpias seguidas el
 *   tempo sube 4, con un fallo baja 4. El navegador recuerda a qué tempo llegaste en cada trozo.
 * - **Transportar:** sube o baja por semitonos; dice la tonalidad nueva, el rango y desde
 *   qué día del plan caben sus notas.
 * - **Digitación** (9g): al tocar una nota, su digitación aparece debajo (`PanelDigitacion`).
 *
 * El dibujo y el sonido solo existen en el navegador: abcjs se importa dentro de un
 * `useEffect`. El sonido de flauta se descarga la primera vez que le das a «Escuchar».
 *
 * Accesibilidad: el dibujo lleva `aria-label`; todo lo que se hace tocando la partitura
 * se puede hacer también con los campos numéricos; el estado se anuncia con `aria-live`.
 * Teclas (con el foco en la partitura): L = limpia, F = fallé.
 */
export default function Partitura({ id, titulo, origen, etiqueta, detalles, abc, nota, nivelTitulo = 3 }: Props) {
  const Titulo = nivelTitulo === 2 ? "h2" : "h3";
  const papel = useRef<HTMLDivElement>(null);
  const papelTrozo = useRef<HTMLDivElement>(null);
  const tune = useRef<TuneObject | undefined>(undefined);
  const synth = useRef<MidiBuffer | undefined>(undefined);
  const cursor = useRef<TimingCallbacks | undefined>(undefined);
  const marcadas = useRef<Element[]>([]);
  const compases = useRef<Compas[]>([]);
  const trozoSonando = useRef<Trozo | null>(null);

  // El título y el autor ya están en el HTML: no se dibujan dos veces. Todas las posiciones
  // de texto (compases, notas) se cuentan sobre este texto.
  const base = abc.split("\n").filter((l) => !/^[TC]:/.test(l)).join("\n");
  const tempoOriginal = tempoDeAbc(abc);
  const tiempos = Number(campoAbc(abc, "M")?.split("/")[0]) || 4;

  const estado = useSignal<"dibujando" | "lista" | "preparando" | "sonando" | "error">("dibujando");
  const mensaje = useSignal("");
  const tempo = useSignal(tempoOriginal);
  const metronomo = useSignal(true);
  const melodia = useSignal(true);
  const transporte = useSignal(0);
  const totalCompases = useSignal(0);
  const primerCompas = useSignal(1);
  const trozo = useSignal<{ desde: number; hasta: number } | null>(null);
  const bucle = useSignal(true);
  const limpias = useSignal(0);
  /** Nota que tocaste en la partitura (su nombre, «Sol4»), para enseñar su digitación. */
  const notaTocada = useSignal<string | null>(null);
  const pasadas = useSignal(0);

  const tempoMax = Math.max(160, tempoOriginal);
  const ocupada = estado.value === "sonando" || estado.value === "preparando";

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

  /** Marca con `compas-elegido` las figuras de los compases del trozo (o las desmarca todas). */
  function resaltarTrozo() {
    const t = tune.current;
    if (!t) return;
    papel.current?.querySelectorAll(".compas-elegido").forEach((el) => el.classList.remove("compas-elegido"));
    const r = trozo.value;
    if (!r) return;
    const elegidos = compases.current.filter((c) => c.numero >= r.desde && c.numero <= r.hasta);
    for (const e of elementosDibujados(t)) {
      if (elegidos.some((c) => e.inicio >= c.inicio && e.inicio < c.fin)) e.svg.forEach((s) => s.classList.add("compas-elegido"));
    }
  }

  /** Compás que contiene una posición del texto. */
  const compasEn = (pos: number) => compases.current.find((c) => pos >= c.inicio && pos < c.fin)?.numero;

  /** Elige un trozo; si el navegador recuerda a qué tempo llegaste en él, lo recupera. */
  function elegir(desde: number, hasta: number) {
    const ini = Math.max(primerCompas.value, Math.min(desde, hasta));
    const fin = Math.min(primerCompas.value + totalCompases.value - 1, Math.max(desde, hasta));
    parar();
    trozo.value = { desde: ini, hasta: fin };
    limpias.value = 0;
    pasadas.value = 0;
    const guardado = Number(localStorage.getItem(claveMemoria(id, ini, fin)));
    if (guardado) tempo.value = guardado;
    mensaje.value = `Trozo: ${ini === fin ? `compás ${ini}` : `compases ${ini}–${fin}`}${guardado ? `. La última vez llegaste a ♩ = ${guardado}.` : "."}`;
    resaltarTrozo();
  }

  function quitarTrozo() {
    parar();
    trozo.value = null;
    mensaje.value = "Toda la pieza.";
    resaltarTrozo();
  }

  /** Clic en una figura: el primero elige su compás; el segundo, si el trozo tiene uno solo, lo alarga. */
  function alTocarNota(elemento: AbcElem) {
    // La altura que suena (abcjs no la transporta: el transporte va aparte, como en el audio).
    const altura = (elemento as AbcElem & { midiPitches?: { pitch: number }[] }).midiPitches?.[0]?.pitch;
    if (altura !== undefined) notaTocada.value = nombreDeNota(altura + transporte.value);
    const n = elemento.startChar !== undefined ? compasEn(elemento.startChar) : undefined;
    if (n === undefined) return;
    const r = trozo.value;
    if (r && r.desde === r.hasta && n !== r.desde) elegir(r.desde, n);
    else elegir(n, n);
  }

  // Dibuja la partitura al montarse y cada vez que cambia el transporte.
  useEffect(() => {
    let vivo = true;
    cargarAbcjs()
      .then((abcjs) => {
        if (!vivo || !papel.current) return;
        const [t] = abcjs.renderAbc(papel.current, base, {
          responsive: "resize",
          add_classes: true,
          foregroundColor: "currentColor",
          ariaLabel: `Partitura de ${titulo}`,
          paddingtop: 0,
          paddingleft: 0,
          paddingright: 0,
          visualTranspose: transporte.value,
          clickListener: alTocarNota,
          // abcjs pinta de rojo la nota pulsada; así toma el color de su compás (lavanda si está elegido).
          selectionColor: "currentColor",
        });
        tune.current = t;
        // Calcula la altura de cada nota (para la digitación al tocarla); no suena nada.
        t.setUpAudio({});
        const anacrusa = t.getPickupLength() > 0;
        compases.current = compasesDeAbc(base, anacrusa);
        totalCompases.value = compases.current.length;
        primerCompas.value = anacrusa ? 0 : 1;
        resaltarTrozo();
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
  }, [abc, transporte.value]);

  /** Ilumina la figura que suena; en un trozo, traduce su posición a la de la partitura completa. */
  function seguir(ev: NoteTimingEvent | null): "continue" {
    limpiarMarcas();
    if (!ev) {
      alTerminar();
      return "continue";
    }
    const t = trozoSonando.current;
    if (t) {
      const o = ev.startChar !== undefined ? t.original(ev.startChar) : undefined;
      const el = (o !== undefined ? tune.current?.getElementFromChar(o) : null) as Dibujado | null | undefined;
      const svg = el?.abselem?.elemset ?? [];
      svg.forEach((s) => s.classList.add("nota-sonando"));
      marcadas.current = svg;
    } else {
      const elementos = ev.elements?.flat() ?? [];
      elementos.forEach((el) => el.classList.add("nota-sonando"));
      marcadas.current = elementos;
    }
    return "continue";
  }

  function alTerminar() {
    const enBucle = trozo.value && bucle.value && estado.value === "sonando";
    parar();
    if (enBucle) {
      pasadas.value += 1;
      void escuchar();
    }
  }

  async function escuchar() {
    const visible = tune.current;
    if (!visible) return;
    const abcjs = await cargarAbcjs();
    if (!abcjs.synth.supportsAudio()) {
      mensaje.value = "Este navegador no puede reproducir audio.";
      return;
    }
    estado.value = "preparando";
    if (!synth.current && pasadas.value === 0) mensaje.value = "Cargando el sonido de flauta…";
    try {
      const ctx = await activarAudio();
      // Un trozo se toca desde una copia invisible con solo sus compases.
      const r = trozo.value;
      const t = r ? extraerCompases(base, r.desde, r.hasta, primerCompas.value === 0) : null;
      trozoSonando.current = t;
      let paraTocar = visible;
      if (t && papelTrozo.current) {
        [paraTocar] = abcjs.renderAbc(papelTrozo.current, t.abc, { visualTranspose: transporte.value });
      }
      // Sin melodía hace falta el metrónomo: si no, no sonaría nada.
      const conMetronomo = metronomo.value || !melodia.value;
      const s = new abcjs.synth.CreateSynth();
      await s.init({
        // El mismo reloj de audio que el metrónomo y las demás herramientas.
        audioContext: ctx,
        visualObj: paraTocar,
        options: {
          program: PROGRAMA_FLAUTA,
          qpm: tempo.value,
          // El dibujo transportado no cambia el sonido: hay que pedírselo aparte.
          midiTranspose: transporte.value,
          voicesOff: !melodia.value,
          ...(conMetronomo ? { drum: patronMetronomo(tiempos), drumIntro: 1 } : {}),
        },
      });
      await s.prime();
      // Si se paró mientras cargaba, no arranca.
      if (estado.value !== "preparando") return;
      const c = new abcjs.TimingCallbacks(paraTocar, {
        qpm: tempo.value,
        extraMeasuresAtBeginning: conMetronomo ? 1 : 0,
        eventCallback: seguir,
      });
      synth.current = s;
      cursor.current = c;
      s.start();
      c.start();
      estado.value = "sonando";
      mensaje.value = r
        ? `Pasada ${pasadas.value + 1} a ♩ = ${tempo.value}${conMetronomo ? " (un compás de metrónomo antes)" : ""}.`
        : conMetronomo
          ? "Sonando (un compás de metrónomo antes de empezar)."
          : "Sonando.";
    } catch (e) {
      console.error("[Partitura]", e);
      estado.value = "lista";
      mensaje.value = "No se pudo cargar el sonido. ¿Tienes conexión a internet?";
    }
  }

  /** Regla de 3: 3 limpias seguidas → +4; un fallo → −4. Cuenta para la pasada que acaba de sonar. */
  function regla(limpia: boolean) {
    const r = trozo.value;
    if (!r) return;
    if (limpia) {
      limpias.value += 1;
      if (limpias.value >= 3) {
        limpias.value = 0;
        tempo.value = Math.min(tempoMax, tempo.value + PASO_REGLA);
        mensaje.value = `¡3 limpias seguidas! Sube a ♩ = ${tempo.value} (desde la próxima pasada).`;
      } else {
        mensaje.value = `Limpia: ${limpias.value} de 3.`;
      }
    } else {
      limpias.value = 0;
      tempo.value = Math.max(TEMPO_MIN, tempo.value - PASO_REGLA);
      mensaje.value = `Baja a ♩ = ${tempo.value}. Sin prisa: lento y limpio vale más.`;
    }
    localStorage.setItem(claveMemoria(id, r.desde, r.hasta), String(tempo.value));
  }

  function alPulsarTecla(e: KeyboardEvent) {
    if (!trozo.value || (e.target as HTMLElement).closest("input, textarea")) return;
    if (e.key.toLowerCase() === "l") regla(true);
    if (e.key.toLowerCase() === "f") regla(false);
  }

  /** Sube o baja el transporte (`null` = volver a la original). Lee el valor actual, no el del último dibujo. */
  function transportar(cambio: number | null) {
    parar();
    transporte.value = cambio === null ? 0 : Math.max(-12, Math.min(12, transporte.value + cambio));
  }

  // Lo que cambia al transportar: tonalidad, rango y desde qué día caben las notas.
  const tr = transporte.value;
  const resumenTransporte = (() => {
    if (tr === 0) return null;
    const tonalidad = tonalidadTranspuesta(abc, tr) ?? "";
    // Las notas se nombran como se leen en la tonalidad nueva: con bemoles si ella los usa.
    const bemoles = tonalidad.includes("♭") || CON_BEMOLES_SIN_NOMBRE.includes(tonalidad);
    const rango = rangoDeAbc(abc, tr, bemoles);
    const cabe = diaEnQueCabe(abc, tr, bemoles);
    return {
      tonalidad,
      rango: rango ? `${rango.grave}–${rango.aguda}` : "",
      cabe: cabe.dia !== null ? `cabe en tus notas desde el día ${cabe.dia}` : `pide notas que el plan no enseña: ${cabe.fuera.join(", ")}`,
    };
  })();

  const r = trozo.value;
  const ultimo = primerCompas.value + totalCompases.value - 1;
  const claseMini = "grid size-9 place-items-center rounded-[3px] border border-borde hover:border-borde-fuerte disabled:opacity-40";

  return (
    <figure id={`pieza-${id}`} class="relative scroll-mt-24 rounded-md border border-borde bg-superficie p-5 sm:p-7" onKeyDown={alPulsarTecla}>
      <figcaption>
        <p class="eyebrow flex items-center gap-2">
          <Music size={13} aria-hidden="true" /> {etiqueta}
        </p>
        <Titulo class="mt-2 text-3xl">{titulo}</Titulo>
        <p class="mt-1 text-sm text-tenue">
          {origen} · <span class="font-mono text-xs">{detalles}</span>
        </p>
        {resumenTransporte && (
          <p class="mt-1 text-sm text-acento-claro">
            Transportada a {resumenTransporte.tonalidad} ({tr > 0 ? "+" : ""}
            {tr}) · <span class="font-mono text-xs">{resumenTransporte.rango}</span> · {resumenTransporte.cabe}
          </p>
        )}
        {nota && <p class="mt-3 max-w-[65ch] text-sm leading-relaxed">{nota}</p>}
      </figcaption>

      {estado.value === "dibujando" && <p class="mt-5 text-sm text-tenue">Dibujando la partitura…</p>}
      {/* Sin hijos de Preact a propósito: abcjs reemplaza todo lo que hay dentro. */}
      <div
        ref={papel}
        class="mt-5 text-texto [&_.abcjs-note]:cursor-pointer [&_.compas-elegido]:text-resalte [&_.nota-sonando]:!text-acento [&_svg]:w-full"
      />
      {notaTocada.value && <PanelDigitacion nota={notaTocada.value} alCerrar={() => (notaTocada.value = null)} />}
      {/* Copia invisible del trozo que suena (abcjs necesita dibujarla para medir sus tiempos). */}
      <div ref={papelTrozo} class="pointer-events-none absolute -left-[9999px] w-[600px] opacity-0" aria-hidden="true" />

      {/* Reproducción */}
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
          <button type="button" onClick={() => ((pasadas.value = 0), void escuchar())} disabled={estado.value !== "lista"} class="boton px-3 py-2 disabled:opacity-50">
            {r ? <Repeat size={15} aria-hidden="true" /> : <Music size={15} aria-hidden="true" />} {r ? "Tocar el trozo" : "Escuchar"}
          </button>
        )}

        <label class="flex items-center gap-3">
          <span>Tempo</span>
          <input
            type="range"
            min={TEMPO_MIN}
            max={tempoMax}
            step={2}
            value={tempo.value}
            onInput={(e) => (tempo.value = Number(e.currentTarget.value))}
            class="w-32 accent-[var(--acento)]"
            aria-valuetext={`${tempo.value} negras por minuto`}
          />
          <output class="font-mono text-xs tabular-nums">♩ = {tempo.value}</output>
        </label>

        <label class="flex items-center gap-2">
          <input type="checkbox" checked={metronomo.value} onChange={(e) => (metronomo.value = e.currentTarget.checked)} class="size-4 accent-[var(--acento)]" />
          Metrónomo
        </label>
        <label class="flex items-center gap-2" title="Quítala para tocar tú encima del metrónomo">
          <input type="checkbox" checked={melodia.value} onChange={(e) => (melodia.value = e.currentTarget.checked)} class="size-4 accent-[var(--acento)]" />
          Melodía
        </label>
      </div>
      {ocupada && <p class="mt-2 text-xs text-tenue">Los cambios de tempo y de sonido se oyen desde la próxima pasada.</p>}

      {/* Trozos en bucle y regla de 3 */}
      <fieldset class="mt-4 rounded-[3px] border border-borde p-4 text-sm">
        <legend class="eyebrow px-1">Practicar un trozo</legend>
        <p class="text-tenue">Toca una nota de la partitura para elegir su compás, y otra para alargar el trozo. O escribe los números:</p>
        <div class="mt-3 flex flex-wrap items-center gap-x-4 gap-y-3">
          <label class="flex items-center gap-2">
            Compases
            <input
              type="number"
              min={primerCompas.value}
              max={ultimo}
              value={r?.desde ?? ""}
              placeholder="desde"
              onChange={(e) => elegir(Number(e.currentTarget.value), r?.hasta ?? Number(e.currentTarget.value))}
              class="w-20 rounded-[3px] border border-borde bg-fondo px-2 py-1.5 font-mono"
              aria-label="Desde el compás"
            />
            –
            <input
              type="number"
              min={primerCompas.value}
              max={ultimo}
              value={r?.hasta ?? ""}
              placeholder="hasta"
              onChange={(e) => elegir(r?.desde ?? Number(e.currentTarget.value), Number(e.currentTarget.value))}
              class="w-20 rounded-[3px] border border-borde bg-fondo px-2 py-1.5 font-mono"
              aria-label="Hasta el compás"
            />
            <span class="text-xs text-tenue">de {totalCompases.value}{primerCompas.value === 0 ? " (0 = anacrusa)" : ""}</span>
          </label>
          {r && (
            <>
              <label class="flex items-center gap-2">
                <input type="checkbox" checked={bucle.value} onChange={(e) => (bucle.value = e.currentTarget.checked)} class="size-4 accent-[var(--acento)]" />
                En bucle
              </label>
              <button type="button" onClick={quitarTrozo} class="text-tenue underline underline-offset-4 hover:text-texto">
                Toda la pieza
              </button>
            </>
          )}
        </div>

        {r && (
          <div class="mt-4 flex flex-wrap items-center gap-x-4 gap-y-3 border-t border-borde pt-4">
            <span class="font-semibold">Regla de 3</span>
            <span class="flex gap-1.5" aria-label={`${limpias.value} de 3 pasadas limpias seguidas`} role="img">
              {[0, 1, 2].map((i) => (
                <span class={`size-3.5 rounded-full border-2 ${i < limpias.value ? "border-exito bg-exito" : "border-borde-fuerte"}`} />
              ))}
            </span>
            <button type="button" onClick={() => regla(true)} class="inline-flex min-h-10 items-center gap-1.5 rounded-[3px] border border-exito/50 px-3 text-exito hover:bg-exito/10">
              <Check size={15} aria-hidden="true" /> Limpia <kbd class="font-mono text-xs opacity-70">L</kbd>
            </button>
            <button type="button" onClick={() => regla(false)} class="inline-flex min-h-10 items-center gap-1.5 rounded-[3px] border border-peligro/50 px-3 text-peligro hover:bg-peligro/10">
              <X size={15} aria-hidden="true" /> Fallé <kbd class="font-mono text-xs opacity-70">F</kbd>
            </button>
            <span class="text-xs text-tenue">3 limpias seguidas → +{PASO_REGLA} · un fallo → −{PASO_REGLA}</span>
          </div>
        )}
      </fieldset>

      {/* Transportar */}
      <div class="mt-4 flex flex-wrap items-center gap-3 text-sm">
        <span>Transportar</span>
        <button type="button" onClick={() => transportar(-1)} disabled={tr <= -12} class={claseMini} aria-label="Bajar un semitono">
          <Minus size={14} aria-hidden="true" />
        </button>
        <output class="w-24 text-center font-mono text-xs" aria-live="polite">
          {tr === 0 ? "original" : `${tr > 0 ? "+" : ""}${tr} semitono${Math.abs(tr) === 1 ? "" : "s"}`}
        </output>
        <button type="button" onClick={() => transportar(1)} disabled={tr >= 12} class={claseMini} aria-label="Subir un semitono">
          <Plus size={14} aria-hidden="true" />
        </button>
        {tr !== 0 && (
          <button type="button" onClick={() => transportar(null)} class="text-tenue underline underline-offset-4 hover:text-texto">
            Volver a la original
          </button>
        )}
      </div>

      <p class="mt-3 text-sm text-tenue" aria-live="polite">{mensaje.value}</p>

      <details class="mt-4 text-sm">
        <summary class="cursor-pointer text-tenue hover:text-texto">Texto ABC (para copiarlo a otro programa)</summary>
        <pre class="mt-2 overflow-x-auto rounded-[3px] bg-fondo p-3 font-mono text-xs leading-relaxed">{abc}</pre>
      </details>
    </figure>
  );
}

interface PropsPanelDigitacion {
  /** Nota tocada en la partitura («Sol4»). */
  nota: string;
  alCerrar: () => void;
}

/**
 * @component PanelDigitacion (dentro de `Partitura`)
 * La digitación de la nota que tocaste en la partitura (fase 9g). Si aún no está en los datos
 * (la tercera octava), lo dice.
 */
function PanelDigitacion({ nota, alCerrar }: PropsPanelDigitacion) {
  const d = digitacionDe(DIGITACIONES as Digitacion[], nota);
  return (
    <div class="mt-4 rounded-md border border-borde bg-fondo/60 p-4" role="status">
      <div class="flex items-baseline justify-between gap-3">
        <p class="eyebrow">Digitación de {nota}</p>
        <button type="button" onClick={alCerrar} class="text-xs text-tenue underline hover:text-texto">
          Cerrar
        </button>
      </div>
      {d ? (
        <FlautaDigitacion digitacion={d} class="mt-2 max-w-md" />
      ) : (
        <p class="mt-2 text-sm text-tenue">Aún no está en la tabla (llega con la tercera octava).</p>
      )}
      <a href="/herramientas/digitaciones" class="mt-2 inline-block text-xs text-acento hover:text-acento-claro">
        Tabla de digitaciones →
      </a>
    </div>
  );
}
