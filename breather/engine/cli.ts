#!/usr/bin/env node
// Breather engine CLI — JSON input (stdin or file) -> JSON output (stdout).
// Usage: credit-cli [-i input.json]   |   node cli.ts < input.json
// Exit 0 on success, 2 on validation error (issues printed as JSON).
import { readFileSync } from "node:fs";
import { run, validate } from "./engine.ts";

const args = process.argv.slice(2);
let raw;
const i = args.indexOf("-i");
if (i >= 0 && args[i + 1]) raw = readFileSync(args[i + 1], "utf8");
else raw = readFileSync(0, "utf8");

let input;
try { input = JSON.parse(raw); }
catch (e) { console.log(JSON.stringify({ ok: false, errors: ["input is not valid JSON: " + e.message] })); process.exit(2); }

const errors = validate(input);
if (errors.length) { console.log(JSON.stringify({ ok: false, errors }, null, 2)); process.exit(2); }

const out = run(input);
console.log(JSON.stringify(out, null, 2));
