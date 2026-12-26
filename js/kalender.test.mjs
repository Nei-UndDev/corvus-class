import assert from "node:assert/strict";
import { KALENDER, agendaAkademik, alasanLibur } from "./kalender.js";

assert.equal(KALENDER.length, 25);
for (const k of KALENDER) assert.ok(k.mulai <= k.selesai, k.nama);
assert.deepEqual(agendaAkademik("2026-12-16").aktif.map((k) => k.nama), ["Penilaian sumatif (gasal)"]);
assert.equal(alasanLibur("2026-12-24"), "Penilaian sumatif");
assert.equal(alasanLibur("2026-12-09"), "Minggu tenang");
assert.equal(alasanLibur("2027-03-10"), "Libur Idul Fitri");
assert.equal(alasanLibur("2026-12-28"), "Libur antar semester");
assert.equal(alasanLibur("2026-09-01"), null);
assert.equal(alasanLibur("2026-10-14"), null);
assert.equal(alasanLibur("2027-02-03"), null);
assert.equal(alasanLibur("2027-09-01"), null);
console.log("ok");
