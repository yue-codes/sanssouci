import { useSignal } from "@preact/signals";
import { useEffect, useErrorBoundary, useId, useRef } from "preact/hooks";
import type { ComponentProps } from "preact";
import { Download, FilePlus, Trash2 } from "lucide-preact";
import Partitura from "@/components/melodias/Partitura";
import { cargarAbcjs } from "@/lib/cargar-abcjs";
import {
  PLANTILLA_ABC,
  TECLAS_FIGURAS,
  TECLAS_NOTAS,
  archivoDeBorrador,
  guardarBorradores,
  insertarEn,
  leerBorradores,
  tituloDeBorrador,
  type Borrador,
  type Tecla,
} from "@/lib/borradores";
import { detallesDeAbc } from "@/lib/notas";

interface Props {
  /** Nivel del título de la partitura: 3 dentro del panel (por defecto), 2 en su página. */
  nivelTitulo?: 2 | 3;
}

/** Espera tras la última tecla antes de volver a dibujar (ms): dibujar en cada tecla cansa la vista. */
const ESPERA_DIBUJO = 700;

/** Clases de un botón de la paleta o de opción. */
const claseOpcion = (activa: boolean) =>
  `min-h-11 min-w-11 rounded-[3px] border px-2.5 py-2 text-sm font-semibold transition-colors ${
    activa ? "border-acento bg-acento-suave text-acento-claro" : "border-borde text-tenue hover:border-borde-fuerte hover:text-texto"
  }`;

/** Los avisos de abcjs vienen con HTML (subrayados): se dejan en texto. */
const sinHtml = (s: string) => s.replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ");

/**
 * @component EditorAbc (isla: `client:load` en su página; dentro de `PanelHerramienta` en la misión)
 * El editor de transcripción: escribes en ABC (a mano o con la paleta de notas y figuras) y
 * la partitura se dibuja y suena al poco de dejar de escribir, para compararla con lo que
 * oyes. Debajo, `Partitura`, con su tempo, bucles y transportar. abcjs avisa de lo que no
 * entiende (compases que no cuadran, notas mal escritas).
 *
 * Los borradores se guardan solos en el navegador (`localStorage`) y se descargan en `.abc`
 * (MuseScore no abre ABC sin un complemento: para pasarlo allí, cópialo a mano o usa un
 * conversor). Una guía corta de ABC va plegada al final.
 *
 * Accesibilidad: el texto es un `<textarea>` con su etiqueta; cada botón de la paleta tiene
 * nombre completo; los avisos de abcjs van en texto (`role="status"`); borrar pide una
 * segunda pulsación (sin `confirm()`).
 */
