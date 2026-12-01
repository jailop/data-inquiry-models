// No-DOM / no-globals CI gate (spec §4.3, evaluation action 8).
// Proves the engine imports and computes in a bare context with no
// document/window/navigator/localStorage — the architectural invariant.
// Run: node tools/ci-no-dom.js
// Exit 0 = engine is UI-independent.
const vm = require("node:vm");
const fs = require("node:fs");
const path = require("node:path");

const src = fs.readFileSync(path.join(__dirname, "..", "engine", "cascada.js"), "utf8");

// A context with ONLY math built-ins — deliberately no document/window/globalThis host objects.
const sandbox = { Math, JSON, Object, Array, Number, isFinite, parseFloat, Intl, console, process, require, exports, module, __dirname };
const ctx = vm.createContext(sandbox);

// Guard: assert the forbidden DOM globals are genuinely absent in the sandbox.
for (const forbidden of ["document", "window", "navigator", "localStorage", "alert"]) {
  if (vm.runInContext(`typeof ${forbidden}`, ctx) !== "undefined") {
    console.error(`GATE FAIL: ${forbidden} leaked into sandbox`); process.exit(1);
  }
}

// The module uses ESM export syntax; transform to a CJS-evaluable form by
// stripping `export ` keywords and `import.meta.url` CLI guard, then run in ctx.
const lib = src
  .replace(/^export const/gm, "const")
  .replace(/^export function/gm, "function")
  .replace(/^if \(import\.meta\.url[\s\S]*$/m, "")   // drop the CLI main-block
  + "\n({ run, normalize, simulate, monteCarlo });";   // return the API

let api;
try {
  api = vm.runInContext(lib, ctx, { filename: "cascada.js" });
} catch (e) {
  console.error("GATE FAIL: engine threw on load/compute with no DOM:", e.message);
  process.exit(1);
}

// Run it and check output is sane.
const out = api.run({ anios: 10 });
const ok = out && out.model === "Cascada" && Number.isFinite(out.base.total)
  && Math.round(out.base.total) === 33960 && Number.isFinite(out.mc.pUnderReal);

if (!ok) { console.error("GATE FAIL: run() output invalid in no-DOM context:", JSON.stringify(out && out.base && out.base.total)); process.exit(1); }
console.log("GATE PASS: engine imported and produced golden value (33,960) with document/window/navigator undefined.");
console.log("  confirmed absent:", ["document","window","navigator","localStorage","alert"].join(", "));
