// Automated tests (spec §6.2) — zero-dependency, built-in node:test runner.
// Run: node --test    (from cascada/) or: node tests/engine.test.js
// Categories: reproducibility, golden values, boundary/edge, numerical-stability.
import { test } from "node:test";
import assert from "node:assert/strict";
import { run, simulate, monteCarlo, normalize, SEED } from "../engine/cascada.js";

test("reproducibility: same seed => bit-identical output", () => {
  const a = run({ anios: 12 }), b = run({ anios: 12 });
  assert.equal(a.mc.final.med, b.mc.final.med);
  assert.equal(a.mc.pUnderReal, b.mc.pUnderReal);
});

test("reproducibility: different seed => different medians (seed is live)", () => {
  const p = normalize({});
  const m1 = monteCarlo(p, 3000, 20260424)[p.anios - 1].med;
  const m2 = monteCarlo(p, 3000, 123456789)[p.anios - 1].med;
  assert.notEqual(m1, m2);
});

test("golden: defaults 10y base path", () => {
  const r = run({});
  assert.equal(Math.round(r.base.total), 33960);
  assert.equal(Math.round(r.base.contributed), 26000);
  assert.equal(r.base.feDone, 2);
});

test("golden: defaults 10y Monte-Carlo under fixed seed", () => {
  const r = run({});
  assert.equal(Math.round(r.mc.final.med), 32232);
  assert.equal(r.mc.N, 10000);
  assert.ok(Math.abs(r.mc.pUnder * 100 - 12.8) < 0.05);
  assert.ok(Math.abs(r.mc.pUnderReal * 100 - 31.4) < 0.05);
});

test("boundary: horizon clamps to [1,40]", () => {
  assert.equal(normalize({ anios: 0 }).anios, 1);
  assert.equal(normalize({ anios: 999 }).anios, 40);
});

test("boundary: rates clamps", () => {
  assert.equal(normalize({ ridx: 99 }).ridx, 0.40);
  assert.equal(normalize({ infl: -3 }).infl, 0);
  assert.equal(normalize({ costo: 100 }).costo, 0.05);
});

test("numerical stability: extreme negative rates stay finite", () => {
  const r = run({ ridx: -5, rbond: -5, rfe: -5, costo: 5, anios: 3 });
  assert.ok(Number.isFinite(r.base.total));
  assert.ok(r.base.total <= r.base.contributed + 1e-6);
});

test("numerical stability: zero flow => all zero, gainPct guarded", () => {
  const r = run({ monto: 0, inicial: 0, anios: 10 });
  assert.equal(Math.round(r.base.total), 0);
  assert.equal(r.base.gainPct, 0);
});

test("contract: N cap scales with horizon x frequency", () => {
  assert.equal(run({ anios: 10 }).mc.N, 10000);
  assert.equal(run({ anios: 40 }).mc.N, 2644);
});
