// Comprobaciones que el esquema de Zod no cubre (reglas entre varios archivos).
// Uso: pnpm verificar
import { readFileSync } from "node:fs";
// Node entiende TypeScript sencillo: la regla de los descansos vive en un solo sitio.
import { DIAS_DEL_PLAN, esDiaDeDescanso } from "../src/lib/plan.ts";
import { midiDeNota, notasDeAbc, notasHastaDia, notasQueFaltan } from "../src/lib/notas.ts";
import { METODOS } from "../src/lib/metodos.ts";
import { LOGROS_AUTOMATICOS } from "../src/lib/logros-automaticos.ts";

const leer = (n) => JSON.parse(readFileSync(new URL(`../src/data/${n}.json`, import.meta.url), "utf8"));
const canciones = leer("canciones");
const extras = leer("extras");
const dias = leer("dias");
const niveles = leer("niveles");
const jefes = leer("jefes");

const errores = [];
const check = (ok, msg) => { if (!ok) errores.push(msg); };

// 1. Cada video de la lista aparece exactamente una vez (en una canción o en extras).
const ids = [...canciones.flatMap((c) => c.versiones.map((v) => v.youtubeId)), ...extras.map((e) => e.youtubeId)];
const repetidos = ids.filter((id, i) => ids.indexOf(id) !== i);
check(repetidos.length === 0, `Videos repetidos: ${repetidos.join(", ")}`);
const lineas = readFileSync(new URL("../canciones.txt", import.meta.url), "utf8").split("\n").filter((l) => l.trim()).length;
check(ids.length === lineas, `canciones.txt tiene ${lineas} videos, pero hay ${ids.length} clasificados.`);

// 2. El plan respeta su ritmo (sin fechas: cada persona elige su día 1).
check(dias.length === DIAS_DEL_PLAN, `Hay ${dias.length} días (deberían ser ${DIAS_DEL_PLAN}).`);
const numeros = dias.map((d) => d.numero).sort((a, b) => a - b);
check(numeros.every((n, i) => n === i + 1), "Los días deben ir del 1 al 90, sin huecos ni repetidos.");
const practica = dias.filter((d) => d.tipo !== "descanso");
check(practica.length === 65, `Hay ${practica.length} sesiones (deberían ser 65).`);
for (const d of dias) {
  check(esDiaDeDescanso(d.numero) === (d.tipo === "descanso"), `${d.id}: los días 4 y 7 de cada semana son de descanso, y solo esos (tiene tipo "${d.tipo}").`);
  if (d.tipo === "practica") {
    const min = d.bloques.reduce((s, b) => s + b.minutos, 0);
    check(min >= 45 && min <= 60, `${d.id} dura ${min} min (debe ser entre 45 y 60).`);
  }
}

// 2c. Semanas tipo (después del día 90): una por zona de la 1 a la 8, con 5 sesiones
//     (Zod ya lo exige) y cada una (y la revisión) de 45 a 60 min.
const semanas = leer("semanas");
const minutos = (s) => s.bloques.reduce((t, b) => t + b.minutos, 0);
for (const n of niveles.filter((x) => x.orden >= 1)) {
  check(semanas.filter((s) => s.nivel === n.id).length === 1, `${n.id} debe tener exactamente una semana tipo.`);
}
for (const s of semanas) {
  for (const x of [...s.sesiones, s.revision]) {
    check(minutos(x) >= 45 && minutos(x) <= 60, `${s.id} «${x.titulo}» dura ${minutos(x)} min (debe ser entre 45 y 60).`);
  }
}

// 3. Cada nivel apunta a un jefe que pertenece a ese mismo nivel.
for (const n of niveles) {
  const j = jefes.find((x) => x.id === n.jefe);
  check(j?.nivel === n.id, `El jefe de ${n.id} (${n.jefe}) no pertenece a ese nivel.`);
}

