// Contract validator (spec §4.2 / evaluation action 4).
// Loads ../engine/contract.json and validates/normalizes a candidate input
// object, reporting errors and any clamps applied. Single source of truth for
// parameter ranges is contract.json — not duplicated constants.
// Run: node engine/validate.js '{"anios":55,"ridx":99,"freq":"daily"}'
//      echo '{"anios":20}' | node engine/validate.js --stdin
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const CONTRACT = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), "contract.json"), "utf8"));

const errors = [], clamped = [];

function validate(raw) {
  errors.length = 0; clamped.length = 0;
  const out = {};
  for (const [k, spec] of Object.entries(CONTRACT.input)) {
    let v = raw[k];
    const missing = v === undefined || v === null || v === "";
    if (missing) { out[k] = spec.default; continue; }
    if (spec.type === "enum") {
      if (!spec.values.includes(v)) { errors.push(`${k}: "${v}" not in ${spec.values.join("|")}; using default "${spec.default}"`); v = spec.default; }
      out[k] = v; continue;
    }
    if (spec.type === "string") { out[k] = String(v).slice(0, spec.maxLen || 99); continue; }
    // numeric / integer
    if (typeof v === "string") v = parseFloat(v.replace(",", "."));
    if (typeof v !== "number" || !isFinite(v)) { errors.push(`${k}: not a finite number (${JSON.stringify(raw[k])}); using default ${spec.default}`); out[k] = spec.default; continue; }
    if (spec.type === "integer") v = Math.round(v);
    if (spec.min !== undefined && v < spec.min) { clamped.push(`${k}: ${v} -> ${spec.min} (min)`); v = spec.min; }
    if (spec.max !== undefined && v > spec.max) { clamped.push(`${k}: ${v} -> ${spec.max} (max)`); v = spec.max; }
    out[k] = v;
  }
  return out;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  let raw = "{}";
  if (process.argv.includes("--stdin")) raw = readFileSync(0, "utf8");
  else if (process.argv[2]) raw = process.argv[2];
  const res = validate(JSON.parse(raw));
  process.stdout.write(JSON.stringify({ ok: errors.length === 0, normalized: res, errors, clamped }, null, 2) + "\n");
}

export { validate, CONTRACT };
