/**
 * File: tests/logic.test.js
 * Tujuan: menguji fungsi murni di src/logic.js dengan node:test (bawaan Node.js).
 * Pola: Arrange (siapkan), Act (jalankan), Assert (periksa).
 * Jalankan: npm test
 */

// Mengimpor fungsi test untuk mendefinisikan satu kasus uji.
import { test } from "node:test";
// Mengimpor assert versi strict: perbandingan memakai === tanpa konversi tipe diam-diam.
import assert from "node:assert/strict";
// Mengimpor semua fungsi dan konstanta logika yang akan diuji.
import {
  SECRET_MIN, SECRET_MAX, MAX_ATTEMPTS, MODES, RESULT, STATUS, KOMPUTER_STATUS, REASON,
  validateGuess, evaluateGuess, nextStatus, remainingAttempts, pickSecret,
  isBetterRecord, startSearch, applyComputerFeedback, binarySearchGuess, maxBinarySteps,
} from "../src/logic.js";

// Kasus uji: tebakan lebih kecil dari rahasia menghasilkan petunjuk low.
test("tebakan lebih kecil dari rahasia menghasilkan low", () => {
  // Arrange: rahasia 50 dan tebakan 30.
  const secret = 50;
  const guess = 30;
  // Act: bandingkan tebakan dengan rahasia.
  const result = evaluateGuess(guess, secret);
  // Assert: petunjuknya low, artinya terlalu kecil.
  assert.equal(result, RESULT.LOW);
});

// Kasus uji: tebakan lebih besar dari rahasia menghasilkan petunjuk high.
test("tebakan lebih besar dari rahasia menghasilkan high", () => {
  // Arrange: rahasia 50 dan tebakan 70.
  const secret = 50;
  const guess = 70;
  // Act: bandingkan tebakan dengan rahasia.
  const result = evaluateGuess(guess, secret);
  // Assert: petunjuknya high, artinya terlalu besar.
  assert.equal(result, RESULT.HIGH);
});

// Kasus uji: tebakan sama dengan rahasia menghasilkan correct.
test("tebakan sama dengan rahasia menghasilkan correct", () => {
  // Arrange: rahasia dan tebakan sama-sama 50.
  const secret = 50;
  const guess = 50;
  // Act: bandingkan tebakan dengan rahasia.
  const result = evaluateGuess(guess, secret);
  // Assert: petunjuknya correct.
  assert.equal(result, RESULT.CORRECT);
});

// Kasus uji: batas bawah 1 dan batas atas 100 tetap dihitung dengan benar.
test("batas 1 dan 100 diperlakukan benar", () => {
  // Arrange dan Act: rahasia 1 ditebak 1 harus benar.
  const benar = evaluateGuess(SECRET_MIN, SECRET_MIN);
  // Act: rahasia 1 ditebak 2 harus terlalu besar.
  const besar = evaluateGuess(2, SECRET_MIN);
  // Act: rahasia 100 ditebak 100 harus benar.
  const benarAtas = evaluateGuess(SECRET_MAX, SECRET_MAX);
  // Act: rahasia 100 ditebak 99 harus terlalu kecil.
  const kecil = evaluateGuess(SECRET_MAX - 1, SECRET_MAX);
  // Assert: keempat kasus batas memberi petunjuk yang tepat.
  assert.deepEqual([benar, besar, benarAtas, kecil], [RESULT.CORRECT, RESULT.HIGH, RESULT.CORRECT, RESULT.LOW]);
});

// Kasus uji: tebakan yang salah format atau di luar rentang ditolak dengan alasan yang tepat.
test("validasi menolak input kosong, bukan angka, dan di luar rentang", () => {
  // Arrange: kumpulan input yang seharusnya ditolak, beserta alasan yang diharapkan.
  const kasus = [
    // Input kosong.
    ["", REASON.KOSONG],
    // Spasi saja dianggap kosong.
    ["   ", REASON.KOSONG],
    // Huruf bukan angka.
    ["abc", REASON.BUKAN_ANGKA],
    // Desimal bukan bilangan bulat.
    ["3.5", REASON.BUKAN_ANGKA],
    // Notasi ilmiah ditolak.
    ["1e2", REASON.BUKAN_ANGKA],
    // Nol berada di bawah batas bawah.
    ["0", REASON.DI_LUAR_RENTANG],
    // 101 berada di atas batas atas.
    ["101", REASON.DI_LUAR_RENTANG],
  ];
  // Act dan Assert: setiap input harus ditolak dengan alasan yang sesuai.
  for (const [input, alasan] of kasus) {
    // Jalankan validasi untuk satu input.
    const hasil = validateGuess(input, SECRET_MIN, SECRET_MAX);
    // Periksa bahwa tebakan ditolak dan alasannya sesuai.
    assert.deepEqual(hasil, { ok: false, reason: alasan, value: null });
  }
});

