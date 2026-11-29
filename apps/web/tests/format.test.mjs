import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import ts from "typescript";

const source = await readFile(new URL("../src/lib/format.ts", import.meta.url), "utf8");
const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext } });
const { formatDateInput, formatDateId } = await import(`data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}`);

test("tanggal awal bulan tetap memakai tanggal kalender lokal", () => {
  assert.equal(formatDateInput(new Date(2026, 10, 1)), "2026-11-01");
});

test("input tanggal mendukung pergantian tahun dan tahun kabisat", () => {
  assert.equal(formatDateInput(new Date(2027, 0, 1)), "2027-01-01");
  assert.equal(formatDateInput(new Date(2028, 1, 29)), "2028-02-29");
});

test("tanggal tidak valid tidak membuat tampilan gagal dirender", () => {
  assert.equal(formatDateId("invalid"), "-");
});
