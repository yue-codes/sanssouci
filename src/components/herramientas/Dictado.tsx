import { useComputed, useSignal } from "@preact/signals";
import { useEffect, useRef } from "preact/hooks";
import { Check, Delete, Headphones, Play, Shuffle } from "lucide-preact";
import { cargarAbcjs } from "@/lib/cargar-abcjs";
import { tocarAbc, type Sonando } from "@/lib/audio/tocar-abc";
import { NOTAS_DO_MAYOR, RANGOS_PRACTICA, abcDeNegras, azar, melodiaPrimeraVista, type Melodia } from "@/lib/ejercicios";
import { nombreDeNota, notasHastaDia } from "@/lib/notas";

interface Props {
  /** Compases del dictado (1 a 4). Por defecto, 2. */
  compases?: number;
  /** Día del plan (lo pasa la misión): el dictado usa solo las notas que ya tocas ese día. */
  dia?: number;
}

/** Tempo del dictado (negras por minuto): despacio, para poder seguirlo. */
const TEMPO = 70;
/** Mínimo de notas del día para usarlas; con menos, Do mayor de Do4 a Do5. */
const MINIMO_NOTAS = 5;
/** Escuchas que pide el talento «Dictado» (dos). */
const ESCUCHAS_META = 2;

/** Clases de un botón de opción según esté elegido o no (igual que en el metrónomo). */
const claseOpcion = (activa: boolean) =>
  `min-h-11 min-w-11 rounded-[3px] border px-3 py-2 text-sm font-semibold transition-colors disabled:opacity-40 ${
    activa ? "border-acento bg-acento-suave text-acento-claro" : "border-borde text-tenue hover:border-borde-fuerte hover:text-texto"
  }`;

/**
 * @component Dictado (isla: `client:load` en su página; dentro de `PanelHerramienta` en la misión)
 * Dictado melódico: suena una melodía corta en negras (solo alturas: el ritmo, más adelante)
 * y la escribes pulsando sus notas; se te da la primera. Lo que escribes se dibuja en el
 * pentagrama mientras tanto y puedes oírlo para compararlo. «Comprobar» marca nota a nota
 * qué acertaste y enseña la melodía real. Cuenta cuántas veces la escuchaste: la meta del
 * talento «Dictado» es escribirla con dos escuchas.
 *
 * La melodía sale de `melodiaPrimeraVista` (`soloNegras`) con las notas del día o, fuera
 * del plan, con el rango elegido.
 *
 * Accesibilidad: los botones de nota llevan su nombre con octava; el resultado se anuncia
 * (`aria-live`); el pentagrama es una ayuda visual: lo escrito también va en texto.
 */
