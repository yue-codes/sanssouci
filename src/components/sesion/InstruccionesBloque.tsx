/**
 * @file Las instrucciones de un bloque de la sesión: qué se hace, los pasos en orden,
 * cuándo está hecho y la explicación de los métodos que nombra («Trozos»…).
 */
import { Flag } from "lucide-preact";
import { metodosCitados } from "@/lib/metodos";

interface Props {
  /** Qué se hace y para qué. */
  actividad: string;
  /** Pasos en orden (opcional en los datos antiguos de la rutina). */
  pasos?: string[];
  /** Cuándo está hecho, sin el «Listo cuando». */
  meta?: string;
  /** El bloque ya está hecho: el texto se tacha y se apaga. */
  hecho?: boolean;
}

/**
 * @component InstruccionesBloque (no es isla por sí sola: la pinta `MisionDelDia`)
 * Los métodos se explican en un `<details>` cerrado, para que quien ya los conoce no
 * tenga que leerlos cada día y quien no, los tenga a un clic.
 */
export default function InstruccionesBloque({ actividad, pasos, meta, hecho = false }: Props) {
  const metodos = metodosCitados([actividad, ...(pasos ?? [])]);
  const tachado = hecho ? "text-tenue line-through decoration-exito/60" : "";
  return (
    <div class="mt-1.5">
      <p class={`leading-relaxed ${tachado}`}>{actividad}</p>
      {pasos && (
        <ol class={`mt-2.5 list-decimal space-y-1.5 pl-5 leading-relaxed marker:font-mono marker:text-sm marker:text-acento ${tachado}`}>
          {pasos.map((p) => (
            <li class="pl-1">{p}</li>
          ))}
        </ol>
      )}
      {meta && (
        <p class={`mt-3 flex gap-2 rounded-sm border-l-2 border-exito/70 bg-exito/5 py-1.5 pr-2 pl-3 text-sm leading-relaxed ${hecho ? "text-tenue" : ""}`}>
          <Flag size={14} class="mt-1 shrink-0 text-exito" aria-hidden="true" />
          <span>
            <strong class="font-semibold text-exito">Listo cuando:</strong> {meta}
          </span>
        </p>
      )}
      {metodos.length > 0 && !hecho && (
        <details class="group mt-3 text-sm">
          <summary class="cursor-pointer font-semibold text-acento hover:text-acento-claro focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acento">
            ¿Cómo se hace? {metodos.map((m) => `«${m.nombre}»`).join(", ")}
          </summary>
          <dl class="mt-2 space-y-2 border-l border-borde pl-3">
            {metodos.map((m) => (
              <div>
                <dt class="font-semibold">{m.nombre}</dt>
                <dd class="leading-relaxed text-tenue">{m.explicacion}</dd>
              </div>
            ))}
          </dl>
        </details>
      )}
    </div>
  );
}
