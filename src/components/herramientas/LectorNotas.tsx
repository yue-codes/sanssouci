import { useComputed, useSignal } from "@preact/signals";
import { useEffect, useRef } from "preact/hooks";
import { Play, RotateCcw } from "lucide-preact";
import { cargarAbcjs } from "@/lib/cargar-abcjs";
import { NOMBRES_NATURALES, abcDeNotaSuelta, azar, indiceDeNombre, notasNaturales, serieDeNotas } from "@/lib/ejercicios";
import { midiDeNota, nombreDeNota } from "@/lib/notas";
import BotonLogro from "./BotonLogro";

interface Props {
  /** Nota más grave del test («Do4»). Si no viene, se elige en pantalla. */
  desde?: string;
  /** Nota más aguda («Do7»). */
  hasta?: string;
  /** Cuántas notas. */
  cantidad?: number;
  /** Límite de tiempo de la meta (segundos), si lo hay. */
  segundos?: number;
  /** Id del talento que esta prueba deja conseguir. */
  logro?: string;
}

/** Un resultado guardado en el navegador. */
interface Resultado {
  /** Cuándo (ms). */
  fecha: number;
  /** «Do4–Do7». */
  rango: string;
  cantidad: number;
  /** Tiempo que tardaste, en segundos. */
  tiempo: number;
  errores: number;
}

/** Rangos que se pueden elegir en la página suelta. */
const RANGOS = [
  { desde: "Do4", hasta: "Do5" },
  { desde: "Re4", hasta: "La5" },
  { desde: "Do4", hasta: "Do7" },
  { desde: "Do5", hasta: "Do7" },
] as const;
const CANTIDADES = [10, 20, 30] as const;
const LIMITES = [undefined, 40, 60] as const;

/** Clave de `localStorage` del historial de resultados. */
const CLAVE_HISTORIAL = "sanssouci:lectura";
/** Cuánto se enseña la respuesta correcta tras un fallo (ms). */
const PAUSA_FALLO = 900;

/** Clases de un botón de opción según esté elegido o no (igual que en el metrónomo). */
const claseOpcion = (activa: boolean) =>
  `min-h-11 min-w-11 rounded-[3px] border px-3 py-2 text-sm font-semibold transition-colors ${
    activa ? "border-acento bg-acento-suave text-acento-claro" : "border-borde text-tenue hover:border-borde-fuerte hover:text-texto"
  }`;

function leerHistorial(): Resultado[] {
  try {
    const datos = JSON.parse(localStorage.getItem(CLAVE_HISTORIAL) ?? "[]");
    return Array.isArray(datos) ? datos : [];
  } catch {
    return [];
  }
}

/**
 * @component LectorNotas (isla: `client:load` en su página; dentro de `PanelHerramienta` en la misión)
 * El test de lectura: sale una nota en el pentagrama y dices cuál es (botones o teclas 1–7,
 * de Do a Si). Cronómetro, aciertos, errores y en qué notas fallas. Solo notas naturales: se
 * trata de reconocer la línea o el espacio, no las alteraciones.
 *
 * - Si el bloque trae una meta (`segundos`), dice si la cumpliste: todas sin errores y a
 *   tiempo. Si además trae `logro`, ofrece conseguirlo (`BotonLogro`). Sin meta, terminar
 *   basta (p. ej. el test inicial).
 * - Los resultados se guardan en el navegador para compararlos (el día 27 contra el día 1).
 * - Sin ajustes del bloque, deja elegir rango, cantidad y límite.
 *
 * La nota se dibuja con abcjs. Accesibilidad: el test es visual por naturaleza (leer notas);
 * aun así, todo va con teclado, el resultado de cada respuesta se anuncia (`aria-live`) y
 * los botones tienen el nombre completo de la nota.
 */
