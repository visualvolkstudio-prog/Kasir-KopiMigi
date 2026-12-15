#!/usr/bin/env node
/**
 * Generate an idempotent PostgreSQL seed file from:
 *  1) Browser export JSON (from .tools/export-device-data.js)
 *  2) Live emergency-data.json
 *
 * Usage:
 *   node deploy/vps/generate-seed.js <brave-export.json> [emergency-data.json] [out.sql]
 */
const fs = require("fs");
const path = require("path");

const bravePath = process.argv[2];
const emergencyPath = process.argv[3] || path.join(process.cwd(), "emergency-data.json");
const outPath = process.argv[4] || "/tmp/kasirmigi-seed.sql";

if (!bravePath || !fs.existsSync(bravePath)) {
  console.error("Usage: node deploy/vps/generate-seed.js <brave-export.json> [emergency-data.json] [out.sql]");
  process.exit(1);
}

const brave = JSON.parse(fs.readFileSync(bravePath, "utf8"));
const ls = brave.localStorage || {};
const em = fs.existsSync(emergencyPath) ? JSON.parse(fs.readFileSync(emergencyPath, "utf8")) : {};

const toNum = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
const toIso = (v) => {
  const d = v ? new Date(v) : new Date();
  return Number.isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
};
const sqlStr = (v) => {
  if (v === null || v === undefined) return "NULL";
  return "'" + String(v).replace(/'/g, "''") + "'";
};
const sqlJson = (v) => sqlStr(JSON.stringify(v ?? {})) + "::jsonb";

// 1. Merge transactions from all browser caches + emergency-data.json
const tombstones = ls["kopishop-pos-deleted-transactions"] || [];
const deletedIds = new Set(tombstones.map((d) => d?.id).filter(Boolean));
const txSources = [
  ls["kopishop-pos-history"] || [],
  (brave.indexedDB && brave.indexedDB.transactions) || [],
  ls["kasir-migi-analytics-month-v1:2026-06"] || [],
  ls["kasir-migi-analytics-month-v1:2026-09"] || [],
  (ls["kasir-migi-analytics-period-cache-v1"] || {}).transactions || [],
  em.transactions || [],
];
const txMs = (t) =>
  Math.max(...["updatedAt", "editedAt", "paymentEditedAt", "stockSyncedAt", "createdAt"].map((k) => Date.parse(t?.[k] || 0) || 0));

const txById = new Map();
for (const list of txSources) {
  for (const t of Array.isArray(list) ? list : []) {
    const id = String(t?.id || t?.localId || "").trim();
    if (!id || deletedIds.has(id)) continue;
    const cur = txById.get(id);
    if (!cur || txMs(t) > txMs(cur)) txById.set(id, { ...t, id });
  }
}
const transactions = [...txById.values()].sort((a, b) => (Date.parse(a.createdAt || 0) || 0) - (Date.parse(b.createdAt || 0) || 0));

// 2. Merge cashflow expenses
const expById = new Map();
for (const e of [...(ls["kopishop-pos-cashflow-expenses"] || []), ...(em.cashflowExpenses || [])]) {
  const id = String(e?.id || "").trim();
  if (id) expById.set(id, e);
}
const expenses = [...expById.values()];

// 3. Inventory (Brave has the real inventory)
const inventory = { ...(ls["kopishop-pos-inventory"] || {}), ...(em.inventory || {}) };

// 4. Employees (prefer Brave's real roster over emergency defaults)
const employees = Array.isArray(ls["kasir-migi-employees"]) && ls["kasir-migi-employees"].length
  ? ls["kasir-migi-employees"]
  : (em.employees || []);
const deletedEmployees = ls["kasir-migi-deleted-employees"] || [];

// 5. Global settings (built from Brave localStorage)
const globalSettings = {
  menu: ls["kopishop-pos-menu"] || (em.settings && em.settings.menu) || [],
  menuUpdatedAt: ls["kopishop-pos-menu-updated-at"] || new Date().toISOString(),
  recipes: ls["kopishop-pos-recipes"] || {},
  wifiReceipt: ls["kasir-migi-wifi-receipt"] || {},
  discountVouchers: ls["kasir-migi-discount-vouchers"] || [],
  closingChecklist: ls["kasir-migi-closing-checklist"] || [],
  shiftAssignments: ls["kasir-migi-shift-assignments"] || [],
  shiftActions: ls["kasir-migi-shift-actions"] || {},
  employeeLeaves: ls["kasir-migi-employee-leaves"] || {},
  attendanceResets: ls["kasir-migi-attendance-resets"] || [],
  dailyCashReports: ls["kasir-migi-daily-cash-reports"] || {},
  employeeRoles: ls["kasir-migi-employee-roles"] || [],
  labelPrinter: ls["kasir-migi-label-printer-settings"] || {},
  employees,
};

const lines = [];
lines.push("BEGIN;");

// Active transactions + items
for (const t of transactions) {
  lines.push(
    `INSERT INTO transactions (id, created_at, customer, table_number, shift, channel, status, employee, payment, paid, change, subtotal, grand_total, deleted_at, raw) VALUES (` +
      `${sqlStr(t.id)}, ${sqlStr(toIso(t.createdAt))}, ${sqlStr(t.customer || "")}, ${sqlStr(t.table || "")}, ${sqlStr(t.shift || "")}, ` +
      `${sqlStr(t.channel || "Kasir")}, ${sqlStr(t.status || "paid")}, ${sqlStr(t.employee || "")}, ${sqlStr(t.payment || "")}, ` +
      `${toNum(t.paid)}, ${toNum(t.change)}, ${toNum(t.subtotal)}, ${toNum(t.grandTotal)}, NULL, ${sqlJson(t)}) ` +
      `ON CONFLICT (id) DO UPDATE SET created_at=EXCLUDED.created_at, customer=EXCLUDED.customer, table_number=EXCLUDED.table_number, ` +
      `shift=EXCLUDED.shift, channel=EXCLUDED.channel, status=EXCLUDED.status, employee=EXCLUDED.employee, payment=EXCLUDED.payment, ` +
      `paid=EXCLUDED.paid, change=EXCLUDED.change, subtotal=EXCLUDED.subtotal, grand_total=EXCLUDED.grand_total, deleted_at=NULL, raw=EXCLUDED.raw;`
  );
  const items = Array.isArray(t.items) ? t.items : [];
  if (items.length) {
    lines.push(`DELETE FROM transaction_items WHERE transaction_id = ${sqlStr(t.id)};`);
    for (const item of items) {
      lines.push(
        `INSERT INTO transaction_items (transaction_id, menu_id, name, category, price, qty) VALUES (` +
          `${sqlStr(t.id)}, ${sqlStr(item.id || item.menu_id || "")}, ${sqlStr(item.name || "")}, ${sqlStr(item.category || "")}, ${toNum(item.price)}, ${toNum(item.qty)});`
      );
    }
  }
}

// Deleted transaction tombstones
for (const d of tombstones) {
  if (!d?.id) continue;
  lines.push(
    `INSERT INTO transactions (id, created_at, deleted_at, raw) VALUES (` +
      `${sqlStr(d.id)}, ${sqlStr(toIso(d.createdAt))}, ${sqlStr(toIso(d.deletedAt))}, '{}'::jsonb) ` +
      `ON CONFLICT (id) DO NOTHING;`
  );
}

// Cashflow expenses
for (const e of expenses) {
  lines.push(
    `INSERT INTO cashflow_expenses (id, created_at, note, amount, category, ingredient_id, qty, unit, raw) VALUES (` +
      `${sqlStr(e.id)}, ${sqlStr(toIso(e.createdAt))}, ${sqlStr(e.note || "")}, ${toNum(e.amount)}, ${sqlStr(e.category || "")}, ` +
      `${e.ingredientId ? sqlStr(e.ingredientId) : "NULL"}, ${e.qty === undefined || e.qty === null ? "NULL" : toNum(e.qty)}, ` +
      `${e.unit ? sqlStr(e.unit) : "NULL"}, ${sqlJson(e)}) ` +
      `ON CONFLICT (id) DO UPDATE SET note=EXCLUDED.note, amount=EXCLUDED.amount, category=EXCLUDED.category, raw=EXCLUDED.raw;`
  );
}

// Inventory
for (const [id, rec] of Object.entries(inventory)) {
  if (!id || !rec || typeof rec !== "object") continue;
  lines.push(
    `INSERT INTO inventory (id, name, category, unit, stock, buy_price, updated_at, raw) VALUES (` +
      `${sqlStr(id)}, ${sqlStr(rec.name || "")}, ${sqlStr(rec.category || "Lainnya")}, ${sqlStr(rec.unit || "gram")}, ` +
      `${toNum(rec.stock)}, ${toNum(rec.buyPrice)}, ${sqlStr(toIso(rec.updatedAt))}, ${sqlJson(rec)}) ` +
      `ON CONFLICT (id) DO UPDATE SET name=EXCLUDED.name, category=EXCLUDED.category, unit=EXCLUDED.unit, stock=EXCLUDED.stock, buy_price=EXCLUDED.buy_price, updated_at=EXCLUDED.updated_at, raw=EXCLUDED.raw;`
  );
}

// Employees
for (const name of employees) {
  const clean = String(name || "").trim();
  if (!clean) continue;
  lines.push(
    `INSERT INTO employees (name, role, active, updated_at, deleted_at) VALUES (${sqlStr(clean)}, 'cashier', true, now(), NULL) ` +
      `ON CONFLICT (lower(name)) DO NOTHING;`
  );
}

// App settings
lines.push(
  `INSERT INTO app_settings (key, value, updated_at) VALUES ('global', ${sqlJson(globalSettings)}, now()) ` +
    `ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value, updated_at=EXCLUDED.updated_at;`
);
if (deletedEmployees.length) {
  lines.push(
    `INSERT INTO app_settings (key, value, updated_at) VALUES ('deleted_employees', ${sqlJson(deletedEmployees)}, now()) ` +
      `ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value, updated_at=EXCLUDED.updated_at;`
  );
}

lines.push("COMMIT;");
fs.writeFileSync(outPath, lines.join("\n") + "\n", "utf8");

console.log(`Seed SQL berhasil dibuat: ${outPath}`);
console.log(`  Transaksi aktif : ${transactions.length}`);
console.log(`  Tombstone hapus : ${tombstones.length}`);
console.log(`  Pengeluaran     : ${expenses.length}`);
console.log(`  Inventory       : ${Object.keys(inventory).length}`);
console.log(`  Karyawan        : ${employees.length} (${employees.join(", ")})`);
console.log(`  Menu            : ${globalSettings.menu.length}`);
