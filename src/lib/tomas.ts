/**
 * @file Las tomas de la grabadora (fase 9d): guardarlas, listarlas y borrarlas en el
 * navegador (IndexedDB), y las cuentas sobre ellas (qué falta escuchar, con qué comparar).
 *
 * **Las tomas nunca se suben:** viven solo en este navegador. Si se borran los datos del
 * navegador o se cambia de teléfono, se pierden; por eso la grabadora invita a descargarlas.
 *
 * Por qué IndexedDB y no `localStorage`: `localStorage` solo guarda texto y unos 5 MB;
 * IndexedDB guarda archivos (`Blob`) de cientos de MB sin pasarlos a texto. Se usa sin
 * librería: son cuatro operaciones y la API nativa basta envuelta en promesas.
 *
 * Las funciones puras (las de arriba) no tocan el navegador al importarse: `pnpm probar` las
 * prueba con Node.
 */

/** Audio solo o video con la cámara. */
export type ModoToma = "audio" | "video";

/** Una toma guardada. */
export interface Toma {
  /** Identificador único (lo da `crypto.randomUUID`). */
  id: string;
  /** Nombre de la toma («Toma: Wellerman completa»). */
  etiqueta: string;
  modo: ModoToma;
  /** Formato del archivo («audio/webm;codecs=opus», «video/mp4»…). */
  tipo: string;
  /** El archivo. */
  datos: Blob;
  /** Duración en segundos (medida al grabar: los `.webm` de MediaRecorder no la traen). */
  segundos: number;
  /** Tamaño en bytes. */
  bytes: number;
  /** Cuándo se grabó (milisegundos desde 1970, `Date.now()`). */
  creada: number;
  /** Día del plan en que se grabó, si se grabó desde la misión de un día. */
  dia?: number;
  /** ¿Ya se escuchó (o vio) alguna vez? */
  escuchada: boolean;
}

// ─── Funciones puras ────────────────────────────────────────────────────────────────

/**
 * Formatos que se prueban, del preferido al último recurso. WebM con Opus es lo que graban
 * Chrome, Edge y Firefox (y YouTube lo acepta); Safari (iPhone) graba MP4.
 */
export const FORMATOS: Record<ModoToma, readonly string[]> = {
  audio: ["audio/webm;codecs=opus", "audio/mp4", "audio/ogg;codecs=opus", "audio/webm"],
  video: ["video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/mp4", "video/webm"],
};

/**
 * El primer formato de grabación que admite este navegador.
 *
 * @param modo Audio o video.
 * @param admite Pregunta al navegador (`MediaRecorder.isTypeSupported`).
 * @returns El formato, o `null` si no admite ninguno (entonces se deja elegir al navegador).
 * @example formatoDeGrabacion("audio", (t) => t.startsWith("audio/mp4")) // → "audio/mp4"
 */
export function formatoDeGrabacion(modo: ModoToma, admite: (tipo: string) => boolean): string | null {
  return FORMATOS[modo].find(admite) ?? null;
}

/**
 * Extensión de archivo para un formato.
 *
 * @param tipo Formato («audio/webm;codecs=opus»).
 * @example extensionDeTipo("audio/mp4") // → "m4a"
 */
export function extensionDeTipo(tipo: string): string {
  const [base] = tipo.split(";");
  if (base === "audio/mp4") return "m4a";
  if (base === "video/mp4") return "mp4";
  if (base.endsWith("/ogg")) return "ogg";
  return "webm";
}

/**
 * Nombre del archivo al descargar: fecha, día del plan y etiqueta, sin caracteres que den
 * problemas en Windows o en el teléfono.
 *
 * @param toma La toma (solo se usan etiqueta, fecha, día y formato).
 * @example nombreDeArchivo({ etiqueta: "Toma: Wellerman", creada, dia: 41, tipo: "audio/webm" })
 * // → "2027-01-20 dia 41 Toma Wellerman.webm"
 */