// 4. Piezas cortas: cada una usa solo notas que ya se tocan en su `desdeDia` (calendario en
//    src/lib/notas.ts), y ningún día la propone antes de ese día.
const melodias = leer("melodias");
for (const m of melodias) {
  try {
    const faltan = notasQueFaltan(m.abc, m.desdeDia);
    check(faltan.length === 0, `${m.id} pide notas que el día ${m.desdeDia} aún no se tocan: ${faltan.join(", ")}.`);
  } catch (e) {
    check(false, `${m.id}: ${e.message}`);
  }
}
for (const d of dias) {
  for (const b of d.bloques.filter((x) => x.melodia)) {
    const m = melodias.find((x) => x.id === b.melodia);
    check(!m || d.numero >= m.desdeDia, `${d.id} propone ${b.melodia}, que no se puede tocar hasta el día ${m?.desdeDia}.`);
  }
}

// 4b. El arreglo de cada jefe (fase 8) cabe en las notas aprendidas el día del jefe, y su
//     rango coincide con sus notas.
for (const j of jefes.filter((x) => x.arreglo)) {
  const dia = dias.find((d) => d.jefe === j.id)?.numero;
  if (!dia) continue;
  const sabidas = notasHastaDia(dia);
  const midis = j.arreglo.notas.map(midiDeNota);
  const faltan = j.arreglo.notas.filter((_, i) => !sabidas.has(midis[i]));
  check(faltan.length === 0, `${j.id}: su arreglo pide ${faltan.join(", ")}, que el día ${dia} aún no sabes.`);
  check(
    Math.min(...midis) === midiDeNota(j.arreglo.rango.desde) && Math.max(...midis) === midiDeNota(j.arreglo.rango.hasta),
    `${j.id}: el rango del arreglo no coincide con sus notas.`,
  );
}

// 5. Herramientas de los bloques (fase 9): lo que Zod no ve. El rango de lectura va de grave
//    a agudo, el logro que se prueba existe y la toma con la que se compara puede existir.
//    (Tempo, compás e intervalos ya los valida Zod.)
const idsLogros = new Set(leer("logros").map((l) => l.id));
const bloquesCon = [
  ...dias.flatMap((d) => d.bloques.map((b) => [d.id, b])),
  ...leer("arranque").flatMap((a) => a.bloques.map((b) => [a.id, b])),
  ...semanas.flatMap((s) => [...s.sesiones, s.revision].flatMap((x) => x.bloques.map((b) => [s.id, b]))),
].filter(([, b]) => b.herramienta);
for (const [donde, { herramienta: h }] of bloquesCon) {
  if (h.logro) check(idsLogros.has(h.logro), `${donde}: la herramienta prueba «${h.logro}», que no existe.`);
  if (h.tipo === "lectura") {
    try {
      check(midiDeNota(h.desde) < midiDeNota(h.hasta), `${donde}: la lectura va de ${h.desde} a ${h.hasta} (debe ir de grave a agudo).`);
      // Los talentos de lectura con meta («en menos de 40 s») la necesitan para comprobarse;
      // el del test inicial solo pide hacerlo.
      if (h.logro && h.logro !== "logro-test-lectura") check(h.segundos !== undefined, `${donde}: la lectura da «${h.logro}» pero no tiene meta de tiempo (segundos).`);
    } catch (e) {
      check(false, `${donde}: ${e.message}`);
    }
  }
}

// La grabadora compara con la toma de otro día: ese día es anterior y tiene un bloque que graba
// (si no, nunca habría toma con la que comparar).
const diasQueGraban = new Set(dias.filter((d) => d.bloques.some((b) => b.herramienta?.tipo === "grabadora")).map((d) => d.numero));
for (const d of dias) {
  for (const { herramienta: h } of d.bloques) {
    if (h?.tipo !== "grabadora" || !h.compararCon) continue;
    check(h.compararCon < d.numero, `${d.id}: compara con la toma del día ${h.compararCon}, que no es anterior.`);
    check(diasQueGraban.has(h.compararCon), `${d.id}: compara con la toma del día ${h.compararCon}, pero ese día no tiene grabadora.`);
  }
}

