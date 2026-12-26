import assert from "node:assert/strict";
import { pesanError } from "./errors.js";
import { awalPekan, geserTanggal } from "./tanggal.js";

console.error = () => {};
assert.equal(pesanError({ code: "42501", message: "new row violates row-level security policy" }), "Kamu tidak punya izin untuk itu.");
assert.equal(pesanError({ code: "P0001", message: "Tanggal lahir tidak valid" }), "Tanggal lahir tidak valid");
assert.match(pesanError(new TypeError("Failed to fetch")), /Koneksi/);
assert.match(pesanError({ code: "23505", message: "duplicate key value" }), /sudah ada/);
assert.match(pesanError({ message: "boom" }), /kendala/);
assert.equal(awalPekan("2026-12-24"), "2026-12-21"); // Kamis -> Senin
assert.equal(awalPekan("2026-12-27"), "2026-12-21"); // Minggu -> Senin pekan itu
assert.equal(awalPekan("2026-12-21"), "2026-12-21");
assert.equal(geserTanggal("2026-12-31", 1), "2027-01-01");
console.log("ok");
