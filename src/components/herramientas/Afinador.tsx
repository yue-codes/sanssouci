import { useSignal } from "@preact/signals";
import { useEffect, useRef } from "preact/hooks";
import { actions } from "astro:actions";
import { Check, Mic, MicOff, Minus, Plus, RotateCcw, Trophy } from "lucide-preact";
import { activarAudio } from "@/lib/audio/contexto";
import { abrirMicrofono, ErrorMicrofono, TAMANO_LECTURA, type Microfono } from "@/lib/audio/microfono";
import {
  LA4_MAXIMO,
  LA4_MINIMO,
  SIN_NOTA_LARGA,
  detectarAltura,
  juicioDeCents,
  mediana,
  notaDeFrecuencia,
  segundosSostenidos,
  seguirNotaLarga,
  type Juicio,
  type NotaLarga,
} from "@/lib/afinacion";
import { nombreDeNota } from "@/lib/notas";
import { mantenerPantallaEncendida } from "@/lib/pantalla";

type Modo = "libre" | "ciego" | "notas-largas";

interface Props {
  /** Modo con el que abre. Por defecto, libre. */
  modo?: Modo;
  /** Notas largas: segundos que hay que sostener la nota. Por defecto, 8. */
  segundos?: number;
  /** Cents de margen a cada lado para «afinado». Por defecto, 10 (15 en notas largas). */
  tolerancia?: number;
  /** Id del talento que esta prueba deja conseguir (solo en notas largas). */
  logro?: string;
}

/** Una nota leída, ya suavizada. */
interface Lectura {
  midi: number;
  cents: number;
  hz: number;
}

/** Resultado de un intento a ciegas. */
interface Intento {
  dijiste: Juicio;
  lectura: Lectura;
  real: Juicio;
}

/** Nota que pasó la prueba de notas largas. */
interface NotaConseguida {
  midi: number;
  segundos: number;
}

const MODOS: { id: Modo; nombre: string; ayuda: string }[] = [
  { id: "libre", nombre: "Libre", ayuda: "Toca y mira la nota y cuánto se desvía." },
  { id: "ciego", nombre: "A ciegas", ayuda: "Toca sin mirar, di si estás alto, bajo o bien, y luego compruébalo." },
  { id: "notas-largas", nombre: "Notas largas", ayuda: "Sostén cada nota dentro del margen el tiempo que pide la prueba." },
];

/** Clave de `localStorage` donde se recuerda el La4 elegido. */
const CLAVE_LA4 = "sanssouci:la4";
/** Lecturas que se juntan para suavizar (unos 120 ms a 60 lecturas por segundo). */
const SUAVIZADO = 7;
/** Segundos de lecturas que se miran al responder a ciegas. */
const VENTANA_CIEGO = 1;
/** Cents que caben a cada lado de la aguja. */
const ESCALA = 50;

/** Nombre de la nota; las teclas negras, con sus dos nombres («La#4 / Sib4»). */
function nombre(midi: number): string {
  const sostenido = nombreDeNota(midi);
  const bemol = nombreDeNota(midi, true);
  return sostenido === bemol ? sostenido : `${sostenido} / ${bemol}`;
}

/** Desvío en texto: «12 cents alto», «justo». */
function textoCents(cents: number): string {
  const c = Math.round(cents);
  return c === 0 ? "justo" : `${Math.abs(c)} cents ${c > 0 ? "alto" : "bajo"}`;
}

/** Lectura en texto: «La4, 12 cents alto». */
const textoLectura = ({ midi, cents }: Lectura) => `${nombre(midi)}, ${textoCents(cents)}`;

const TEXTO_JUICIO: Record<Juicio, string> = { alto: "Alto", bajo: "Bajo", bien: "Bien" };

/** Clases de un botón de opción según esté elegido o no (igual que en el metrónomo). */
const claseOpcion = (activa: boolean) =>
  `min-h-11 min-w-11 rounded-[3px] border px-3 py-2 text-sm font-semibold transition-colors ${
    activa ? "border-acento bg-acento-suave text-acento-claro" : "border-borde text-tenue hover:border-borde-fuerte hover:text-texto"
  }`;