// Kasus uji: tebakan valid di batas rentang diterima, spasi di sekitarnya dibuang.
test("validasi menerima angka di batas rentang dan membuang spasi", () => {
  // Arrange: teks dengan spasi di kiri dan kanan, serta batas 1 dan 100.
  const teksSpasi = "  42  ";
  // Act: validasi tebakan 42.
  const hasilTengah = validateGuess(teksSpasi, SECRET_MIN, SECRET_MAX);
  // Act: validasi batas atas 100.
  const hasilAtas = validateGuess("100", SECRET_MIN, SECRET_MAX);
  // Act: validasi batas bawah 1.
  const hasilBawah = validateGuess("1", SECRET_MIN, SECRET_MAX);
  // Assert: ketiganya diterima dengan nilai yang benar.
  assert.deepEqual([hasilTengah.value, hasilAtas.value, hasilBawah.value], [42, 100, 1]);
  // Assert: status validnya juga benar.
  assert.equal(hasilTengah.ok && hasilAtas.ok && hasilBawah.ok, true);
});

// Kasus uji: status permainan menang saat benar, kalah saat percobaan habis, dan lanjut di antaranya.
test("status permainan menang, kalah, atau lanjut sesuai aturan", () => {
  // Arrange dan Act: tebakan benar langsung menang meski percobaan baru 1.
  const menang = nextStatus(RESULT.CORRECT, 1, MAX_ATTEMPTS);
  // Act: tebakan salah pada percobaan terakhir berarti kalah.
  const kalah = nextStatus(RESULT.LOW, MAX_ATTEMPTS, MAX_ATTEMPTS);
  // Act: tebakan salah saat masih ada sisa percobaan berarti lanjut.
  const lanjut = nextStatus(RESULT.HIGH, MAX_ATTEMPTS - 1, MAX_ATTEMPTS);
  // Assert: ketiga status sesuai.
  assert.deepEqual([menang, kalah, lanjut], [STATUS.WON, STATUS.LOST, STATUS.PLAYING]);
});

// Kasus uji: angka rahasia acak tetap berada di dalam rentang, dengan sumber acak yang bisa dikendalikan.
test("pickSecret memilih angka di dalam rentang untuk nilai acak ekstrem", () => {
  // Arrange: sumber acak yang selalu 0, mewakili nilai terkecil.
  const nolAcak = () => 0;
  // Arrange: sumber acak yang hampir 1, mewakili nilai terbesar.
  const hampirSatuAcak = () => 0.999999;
  // Act: pilih angka dengan dua sumber acak ekstrem.
  const terkecil = pickSecret(SECRET_MIN, SECRET_MAX, nolAcak);
  // Act: pilih angka dengan sumber acak hampir satu.
  const terbesar = pickSecret(SECRET_MIN, SECRET_MAX, hampirSatuAcak);
  // Assert: hasilnya tepat di kedua batas rentang.
  assert.deepEqual([terkecil, terbesar], [SECRET_MIN, SECRET_MAX]);
});

