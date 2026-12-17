/**
 * File: src/storage.js
 * Tujuan: satu-satunya file yang menyentuh localStorage, yaitu tempat browser
 * menyimpan data kecil yang tidak hilang saat halaman ditutup.
 *
 * Yang disimpan hanya satu angka: rekor jumlah percobaan terkecil.
 * Contoh: pemain menang dalam 5 percobaan, maka yang disimpan "5".
 *
 * Kenapa semua akses dibungkus try/catch?
 * localStorage bisa DIBLOKIR (mode privat, izin browser ditolak, kuota penuh).
 * Kalau itu terjadi, jangan sampai permainan ikut rusak. Cukup anggap belum ada rekor.
 *
 * Dipakai oleh: src/main.js
 * Tes: uji manual di browser (localStorage tidak ada di Node.js)
 */

// Nama kunci penyimpanan. Semua akses memakai konstanta ini supaya tidak salah ketik.
export const KUNCI_REKOR = "tebak-angka.rekor";

// Membaca rekor yang tersimpan.
// Hasilnya angka percobaan (misalnya 5), atau null kalau belum ada rekor / datanya rusak.
export function loadBestScore() {
  // try: jalankan kode yang mungkin gagal. catch: tangani kalau gagal, tanpa menghentikan game.
  try {
    // Ambil teks yang tersimpan. Null kalau kunci ini belum pernah diisi.
    const teks = localStorage.getItem(KUNCI_REKOR);
    // Belum ada rekor: kembalikan null, nanti ui.js menampilkan "Belum ada rekor...".
    if (teks === null) {
      return null;
    }
    // localStorage selalu menyimpan teks, jadi ubah dulu menjadi angka.
    const angka = Number(teks);
    // Terima hanya bilangan bulat positif. Nilai aneh (NaN, desimal, 0, minus) dianggap rusak.
    return Number.isInteger(angka) && angka > 0 ? angka : null;
  } catch {
    // Penyimpanan diblokir/tidak tersedia: anggap belum ada rekor, permainan tetap jalan.
    return null;
  }
}

// Menyimpan rekor baru (jumlah percobaan terkecil).
// Hasilnya true kalau berhasil disimpan, false kalau gagal.
export function saveBestScore(attempts) {
  // Sama seperti membaca, menulis pun bisa melempar error (misalnya kuota penuh).
  try {
    // localStorage hanya bisa menyimpan teks, jadi angka diubah dulu dengan String().
    localStorage.setItem(KUNCI_REKOR, String(attempts));
    // Penulisan berhasil.
    return true;
  } catch {
    // Gagal menyimpan: rekor tetap berlaku selama halaman belum ditutup.
    return false;
  }
}