/**
 * @component Afinador (isla: `client:load` en su página; dentro de `PanelHerramienta` en la misión)
 * Escucha el micrófono y dice qué nota suena y cuántos cents se desvía (aguja y texto).
 * Tres modos:
 * - **Libre:** nota, cents, frecuencia y aguja.
 * - **A ciegas:** oculta la lectura; respondes «alto / bajo / bien» y luego ves el resultado
 *   (los aciertos de la sesión se cuentan).
 * - **Notas largas:** mide si la nota se mantiene dentro de ±`tolerancia` cents durante
 *   `segundos`. Las notas que lo cumplen se apuntan y, si la prueba es de un talento, deja
 *   conseguirlo (acción `conseguirLogro`).
 *
 * La altura la calcula `@/lib/afinacion` (YIN). El La4 de referencia se ajusta y se recuerda
 * en el navegador. El micrófono se pide al pulsar «Empezar»; el audio no sale del teléfono.
 * Mientras escucha, la pantalla no se apaga (si el navegador lo permite).
 *
 * Accesibilidad: la lectura también va en texto; para el lector de pantalla se anuncia como
 * mucho cada 3 s (no en cada lectura), y en los otros modos solo los resultados. La aguja no
 * se anima con movimiento reducido. Los modos usan `aria-pressed`.
 */