// Kasus uji: sisa percobaan tidak pernah negatif dan rekor hanya diganti jika lebih baik.
test("sisa percobaan dan rekor dihitung dengan benar", () => {
  // Arrange dan Act: dua percobaan dari tujuh menyisakan lima.
  const sisa = remainingAttempts(2, MAX_ATTEMPTS);
  // Act: percobaan melebihi batas tetap menghasilkan nol, bukan negatif.
  const sisaHabis = remainingAttempts(MAX_ATTEMPTS + 2, MAX_ATTEMPTS);
  // Act: rekor pertama selalu lebih baik.
  const rekorPertama = isBetterRecord(5, null);
  // Act: 4 percobaan lebih baik dari rekor 5.
  const rekorLebihBaik = isBetterRecord(4, 5);
  // Act: 6 percobaan tidak lebih baik dari rekor 5.
  const rekorTidakBaik = isBetterRecord(6, 5);
  // Assert: semua hasil sesuai aturan.
  assert.deepEqual([sisa, sisaHabis, rekorPertama, rekorLebihBaik, rekorTidakBaik], [5, 0, true, true, false]);
});

// Kasus uji: binary search selalu menemukan setiap angka 1-100 dalam batas langkah.
test("binary search selalu menemukan setiap angka 1-100 dalam batas langkah", () => {
  // Arrange: batas langkah untuk rentang 1-100 dihitung dari rumus.
  const batas = maxBinarySteps(SECRET_MIN, SECRET_MAX);
  // Act dan Assert: jalankan simulasi untuk setiap kemungkinan rahasia.
  for (let secret = SECRET_MIN; secret <= SECRET_MAX; secret += 1) {
    // Jalankan binary search untuk satu rahasia.
    const hasil = binarySearchGuess(SECRET_MIN, SECRET_MAX, secret);
    // Periksa jawabannya benar, selesai, dan tidak melewati batas langkah.
    assert.deepEqual([hasil.answer, hasil.status], [secret, KOMPUTER_STATUS.DONE]);
    // Periksa jumlah langkah tidak melebihi batas.
    assert.ok(hasil.steps <= batas, `rahasia ${secret} butuh ${hasil.steps} langkah`);
  }
  // Assert: batas untuk 1-100 memang 7 langkah.
  assert.equal(batas, 7);
});

// Kasus uji: mode mudah 1-50 selalu terselesaikan dalam batas percobaannya sendiri.
test("mode mudah 1-50 selalu selesai dalam 6 langkah", () => {
  // Arrange: ambil rentang dan batas percobaan mode mudah.
  const { min, max, maxAttempts } = MODES.mudah;
  // Act dan Assert: uji setiap rahasia di rentang mode mudah.
  for (let secret = min; secret <= max; secret += 1) {
    // Jalankan binary search untuk satu rahasia.
    const hasil = binarySearchGuess(min, max, secret);
    // Periksa jawabannya benar dan jumlah langkahnya tidak melebihi batas percobaan.
    assert.deepEqual([hasil.answer, hasil.steps <= maxAttempts], [secret, true]);
  }
});

// Kasus uji: umpan balik yang membuat rentang kosong menandai pencarian sebagai tidak konsisten.
test("umpan balik yang membuat rentang kosong menghasilkan status tidak konsisten", () => {
  // Arrange: rentang tinggal satu angka, yaitu 1, dengan tebakan 1.
  const sempit = { low: 1, high: 1, guess: 1, steps: 0, status: KOMPUTER_STATUS.PLAYING };
  // Act: pemain bilang terlalu kecil, padahal tebakan sudah yang terkecil. Batas bawah menjadi 2, melewati batas atas 1.
  const hasil = applyComputerFeedback(sempit, RESULT.LOW);
  // Assert: pencarian ditandai tidak konsisten dan langkah tetap dihitung.
  assert.deepEqual([hasil.status, hasil.steps], [KOMPUTER_STATUS.INCONSISTENT, 1]);
});

// Kasus uji: umpan balik normal mempersempit rentang dan memilih titik tengah yang baru.
test("umpan balik terlalu kecil menaikkan batas bawah dan menebak titik tengah baru", () => {
  // Arrange: pencarian awal 1-100 dengan tebakan pertama 50.
  const awal = startSearch(SECRET_MIN, SECRET_MAX);
  // Act: pemain bilang tebakan 50 terlalu kecil, sehingga rahasia ada di 51-100.
  const hasil = applyComputerFeedback(awal, RESULT.LOW);
  // Assert: batas bawah 51, batas atas 100, tebakan berikutnya 75, dan satu langkah tercatat.
  assert.deepEqual([hasil.low, hasil.high, hasil.guess, hasil.steps], [51, 100, 75, 1]);
});
