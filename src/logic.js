/**
 * File: src/logic.js
 * Tujuan: semua ATURAN permainan tebak angka. File ini tidak menyentuh halaman,
 * localStorage, atau console sama sekali.
 *
 * Kenapa dipisah? Supaya aturannya bisa diuji tanpa browser. Itu sebabnya semua
 * fungsi di sini "murni": hasilnya hanya bergantung pada parameter yang dikirim.
 * Sumber acak pun dikirim lewat parameter (random = Math.random) supaya di tes
 * bisa diganti dengan angka tetap.
 *
 * Dipakai oleh: src/main.js
 * Tes: tests/logic.test.js
 */

// Batas bawah angka rahasia. Angka terkecil yang boleh muncul.
export const SECRET_MIN = 1;
// Batas atas angka rahasia untuk mode normal. Angka terbesar yang boleh muncul.
export const SECRET_MAX = 100;
// Jumlah percobaan maksimal mode normal.
// log2(100) kira-kira 6,6, artinya binary search butuh paling banyak 7 langkah.
export const MAX_ATTEMPTS = 7;
// Batas atas mode mudah (bonus B1): angkanya cuma 1 sampai 50.
const MUDAH_MAX = 50;
// Jumlah percobaan mode mudah. log2(50) kira-kira 5,6, dibulatkan ke atas jadi 6.
const MUDAH_MAX_ATTEMPTS = 6;

// Daftar mode permainan. Tiap mode menyimpan rentang angkanya sendiri.
// Object.freeze membuat isi objek tidak bisa diubah saat program berjalan.
export const MODES = Object.freeze({
  // Mode normal: tebak 1 sampai 100, kesempatan 7 kali.
  normal: Object.freeze({ id: "normal", min: SECRET_MIN, max: SECRET_MAX, maxAttempts: MAX_ATTEMPTS }),
  // Mode mudah: tebak 1 sampai 50, kesempatan 6 kali.
  mudah: Object.freeze({ id: "mudah", min: SECRET_MIN, max: MUDAH_MAX, maxAttempts: MUDAH_MAX_ATTEMPTS }),
});

// Kemungkinan hasil satu tebakan.
//   LOW     = tebakan terlalu kecil, angka rahasia ada di atasnya
//   HIGH    = tebakan terlalu besar, angka rahasia ada di bawahnya
//   CORRECT = tebakan tepat
export const RESULT = Object.freeze({ LOW: "low", HIGH: "high", CORRECT: "correct" });

// Status permainan pemain: masih lanjut, sudah menang, atau sudah kalah.
export const STATUS = Object.freeze({ PLAYING: "lanjut", WON: "menang", LOST: "kalah" });

// Status pencarian komputer saat komputer yang menebak:
//   PLAYING      = masih menebak
//   DONE         = sudah menemukan angka pemain
//   INCONSISTENT = jawaban pemain saling bertentangan (misalnya bilang "terlalu kecil"
//                  padahal rentangnya sudah habis), jadi pencarian dihentikan
export const KOMPUTER_STATUS = Object.freeze({ PLAYING: "lanjut", DONE: "selesai", INCONSISTENT: "tidak-konsisten" });

// Alasan sebuah tebakan ditolak. Teks kalimatnya dibuat di ui.js, bukan di sini.
export const REASON = Object.freeze({ OK: "ok", KOSONG: "kosong", BUKAN_ANGKA: "bukan-angka", DI_LUAR_RENTANG: "di-luar-rentang" });

// Pola untuk bilangan bulat: hanya digit 0-9, tanpa tanda minus, tanpa titik desimal,
// dan tanpa notasi ilmiah. Contoh yang cocok: "7", "42", "100". Contoh yang tidak: "3.5", "1e2", "-5".
const POLA_BILANGAN_BULAT = /^\d+$/;

// Memeriksa isian pemain SEBELUM dipakai menghitung.
// Hasilnya selalu objek { ok, reason, value }:
//   ok     = true kalau tebakan sah
//   reason = alasan penolakan, dipakai ui.js untuk memilih kalimat pesan
//   value  = angka hasil konversi, atau null kalau tebakan ditolak
// Contoh: " 42 " -> { ok: true,  reason: "ok",             value: 42 }
//         ""     -> { ok: false, reason: "kosong",         value: null }
//         "abc"  -> { ok: false, reason: "bukan-angka",    value: null }
//         "101"  -> { ok: false, reason: "di-luar-rentang", value: null }
export function validateGuess(raw, min = SECRET_MIN, max = SECRET_MAX) {
  // Langkah 1: ubah isian menjadi teks dan buang spasi di kiri-kanan.
  // null/undefined dianggap teks kosong supaya tidak error. "  42  " menjadi "42".
  const teks = String(raw ?? "").trim();
  // Langkah 2: teks kosong (atau isinya cuma spasi) berarti pemain belum mengisi apa pun.
  if (teks === "") {
    return { ok: false, reason: REASON.KOSONG, value: null };
  }
  // Langkah 3: tolak semua yang bukan deretan digit. Ini menangkap huruf, desimal
  // seperti "3.5", tanda minus seperti "-5", dan notasi ilmiah seperti "1e2".
  if (!POLA_BILANGAN_BULAT.test(teks)) {
    return { ok: false, reason: REASON.BUKAN_ANGKA, value: null };
  }
  // Langkah 4: setelah lolos pola digit, Number() pasti menghasilkan bilangan bulat.
  const angka = Number(teks);
  // Langkah 5: angka harus berada di dalam rentang mode yang sedang dimainkan.
  if (angka < min || angka > max) {
    return { ok: false, reason: REASON.DI_LUAR_RENTANG, value: null };
  }
  // Semua pemeriksaan lolos: tebakan sah dan nilainya dipakai pemanggil.
  return { ok: true, reason: REASON.OK, value: angka };
}

