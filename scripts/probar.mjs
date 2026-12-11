/**
 * @file Pruebas automáticas de la lógica pura (fase 9). Uso: pnpm probar
 *
 * Sin librería de tests: `node:test` y `node:assert` vienen con Node. Cada prueba dice qué
 * comprueba; si una falla, Node enseña cuál y por qué. Se prueban las funciones con casos
 * traicioneros (anacrusa, repeticiones, saltos de línea) y con todas las piezas reales.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { compasesDeAbc, extraerCompases, tonalidadTranspuesta } from "../src/lib/abc.ts";
import { diaEnQueCabe, notasDeAbc, rangoDeAbc } from "../src/lib/notas.ts";

const abcjs = createRequire(import.meta.url)("abcjs");
const leer = (n) => JSON.parse(readFileSync(new URL(`../src/data/${n}.json`, import.meta.url), "utf8"));
const piezas = [...leer("melodias"), ...leer("partituras")];

test("compasesDeAbc cuenta los compases y salta las líneas que no son música", () => {
  const abc = "X:1\nM:4/4\nK:G\nG2 A2 | B4 |\nw: la la la\n| c4 | d4 |]";
  assert.deepEqual(compasesDeAbc(abc).map((c) => abc.slice(c.inicio, c.fin)), ["G2 A2", "B4", "c4", "d4"]);
});

test("con anacrusa, el primer compás es el 0", () => {
  const abc = "X:1\nK:G\nBB | d4 BB | G4 |]";
  assert.deepEqual(compasesDeAbc(abc, true).map((c) => c.numero), [0, 1, 2]);
});

test("extraerCompases saca un trozo y quita las repeticiones", () => {
  const abc = "X:1\nK:G\n|: G G G A | B2 A2 | G B A A | G4 :|";
  assert.equal(extraerCompases(abc, 2, 3)?.abc, "X:1\nK:G\nB2 A2 | G B A A |]");
  assert.equal(extraerCompases(abc, 5, 6), null);
  assert.equal(extraerCompases(abc, 3, 2), null);
});

test("cada carácter del trozo apunta al mismo carácter de la partitura original", () => {
  for (const p of piezas) {
    const n = compasesDeAbc(p.abc).length;
    const t = extraerCompases(p.abc, 2, Math.min(n, 4));
    assert.ok(t, p.id);
    for (let i = 0; i < t.abc.length; i++) {
      const o = t.original(i);
      if (o !== undefined) assert.equal(p.abc[o], t.abc[i], `${p.id}, carácter ${i}`);
    }
  }
});

test("el trozo con todos los compases tiene las mismas notas que la pieza, y abcjs lo lee sin avisos", () => {
  for (const p of piezas) {
    const n = compasesDeAbc(p.abc).length;
    const t = extraerCompases(p.abc, 1, n);
    assert.ok(t, p.id);
    assert.deepEqual(notasDeAbc(t.abc), notasDeAbc(p.abc), p.id);
    const [tune] = abcjs.parseOnly(t.abc);
    assert.equal(tune.warnings?.length ?? 0, 0, `${p.id}: ${tune.warnings?.join(" ")}`);
  }
});

test("tonalidadTranspuesta nombra la tonalidad nueva", () => {
  assert.equal(tonalidadTranspuesta("X:1\nK:G\nG", 2), "La mayor");
  assert.equal(tonalidadTranspuesta("X:1\nK:Cm\nC", -8), "Mi menor");
  assert.equal(tonalidadTranspuesta("X:1\nK:F\nF", 7), "Do mayor");
  assert.equal(tonalidadTranspuesta("X:1\nK:Edor\nE", -2), "Re dórico");
  assert.equal(tonalidadTranspuesta("X:1\nK:G\nG", -4), "Mi♭ mayor");
});

test("el transporte mueve el rango y el día en que cabe la pieza", () => {
  const abc = "X:1\nK:G\nG A B c d";
  assert.deepEqual(rangoDeAbc(abc, 2), { grave: "La4", aguda: "Mi5" });
  assert.equal(diaEnQueCabe(abc).dia, 15);
  assert.equal(diaEnQueCabe(abc, 2).dia, 38);
  assert.deepEqual(diaEnQueCabe(abc, -12).fuera, ["Sol3", "La3", "Si3", "Do4"]);
});
