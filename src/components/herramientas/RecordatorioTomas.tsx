import { useSignal } from "@preact/signals";
import { useEffect } from "preact/hooks";
import { Headphones } from "lucide-preact";
import { cuandoSeGrabo, listarTomas, tomasSinEscuchar, type Toma } from "@/lib/tomas";

interface Props {
  /** Clases extra del contenedor (márgenes, fondo). */
  class?: string;
}

/**
 * @component RecordatorioTomas (isla: `client:idle` en el panel)
 * «Tienes una toma de ayer sin escuchar»: lee las tomas guardadas en este navegador y, si
 * alguna de antes de hoy no se ha escuchado, invita a escucharla antes de tocar. No pinta
 * nada si no hay ninguna (ni en el servidor, que no ve las tomas).
 *
 * Accesibilidad: es un aviso normal (no `role="alert"`): aparece al cargar, no por algo
 * que haya hecho la persona.
 */
export default function RecordatorioTomas({ class: clase = "" }: Props) {
  const pendientes = useSignal<Pick<Toma, "id" | "etiqueta" | "creada" | "dia">[]>([]);

  useEffect(() => {
    if (!("indexedDB" in window)) return;
    listarTomas()
      .then((tomas) => (pendientes.value = tomasSinEscuchar(tomas, Date.now())))
      .catch(() => {});
  }, []);

  const [ultima, ...resto] = pendientes.value;
  if (!ultima) return null;

  return (
    <a href="/herramientas/grabadora" class={`flex items-start gap-3 rounded-md border border-resalte/40 p-4 hover:border-resalte ${clase}`}>
      <Headphones size={18} class="mt-0.5 shrink-0 text-resalte" aria-hidden="true" />
      <span>
        <span class="block font-semibold">
          Tienes {resto.length ? `${resto.length + 1} tomas` : "una toma"} sin escuchar
        </span>
        <span class="block text-sm text-tenue">
          «{ultima.etiqueta}», de {cuandoSeGrabo(ultima.creada, Date.now())}
          {ultima.dia ? ` (día ${ultima.dia})` : ""}. Escúchala antes de tocar: con oídos frescos se oye lo que ayer no.
        </span>
      </span>
    </a>
  );
}