// 5b. Instrucciones claras (decidido el 14 dic 2026): cada bloque de los 90 días, de la
//     semana 0 y de la rutina (semanas) dice qué hacer paso a paso y cuándo está hecho, y los métodos que nombra entre
//     «» están en el glosario (la web los explica). Reglas en docs/plan.md («Cómo se escribe un bloque»).
const nombresMetodos = new Set(METODOS.map((m) => m.nombre));
const citasPosibles = new Set([...nombresMetodos, ...leer("logros").map((l) => l.nombre)]);
for (const [donde, b] of [
  ...dias.flatMap((d) => d.bloques.map((b, i) => [`${d.id}, bloque ${i + 1}`, b])),
  ...leer("arranque").flatMap((a) => a.bloques.map((b, i) => [`${a.id}, bloque ${i + 1}`, b])),
  ...semanas.flatMap((z) => [...z.sesiones, z.revision].flatMap((x, si) => x.bloques.map((b, i) => [`${z.id}, sesión ${si + 1}, bloque ${i + 1}`, b]))),
]) {
  check((b.pasos?.length ?? 0) >= 2, `${donde}: le faltan los pasos (al menos 2).`);
  check(!!b.meta, `${donde}: le falta la meta («Listo cuando…»).`);
  check(!/^listo cuando/i.test(b.meta ?? ""), `${donde}: la meta no empieza por «Listo cuando» (la web ya lo pone).`);
  for (const t of [b.actividad, ...(b.pasos ?? [])]) {
    check(!/\b[A-ZÁÉÍÓÚÑ]{4,}\b/.test(t.replace(/\b(ABC|MIDI|PDF|YIN|IMSLP)\b/g, "")), `${donde}: evita MAYÚSCULAS como etiqueta; nombra el método entre «».`);
    for (const [, cita] of t.matchAll(/«([^»]+)»/g)) {
      // Solo se comprueban las citas con mayúscula inicial que parecen un método; «tu» o «sss» son sonidos.
      if (/^[A-ZÁÉÍÓÚÑ]/.test(cita) && !citasPosibles.has(cita) && METODOS.some((m) => cita.startsWith(m.nombre.split(" ")[0])))
        check(false, `${donde}: «${cita}» parece un método, pero no está en src/lib/metodos.ts.`);
    }
  }
}

// 5c. Talentos automáticos: existen y su cadena en el código es la del árbol (cada uno requiere
//     el anterior), porque `logrosAutomaticosCumplidos` la da por hecha.
{
  const logros = new Map(leer("logros").map((l) => [l.id, l]));
  LOGROS_AUTOMATICOS.forEach((id, i) => {
    const l = logros.get(id);
    check(!!l, `logros-automaticos.ts: «${id}» no existe en logros.json.`);
    if (l) check(JSON.stringify(l.requiere) === JSON.stringify(i === 0 ? [] : [LOGROS_AUTOMATICOS[i - 1]]), `${id}: sus requisitos no coinciden con la cadena de logros-automaticos.ts.`);
  });
}

// 6. Tus partituras: que se puedan leer (tonalidad conocida y con notas).
for (const p of leer("partituras")) {
  try {
    check(notasDeAbc(p.abc).length > 0, `${p.id}: la partitura no tiene notas.`);
  } catch (e) {
    check(false, `${p.id}: ${e.message}`);
  }
}

if (errores.length) {
  console.error(`✗ ${errores.length} problema(s):\n- ${errores.join("\n- ")}`);
  process.exit(1);
}
console.log(`✓ Datos coherentes: ${canciones.length} obras, ${extras.length} extras, ${ids.length} videos, ${practica.length} sesiones, ${melodias.length} piezas cortas, ${bloquesCon.length} bloques con herramienta.`);
