import { LLAVES, describirDigitacion, type Digitacion, type Llave } from "@/lib/digitaciones";

interface Props {
  /** La digitación a dibujar. */
  digitacion: Digitacion;
  /** Enseñar el consejo de la nota debajo. Por defecto, sí. */
  conConsejo?: boolean;
  /** Clases extra del contenedor. */
  class?: string;
}

const LLAVES_ORDEN = Object.keys(LLAVES) as Llave[];

/**
 * @component FlautaDigitacion (sin estado: se pinta en el servidor en `/herramientas/digitaciones`
 * y dentro de la isla `Partitura` al tocar una nota)
 * Dibujo de la flauta vista de frente, con la boquilla a la izquierda: las llaves pulsadas,
 * llenas; las abiertas, solo con borde. Los pulgares van debajo del tubo, como se tocan por
 * detrás. Debajo, la digitación en palabras y su consejo.
 *
 * Accesibilidad: el dibujo es `role="img"` con la digitación entera en `aria-label`; el texto
 * de debajo dice lo mismo para quien lo lee.
 */
export default function FlautaDigitacion({ digitacion, conConsejo = true, class: clase = "" }: Props) {
  const texto = describirDigitacion(digitacion.llaves);
  return (
    <figure class={clase}>
      <svg viewBox="0 0 360 110" role="img" aria-label={`Digitación de ${digitacion.nota}: ${texto}`} class="w-full">
        {/* Tubo, boquilla y separación cabeza / cuerpo / pie */}
        <rect x="6" y="48" width="348" height="18" rx="9" class="fill-superficie stroke-borde-fuerte" stroke-width="1.5" />
        <ellipse cx="34" cy="57" rx="7" ry="4" class="fill-fondo stroke-borde-fuerte" />
        <line x1="66" y1="48" x2="66" y2="66" class="stroke-borde-fuerte" />
        <line x1="306" y1="48" x2="306" y2="66" class="stroke-borde-fuerte" />
        <text x="128" y="14" text-anchor="middle" class="fill-tenue font-mono text-[9px] uppercase">mano izquierda</text>
        <text x="256" y="14" text-anchor="middle" class="fill-tenue font-mono text-[9px] uppercase">mano derecha</text>
        <text x="88" y="104" text-anchor="middle" class="fill-tenue font-mono text-[8px] uppercase">pulgar (detrás)</text>
        {LLAVES_ORDEN.map((l) => {
          const { x, y, r } = LLAVES[l];
          const pulsada = digitacion.llaves.includes(l);
          return <circle cx={x} cy={y} r={r} stroke-width="2" class={pulsada ? "fill-acento stroke-acento" : "fill-fondo stroke-tenue"} />;
        })}
      </svg>
      <figcaption class="mt-2 text-sm">
        <span class="text-tenue">Pulsas: </span>
        {texto}.{conConsejo && digitacion.consejo && <span class="mt-1 block text-tenue">{digitacion.consejo}</span>}
      </figcaption>
    </figure>
  );
}