// Membandingkan tebakan dengan angka rahasia dan mengembalikan petunjuknya.
// Contoh: evaluateGuess(30, 50) -> "low" (30 terlalu kecil, rahasianya 50)
//         evaluateGuess(70, 50) -> "high" (70 terlalu besar)
//         evaluateGuess(50, 50) -> "correct" (tepat)
export function evaluateGuess(guess, secret) {
  // Tebakan lebih kecil dari rahasia: pemain harus menebak lebih besar.
  if (guess < secret) {
    return RESULT.LOW;
  }
  // Tebakan lebih besar dari rahasia: pemain harus menebak lebih kecil.
  if (guess > secret) {
    return RESULT.HIGH;
  }
  // Bukan lebih kecil dan bukan lebih besar, berarti pasti sama (tepat).
  return RESULT.CORRECT;
}

// Menentukan permainan berlanjut, menang, atau kalah setelah satu tebakan.
// Contoh: nextStatus("correct", 1, 7) -> "menang" (langsung menang walau baru 1 percobaan)
//         nextStatus("low", 7, 7)     -> "kalah"  (percobaan sudah habis)
//         nextStatus("high", 3, 7)    -> "lanjut" (masih ada sisa percobaan)
export function nextStatus(result, attempts, maxAttempts = MAX_ATTEMPTS) {
  // Tebakan benar selalu berarti menang, berapa pun percobaan yang sudah dipakai.
  if (result === RESULT.CORRECT) {
    return STATUS.WON;
  }
  // Tebakan salah dan percobaan sudah mencapai batas berarti kalah.
  if (attempts >= maxAttempts) {
    return STATUS.LOST;
  }
  // Selain itu masih ada sisa percobaan, permainan lanjut.
  return STATUS.PLAYING;
}

// Menghitung sisa percobaan supaya bisa ditampilkan ke pemain.
// Contoh: remainingAttempts(2, 7) -> 5.
// Kalau percobaan melebihi batas (misalnya 9 dari 7), hasilnya tetap 0, bukan minus.
export function remainingAttempts(attempts, maxAttempts) {
  // Math.max memilih angka terbesar antara 0 dan hasil pengurangan, jadi tidak pernah negatif.
  return Math.max(0, maxAttempts - attempts);
}

// Memilih angka rahasia secara acak di dalam rentang [min, max].
// Kedua ujung rentang ikut, jadi 1 dan 100 sama-sama mungkin.
// Parameter random bisa diganti saat tes supaya hasilnya pasti.
// Contoh: pickSecret(1, 100, () => 0)     -> 1   (nilai acak terkecil)
//         pickSecret(1, 100, () => 0.999) -> 100 (nilai acak terbesar)
export function pickSecret(min, max, random = Math.random) {
  // Jumlah kemungkinan angka. Untuk 1 sampai 100 hasilnya 100.
  const jumlah = max - min + 1;
  // random() menghasilkan 0 sampai hampir 1.
  // Math.floor(random() * jumlah) menghasilkan 0 sampai jumlah - 1.
  // Ditambah min, hasil akhirnya min sampai max.
  const angka = min + Math.floor(random() * jumlah);
  // Math.min hanya jaring pengaman kalau sumber acak mengembalikan tepat 1.
  return Math.min(max, angka);
}

// Menentukan apakah jumlah percobaan ini lebih baik dari rekor yang tersimpan.
// Makin sedikit percobaan, makin baik. Contoh: 4 percobaan lebih baik dari rekor 5.
export function isBetterRecord(attempts, best) {
  // Belum punya rekor (null) berarti percobaan apa pun menjadi rekor pertama.
  if (best === null || best === undefined) {
    return true;
  }
  // Rekor hanya diganti kalau percobaan baru lebih sedikit dari rekor lama.
  return attempts < best;
}

