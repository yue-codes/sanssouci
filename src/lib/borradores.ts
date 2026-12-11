/**
 * @file Borradores del editor de transcripción (fase 9h): la plantilla, la paleta de
 * botones que escriben ABC y guardarlos en el navegador.
 *
 * Un borrador es texto ABC. Se guarda en `localStorage` (texto pequeño: unos pocos KB por
 * transcripción, de sobra dentro de los ~5 MB que da el navegador). Como las tomas de la
 * grabadora, **no se suben**: viven en este navegador y se descargan en `.abc`.
 *
 * Las funciones puras (plantilla, título, insertar) no tocan el navegador al importarse:
 * `pnpm probar` las prueba con Node. Sin imports, como `notas.ts`.
 */

/** Un borrador guardado. */
export interface Borrador {
  /** Identificador único. */
  id: string;
  /** La transcripción en ABC. */
  abc: string;
  /** Última vez que cambió (ms). */
  cambiado: number;
}

/**
 * Plantilla de un borrador nuevo: título, compás 4/4, la corchea como unidad (así una
 * negra es `2` y una blanca `4`), tempo y tonalidad. Lleva un compás de ejemplo para que
 * se vea cómo se escribe.
 */
export const PLANTILLA_ABC = "X:1\nT:Mi transcripción\nM:4/4\nL:1/8\nQ:1/4=80\nK:C\nC2 D2 E2 F2 | G4 G4 |]\n";

/** Un botón de la paleta: qué enseña y qué escribe. */
export interface Tecla {
  /** Lo que se ve en el botón. */
  texto: string;
  /** Lo que escribe en el ABC. */
  abc: string;
  /** Para el lector de pantalla, si `texto` no basta. */
  etiqueta?: string;
}

/** Notas de Do4 a Do6 (con `L:1/8`, cada una vale una corchea si no se le añade número). */
export const TECLAS_NOTAS: readonly Tecla[] = [
  ["Do4", "C"], ["Re4", "D"], ["Mi4", "E"], ["Fa4", "F"], ["Sol4", "G"], ["La4", "A"], ["Si4", "B"],
  ["Do5", "c"], ["Re5", "d"], ["Mi5", "e"], ["Fa5", "f"], ["Sol5", "g"], ["La5", "a"], ["Si5", "b"], ["Do6", "c'"],
].map(([texto, abc]) => ({ texto, abc }));

/** Duraciones (se escriben detrás de la nota) y lo demás que hace falta en un compás. */
export const TECLAS_FIGURAS: readonly Tecla[] = [
  { texto: "♪", abc: "", etiqueta: "Corchea (sin número)" },
  { texto: "♩", abc: "2", etiqueta: "Negra" },
  { texto: "♩.", abc: "3", etiqueta: "Negra con puntillo" },
  { texto: "𝅗𝅥", abc: "4", etiqueta: "Blanca" },
  { texto: "𝅗𝅥.", abc: "6", etiqueta: "Blanca con puntillo" },
  { texto: "𝅝", abc: "8", etiqueta: "Redonda" },
  { texto: "♯", abc: "^", etiqueta: "Sostenido (antes de la nota)" },
  { texto: "♭", abc: "_", etiqueta: "Bemol (antes de la nota)" },
  { texto: "silencio", abc: "z2", etiqueta: "Silencio de negra" },
  { texto: "|", abc: " | ", etiqueta: "Barra de compás" },
  { texto: "|]", abc: " |]", etiqueta: "Doble barra final" },
];

/**
 * Título de un borrador (su campo `T:`), o «Sin título».
 *
 * @example tituloDeBorrador("X:1\nT:Isabella\nK:C") // → "Isabella"
 */
export function tituloDeBorrador(abc: string): string {
  return /^T:(.*)$/m.exec(abc)?.[1].trim() || "Sin título";
}

/**
 * Escribe un trozo en el texto, en la posición del cursor (o en lugar de lo seleccionado).
 * Las notas se separan con un espacio de la anterior si hace falta, salvo duraciones y
 * alteraciones, que van pegadas.
 *
 * @param texto El ABC.
 * @param inicio Inicio de la selección.
 * @param fin Fin de la selección.
 * @param trozo Lo que se escribe.
 * @returns El texto nuevo y dónde queda el cursor.
 * @example insertarEn("C2", 2, 2, "D") // → { texto: "C2 D", cursor: 4 }
 */
export function insertarEn(texto: string, inicio: number, fin: number, trozo: string): { texto: string; cursor: number } {
  const antes = texto.slice(0, inicio);
  // Una nota (letra, silencio o la alteración que la precede) tras otra nota se separa con un
  // espacio, para que se lea mejor; lo que va detrás de una alteración, pegado.
  const esNota = /^[\^_A-Ga-gz]/.test(trozo);
  const pegada = /[A-Ga-gz',\d]$/.test(antes) && !/[\^_=]$/.test(antes);
  const escrito = esNota && pegada ? ` ${trozo}` : trozo;
  return { texto: antes + escrito + texto.slice(fin), cursor: inicio + escrito.length };
}

/** Nombre de un archivo `.abc` a partir del título. */
export function archivoDeBorrador(abc: string): string {
  return `${tituloDeBorrador(abc).replace(/[\\/:*?"<>|]+/g, " ").replace(/\s+/g, " ").trim() || "transcripcion"}.abc`;
}

// ─── Navegador ──────────────────────────────────────────────────────────────────────

const CLAVE = "sanssouci:borradores";

/** Los borradores guardados, del más reciente al más viejo. */
export function leerBorradores(): Borrador[] {
  try {
    const datos = JSON.parse(localStorage.getItem(CLAVE) ?? "[]");
    return Array.isArray(datos) ? datos.sort((a: Borrador, b: Borrador) => b.cambiado - a.cambiado) : [];
  } catch {
    return [];
  }
}

/**
 * Guarda todos los borradores.
 *
 * @returns `false` si el navegador no dejó guardar (modo privado o sin espacio).
 */
export function guardarBorradores(borradores: readonly Borrador[]): boolean {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(borradores));
    return true;
  } catch {
    return false;
  }
}
