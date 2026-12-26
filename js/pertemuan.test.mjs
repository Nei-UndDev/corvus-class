import assert from "node:assert/strict";
import { SLOT, kosongPertama, slotAwal, bentrok, ringkasan } from "./pertemuan.js";

const rows = [
  { pertemuan_ke: 1, tanggal: "2027-02-01", status: "berlangsung" },
  { pertemuan_ke: 2, tanggal: "2027-02-08", status: "ditiadakan" },
  { pertemuan_ke: 4, tanggal: "2027-02-22", status: "berlangsung" },
];
assert.equal(SLOT.length, 16);
assert.equal(kosongPertama([]), 1);
assert.equal(kosongPertama(rows), 3); // slot yang terlewat diisi dulu, bukan terakhir + 1
assert.equal(kosongPertama(SLOT.map((n) => ({ pertemuan_ke: n }))), 16); // penuh: tetap di slot terakhir
assert.equal(slotAwal(rows, "2027-02-22"), 4);
assert.equal(slotAwal(rows, "2027-03-01"), 3);
assert.equal(bentrok(rows, 3, "2027-02-08").pertemuan_ke, 2);
assert.equal(bentrok(rows, 2, "2027-02-08"), undefined); // tanggalnya sendiri bukan bentrok
assert.deepEqual(ringkasan(rows), { jalan: 2, tiada: 1, belum: 13 });
console.log("ok");