// Menghitung tebakan komputer tepat di tengah rentang [low, high].
// Contoh: nextBinaryGuess(1, 100) -> 50, nextBinaryGuess(51, 100) -> 75.
// Math.floor dipakai supaya hasilnya selalu bilangan bulat (pembulatan ke bawah).
export function nextBinaryGuess(low, high) {
  // Titik tengah = (batas bawah + batas atas) / 2.
  return Math.floor((high + low) / 2);
}

// Membuat keadaan awal pencarian komputer, yaitu rentang penuh dan tebakan tengah.
// Contoh: startSearch(1, 100) -> { low: 1, high: 100, guess: 50, steps: 0, status: "lanjut" }
export function startSearch(min, max) {
  return {
    // Rentang awal adalah rentang penuh mode yang aktif.
    low: min,
    high: max,
    // Tebakan pertama langsung di tengah rentang.
    guess: nextBinaryGuess(min, max),
    // Jumlah langkah dihitung dari umpan balik pemain, jadi tebakan pertama masih 0.
    steps: 0,
    // Pencarian baru dimulai, statusnya masih lanjut.
    status: KOMPUTER_STATUS.PLAYING,
  };
}

// Memperbarui pencarian komputer setelah pemain menjawab tebakan komputer.
// feedback isinya salah satu dari RESULT: "low", "high", atau "correct".
// Contoh: dari rentang 1-100 dengan tebakan 50, pemain menjawab "low",
//         maka rentang berubah jadi 51-100 dan komputer menebak 75.
export function applyComputerFeedback(search, feedback) {
  // Pencarian yang sudah selesai (selesai/tidak konsisten) tidak perlu diubah lagi.
  if (search.status !== KOMPUTER_STATUS.PLAYING) {
    return search;
  }

  // Setiap jawaban pemain berarti satu tebakan komputer sudah dipakai.
  const steps = search.steps + 1;
  // Pemain menjawab "correct": komputer sudah menemukan angka, pencarian selesai.
  if (feedback === RESULT.CORRECT) {
    return { ...search, steps, status: KOMPUTER_STATUS.DONE };
  }
  // Jawaban "low" (tebakan komputer terlalu kecil): angka pemain lebih besar,
  // jadi batas bawah naik satu angka dari tebakan tadi. Selain itu batas bawah tetap.
  const low = feedback === RESULT.LOW ? search.guess + 1 : search.low;
  // Jawaban "high" (tebakan komputer terlalu besar): angka pemain lebih kecil,
  // jadi batas atas turun satu angka dari tebakan tadi. Selain itu batas atas tetap.
  const high = feedback === RESULT.HIGH ? search.guess - 1 : search.high;
  // Kalau batas bawah melewati batas atas, jawaban pemain saling bertentangan.
  // Contoh: rentang tinggal 1-1, komputer menebak 1, pemain bilang "terlalu kecil".
  if (low > high) {
    return { ...search, low, high, steps, status: KOMPUTER_STATUS.INCONSISTENT };
  }
  // Rentang masih masuk akal: komputer menebak titik tengah yang baru.
  return { low, high, guess: nextBinaryGuess(low, high), steps, status: KOMPUTER_STATUS.PLAYING };
}

// Menjalankan binary search dari awal sampai selesai untuk satu angka rahasia.
// Ini dipakai tes untuk membuktikan komputer selalu menemukan angka dalam batas langkah.
export function binarySearchGuess(min, max, secret) {
  // Mulai pencarian dengan rentang penuh.
  let search = startSearch(min, max);
  // Ulangi selama statusnya masih "lanjut": nilai tebakannya, lalu persempit rentang.
  while (search.status === KOMPUTER_STATUS.PLAYING) {
    // Bandingkan tebakan komputer dengan angka rahasia untuk mendapat petunjuk.
    const feedback = evaluateGuess(search.guess, secret);
    // Persempit rentang berdasarkan petunjuk itu. Rentangnya pasti makin kecil.
    search = applyComputerFeedback(search, feedback);
  }
  // Jawaban hanya diisi kalau pencarian benar-benar selesai.
  // Kalau statusnya "tidak konsisten", tidak ada jawaban (null).
  const answer = search.status === KOMPUTER_STATUS.DONE ? search.guess : null;
  // Kembalikan jawaban, jumlah langkah, dan status akhirnya.
  return { answer, steps: search.steps, status: search.status };
}

// Batas maksimal langkah binary search untuk rentang [min, max].
// Idenya: setiap langkah memotong jumlah kemungkinan menjadi setengah.
// Jadi banyak langkah = log2(jumlah kemungkinan), dibulatkan ke atas.
// Contoh: rentang 1-100 punya 100 kemungkinan, log2(100) = 6,6 -> dibulatkan jadi 7.
export function maxBinarySteps(min, max) {
  // Hitung jumlah kemungkinan angka dalam rentang.
  const possibilities = max - min + 1;
  // Logaritma basis 2 menunjukkan berapa kali rentang bisa dibelah dua,
  // lalu Math.ceil membulatkannya ke atas karena jumlah langkah harus bilangan bulat.
  return Math.ceil(Math.log2(possibilities));
}
