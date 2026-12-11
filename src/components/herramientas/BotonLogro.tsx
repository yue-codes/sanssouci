import { useSignal } from "@preact/signals";
import { actions } from "astro:actions";
import { Trophy } from "lucide-preact";

interface Props {
  /** Id del talento (logro) que la prueba deja conseguir. */
  logro: string;
  /** Texto encima del botón («¿Pasaste ya todas las notas…?»). */
  texto: string;
}

/**
 * @component BotonLogro (dentro de las herramientas con prueba: `Afinador`, `LectorNotas`)
 * «Conseguir el talento»: cuando una herramienta comprueba el criterio de un talento, lo
 * ofrece; lo confirma la persona. Guarda con la acción `conseguirLogro` (necesita sesión;
 * si falta un requisito o no hay sesión, enseña el mensaje de la acción).
 *
 * Accesibilidad: el resultado se anuncia (`role="status"` o `role="alert"`).
 */
export default function BotonLogro({ logro, texto }: Props) {
  const estado = useSignal<"" | "guardando" | "hecho">("");
  const error = useSignal("");

  async function conseguir() {
    estado.value = "guardando";
    error.value = "";
    const { error: e } = await actions.conseguirLogro({ logro });
    if (e) {
      error.value = e.message;
      estado.value = "";
    } else {
      estado.value = "hecho";
    }
  }

  return (
    <div class="rounded-md border border-borde bg-superficie/60 p-4">
      {estado.value === "hecho" ? (
        <p class="flex items-center gap-2 font-semibold text-exito" role="status">
          <Trophy size={18} aria-hidden="true" /> Talento conseguido. Lo verás en el árbol.
        </p>
      ) : (
        <>
          <p class="text-sm text-tenue">{texto}</p>
          <button type="button" onClick={conseguir} disabled={estado.value === "guardando"} class="boton mt-3">
            <Trophy size={16} aria-hidden="true" /> {estado.value === "guardando" ? "Guardando…" : "Conseguir el talento"}
          </button>
          {error.value && (
            <p role="alert" class="mt-2 text-sm text-peligro">
              {error.value}
            </p>
          )}
        </>
      )}
    </div>
  );
}
