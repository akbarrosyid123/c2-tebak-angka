/**
 * File: src/ui.js
 * Tujuan: semua urusan TAMPILAN dan pembacaan input.
 *
 * Aturan penting:
 *   1. File ini TIDAK menghitung keputusan apa pun. Menang/kalah/petunjuk datang
 *      dari logic.js, lalu main.js yang meneruskannya ke sini.
 *   2. Semua teks dipasang dengan textContent, bukan innerHTML, supaya aman.
 *   3. Nama kelas CSS (riwayat-item, pesan, error) harus sama dengan style.css.
 *
 * Dipakai oleh: src/main.js
 * Tes: uji manual di browser
 */

// Mengimpor konstanta hasil/status supaya teks di sini memakai nilai yang sama dengan logic.js.
import { RESULT, REASON, STATUS, KOMPUTER_STATUS } from "./logic.js";

// Mengubah satu hasil tebakan menjadi kalimat petunjuk yang tampil di halaman.
// Contoh: messageForResult("low") -> "Terlalu kecil!"
export function messageForResult(result) {
  // Tebakan di bawah angka rahasia.
  if (result === RESULT.LOW) {
    return "Terlalu kecil!";
  }
  // Tebakan di atas angka rahasia.
  if (result === RESULT.HIGH) {
    return "Terlalu besar!";
  }
  // Tebakan tepat.
  if (result === RESULT.CORRECT) {
    return "Benar!";
  }
  // Nilai yang tidak dikenal tidak diberi teks palsu.
  return "";
}

// Mengubah alasan penolakan dari validateGuess menjadi kalimat penjelasan.
// min dan max dipakai untuk menyebut rentang yang sedang dimainkan.
// Contoh: messageForReason("kosong", 1, 100) -> "Ketik angka dulu."
export function messageForReason(reason, min, max) {
  // Kotak tebakan belum diisi.
  if (reason === REASON.KOSONG) {
    return "Ketik angka dulu.";
  }
  // Isian bukan bilangan bulat: huruf, desimal, minus, atau notasi ilmiah.
  if (reason === REASON.BUKAN_ANGKA) {
    return "Masukan bukan angka. Bukan huruf atau desimal.";
  }
  // Angkanya valid tapi di luar rentang mode yang sedang dipakai.
    if (reason === REASON.DI_LUAR_RENTANG) {
    return `Angka harus di antara ${min} dan ${max}.`;
  }
  // Alasan tak dikenal tidak menampilkan pesan.
  return "";
  }

// Kalimat status akhir permainan.
// Contoh: messageForStatus("menang", 45) -> "Kamu menang! Tekan Main Lagi untuk bermain ulang."
//         messageForStatus("kalah", 45)  -> "Kesempatan habis. Angka rahasianya 45. ..."
export function messageForStatus(status, secret) {
  // Menang: pemain menebak tepat sebelum percobaan habis.
  if (status === STATUS.WON) {
    return "Kamu menang! Tekan Main Lagi untuk bermain ulang.";
  }
  // Kalah: percobaan habis, jadi angka rahasianya dibuka di sini.
  if (status === STATUS.LOST) {
    return `Kesempatan habis. Angka rahasianya ${secret}. Tekan Main Lagi untuk bermain ulang.`;
  }
  // Permainan masih berjalan, jadi belum ada pesan akhir.
  return "";
}

// Menulis baris info di atas panel pemain, misalnya:
// "Tebak angka 1 sampai 100. Sisa percobaan: 7 dari 7."
// view berisi min, max, remaining (sisa), dan maxAttempts (batas percobaan).
export function renderInfo(infoEl, view) {
  infoEl.textContent = `Tebak angka ${view.min} sampai ${view.max}. Sisa percobaan: ${view.remaining} dari ${view.maxAttempts}.`;
}

// Mengambil teks dari kotak tebakan apa adanya.
// Pembersihan spasi dan pengecekan angka bukan tugas file ini, tapi validateGuess di logic.js.
export function readGuess(inputEl) {
  return inputEl.value;
}

// Menampilkan satu pesan di bawah kotak tebakan.
// isError = true membuat teks berwarna merah (untuk penolakan), false = hijau (petunjuk biasa).
export function showMessage(el, text, isError) {
  // Teks dipasang lewat textContent supaya isi HTML dari pengguna tidak ikut dijalankan.
  el.textContent = text;
  // toggle(kelas, kondisi): kelas "error" ditambah kalau isError true, dicabut kalau false.
  el.classList.toggle("error", Boolean(isError));
}

