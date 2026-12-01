// Headless check: dist/breather.html must produce KPIs identical to the engine.
// Usage: node tests/uitest.mjs [file.html]
import { JSDOM } from "jsdom";
import { readFileSync as rf } from "node:fs";
import { run } from "../engine/engine.ts";

// default UI scenario (keep in sync with defaultDebts()/inputs in interface/breather.html)
const o = run({
  horizon: 60, income: 4200, expenses: 3300, initialLiquidity: 1000, targetLiquidity: 1500,
  interestConvention: "nominal",
  debts: [
    { id: "cc",  label: "CC",      balance: 6000, annualRate: 0.20, minRule: "fixed", minAmount: 150 },
    { id: "car", label: "Car",     balance: 9000, annualRate: 0.07, minRule: "level", termMonths: 48 },
    { id: "med", label: "Medical", balance: 1800, annualRate: 0.12, minRule: "fixed", minAmount: 100 },
  ],
  repayment: { strategy: "avalanche" },
});

const html = rf(process.argv[2] || "dist/breather.html", "utf8")
  .replace('<link rel="stylesheet" href="/style.css">', "");
const dom = new JSDOM(html, { runScripts: "dangerously", pretendToBeVisual: true });
const w = dom.window;
setTimeout(() => {
  const doc = w.document;
  const kpi = [...doc.querySelectorAll("#kpis .kpi .v")].map(e => e.textContent);
  const rows = doc.querySelectorAll("#compTable tr").length - 1;
  const sched = doc.querySelectorAll("#schedTable tr").length - 1;
  const paths = doc.querySelectorAll("svg path").length;
  const expectInt = "$" + Math.round(o.indicators.totalInterest).toLocaleString("en-US");
  const expectPmt = "$" + Math.round(o.indicators.totalPayments).toLocaleString("en-US");
  console.log("KPIs:", JSON.stringify(kpi));
  console.log("rows/comp:", rows, "sched:", sched, "svg paths:", paths);
  console.log("interest match:", kpi[0] === expectInt, `(${kpi[0]} vs ${expectInt})`);
  console.log("paid match:", kpi[3] === expectPmt, `(${kpi[3]} vs ${expectPmt})`);
  w.setLang("es");
  console.log("ES title:", doc.getElementById("hTitle").textContent.slice(0, 24));
  const pass = kpi[0] === expectInt && kpi[3] === expectPmt && rows === 5 && sched === 3 && paths >= 5;
  process.exit(pass ? 0 : 1);
}, 500);