export default function Dictado({ compases: compasesIniciales = 2, dia }: Props) {
  const papelTuyo = useRef<HTMLDivElement>(null);
  const papelReal = useRef<HTMLDivElement>(null);
  const sonido = useRef<Sonando | undefined>(undefined);

  const compases = useSignal(compasesIniciales);
  const rango = useSignal(0);
  const melodia = useSignal<Melodia | null>(null);
  const tuyas = useSignal<number[]>([]);
  const escuchas = useSignal(0);
  const comprobado = useSignal(false);
  const cargando = useSignal(false);
  const error = useSignal("");
  const anuncio = useSignal("");

  const delDia = dia !== undefined ? [...notasHastaDia(dia)] : [];
  const notas = delDia.length >= MINIMO_NOTAS ? delDia : dia !== undefined ? NOTAS_DO_MAYOR : RANGOS_PRACTICA[rango.value].notas;

  const real = useComputed(() => melodia.value?.compases.flat().map((n) => n.midi) ?? []);
  const bemoles = useComputed(() => melodia.value?.armadura === "F");
  const aciertos = useComputed(() => tuyas.value.filter((n, i) => n === real.value[i]).length);

  async function sonar(abc: string, cuenta: boolean) {
    sonido.current?.parar();
    error.value = "";
    cargando.value = true;
    try {
      sonido.current = await tocarAbc(abc, TEMPO);
      if (cuenta) escuchas.value++;
    } catch (e) {
      console.error("[Dictado]", e);
      error.value = "No se pudo cargar el sonido. ¿Tienes conexión a internet?";
    } finally {
      cargando.value = false;
    }
  }

  function nuevo() {
    const m = melodiaPrimeraVista(azar(Date.now()), { notas, compases: compases.value, compas: "4/4", tempo: TEMPO, corcheas: false, soloNegras: true });
    melodia.value = m;
    // La primera nota se da: es la referencia desde la que se mide lo demás.
    tuyas.value = [m.compases[0][0].midi];
    escuchas.value = 0;
    comprobado.value = false;
    anuncio.value = `Dictado nuevo en ${m.tonalidad}: ${real.value.length} notas. Empieza en ${nombreDeNota(tuyas.value[0], bemoles.value)}.`;
    void sonar(m.abc, true);
  }

  function escribir(n: number) {
    if (!melodia.value || comprobado.value || tuyas.value.length >= real.value.length) return;
    tuyas.value = [...tuyas.value, n];
  }

  function borrar() {
    if (tuyas.value.length > 1 && !comprobado.value) tuyas.value = tuyas.value.slice(0, -1);
  }

  function comprobar() {
    comprobado.value = true;
    anuncio.value = `${aciertos.value} de ${real.value.length} notas bien, con ${escuchas.value} escuchas.`;
  }

  // Lo que escribes, en el pentagrama, a cada nota; la melodía real, al comprobar.
  useEffect(() => {
    const m = melodia.value;
    if (!m) return;
    void cargarAbcjs().then((abcjs) => {
      if (papelTuyo.current) abcjs.renderAbc(papelTuyo.current, abcDeNegras(tuyas.value, m.armadura), { responsive: "resize", staffwidth: 420 });
      papelTuyo.current?.querySelector("svg")?.setAttribute("aria-hidden", "true");
      if (comprobado.value && papelReal.current) {
        abcjs.renderAbc(papelReal.current, abcDeNegras(real.value, m.armadura), { responsive: "resize", staffwidth: 420 });
        papelReal.current.querySelector("svg")?.setAttribute("aria-hidden", "true");
      }
    });
  }, [tuyas.value, comprobado.value, melodia.value]);

  useEffect(() => () => sonido.current?.parar(), []);

  const m = melodia.value;
  const completo = m && tuyas.value.length === real.value.length;
  const nombre = (n: number) => nombreDeNota(n, bemoles.value);

  return (
    <div class="grid gap-5">
      <p class="sr-only" aria-live="polite">
        {anuncio.value}
      </p>

      <ol class="grid list-inside list-decimal gap-1 text-sm text-tenue">
        <li>Escucha la melodía (todas son negras) y cántala.</li>
        <li>Escribe sus notas con los botones; la primera ya está puesta.</li>
        <li>Compruébala. Meta: acertarla escuchándola {ESCUCHAS_META} veces.</li>
      </ol>

      <div class="flex flex-wrap gap-6">
        <fieldset>
          <legend class="mb-1 text-sm text-tenue">Compases</legend>
          <div class="flex gap-2">
            {[1, 2, 3, 4].map((c) => (
              <button type="button" aria-pressed={compases.value === c} onClick={() => (compases.value = c)} class={claseOpcion(compases.value === c)}>
                {c}
              </button>
            ))}
          </div>
        </fieldset>
        {dia === undefined && (
          <fieldset>
            <legend class="mb-1 text-sm text-tenue">Notas</legend>
            <div class="flex flex-wrap gap-2">
              {RANGOS_PRACTICA.map((r, i) => (
                <button type="button" aria-pressed={rango.value === i} onClick={() => (rango.value = i)} class={claseOpcion(rango.value === i)}>
                  {r.nombre}
                </button>
              ))}
            </div>
          </fieldset>
        )}
      </div>

      <div class="flex flex-wrap justify-center gap-2">
        <button type="button" onClick={nuevo} disabled={cargando.value} class="boton min-w-40 justify-center py-3">
          <Shuffle size={18} aria-hidden="true" /> {m ? "Otro dictado" : "Empezar"}
        </button>
        {m && (
          <button type="button" onClick={() => void sonar(m.abc, !comprobado.value)} disabled={cargando.value} class="boton-borde min-w-40 justify-center py-3">
            <Headphones size={18} aria-hidden="true" /> {cargando.value ? "Cargando…" : "Escuchar"}
          </button>
        )}
      </div>
      {m && (
        <p class="text-center font-mono text-sm tabular-nums text-tenue">
          {m.tonalidad} · {real.value.length} notas · {escuchas.value} {escuchas.value === 1 ? "escucha" : "escuchas"}
        </p>
      )}
      {error.value && (
        <p role="alert" class="text-center text-sm text-peligro">
          {error.value}
        </p>
      )}

      {m && (
        <>
          <div>
            <p class="eyebrow mb-2">Lo que escribiste</p>
            <div class="rounded-md border border-borde bg-fondo px-3" role="img" aria-label={`Tus notas: ${tuyas.value.map(nombre).join(", ")}`}>
              <div ref={papelTuyo} class="text-texto [&_svg]:w-full" />
            </div>
            <p class="mt-1 font-mono text-xs text-tenue">
              {tuyas.value.length} / {real.value.length}: {tuyas.value.map(nombre).join(" ")}
            </p>
          </div>

          {!comprobado.value && (
            <div>
              <div class="grid grid-cols-4 gap-2 sm:grid-cols-6">
                {m.escala.map((n) => (
                  <button type="button" onClick={() => escribir(n)} disabled={!!completo} class="min-h-12 rounded-[3px] border border-borde bg-superficie font-mono text-sm font-semibold hover:border-acento hover:text-acento-claro disabled:opacity-40">
                    {nombre(n)}
                  </button>
                ))}
              </div>
              <div class="mt-3 flex flex-wrap justify-center gap-2">
                <button type="button" onClick={borrar} disabled={tuyas.value.length <= 1} class={claseOpcion(false)}>
                  <Delete size={15} class="mr-1 inline" aria-hidden="true" /> Borrar la última
                </button>
                <button type="button" onClick={() => void sonar(abcDeNegras(tuyas.value, m.armadura), false)} disabled={cargando.value} class={claseOpcion(false)}>
                  <Play size={14} class="mr-1 inline" aria-hidden="true" /> Oír lo tuyo
                </button>
                <button type="button" onClick={comprobar} disabled={!completo} class="boton">
                  <Check size={16} aria-hidden="true" /> Comprobar
                </button>
              </div>
            </div>
          )}

          {comprobado.value && (
            <div class="grid gap-3 border-t border-borde pt-5">
              <p class={`text-lg font-semibold ${aciertos.value === real.value.length ? "text-exito" : ""}`} role="status">
                {aciertos.value} de {real.value.length} notas bien, con {escuchas.value} {escuchas.value === 1 ? "escucha" : "escuchas"}.
                {aciertos.value === real.value.length && escuchas.value <= ESCUCHAS_META ? " ¡Perfecto!" : ""}
              </p>
              <ol class="flex flex-wrap gap-1.5 font-mono text-sm" aria-label="Nota a nota">
                {real.value.map((n, i) => (
                  <li class={`rounded-[3px] border px-2 py-1 ${tuyas.value[i] === n ? "border-exito/40 text-exito" : "border-peligro/60 text-peligro"}`}>
                    {tuyas.value[i] === n ? nombre(n) : `${nombre(tuyas.value[i])} → ${nombre(n)}`}
                  </li>
                ))}
              </ol>
              <p class="eyebrow">La melodía</p>
              <div class="rounded-md border border-borde bg-fondo px-3" role="img" aria-label={`La melodía: ${real.value.map(nombre).join(", ")}`}>
                <div ref={papelReal} class="text-texto [&_svg]:w-full" />
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
