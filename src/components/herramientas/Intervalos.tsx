import { useSignal } from "@preact/signals";
import { useEffect, useRef } from "preact/hooks";
import { ArrowRight, Play, RotateCcw, Volume2 } from "lucide-preact";
import { tocarAbc, type Sonando } from "@/lib/audio/tocar-abc";
import { CANCION_INTERVALO, NOMBRE_INTERVALO, SEMITONOS_INTERVALO, abcDeIntervalo, azar, intervaloAleatorio, type Intervalo } from "@/lib/ejercicios";
import BotonLogro from "./BotonLogro";

type Direccion = "sube" | "baja" | "junto";

interface Props {
  /** Intervalos del test («2M», «5J»…). Si no vienen, se eligen en pantalla. */
  intervalos?: string[];
  /** Subiendo, bajando o a la vez. Por defecto, subiendo. */
  direccion?: Direccion;
  /** Id del talento que esta prueba deja conseguir. */
  logro?: string;
  /** Aciertos de 10 que pide el talento. Por defecto, 8. */
  aciertos?: number;
}

/** Preguntas por test. */
const PREGUNTAS = 10;
/** Tempo al que suenan (negras por minuto): cada nota dura una blanca, algo más de 1 s. */
const TEMPO = 100;
/** Clave de `localStorage` del historial. */
const CLAVE_HISTORIAL = "sanssouci:intervalos";
const TODOS = Object.keys(SEMITONOS_INTERVALO);
const DIRECCIONES: { id: Direccion; nombre: string }[] = [
  { id: "sube", nombre: "Subiendo" },
  { id: "baja", nombre: "Bajando" },
  { id: "junto", nombre: "A la vez" },
];

/** Un test guardado en el navegador. */
interface Resultado {
  fecha: number;
  /** Intervalos y dirección («2m 2M 3m 3M · sube»). */
  test: string;
  aciertos: number;
}

/** Clases de un botón de opción según esté elegido o no (igual que en el metrónomo). */
const claseOpcion = (activa: boolean) =>
  `min-h-11 min-w-11 rounded-[3px] border px-3 py-2 text-sm font-semibold transition-colors disabled:opacity-40 ${
    activa ? "border-acento bg-acento-suave text-acento-claro" : "border-borde text-tenue hover:border-borde-fuerte hover:text-texto"
  }`;

/**
 * @component Intervalos (isla: `client:load` en su página; dentro de `PanelHerramienta` en la misión)
 * Test de oído de 10 intervalos: suenan dos notas (subiendo, bajando o a la vez) con sonido
 * de flauta y dices qué intervalo es. Tras cada respuesta puedes oír el correcto y el que
 * dijiste desde la misma nota, y la canción que ayuda a recordarlo. Al final, los aciertos,
 * en qué intervalos fallas y, si la prueba es de un talento y llegas a los aciertos, el botón
 * para conseguirlo. Los resultados se guardan en el navegador.
 *
 * Accesibilidad: todo con teclado (1–9 responden, R repite); el resultado de cada respuesta
 * se anuncia (`aria-live`); las opciones usan `aria-pressed`.
 */
