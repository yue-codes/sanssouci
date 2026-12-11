import type { ComponentType } from "preact";
import { useSignal } from "@preact/signals";
import { useId, useRef } from "preact/hooks";
import { Activity, BookOpen, Ear, ListMusic, Mic, Music, PenLine, Timer, X } from "lucide-preact";
import { HERRAMIENTAS_LISTAS, NOMBRE_HERRAMIENTA, detalleHerramienta, type Herramienta, type TipoHerramienta } from "@/lib/herramientas";

interface Props {
  /** La herramienta del bloque, con sus ajustes. */
  herramienta: Herramienta;
  /** Día del plan del bloque (la grabadora lo guarda con la toma). Sin él: semana 0 o rutina. */
  dia?: number;
}

/**
 * Cómo se carga cada herramienta y qué props recibe de sus ajustes. Cada una se descarga
 * al abrirla (`import()`), no con la misión: así la página de cada día no pesa más.
 * Crece con cada paso de la fase 9.
 */
const CARGAR: Partial<Record<TipoHerramienta, (h: Herramienta, dia?: number) => Promise<{ Componente: ComponentType<any>; props: object }>>> = {
  metronomo: async (h) => {
    const { default: Componente } = await import("./Metronomo");
    return { Componente, props: h.tipo === "metronomo" ? { bpm: h.bpm, compas: h.compas, subdivision: h.subdivision } : {} };
  },
  afinador: async (h) => {
    const { default: Componente } = await import("./Afinador");
    return { Componente, props: h.tipo === "afinador" ? { modo: h.modo, segundos: h.segundos, tolerancia: h.tolerancia, logro: h.logro } : {} };
  },
  grabadora: async (h, dia) => {
    const { default: Componente } = await import("./Grabadora");
    return { Componente, props: h.tipo === "grabadora" ? { modo: h.modo, etiqueta: h.etiqueta, compararCon: h.compararCon, dia } : {} };
  },
  lectura: async (h) => {
    const { default: Componente } = await import("./LectorNotas");
    return { Componente, props: h.tipo === "lectura" ? { desde: h.desde, hasta: h.hasta, cantidad: h.cantidad, segundos: h.segundos, logro: h.logro } : {} };
  },
  "primera-vista": async (h, dia) => {
    const { default: Componente } = await import("./PrimeraVista");
    return { Componente, props: h.tipo === "primera-vista" ? { compases: h.compases, tempo: h.tempo, compas: h.compas, dia } : {} };
  },
  intervalos: async (h) => {
    const { default: Componente } = await import("./Intervalos");
    return { Componente, props: h.tipo === "intervalos" ? { intervalos: h.intervalos, direccion: h.direccion, logro: h.logro } : {} };
  },
  dictado: async (h, dia) => {
    const { default: Componente } = await import("./Dictado");
    return { Componente, props: h.tipo === "dictado" ? { compases: h.compases, dia } : {} };
  },
  editor: async () => {
    const { default: Componente } = await import("./EditorAbc");
    return { Componente, props: {} };
  },
};

/** Icono del botón de cada herramienta (el del metrónomo, para las que no tengan uno). */
const ICONO: Partial<Record<TipoHerramienta, typeof Timer>> = { metronomo: Timer, afinador: Activity, grabadora: Mic, lectura: BookOpen, "primera-vista": Music, intervalos: Ear, dictado: ListMusic, editor: PenLine };

/**
 * @component PanelHerramienta (dentro de la isla `MisionDelDia`)
 * El botón «Abrir metrónomo (♩ = 60)» o «Abrir afinador» de un bloque y el panel (`<dialog>`) donde se abre la
 * herramienta ya preparada con los ajustes del bloque. En el teléfono ocupa toda la pantalla.
 * Al cerrarlo, la herramienta se desmonta (y para su sonido; la grabadora guarda la toma en curso). No pinta nada si la herramienta
 * aún no está construida (`HERRAMIENTAS_LISTAS`).
 *
 * Accesibilidad: `<dialog>` modal nativo (atrapa el foco y se cierra con Esc), con título
 * (`aria-labelledby`) y botón de cerrar con etiqueta.
 */
export default function PanelHerramienta({ herramienta, dia }: Props) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const contenido = useSignal<{ Componente: ComponentType<any>; props: object } | null>(null);
  const error = useSignal(false);
  // useId: el mismo id al pintar en el servidor y al hidratar (Math.random daría dos distintos).
  const idTitulo = useId();
  if (!HERRAMIENTAS_LISTAS.includes(herramienta.tipo) || !CARGAR[herramienta.tipo]) return null;

  const nombre = NOMBRE_HERRAMIENTA[herramienta.tipo];
  const detalle = detalleHerramienta(herramienta);
  const Icono = ICONO[herramienta.tipo] ?? Timer;

  async function abrir() {
    dialogo.current?.showModal();
    try {
      contenido.value = await CARGAR[herramienta.tipo]!(herramienta, dia);
    } catch (e) {
      console.error("[PanelHerramienta]", e);
      error.value = true;
    }
  }

  const cerrar = () => dialogo.current?.close();

  return (
    <>
      <button type="button" onClick={abrir} class="mt-3 inline-flex min-h-11 items-center gap-2 rounded-[3px] border border-acento/40 bg-acento-suave/40 px-3 py-2 text-sm font-semibold text-acento-claro hover:border-acento">
        <Icono size={15} aria-hidden="true" /> Abrir {nombre.toLowerCase()}
        {detalle && <span class="font-mono text-xs font-normal text-tenue">{detalle}</span>}
      </button>

      <dialog
        ref={dialogo}
        aria-labelledby={idTitulo}
        onClose={() => {
          contenido.value = null;
          error.value = false;
        }}
        class="m-auto w-full max-w-xl rounded-md border border-borde bg-fondo p-0 text-texto backdrop:bg-fondo/80 backdrop:backdrop-blur-sm max-sm:h-dvh max-sm:max-h-none max-sm:max-w-none max-sm:rounded-none"
      >
        <div class="flex items-center justify-between gap-4 border-b border-borde px-5 py-3">
          <h2 id={idTitulo} class="text-2xl">{nombre}</h2>
          <button type="button" onClick={cerrar} class="grid size-11 place-items-center rounded-[3px] text-tenue hover:bg-superficie hover:text-texto" aria-label={`Cerrar ${nombre.toLowerCase()}`}>
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        <div class="p-5 sm:p-7">
          {error.value ? (
            <p role="alert" class="text-peligro">No se pudo abrir la herramienta. ¿Tienes conexión?</p>
          ) : contenido.value ? (
            <contenido.value.Componente {...contenido.value.props} />
          ) : (
            <p class="text-tenue">Abriendo…</p>
          )}
        </div>
      </dialog>
    </>
  );
}