// Menggambar daftar riwayat tebakan, satu baris per tebakan, bernomor urut.
// Contoh isi history: [{ guess: 30, result: "high" }, { guess: 25, result: "low" }]
// Hasil di halaman: "1. Tebakan 30: Terlalu besar!" lalu "2. Tebakan 25: Terlalu kecil!"
export function renderHistory(listEl, history) {
  // Kosongkan daftar lama dulu supaya tidak menumpuk setiap render dipanggil.
  listEl.textContent = "";
  // entries() memberi pasangan [nomor urut, data] untuk setiap tebakan.
  for (const [index, item] of history.entries()) {
    // Buat satu elemen <li> baru untuk baris ini.
    const li = document.createElement("li");
    // Kelas ini sudah punya garis putus-putus di style.css.
    li.className = "riwayat-item";
    // Nomor urut dimulai dari 1, diikuti tebakan dan petunjuknya.
    li.textContent = `${index + 1}. Tebakan ${item.guess}: ${messageForResult(item.result)}`;
    // Pasang baris ke dalam daftar.
    listEl.append(li);
  }
}

// Menampilkan rekor percobaan terbaik di bawah riwayat.
// Contoh: renderBest(el, 5) -> "Rekor: 5 percobaan terbaik".
// Kalau best masih null, tampilkan ajakan untuk bermain.
export function renderBest(el, best) {
  // null berarti pemain belum pernah menyelesaikan satu permainan pun.
  if (best === null) {
    el.textContent = "Belum ada rekor. Menangkan satu permainan untuk membuat rekor.";
    return;
  }
  // Rekor berisi jumlah percobaan terkecil yang pernah dicapai.
  el.textContent = `Rekor: ${best} percobaan terbaik`;
}

// Mengatur apakah kotak tebakan dan tombol Tebak boleh dipakai.
// isPlaying = false dipakai saat permainan sudah menang/kalah.
export function renderControls(inputEl, buttonEl, isPlaying) {
  // Saat permainan selesai, kotak dan tombol dimatikan supaya tebakan baru tidak masuk.
  inputEl.disabled = !isPlaying;
  buttonEl.disabled = !isPlaying;
}

// Menampilkan keadaan panel komputer: kalimat tebakan, jumlah langkah, dan tombol umpan balik.
// els berisi { info, steps, buttons } (tiga tombol: terlalu kecil, terlalu besar, benar).
// view adalah keadaan pencarian dari logic.js, atau null kalau komputer belum mulai.
export function renderComputer(els, view, rentang) {
  // Belum ada pencarian: komputer belum menebak apa pun.
  if (view === null) {
    // Minta pemain menekan Mulai dan memikirkan angka dalam rentang mode aktif.
    els.info.textContent = `Klik Mulai, lalu pikirkan angka dari ${rentang.min} sampai ${rentang.max}.`;
    // Kosongkan tulisan jumlah langkah.
    els.steps.textContent = "";
    // Nonaktifkan tombol umpan balik karena belum ada tebakan untuk dijawab.
    for (const button of els.buttons) {
      button.disabled = true;
    }
    // Hentikan fungsi di sini.
    return;
  }
  // Ada pencarian: pilih kalimat sesuai statusnya (tidak konsisten / selesai / masih menebak).
  els.info.textContent = computerText(view);
  // Tampilkan jumlah langkah yang sudah dipakai komputer, misalnya "Langkah: 2".
  els.steps.textContent = `Langkah: ${view.steps}`;
  // Tombol umpan balik hanya aktif saat pencarian masih berjalan.
  for (const button of els.buttons) {
    // disabled = true kalau status bukan "lanjut".
    button.disabled = view.status !== KOMPUTER_STATUS.PLAYING;
  }
}

// Menyusun kalimat panel komputer sesuai status pencarian.
// Dipisah supaya renderComputer tetap pendek dan mudah dibaca.
function computerText(view) {
  // Jawaban pemain saling bertentangan, jadi pencarian dihentikan.
  if (view.status === KOMPUTER_STATUS.INCONSISTENT) {
    return "Jawaban tidak konsisten. Tekan Mulai untuk mengulang.";
  }
  // Pencarian selesai: beri tahu angka yang ditemukan dan jumlah langkahnya.
  if (view.status === KOMPUTER_STATUS.DONE) {
    return `Komputer menemukan angkamu, yaitu ${view.guess}, dalam ${view.steps} langkah.`;
  }
  // Pencarian masih berjalan: tanyakan apakah tebakan komputer terlalu kecil/besar/benar.
  return `Komputer menebak ${view.guess}. Apakah tebakan ini terlalu kecil, terlalu besar, atau benar?`;
}