export default function Intervalos({ intervalos: fijos, direccion: direccionInicial = "sube", logro, aciertos: minimo = 8 }: Props) {
  const sonido = useRef<Sonando | undefined>(undefined);

  const elegidos = useSignal<string[]>(fijos ?? ["2m", "2M", "3m", "3M"]);
  const direccion = useSignal<Direccion>(direccionInicial);
  const fase = useSignal<"lista" | "jugando" | "fin">("lista");
  const numero = useSignal(0);
  const actual = useSignal<Intervalo | null>(null);
  const dijiste = useSignal<string | null>(null);
  const aciertos = useSignal(0);
  const fallos = useSignal<{ era: string; dijiste: string }[]>([]);
  const cargando = useSignal(false);
  const error = useSignal("");
  const anuncio = useSignal("");
  const historial = useSignal<Resultado[]>([]);
  const azarTest = useRef(azar(0));

  const opciones = TODOS.filter((i) => elegidos.value.includes(i));
  const nombreTest = `${opciones.join(" ")} · ${direccion.value}`;

  async function sonar(abc: string) {
    sonido.current?.parar();
    error.value = "";
    cargando.value = true;
    try {
      sonido.current = await tocarAbc(abc, TEMPO);
    } catch (e) {
      console.error("[Intervalos]", e);
      error.value = "No se pudo cargar el sonido. ¿Tienes conexión a internet?";
    } finally {
      cargando.value = false;
    }
  }

  function nueva() {
    dijiste.value = null;
    actual.value = intervaloAleatorio(azarTest.current, opciones, direccion.value);
    anuncio.value = `Intervalo ${numero.value} de ${PREGUNTAS}.`;
    void sonar(actual.value.abc);
  }

  function empezar() {
    azarTest.current = azar(Date.now());
    numero.value = 1;
    aciertos.value = 0;
    fallos.value = [];
    fase.value = "jugando";
    nueva();
  }

  function responder(i: string) {
    const a = actual.value;
    if (!a || dijiste.value) return;
    dijiste.value = i;
    if (i === a.intervalo) {
      aciertos.value++;
      anuncio.value = `Bien: ${NOMBRE_INTERVALO[i]}.`;
    } else {
      fallos.value = [...fallos.value, { era: a.intervalo, dijiste: i }];
      anuncio.value = `No: era ${NOMBRE_INTERVALO[a.intervalo]}.`;
    }
  }

  function siguiente() {
    if (numero.value >= PREGUNTAS) {
      sonido.current?.parar();
      fase.value = "fin";
      historial.value = [...historial.value, { fecha: Date.now(), test: nombreTest, aciertos: aciertos.value }].slice(-50);
      localStorage.setItem(CLAVE_HISTORIAL, JSON.stringify(historial.value));
      anuncio.value = `Terminado: ${aciertos.value} de ${PREGUNTAS}.`;
      return;
    }
    numero.value++;
    nueva();
  }

  function alternar(i: string) {
    const nuevos = elegidos.value.includes(i) ? elegidos.value.filter((x) => x !== i) : [...elegidos.value, i];
    if (nuevos.length >= 2) elegidos.value = nuevos;
  }

  useEffect(() => {
    try {
      const datos = JSON.parse(localStorage.getItem(CLAVE_HISTORIAL) ?? "[]");
      if (Array.isArray(datos)) historial.value = datos;
    } catch {
      // Historial estropeado: se empieza de cero.
    }
    return () => sonido.current?.parar();
  }, []);

  // Teclas mientras se juega: 1–9 responden, R repite.
  useEffect(() => {
    if (fase.value !== "jugando") return;
    const tecla = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).closest("input, textarea, select")) return;
      const n = Number(e.key);
      if (n >= 1 && n <= opciones.length) responder(opciones[n - 1]);
      else if (e.key.toLowerCase() === "r" && actual.value) void sonar(actual.value.abc);
    };
    document.addEventListener("keydown", tecla);
    return () => document.removeEventListener("keydown", tecla);
  }, [fase.value, opciones.join()]);

  const a = actual.value;
  const anteriores = historial.value.filter((r) => r.test === nombreTest).slice(-5).reverse();

  return (
    <div class="grid gap-5">
      <p class="sr-only" aria-live="polite">
        {anuncio.value}
      </p>

      {fase.value !== "jugando" && !fijos && (
        <fieldset>
          <legend class="mb-1 text-sm text-tenue">Intervalos (al menos 2)</legend>
          <div class="flex flex-wrap gap-2">
            {TODOS.map((i) => (
              <button type="button" aria-pressed={elegidos.value.includes(i)} onClick={() => alternar(i)} class={claseOpcion(elegidos.value.includes(i))}>
                {NOMBRE_INTERVALO[i]}
              </button>
            ))}
          </div>
        </fieldset>
      )}
      {fase.value !== "jugando" && (
        <fieldset>
          <legend class="mb-1 text-sm text-tenue">Cómo suenan</legend>
          <div class="flex flex-wrap gap-2">
            {DIRECCIONES.map((d) => (
              <button type="button" aria-pressed={direccion.value === d.id} onClick={() => (direccion.value = d.id)} class={claseOpcion(direccion.value === d.id)}>
                {d.nombre}
              </button>
            ))}
          </div>
        </fieldset>
      )}

      <p class="text-center text-sm text-tenue">
        {PREGUNTAS} intervalos: {opciones.map((i) => NOMBRE_INTERVALO[i]).join(", ")}
        {logro ? ` · meta: ${minimo} de ${PREGUNTAS}` : ""}
      </p>

      {fase.value === "jugando" && a && (
        <div class="grid gap-4">
          <div class="flex items-center justify-between font-mono text-sm tabular-nums text-tenue">
            <span>
              {numero.value} / {PREGUNTAS}
            </span>
            <span>{aciertos.value} aciertos</span>
          </div>
          <div class="grid justify-items-center">
            <button type="button" onClick={() => void sonar(a.abc)} disabled={cargando.value} class="boton-borde min-w-44 justify-center py-3">
              <Volume2 size={18} aria-hidden="true" /> {cargando.value ? "Cargando el sonido…" : "Otra vez (R)"}
            </button>
          </div>
          <div class="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {opciones.map((i, k) => {
              const bien = dijiste.value && i === a.intervalo;
              const mal = dijiste.value === i && i !== a.intervalo;
              return (
                <button
                  type="button"
                  onClick={() => responder(i)}
                  disabled={!!dijiste.value}
                  class={`min-h-14 rounded-[3px] border px-2 text-base font-semibold ${
                    bien ? "border-exito text-exito" : mal ? "border-peligro text-peligro" : "border-borde bg-superficie hover:border-acento hover:text-acento-claro"
                  }`}
                >
                  {NOMBRE_INTERVALO[i]}
                  <span class="sr-only"> (tecla {k + 1})</span>
                </button>
              );
            })}
          </div>

          {dijiste.value && (
            <div class="grid gap-3 rounded-md border border-borde bg-superficie/60 p-4">
              <p class={`font-semibold ${dijiste.value === a.intervalo ? "text-exito" : "text-peligro"}`}>
                {dijiste.value === a.intervalo ? `¡Bien! ${NOMBRE_INTERVALO[a.intervalo]}.` : `Era ${NOMBRE_INTERVALO[a.intervalo]}; dijiste ${NOMBRE_INTERVALO[dijiste.value]}.`}
              </p>
              {CANCION_INTERVALO[a.intervalo] && (
                <p class="text-sm text-tenue">
                  Para recordarla, subiendo: {CANCION_INTERVALO[a.intervalo]}.
                </p>
              )}
              <div class="flex flex-wrap gap-2">
                {dijiste.value !== a.intervalo && (
                  <button type="button" onClick={() => void sonar(abcDeIntervalo(a.grave, SEMITONOS_INTERVALO[dijiste.value!], direccion.value))} class={claseOpcion(false)}>
                    <Play size={14} class="mr-1 inline" aria-hidden="true" />
                    Oír tu {NOMBRE_INTERVALO[dijiste.value]}
                  </button>
                )}
                <button type="button" onClick={siguiente} class="boton">
                  {numero.value >= PREGUNTAS ? "Ver el resultado" : "Siguiente"} <ArrowRight size={16} aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {error.value && (
        <p role="alert" class="text-center text-sm text-peligro">
          {error.value}
        </p>
      )}

      {fase.value !== "jugando" && (
        <div class="grid justify-items-center gap-2">
          <button type="button" onClick={empezar} class="boton min-w-40 justify-center py-4 text-base">
            {fase.value === "fin" ? <RotateCcw size={18} aria-hidden="true" /> : <Play size={18} aria-hidden="true" />}
            {fase.value === "fin" ? "Otra vez" : "Empezar"}
          </button>
          {fase.value === "lista" && <p class="text-xs text-tenue">La primera vez se descarga el sonido de flauta.</p>}
        </div>
      )}

      {fase.value === "fin" && (
        <div class="grid gap-3 border-t border-borde pt-5">
          <p class={`text-lg font-semibold ${logro ? (aciertos.value >= minimo ? "text-exito" : "text-peligro") : ""}`} role="status">
            {aciertos.value} de {PREGUNTAS}.{logro ? (aciertos.value >= minimo ? " ¡Meta cumplida!" : ` Aún no: la meta es ${minimo}.`) : ""}
          </p>
          {fallos.value.length > 0 && (
            <p class="text-sm text-tenue">
              Fallaste: {fallos.value.map((f) => `${NOMBRE_INTERVALO[f.era]} (dijiste ${NOMBRE_INTERVALO[f.dijiste]})`).join(", ")}.
            </p>
          )}
          {logro && aciertos.value >= minimo && <BotonLogro logro={logro} texto="Cumples el criterio del talento. ¿Lo apuntas?" />}
        </div>
      )}

      {fase.value !== "jugando" && anteriores.length > 0 && (
        <div class="border-t border-borde pt-4">
          <p class="eyebrow mb-2">Tus últimos tests con estos intervalos</p>
          <ul class="grid gap-1 font-mono text-sm tabular-nums text-tenue">
            {anteriores.map((r) => (
              <li>
                {new Date(r.fecha).toLocaleDateString("es-MX", { day: "numeric", month: "short" })} · {r.aciertos}/{PREGUNTAS}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