export default function EditorAbc({ nivelTitulo = 3 }: Props) {
  const area = useRef<HTMLTextAreaElement>(null);
  const espera = useRef(0);
  const idTexto = useId();

  const borradores = useSignal<Borrador[]>([]);
  const actual = useSignal<string | null>(null);
  const texto = useSignal(PLANTILLA_ABC);
  const dibujado = useSignal(PLANTILLA_ABC);
  const avisos = useSignal<string[]>([]);
  const porBorrar = useSignal(false);
  const sinGuardar = useSignal(false);

  /** Guarda el texto en el borrador abierto (o crea uno) y programa el dibujo. */
  function cambiar(nuevo: string) {
    texto.value = nuevo;
    const id = actual.value ?? crypto.randomUUID();
    actual.value = id;
    const resto = borradores.value.filter((b) => b.id !== id);
    borradores.value = [{ id, abc: nuevo, cambiado: Date.now() }, ...resto];
    sinGuardar.value = !guardarBorradores(borradores.value);
    clearTimeout(espera.current);
    espera.current = window.setTimeout(() => (dibujado.value = nuevo), ESPERA_DIBUJO);
  }

  function abrir(b: Borrador) {
    actual.value = b.id;
    texto.value = b.abc;
    dibujado.value = b.abc;
    porBorrar.value = false;
  }

  function nuevo() {
    actual.value = null;
    texto.value = PLANTILLA_ABC;
    dibujado.value = PLANTILLA_ABC;
    porBorrar.value = false;
    area.current?.focus();
  }

  function borrar() {
    if (!porBorrar.value) {
      porBorrar.value = true;
      return;
    }
    borradores.value = borradores.value.filter((b) => b.id !== actual.value);
    guardarBorradores(borradores.value);
    const siguiente = borradores.value[0];
    if (siguiente) abrir(siguiente);
    else nuevo();
  }

  function descargar() {
    const enlace = document.createElement("a");
    enlace.href = URL.createObjectURL(new Blob([texto.value], { type: "text/vnd.abc;charset=utf-8" }));
    enlace.download = archivoDeBorrador(texto.value);
    enlace.click();
    setTimeout(() => URL.revokeObjectURL(enlace.href), 60_000);
  }

  /** Escribe lo de un botón donde está el cursor y devuelve el foco al texto. */
  function teclear(t: Tecla) {
    const el = area.current;
    const inicio = el?.selectionStart ?? texto.value.length;
    const fin = el?.selectionEnd ?? inicio;
    const { texto: nuevoTexto, cursor } = insertarEn(texto.value, inicio, fin, t.abc);
    cambiar(nuevoTexto);
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(cursor, cursor);
    });
  }

  // Al montar: abre el borrador más reciente.
  useEffect(() => {
    borradores.value = leerBorradores();
    if (borradores.value[0]) abrir(borradores.value[0]);
    return () => clearTimeout(espera.current);
  }, []);

  // Avisos de abcjs sobre lo dibujado.
  useEffect(() => {
    let vigente = true;
    void cargarAbcjs().then((abcjs) => {
      const [t] = abcjs.parseOnly(dibujado.value);
      if (vigente) avisos.value = (t?.warnings ?? []).map(sinHtml).slice(0, 4);
    });
    return () => (vigente = false);
  }, [dibujado.value]);

  const tieneNotas = /^K:.*\n[\s\S]*[A-Ga-g]/m.test(dibujado.value);

  return (
    <div class="grid gap-5">
      {/* Borradores */}
      <div class="flex flex-wrap items-center gap-2">
        <label class="sr-only" for={`${idTexto}-borradores`}>
          Borrador
        </label>
        <select
          id={`${idTexto}-borradores`}
          value={actual.value ?? ""}
          onChange={(e) => {
            const b = borradores.value.find((x) => x.id === e.currentTarget.value);
            if (b) abrir(b);
          }}
          class="min-h-11 min-w-0 flex-1 rounded-[3px] border border-borde bg-fondo px-3 py-2 text-texto"
        >
          {actual.value === null && <option value="">Borrador nuevo (se guarda al escribir)</option>}
          {borradores.value.map((b) => (
            <option value={b.id}>{tituloDeBorrador(b.abc)}</option>
          ))}
        </select>
        <button type="button" onClick={nuevo} class={claseOpcion(false)}>
          <FilePlus size={15} class="mr-1 inline" aria-hidden="true" /> Nuevo
        </button>
        <button type="button" onClick={descargar} class={claseOpcion(false)}>
          <Download size={15} class="mr-1 inline" aria-hidden="true" /> .abc
          <span class="sr-only"> (descargar)</span>
        </button>
        {actual.value !== null && (
          <button type="button" onClick={borrar} onBlur={() => (porBorrar.value = false)} class={`${claseOpcion(false)} ${porBorrar.value ? "border-peligro! text-peligro!" : ""}`}>
            <Trash2 size={15} class="inline" aria-hidden="true" />
            {porBorrar.value ? " ¿Borrar?" : <span class="sr-only">Borrar este borrador</span>}
          </button>
        )}
      </div>

      {/* Texto */}
      <div>
        <label for={idTexto} class="mb-1 block text-sm text-tenue">
          Tu transcripción en ABC (se guarda sola en este navegador)
        </label>
        <textarea
          id={idTexto}
          ref={area}
          value={texto.value}
          onInput={(e) => cambiar(e.currentTarget.value)}
          rows={9}
          spellcheck={false}
          autocapitalize="off"
          autocomplete="off"
          class="w-full rounded-[3px] border border-borde bg-fondo p-3 font-mono text-sm leading-relaxed text-texto"
        />
        {sinGuardar.value && (
          <p role="alert" class="text-sm text-peligro">
            El navegador no deja guardar (¿modo privado?): descarga el .abc para no perderlo.
          </p>
        )}
      </div>

      {/* Paleta */}
      <div class="grid gap-2">
        <p class="text-xs text-tenue">Escribe donde está el cursor:</p>
        <div class="flex flex-wrap gap-1.5" role="group" aria-label="Notas">
          {TECLAS_NOTAS.map((t) => (
            <button type="button" onClick={() => teclear(t)} class={`${claseOpcion(false)} font-mono`}>
              {t.texto}
            </button>
          ))}
        </div>
        <div class="flex flex-wrap gap-1.5" role="group" aria-label="Figuras, alteraciones y barras">
          {TECLAS_FIGURAS.map((t) => (
            <button type="button" onClick={() => teclear(t)} class={claseOpcion(false)} aria-label={t.etiqueta} title={t.etiqueta}>
              {t.texto}
            </button>
          ))}
        </div>
      </div>

      {/* Avisos y partitura */}
      {avisos.value.length > 0 && (
        <div role="status" class="rounded-md border border-peligro/40 p-3 text-sm">
          <p class="font-semibold text-peligro">abcjs no entiende algo:</p>
          <ul class="mt-1 list-inside list-disc text-tenue">
            {avisos.value.map((a) => (
              <li>{a}</li>
            ))}
          </ul>
        </div>
      )}
      {tieneNotas ? (
        <PartituraSegura
          key={dibujado.value}
          id={`editor-${actual.value ?? "nuevo"}`}
          titulo={tituloDeBorrador(dibujado.value)}
          origen="Tu transcripción"
          etiqueta="Editor"
          detalles={detallesSeguros(dibujado.value)}
          abc={dibujado.value}
          nivelTitulo={nivelTitulo}
        />
      ) : (
        <p class="text-sm text-tenue">Escribe alguna nota debajo de la línea «K:» y aparecerá la partitura.</p>
      )}

      {/* Guía */}
      <details class="rounded-md border border-borde p-4 text-sm">
        <summary class="cursor-pointer font-semibold">Guía rápida de ABC</summary>
        <ul class="mt-3 grid list-inside list-disc gap-1.5 text-tenue">
          <li>
            <strong class="text-texto">Cabecera:</strong> <code>T:</code> título, <code>M:</code> compás, <code>L:1/8</code> la unidad (la corchea),{" "}
            <code>Q:1/4=80</code> tempo, <code>K:</code> tonalidad (<code>K:G</code> = Sol mayor, <code>K:Em</code> = Mi menor). <code>K:</code> va la última; la
            música, debajo.
          </li>
          <li>
            <strong class="text-texto">Notas:</strong> <code>C D E F G A B</code> = Do4–Si4; en minúscula, una octava más (<code>c</code> = Do5);{" "}
            <code>c'</code> = Do6; <code>B,</code> = Si3.
          </li>
          <li>
            <strong class="text-texto">Duración</strong> (con <code>L:1/8</code>): sin número, corchea; <code>2</code> negra; <code>3</code> negra con puntillo;{" "}
            <code>4</code> blanca; <code>8</code> redonda; <code>/</code> semicorchea. Ej.: <code>G2</code>.
          </li>
          <li>
            <strong class="text-texto">Alteraciones,</strong> antes de la nota: <code>^F</code> Fa#, <code>_B</code> Sib, <code>=F</code> becuadro. Duran todo el compás.
          </li>
          <li>
            <strong class="text-texto">Silencio:</strong> <code>z2</code> (de negra). <strong class="text-texto">Barras:</strong> <code>|</code>, final{" "}
            <code>|]</code>, repetición <code>|: … :|</code>.
          </li>
          <li>
            <strong class="text-texto">Corcheas unidas:</strong> escríbelas juntas (<code>GA</code>); con espacio (<code>G A</code>) salen sueltas.
          </li>
        </ul>
      </details>
    </div>
  );
}

/**
 * @component PartituraSegura (dentro de `EditorAbc`)
 * `Partitura` con una barrera de errores: con el ABC a medio escribir (una tonalidad que aún
 * no se entiende), un fallo al leerlo no tumba el editor; enseña un aviso y, con la próxima
 * versión del texto (`key` nueva), lo vuelve a intentar.
 */
function PartituraSegura(props: ComponentProps<typeof Partitura>) {
  const [error] = useErrorBoundary();
  if (error) return <p class="text-sm text-peligro">Aún no se puede dibujar: revisa la cabecera (sobre todo la línea «K:»).</p>;
  return <Partitura {...props} />;
}

/** El resumen de la partitura, sin romper el editor si el ABC está a medio escribir. */
function detallesSeguros(abc: string): string {
  try {
    return detallesDeAbc(abc);
  } catch {
    return "";
  }
}