export function nombreDeArchivo(toma: Pick<Toma, "etiqueta" | "creada" | "dia" | "tipo">): string {
  const f = new Date(toma.creada);
  const fecha = `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, "0")}-${String(f.getDate()).padStart(2, "0")}`;
  const etiqueta = toma.etiqueta.replace(/[\\/:*?"<>|]+/g, " ").replace(/\s+/g, " ").trim() || "Toma";
  const dia = toma.dia ? ` dia ${toma.dia}` : "";
  return `${fecha}${dia} ${etiqueta}.${extensionDeTipo(toma.tipo)}`;
}

/**
 * Tamaño legible («850 KB», «12.4 MB»).
 *
 * @param bytes Tamaño en bytes.
 * @example tamanoLegible(13_000_000) // → "12.4 MB"
 */
export function tamanoLegible(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  const mb = bytes / (1024 * 1024);
  return mb < 1024 ? `${mb.toLocaleString("es-MX", { maximumFractionDigits: 1 })} MB` : `${(mb / 1024).toLocaleString("es-MX", { maximumFractionDigits: 1 })} GB`;
}

/** Medianoche (hora local) del día de `ahora`, en milisegundos. */
function inicioDelDia(ahora: number): number {
  const d = new Date(ahora);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/**
 * Tomas que esperan ser escuchadas: las no escuchadas que se grabaron **antes de hoy**. Las
 * de hoy no cuentan: el plan pide escucharlas al día siguiente, con oídos frescos.
 *
 * @param tomas Todas las tomas.
 * @param ahora Momento actual (`Date.now()`).
 * @returns Las pendientes, de la más reciente a la más vieja.
 */
export function tomasSinEscuchar<T extends Pick<Toma, "escuchada" | "creada">>(tomas: readonly T[], ahora: number): T[] {
  const hoy = inicioDelDia(ahora);
  return tomas.filter((t) => !t.escuchada && t.creada < hoy).sort((a, b) => b.creada - a.creada);
}

/**
 * Cuándo se grabó, en palabras: «hoy», «ayer», «hace 3 días» o la fecha.
 *
 * @param creada Cuándo se grabó (ms).
 * @param ahora Momento actual (ms).
 */
export function cuandoSeGrabo(creada: number, ahora: number): string {
  const dias = Math.round((inicioDelDia(ahora) - inicioDelDia(creada)) / 86_400_000);
  if (dias <= 0) return "hoy";
  if (dias === 1) return "ayer";
  if (dias < 7) return `hace ${dias} días`;
  return new Date(creada).toLocaleDateString("es-MX", { day: "numeric", month: "short", year: "numeric" });
}

/**
 * La toma con la que comparar: la más reciente grabada en ese día del plan.
 *
 * @param tomas Todas las tomas.
 * @param dia Día del plan (`compararCon` del bloque).
 * @returns La toma, o `undefined` si en este navegador no hay ninguna de ese día.
 */
export function tomaDelDia<T extends Pick<Toma, "dia" | "creada">>(tomas: readonly T[], dia: number): T | undefined {
  return tomas.filter((t) => t.dia === dia).sort((a, b) => b.creada - a.creada)[0];
}

// ─── Navegador: IndexedDB ───────────────────────────────────────────────────────────

const BASE = "sanssouci-tomas";
const ALMACEN = "tomas";

let abierta: Promise<IDBDatabase> | undefined;

/** Convierte una petición de IndexedDB (con eventos) en una promesa. */
function promesa<T>(peticion: IDBRequest<T>): Promise<T> {
  return new Promise((resolver, rechazar) => {
    peticion.onsuccess = () => resolver(peticion.result);
    peticion.onerror = () => rechazar(peticion.error);
  });
}

/** Abre (y la primera vez crea) la base de datos de las tomas. */
function base(): Promise<IDBDatabase> {
  abierta ??= new Promise((resolver, rechazar) => {
    const peticion = indexedDB.open(BASE, 1);
    peticion.onupgradeneeded = () => {
      // La versión 1 solo tiene un almacén con las tomas, por `id`.
      peticion.result.createObjectStore(ALMACEN, { keyPath: "id" });
    };
    peticion.onsuccess = () => resolver(peticion.result);
    peticion.onerror = () => {
      abierta = undefined;
      rechazar(peticion.error);
    };
  });
  return abierta;
}

/** El almacén de tomas dentro de una transacción nueva. */
async function almacen(modo: IDBTransactionMode): Promise<IDBObjectStore> {
  return (await base()).transaction(ALMACEN, modo).objectStore(ALMACEN);
}

/**
 * Todas las tomas guardadas en este navegador, de la más reciente a la más vieja.
 * (Los archivos no se leen enteros a memoria: el navegador da una referencia.)
 */
export async function listarTomas(): Promise<Toma[]> {
  const tomas = await promesa((await almacen("readonly")).getAll() as IDBRequest<Toma[]>);
  return tomas.sort((a, b) => b.creada - a.creada);
}

/**
 * Guarda una toma nueva (o la sustituye si ya existe con ese `id`).
 *
 * @param toma La toma completa.
 */
export async function guardarToma(toma: Toma): Promise<void> {
  await promesa((await almacen("readwrite")).put(toma));
}

/**
 * Cambia algunos datos de una toma (p. ej. marcarla como escuchada).
 *
 * @param id La toma.
 * @param cambios Lo que cambia.
 */
export async function cambiarToma(id: string, cambios: Partial<Pick<Toma, "etiqueta" | "escuchada">>): Promise<void> {
  const tienda = await almacen("readwrite");
  const toma = await promesa(tienda.get(id) as IDBRequest<Toma | undefined>);
  if (toma) await promesa(tienda.put({ ...toma, ...cambios }));
}

/**
 * Borra una toma para siempre.
 *
 * @param id La toma.
 */
export async function borrarToma(id: string): Promise<void> {
  await promesa((await almacen("readwrite")).delete(id));
}

/**
 * Pide al navegador que no borre las tomas para hacer sitio (almacenamiento persistente).
 * Algunos navegadores lo conceden solos; otros preguntan o lo niegan sin avisar.
 *
 * @returns `true` si las tomas quedan protegidas.
 */
export async function pedirPersistencia(): Promise<boolean> {
  try {
    if (await navigator.storage?.persisted?.()) return true;
    return (await navigator.storage?.persist?.()) ?? false;
  } catch {
    return false;
  }
}

/**
 * Espacio que ocupa la web en este navegador y cuánto queda (aproximado).
 *
 * @returns Bytes usados y disponibles, o `null` si el navegador no lo dice.
 */
export async function espacioUsado(): Promise<{ usado: number; disponible: number } | null> {
  try {
    const e = await navigator.storage?.estimate?.();
    return e?.usage !== undefined && e.quota !== undefined ? { usado: e.usage, disponible: e.quota } : null;
  } catch {
    return null;
  }
}