export default function Afinador({ modo: modoInicial = "libre", segundos = 8, tolerancia, logro }: Props) {
  const microfono = useRef<Microfono | undefined>(undefined);
  const soltarPantalla = useRef<() => void>(() => {});
  const cuadro = useRef(0);
  const recientes = useRef<number[]>([]);
  const historial = useRef<{ t: number; lectura: Lectura }[]>([]);
  const ultimoAnuncio = useRef(0);

  const modo = useSignal<Modo>(modoInicial);
  const la4 = useSignal(440);
  const escuchando = useSignal(false);
  const error = useSignal("");
  const lectura = useSignal<Lectura | null>(null);
  const anuncio = useSignal("");

  // A ciegas
  const intento = useSignal<Intento | null>(null);
  const aciertos = useSignal(0);
  const intentos = useSignal(0);

  // Notas largas
  const notaLarga = useSignal<NotaLarga>(SIN_NOTA_LARGA);
  const conseguidas = useSignal<NotaConseguida[]>([]);
  const estadoLogro = useSignal<"" | "guardando" | "hecho">("");
  const errorLogro = useSignal("");

  const margen = tolerancia ?? (modo.value === "notas-largas" ? 15 : 10);

  // El La4 guardado se lee al montar (en el servidor no hay localStorage).
  useEffect(() => {
    const guardado = Number(localStorage.getItem(CLAVE_LA4));
    if (guardado >= LA4_MINIMO && guardado <= LA4_MAXIMO) la4.value = guardado;
  }, []);

  function cambiarLa4(hz: number) {
    la4.value = Math.min(LA4_MAXIMO, Math.max(LA4_MINIMO, Math.round(hz)));
    localStorage.setItem(CLAVE_LA4, String(la4.value));
  }

  function cambiarModo(m: Modo) {
    modo.value = m;
    intento.value = null;
    notaLarga.value = SIN_NOTA_LARGA;
    anuncio.value = "";
  }

  /** Una vuelta del bucle: lee el micrófono, detecta la nota y actualiza cada modo. */
  function analizar(muestras: Float32Array<ArrayBuffer>) {
    const mic = microfono.current;
    if (!mic) return;
    mic.leer(muestras);
    const ahora = performance.now() / 1000;
    const altura = detectarAltura(muestras, mic.frecuenciaMuestreo);

    let actual: Lectura | null = null;
    if (altura) {
      // Si la nota cambió más de medio tono, se empieza a suavizar de nuevo (si no, la
      // mediana tardaría en seguir un salto de nota).
      const anterior = recientes.current.at(-1);
      if (anterior && Math.abs(12 * Math.log2(altura.hz / anterior)) > 0.5) recientes.current = [];
      recientes.current.push(altura.hz);
      if (recientes.current.length > SUAVIZADO) recientes.current.shift();
      const hz = mediana(recientes.current);
      actual = { hz, ...notaDeFrecuencia(hz, la4.value) };
      historial.current.push({ t: ahora, lectura: actual });
    } else {
      recientes.current = [];
    }
    historial.current = historial.current.filter((h) => ahora - h.t <= VENTANA_CIEGO);
    lectura.value = actual;

    if (modo.value === "libre" && actual && ahora - ultimoAnuncio.current > 3) {
      ultimoAnuncio.current = ahora;
      anuncio.value = textoLectura(actual);
    }

    if (modo.value === "notas-largas") {
      const antes = notaLarga.value;
      const despues = seguirNotaLarga(antes, actual, ahora, margen);
      notaLarga.value = despues;
      // La nota llega a la meta: se apunta una sola vez (al cruzar los segundos).
      if (despues.midi !== null && segundosSostenidos(despues) >= segundos && segundosSostenidos(antes) < segundos) {
        conseguidas.value = [...conseguidas.value.filter((c) => c.midi !== despues.midi), { midi: despues.midi, segundos }].sort((a, b) => a.midi - b.midi);
        anuncio.value = `${nombre(despues.midi)}: ${segundos} segundos dentro del margen. Conseguida.`;
      }
    }
  }

  async function empezar() {
    error.value = "";
    try {
      const ctx = await activarAudio();
      microfono.current = await abrirMicrofono(ctx);
    } catch (e) {
      error.value = e instanceof ErrorMicrofono ? e.message : "No se pudo encender el afinador.";
      return;
    }
    escuchando.value = true;
    const muestras = new Float32Array(TAMANO_LECTURA);
    const vuelta = () => {
      analizar(muestras);
      cuadro.current = requestAnimationFrame(vuelta);
    };
    cuadro.current = requestAnimationFrame(vuelta);
    soltarPantalla.current = await mantenerPantallaEncendida();
  }

  function parar() {
    cancelAnimationFrame(cuadro.current);
    microfono.current?.cerrar();
    microfono.current = undefined;
    escuchando.value = false;
    lectura.value = null;
    notaLarga.value = SIN_NOTA_LARGA;
    recientes.current = [];
    historial.current = [];
    soltarPantalla.current();
  }

  /** A ciegas: compara lo que dijiste con la mediana del último segundo de la nota que sonaba. */
  function responder(dijiste: Juicio) {
    const ahora = performance.now() / 1000;
    const ventana = historial.current.filter((h) => ahora - h.t <= VENTANA_CIEGO);
    const ultima = ventana.at(-1)?.lectura;
    if (!ultima) return;
    const misma = ventana.filter((h) => h.lectura.midi === ultima.midi);
    const cents = mediana(misma.map((h) => h.lectura.cents));
    const medida: Lectura = { ...ultima, cents };
    const real = juicioDeCents(cents, margen);
    intento.value = { dijiste, lectura: medida, real };
    intentos.value++;
    if (dijiste === real) aciertos.value++;
    anuncio.value = `${dijiste === real ? "Acertaste" : "No"}: ${textoLectura(medida)}.`;
  }

  async function conseguirLogro() {
    if (!logro) return;
    estadoLogro.value = "guardando";
    errorLogro.value = "";
    const { error: e } = await actions.conseguirLogro({ logro });
    if (e) {
      errorLogro.value = e.message;
      estadoLogro.value = "";
    } else {
      estadoLogro.value = "hecho";
    }
  }

  // Al volver a la pestaña el navegador suelta la pantalla encendida: se vuelve a pedir.
  // Al desmontar (cerrar el panel), se suelta el micrófono.
  useEffect(() => {
    const alCambiar = async () => {
      if (document.visibilityState === "visible" && escuchando.value) soltarPantalla.current = await mantenerPantallaEncendida();
    };
    document.addEventListener("visibilitychange", alCambiar);
    return () => {
      document.removeEventListener("visibilitychange", alCambiar);
      parar();
    };
  }, []);

  const l = lectura.value;
  const oculto = modo.value === "ciego" && !intento.value;
  // En «a ciegas», la aguja enseña el resultado del intento, no lo que suena ahora.
  const mostrada = modo.value === "ciego" ? intento.value?.lectura ?? null : l;
  const sostenidos = segundosSostenidos(notaLarga.value);
  const puedeResponder = escuchando.value && l !== null;

  return (
    <div class="grid gap-6">
      {/* Modos */}
      <fieldset>
        <legend class="sr-only">Modo</legend>
        <div class="flex flex-wrap justify-center gap-2">
          {MODOS.map((m) => (
            <button type="button" aria-pressed={modo.value === m.id} onClick={() => cambiarModo(m.id)} class={claseOpcion(modo.value === m.id)}>
              {m.nombre}
            </button>
          ))}
        </div>
        <p class="mt-2 text-center text-sm text-tenue">
          {MODOS.find((m) => m.id === modo.value)!.ayuda}
          {modo.value === "notas-largas" && ` Meta: ${segundos} s a ±${margen} cents.`}
        </p>
      </fieldset>

      {/* Aguja y nota */}
      <div class="grid justify-items-center gap-2">
        <Aguja cents={mostrada?.cents ?? null} tolerancia={margen} oculta={oculto} />
        {oculto ? (
          <p class="font-display text-4xl text-tenue italic">{escuchando.value ? (l ? "Oigo una nota…" : "Toca una nota") : "Escucha a ciegas"}</p>
        ) : mostrada ? (
          <>
            <p class="font-mono text-6xl tabular-nums sm:text-7xl">{nombre(mostrada.midi)}</p>
            <p class={`font-mono text-lg tabular-nums ${Math.abs(mostrada.cents) <= margen ? "text-exito" : "text-peligro"}`}>
              {textoCents(mostrada.cents)} · {mostrada.hz.toFixed(1)} Hz
            </p>
          </>
        ) : (
          <p class="font-display text-4xl text-tenue italic">{escuchando.value ? "Toca una nota" : "—"}</p>
        )}
      </div>

      {/* Empezar / parar */}
      <div class="grid justify-items-center gap-2">
        <button type="button" onClick={() => (escuchando.value ? parar() : void empezar())} class="boton min-w-40 justify-center py-4 text-base">
          {escuchando.value ? <MicOff size={18} aria-hidden="true" /> : <Mic size={18} aria-hidden="true" />}
          {escuchando.value ? "Parar" : "Empezar"}
        </button>
        {!escuchando.value && !error.value && (
          <p class="max-w-sm text-center text-xs text-tenue">
            Pide el micrófono para oír tu flauta. El sonido se analiza en este dispositivo: no se graba ni se envía.
          </p>
        )}
        {error.value && <p role="alert" class="max-w-sm text-center text-sm text-peligro">{error.value}</p>}
      </div>

      {/* A ciegas: respuesta y resultado */}
      {modo.value === "ciego" && (
        <div class="grid justify-items-center gap-3 border-t border-borde pt-5">
          {intento.value ? (
            <>
              <p class={`text-lg font-semibold ${intento.value.dijiste === intento.value.real ? "text-exito" : "text-peligro"}`}>
                {intento.value.dijiste === intento.value.real ? "¡Acertaste!" : `Dijiste «${TEXTO_JUICIO[intento.value.dijiste].toLowerCase()}»; estaba ${intento.value.real === "bien" ? "bien" : intento.value.real}.`}
              </p>
              <button type="button" onClick={() => (intento.value = null)} class="boton-borde">
                <RotateCcw size={16} aria-hidden="true" /> Otra nota
              </button>
            </>
          ) : (
            <>
              <p class="text-sm text-tenue">Sostén la nota y, sin mirar, ¿cómo está?</p>
              <div class="flex gap-2">
                {(["bajo", "bien", "alto"] as const).map((j) => (
                  <button type="button" disabled={!puedeResponder} onClick={() => responder(j)} class={`${claseOpcion(false)} min-w-20 disabled:opacity-40`}>
                    {TEXTO_JUICIO[j]}
                  </button>
                ))}
              </div>
            </>
          )}
          {intentos.value > 0 && (
            <p class="font-mono text-sm text-tenue">
              Aciertos: {aciertos.value} de {intentos.value}
            </p>
          )}
        </div>
      )}

      {/* Notas largas: progreso, notas conseguidas y talento */}
      {modo.value === "notas-largas" && (
        <div class="grid gap-4 border-t border-borde pt-5">
          <div>
            <div class="flex justify-between font-mono text-sm text-tenue">
              <span>{notaLarga.value.midi !== null ? nombre(notaLarga.value.midi) : "Sin nota dentro del margen"}</span>
              <span class="tabular-nums">
                {Math.min(sostenidos, segundos).toFixed(1)} / {segundos} s
              </span>
            </div>
            <div
              class="mt-2 h-3 overflow-hidden rounded-full bg-borde"
              role="progressbar"
              aria-label="Tiempo sostenido"
              aria-valuemin={0}
              aria-valuemax={segundos}
              aria-valuenow={Math.round(Math.min(sostenidos, segundos))}
            >
              <div class={`h-full rounded-full ${sostenidos >= segundos ? "bg-exito" : "bg-acento"}`} style={{ width: `${Math.min(100, (sostenidos / segundos) * 100)}%` }} />
            </div>
          </div>
          {conseguidas.value.length > 0 && (
            <div>
              <p class="eyebrow mb-2">Conseguidas en esta sesión</p>
              <ul class="flex flex-wrap gap-2">
                {conseguidas.value.map((c) => (
                  <li class="inline-flex items-center gap-1 rounded-[3px] border border-exito/40 px-2 py-1 font-mono text-sm text-exito">
                    <Check size={14} aria-hidden="true" /> {nombre(c.midi)}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {logro && conseguidas.value.length > 0 && (
            <div class="rounded-md border border-borde bg-superficie/60 p-4">
              {estadoLogro.value === "hecho" ? (
                <p class="flex items-center gap-2 font-semibold text-exito" role="status">
                  <Trophy size={18} aria-hidden="true" /> Talento conseguido. Lo verás en el árbol.
                </p>
              ) : (
                <>
                  <p class="text-sm text-tenue">¿Pasaste ya todas las notas que pide el talento? Entonces es tuyo.</p>
                  <button type="button" onClick={conseguirLogro} disabled={estadoLogro.value === "guardando"} class="boton mt-3">
                    <Trophy size={16} aria-hidden="true" /> {estadoLogro.value === "guardando" ? "Guardando…" : "Conseguir el talento"}
                  </button>
                  {errorLogro.value && <p role="alert" class="mt-2 text-sm text-peligro">{errorLogro.value}</p>}
                </>
              )}
            </div>
          )}
        </div>
      )}

      {/* La4 de referencia */}
      <div class="flex items-center justify-center gap-2 border-t border-borde pt-5 text-sm">
        <span class="text-tenue">La4 =</span>
        <button type="button" onClick={() => cambiarLa4(la4.value - 1)} class={claseOpcion(false)} aria-label="Bajar el La4 de referencia 1 Hz">
          <Minus size={16} aria-hidden="true" />
        </button>
        <span class="min-w-16 text-center font-mono tabular-nums" aria-live="polite">
          {la4.value} Hz
        </span>
        <button type="button" onClick={() => cambiarLa4(la4.value + 1)} class={claseOpcion(false)} aria-label="Subir el La4 de referencia 1 Hz">
          <Plus size={16} aria-hidden="true" />
        </button>
        {la4.value !== 440 && (
          <button type="button" onClick={() => cambiarLa4(440)} class="text-xs text-tenue underline hover:text-texto">
            volver a 440
          </button>
        )}
      </div>

      <p class="sr-only" aria-live="polite">
        {anuncio.value}
      </p>
      <p class="text-center text-xs text-tenue">Consejo: deja el teléfono a un metro, apuntando a la flauta y lejos de ruidos.</p>
    </div>
  );
}

interface PropsAguja {
  /** Cents que marca, o `null` si no hay nota (la aguja descansa en el centro, apagada). */
  cents: number | null;
  /** Margen «afinado», pintado en verde. */
  tolerancia: number;
  /** A ciegas: la escala se ve, la aguja no. */
  oculta: boolean;
}

/**
 * @component Aguja (dentro de `Afinador`)
 * Medio círculo de −50 a +50 cents con el margen de afinado en verde y la aguja. Es
 * decorativa (`aria-hidden`): la misma lectura va en texto al lado.
 */
function Aguja({ cents, tolerancia, oculta }: PropsAguja) {
  const angulo = (c: number) => (Math.max(-ESCALA, Math.min(ESCALA, c)) / ESCALA) * 60;
  /** Punto [x, y] del arco (centro 100,100) en el ángulo dado (0 = arriba) y a radio `r`. */
  const punto = (grados: number, r = 80) => {
    const rad = ((grados - 90) * Math.PI) / 180;
    return [100 + r * Math.cos(rad), 100 + r * Math.sin(rad)] as const;
  };
  const arco = (desde: number, hasta: number) => `M ${punto(desde).join(" ")} A 80 80 0 0 1 ${punto(hasta).join(" ")}`;
  const t = angulo(tolerancia);
  const dentro = cents !== null && Math.abs(cents) <= tolerancia;

  return (
    <svg viewBox="0 0 200 112" class="w-full max-w-xs" aria-hidden="true">
      <path d={arco(-60, 60)} fill="none" stroke="var(--borde-fuerte)" stroke-width="6" stroke-linecap="round" />
      <path d={arco(-t, t)} fill="none" stroke="var(--exito)" stroke-width="6" />
      {[-50, -25, 0, 25, 50].map((c) => {
        const [x1, y1] = punto(angulo(c), 70);
        const [x2, y2] = punto(angulo(c), 90);
        return <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="var(--tenue)" stroke-width={c === 0 ? 2 : 1} />;
      })}
      <text x="26" y="110" fill="var(--tenue)" font-size="10" text-anchor="middle">−50</text>
      <text x="174" y="110" fill="var(--tenue)" font-size="10" text-anchor="middle">+50</text>
      {!oculta && (
        <g
          class="transition-transform duration-100 ease-out motion-reduce:transition-none"
          style={{ transform: `rotate(${cents === null ? 0 : angulo(cents)}deg)`, transformOrigin: "100px 100px" }}
        >
          <line x1="100" y1="100" x2="100" y2="24" stroke={cents === null ? "var(--borde-fuerte)" : dentro ? "var(--exito)" : "var(--peligro)"} stroke-width="3" stroke-linecap="round" />
        </g>
      )}
      <circle cx="100" cy="100" r="5" fill="var(--texto)" />
    </svg>
  );
}
