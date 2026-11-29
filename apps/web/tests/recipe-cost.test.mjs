import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import ts from "typescript";

// Transpile in memory so the existing Node 20 CI can execute the source.
const source = await readFile(new URL("../src/lib/recipe-cost.ts", import.meta.url), "utf8");
const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext } });
const { getRecipeCost } = await import(`data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}`);

test("HPP tidak ditampilkan sebelum resep tersedia", () => {
  assert.equal(getRecipeCost([]), null);
});

test("harga kosong atau nol menghasilkan HPP belum lengkap", () => {
  for (const price of [0, null, undefined, NaN, -1]) {
    assert.equal(getRecipeCost([{ jumlah_takaran: 2, ingredient: { harga_beli_terakhir: price } }]), null);
  }
});

test("HPP menjumlahkan takaran desimal dan harga dari API", () => {
  assert.equal(getRecipeCost([
    { jumlah_takaran: 2.5, ingredient: { harga_beli_terakhir: 100 } },
    { jumlah_takaran: "3", ingredient: { harga_beli_terakhir: "200" } },
  ]), 850);
});

test("takaran tidak valid tidak menghasilkan angka HPP palsu", () => {
  for (const quantity of [NaN, Infinity, 0, -2]) {
    assert.equal(getRecipeCost([{ jumlah_takaran: quantity, ingredient: { harga_beli_terakhir: 100 } }]), null);
  }
});
