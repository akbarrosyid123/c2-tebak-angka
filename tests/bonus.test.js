/**
 * File: tests/bonus.test.js
 * Tujuan: TES BONUS (langkah 6 README) untuk dua kasus batas yang belum dicakup
 * tests/logic.test.js: angka dengan nol di depan dan sumber acak yang mengembalikan 1.
 * Jalankan: npm test
 */

// Mengimpor fungsi test untuk mendefinisikan satu kasus uji.
import { test } from "node:test";
// Mengimpor assert versi strict: perbandingan memakai === tanpa konversi tipe diam-diam.
import assert from "node:assert/strict";
// Mengimpor fungsi dan konstanta yang diuji.
import { validateGuess, pickSecret, REASON } from "../src/logic.js";

// Kasus uji: "007" masih bilangan bulat 7, bukan teks aneh dan bukan desimal.
test("tebakan dengan nol di depan tetap dibaca sebagai bilangan bulat", () => {
  // Act: validasi teks "007" pada rentang 1-100.
  const hasil = validateGuess("007", 1, 100);
  // Assert: diterima dengan nilai 7.
  assert.deepEqual(hasil, { ok: true, reason: REASON.OK, value: 7 });
});

// Kasus uji: sumber acak yang mengembalikan tepat 1 tidak boleh membuat angka rahasia melewati batas atas.
test("pickSecret tetap di dalam rentang meski sumber acak mengembalikan 1", () => {
  // Act: pilih angka dengan sumber acak yang selalu 1 (di luar kontrak Math.random).
  const hasil = pickSecret(1, 50, () => 1);
  // Assert: hasilnya tetap batas atas, tidak menjadi 51.
  assert.equal(hasil, 50);
  // Assert: hasilnya tidak pernah keluar rentang.
  assert.ok(hasil >= 1 && hasil <= 50);
});
