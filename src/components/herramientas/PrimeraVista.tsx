import { useComputed, useSignal } from "@preact/signals";
import { Shuffle } from "lucide-preact";
import Partitura from "@/components/melodias/Partitura";
import { NOTAS_DO_MAYOR, azar, melodiaPrimeraVista } from "@/lib/ejercicios";
import { detallesDeAbc, midiDeNota, notasHastaDia } from "@/lib/notas";

interface Props {
  /** Compases de la melodía (2 a 8). Por defecto, 4. */
  compases?: number;
  /** Tempo de la partitura (negras por minuto). Por defecto, 60. */
  tempo?: number;
  /** Compás. Por defecto, 4/4. */
  compas?: "3/4" | "4/4";
  /**
   * Día del plan (lo pasa la misión): la melodía usa solo las notas que ya tocas ese día y
   * lleva corcheas desde el día 40. Sin él, se eligen en pantalla.
   */
  dia?: number;
  /** Nivel del título de la partitura: 3 dentro del panel (por defecto), 2 en su página. */
  nivelTitulo?: 2 | 3;
}

/** Notas para elegir en la página suelta (todas las del rango: la tonalidad las filtra). */
const RANGOS = [
  { nombre: "Do4–Do5 (para cantar)", notas: NOTAS_DO_MAYOR },
  { nombre: "Re4–Re5", desde: "Re4", hasta: "Re5" },
  { nombre: "Re4–La5", desde: "Re4", hasta: "La5" },
] as const;

/** Día desde el que las melodías llevan corcheas (ya hay soltura con negras y blancas). */
const DIA_CORCHEAS = 40;
/** Mínimo de notas del día para usarlas; con menos, Do mayor de Do4 a Do5. */
const MINIMO_NOTAS = 5;

const notasDeRango = (r: (typeof RANGOS)[number]): readonly number[] =>
  "notas" in r ? r.notas : Array.from({ length: midiDeNota(r.hasta) - midiDeNota(r.desde) + 1 }, (_, i) => midiDeNota(r.desde) + i);

/** Clases de un botón de opción según esté elegido o no (igual que en el metrónomo). */
const claseOpcion = (activa: boolean) =>
  `min-h-11 min-w-11 rounded-[3px] border px-3 py-2 text-sm font-semibold transition-colors ${
    activa ? "border-acento bg-acento-suave text-acento-claro" : "border-borde text-tenue hover:border-borde-fuerte hover:text-texto"
  }`;

/**
 * @component PrimeraVista (isla: `client:load` en su página; dentro de `PanelHerramienta` en la misión)
 * Una melodía nueva cada vez (`melodiaPrimeraVista`) para leer a primera vista: se lee, se
 * toca (o se canta con el nombre de las notas) sin pararse y luego se escucha para
 * comprobarla. Se dibuja y suena con `Partitura`, así que también tiene trozos en bucle,
 * metrónomo y transportar.
 *
 * Desde la misión usa solo las notas que ya tocas ese día (`notasHastaDia`); si aún son
 * menos de 5, Do mayor de Do4 a Do5, que sirve para cantar. La semilla de cada melodía se
 * enseña: con ella se puede repetir la misma.
 *
 * Accesibilidad: los ajustes usan `aria-pressed`; la partitura nueva se anuncia
 * (`aria-live`) con su tonalidad.
 */
export default function PrimeraVista({ compases: compasesIniciales = 4, tempo = 60, compas: compasInicial = "4/4", dia, nivelTitulo = 3 }: Props) {
  // La semilla se elige al pulsar (no al pintar en el servidor, que daría otra al hidratar).
  const semilla = useSignal<number | null>(null);
  const compases = useSignal(compasesIniciales);
  const compas = useSignal(compasInicial);
  const rango = useSignal(0);
  const corcheas = useSignal(dia === undefined || dia >= DIA_CORCHEAS);

  const delDia = dia !== undefined ? [...notasHastaDia(dia)] : [];
  const usaDelDia = delDia.length >= MINIMO_NOTAS;
  const notas = useComputed(() => (usaDelDia ? delDia : dia !== undefined ? NOTAS_DO_MAYOR : notasDeRango(RANGOS[rango.value])));

  const melodia = useComputed(() =>
    semilla.value === null
      ? null
      : melodiaPrimeraVista(azar(semilla.value), { notas: notas.value, compases: compases.value, compas: compas.value, tempo, corcheas: corcheas.value }),
  );

  const otra = () => (semilla.value = Math.floor(Math.random() * 100_000));

  return (
    <div class="grid gap-5">
      <ol class="grid list-inside list-decimal gap-1 text-sm text-tenue">
        <li>Léela entera sin tocar: tonalidad, compás, dónde sube y dónde baja.</li>
        <li>Tócala (o cántala con el nombre de las notas) a ♩ = {tempo} sin pararte, aunque falles.</li>
        <li>Pulsa «Escuchar» para comprobarla. Luego, otra.</li>
      </ol>

      <div class="flex flex-wrap gap-6">
        <fieldset>
          <legend class="mb-1 text-sm text-tenue">Compases</legend>
          <div class="flex gap-2">
            {[4, 8].map((c) => (
              <button type="button" aria-pressed={compases.value === c} onClick={() => (compases.value = c)} class={claseOpcion(compases.value === c)}>
                {c}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend class="mb-1 text-sm text-tenue">Compás</legend>
          <div class="flex gap-2">
            {(["4/4", "3/4"] as const).map((c) => (
              <button type="button" aria-pressed={compas.value === c} onClick={() => (compas.value = c)} class={claseOpcion(compas.value === c)}>
                {c}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend class="mb-1 text-sm text-tenue">Ritmo</legend>
          <button type="button" aria-pressed={corcheas.value} onClick={() => (corcheas.value = !corcheas.value)} class={claseOpcion(corcheas.value)}>
            Con corcheas
          </button>
        </fieldset>
      </div>

      {dia === undefined ? (
        <fieldset>
          <legend class="mb-1 text-sm text-tenue">Notas</legend>
          <div class="flex flex-wrap gap-2">
            {RANGOS.map((r, i) => (
              <button type="button" aria-pressed={rango.value === i} onClick={() => (rango.value = i)} class={claseOpcion(rango.value === i)}>
                {r.nombre}
              </button>
            ))}
          </div>
        </fieldset>
      ) : (
        <p class="text-sm text-tenue">
          {usaDelDia ? `Solo con las notas que ya tocas el día ${dia}.` : "Aún tocas pocas notas: Do mayor de Do4 a Do5, para cantarla."}
        </p>
      )}

      <div class="grid justify-items-center">
        <button type="button" onClick={otra} class="boton min-w-44 justify-center py-4 text-base">
          <Shuffle size={18} aria-hidden="true" /> {melodia.value ? "Otra melodía" : "Melodía nueva"}
        </button>
      </div>

      <p class="sr-only" aria-live="polite">
        {melodia.value ? `Melodía nueva en ${melodia.value.tonalidad}.` : ""}
      </p>

      {melodia.value && (
        <Partitura
          key={`${semilla.value}-${compases.value}-${compas.value}-${corcheas.value}-${rango.value}`}
          id="primera-vista"
          titulo="Melodía nueva"
          origen={`Generada al azar · n.º ${semilla.value}`}
          etiqueta="Primera vista"
          detalles={detallesDeAbc(melodia.value.abc)}
          abc={melodia.value.abc}
          nivelTitulo={nivelTitulo}
        />
      )}
    </div>
  );
}