export default function LectorNotas({ desde, hasta, cantidad, segundos, logro }: Props) {
  const papel = useRef<HTMLDivElement>(null);
  const espera = useRef(0);

  const rango = useSignal({ desde: desde ?? "Do4", hasta: hasta ?? "Do7" });
  const total = useSignal(cantidad ?? 20);
  const limite = useSignal<number | undefined>(segundos);
  const fijo = desde !== undefined;

  const fase = useSignal<"lista" | "jugando" | "fin">("lista");
  const serie = useSignal<number[]>([]);
  const indice = useSignal(0);
  const fallos = useSignal<{ midi: number; dijiste: number }[]>([]);
  const respuesta = useSignal<{ bien: boolean; midi: number } | null>(null);
  const inicio = useSignal(0);
  const ahora = useSignal(0);
  const tiempo = useSignal(0);
  const anuncio = useSignal("");
  const historial = useSignal<Resultado[]>([]);

  const textoRango = useComputed(() => `${rango.value.desde}–${rango.value.hasta}`);
  const anteriores = useComputed(() => historial.value.filter((r) => r.rango === textoRango.value).slice(-5).reverse());
  const mejor = useComputed(() => {
    const limpios = historial.value.filter((r) => r.rango === textoRango.value && r.cantidad === total.value && r.errores === 0);
    return limpios.length ? Math.min(...limpios.map((r) => r.tiempo)) : null;
  });
  const cumple = useComputed(() => fase.value === "fin" && (limite.value === undefined || (fallos.value.length === 0 && tiempo.value <= limite.value)));

  /** Dibuja la nota actual (o el pentagrama vacío antes de empezar). */
  async function dibujar() {
    const abcjs = await cargarAbcjs();
    if (!papel.current) return;
    const midi = fase.value === "jugando" ? serie.value[indice.value] : undefined;
    abcjs.renderAbc(papel.current, midi === undefined ? "X:1\nL:1/1\nK:C\nx|]" : abcDeNotaSuelta(midi), {
      responsive: "resize",
      staffwidth: 150,
      paddingtop: 10,
      paddingbottom: 10,
      paddingleft: 0,
      paddingright: 0,
    });
    papel.current.querySelector("svg")?.setAttribute("aria-hidden", "true");
  }

  function empezar() {
    const notas = notasNaturales(midiDeNota(rango.value.desde), midiDeNota(rango.value.hasta));
    serie.value = serieDeNotas(azar(Date.now()), notas, total.value);
    indice.value = 0;
    fallos.value = [];
    respuesta.value = null;
    fase.value = "jugando";
    inicio.value = performance.now();
    ahora.value = inicio.value;
    anuncio.value = `Empieza: ${total.value} notas.`;
    void dibujar();
  }

  function terminar() {
    tiempo.value = (performance.now() - inicio.value) / 1000;
    fase.value = "fin";
    const r: Resultado = { fecha: Date.now(), rango: textoRango.value, cantidad: total.value, tiempo: Math.round(tiempo.value * 10) / 10, errores: fallos.value.length };
    historial.value = [...historial.value, r].slice(-50);
    localStorage.setItem(CLAVE_HISTORIAL, JSON.stringify(historial.value));
    anuncio.value = `Terminado: ${total.value - r.errores} de ${total.value} en ${r.tiempo} segundos.`;
    void dibujar();
  }

  function siguiente() {
    respuesta.value = null;
    if (indice.value + 1 >= serie.value.length) return terminar();
    indice.value++;
    void dibujar();
  }

  /** Responde con el índice de un nombre (0 = Do … 6 = Si). */
  function responder(nombre: number) {
    if (fase.value !== "jugando" || respuesta.value) return;
    const midi = serie.value[indice.value];
    if (indiceDeNombre(midi) === nombre) {
      anuncio.value = "Bien.";
      siguiente();
    } else {
      fallos.value = [...fallos.value, { midi, dijiste: nombre }];
      respuesta.value = { bien: false, midi };
      anuncio.value = `No: era ${NOMBRES_NATURALES[indiceDeNombre(midi)]}.`;
      espera.current = window.setTimeout(siguiente, PAUSA_FALLO);
    }
  }

  // Historial al montar (en el servidor no hay localStorage) y el pentagrama vacío.
  useEffect(() => {
    historial.value = leerHistorial();
    void dibujar();
    return () => clearTimeout(espera.current);
  }, []);

  // Mientras se juega: cronómetro y teclas 1–7.
  useEffect(() => {
    if (fase.value !== "jugando") return;
    const reloj = window.setInterval(() => (ahora.value = performance.now()), 100);
    const tecla = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).closest("input, textarea, select")) return;
      const n = Number(e.key);
      if (n >= 1 && n <= 7) {
        e.preventDefault();
        responder(n - 1);
      }
    };
    document.addEventListener("keydown", tecla);
    return () => {
      clearInterval(reloj);
      document.removeEventListener("keydown", tecla);
    };
  }, [fase.value]);

  const jugando = fase.value === "jugando";
  const transcurrido = jugando ? (ahora.value - inicio.value) / 1000 : tiempo.value;
  const notasFalladas = Object.entries(
    fallos.value.reduce<Record<string, number>>((acc, f) => ((acc[nombreDeNota(f.midi)] = (acc[nombreDeNota(f.midi)] ?? 0) + 1), acc), {}),
  );

  return (
    <div class="grid gap-5">
      <p class="sr-only" aria-live="polite">
        {anuncio.value}
      </p>

      {/* Ajustes (solo en la página suelta y antes de empezar) */}
      {!fijo && !jugando && (
        <div class="grid gap-3">
          <fieldset>
            <legend class="mb-1 text-sm text-tenue">Rango</legend>
            <div class="flex flex-wrap gap-2">
              {RANGOS.map((r) => (
                <button type="button" aria-pressed={textoRango.value === `${r.desde}–${r.hasta}`} onClick={() => (rango.value = { ...r })} class={claseOpcion(textoRango.value === `${r.desde}–${r.hasta}`)}>
                  {r.desde}–{r.hasta}
                </button>
              ))}
            </div>
          </fieldset>
          <div class="flex flex-wrap gap-6">
            <fieldset>
              <legend class="mb-1 text-sm text-tenue">Notas</legend>
              <div class="flex gap-2">
                {CANTIDADES.map((c) => (
                  <button type="button" aria-pressed={total.value === c} onClick={() => (total.value = c)} class={claseOpcion(total.value === c)}>
                    {c}
                  </button>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend class="mb-1 text-sm text-tenue">Meta de tiempo</legend>
              <div class="flex gap-2">
                {LIMITES.map((l) => (
                  <button type="button" aria-pressed={limite.value === l} onClick={() => (limite.value = l)} class={claseOpcion(limite.value === l)}>
                    {l ? `${l} s` : "Sin meta"}
                  </button>
                ))}
              </div>
            </fieldset>
          </div>
        </div>
      )}

      <p class="text-center text-sm text-tenue">
        {total.value} notas de {textoRango.value}
        {limite.value ? ` · meta: menos de ${limite.value} s sin errores` : ""}
      </p>

      {/* Marcador y pentagrama */}
      <div class="grid justify-items-center gap-2">
        <div class="flex w-full max-w-xs justify-between font-mono text-sm tabular-nums text-tenue">
          <span>
            {jugando ? indice.value + 1 : fase.value === "fin" ? total.value : 0} / {total.value}
          </span>
          <span class={limite.value && transcurrido > limite.value ? "text-peligro" : ""}>{transcurrido.toFixed(1)} s</span>
          <span class={fallos.value.length ? "text-peligro" : ""}>{fallos.value.length} errores</span>
        </div>
        <div
          class={`w-full max-w-xs rounded-md border bg-fondo px-4 transition-colors ${respuesta.value ? "border-peligro" : "border-borde"}`}
          role="img"
          aria-label={jugando ? `Nota ${indice.value + 1} de ${total.value} en el pentagrama` : "Pentagrama en clave de sol"}
        >
          {/* Sin hijos de Preact: abcjs reemplaza lo que hay dentro. Dibuja con el color del texto. */}
          <div ref={papel} class="text-texto [&_svg]:w-full" />
        </div>
        <p class="min-h-6 font-semibold text-peligro" aria-hidden="true">
          {respuesta.value && `Era ${nombreDeNota(respuesta.value.midi)}`}
        </p>
      </div>

      {/* Respuestas */}
      {jugando ? (
        <div>
          <div class="grid grid-cols-4 gap-2 sm:grid-cols-7">
            {NOMBRES_NATURALES.map((n, i) => (
              <button type="button" onClick={() => responder(i)} class="min-h-14 rounded-[3px] border border-borde bg-superficie text-lg font-semibold hover:border-acento hover:text-acento-claro">
                {n}
                <span class="sr-only"> (tecla {i + 1})</span>
              </button>
            ))}
          </div>
          <p class="mt-2 text-center text-xs text-tenue">Teclas 1 a 7: Do, Re, Mi, Fa, Sol, La, Si.</p>
        </div>
      ) : (
        <div class="grid justify-items-center">
          <button type="button" onClick={empezar} class="boton min-w-40 justify-center py-4 text-base">
            {fase.value === "fin" ? <RotateCcw size={18} aria-hidden="true" /> : <Play size={18} aria-hidden="true" />}
            {fase.value === "fin" ? "Otra vez" : "Empezar"}
          </button>
        </div>
      )}

      {/* Resultado */}
      {fase.value === "fin" && (
        <div class="grid gap-3 border-t border-borde pt-5">
          <p class={`text-lg font-semibold ${limite.value ? (cumple.value ? "text-exito" : "text-peligro") : ""}`} role="status">
            {total.value - fallos.value.length} de {total.value} en {tiempo.value.toFixed(1)} s.{" "}
            {limite.value ? (cumple.value ? "¡Meta cumplida!" : fallos.value.length ? "Aún no: la meta es sin errores." : `Aún no: la meta es menos de ${limite.value} s.`) : ""}
          </p>
          {notasFalladas.length > 0 && (
            <p class="text-sm text-tenue">
              Fallaste: {notasFalladas.map(([n, veces]) => (veces > 1 ? `${n} (${veces})` : n)).join(", ")}. Repásalas en el pentagrama antes de volver a intentarlo.
            </p>
          )}
          {logro && cumple.value && <BotonLogro logro={logro} texto="Cumples el criterio del talento. ¿Lo apuntas?" />}
        </div>
      )}

      {/* Historial */}
      {!jugando && anteriores.value.length > 0 && (
        <div class="border-t border-borde pt-4">
          <p class="eyebrow mb-2">Tus últimos resultados en {textoRango.value}</p>
          <ul class="grid gap-1 font-mono text-sm tabular-nums text-tenue">
            {anteriores.value.map((r) => (
              <li>
                {new Date(r.fecha).toLocaleDateString("es-MX", { day: "numeric", month: "short" })} · {r.cantidad - r.errores}/{r.cantidad} · {r.tiempo} s
              </li>
            ))}
          </ul>
          {mejor.value !== null && <p class="mt-2 text-sm">Tu mejor tiempo sin errores con {total.value} notas: {mejor.value} s.</p>}
        </div>
      )}
    </div>
  );
}
