/**
 * File: src/main.js
 * Tujuan: menyambungkan semua bagian menjadi satu permainan yang jalan:
 * state (data permainan), fungsi logika, penyimpanan rekor, tampilan, dan event.
 *
 * Ini satu-satunya file yang tahu semua modul lain (composition root).
 *
 * ALUR PERMAINAN (supaya mudah diikuti):
 *   1. init()  -> mengambil elemen halaman, memasang event, lalu resetGame().
 *   2. resetGame() -> memilih angka rahasia baru dan mengosongkan percobaan.
 *   3. Pemain menekan "Tebak" -> onGuess() memvalidasi isian, menilai tebakan,
 *      mencatat ke riwayat, lalu menentukan menang/kalah/lanjut.
 *   4. Setiap perubahan state SELALU diakhiri render(), yang menggambar ulang
 *      tampilan dari state. Tidak ada yang mengubah tampilan langsung.
 *
 * Dipakai oleh: index.html (lewat script type="module")
 * Tes: uji manual di browser
 */

// Mengimpor konstanta dan fungsi aturan permainan dari logic.js.
import {
  MODES, RESULT, STATUS, KOMPUTER_STATUS,
  validateGuess, evaluateGuess, nextStatus, remainingAttempts,
  pickSecret, isBetterRecord, startSearch, applyComputerFeedback,
} from "./logic.js";
// Mengimpor fungsi penyimpanan rekor. Hanya storage.js yang menyentuh localStorage.
import { loadBestScore, saveBestScore } from "./storage.js";
// Mengimpor fungsi tampilan dan pembacaan input.
import {
  renderInfo, readGuess, showMessage, messageForReason, messageForResult,
  messageForStatus, renderHistory, renderBest, renderControls, renderComputer,
} from "./ui.js";

// State tunggal permainan. Semua data yang berubah disimpan di satu objek ini.
const state = {
  // Mode aktif (normal/mudah): menentukan rentang angka dan jumlah percobaan.
  mode: MODES.normal,
  // Angka rahasia yang harus ditebak pemain. Diisi ulang setiap permainan baru.
  secret: 0,
  // Berapa tebakan sah yang sudah dilakukan pemain.
  attempts: 0,
  // Daftar tebakan pemain beserta petunjuknya, untuk ditampilkan sebagai riwayat.
  history: [],
  // Status permainan: "lanjut", "menang", atau "kalah".
  status: STATUS.PLAYING,
  // Pesan terakhir di bawah kotak tebakan. isError = true membuat pesannya merah.
  message: { text: "", isError: false },
  // Rekor percobaan terbaik yang dibaca dari localStorage. Null berarti belum ada.
  best: null,
  // Keadaan pencarian komputer. Null artinya komputer belum mulai menebak.
  computer: null,
};

// Elemen halaman diambil SEKALI saat modul dijalankan, lalu disimpan di variabel.
// Aman karena script type="module" baru berjalan setelah HTML selesai dibaca.
// --- Panel pemain ---
const infoEl = document.querySelector("#info");
const rangeSelect = document.querySelector("#rangeSelect");
const guessInput = document.querySelector("#guessInput");
const guessButton = document.querySelector("#guessButton");
const messageEl = document.querySelector("#message");
const historyEl = document.querySelector("#history");
const bestEl = document.querySelector("#best");
const restartButton = document.querySelector("#restartButton");
// --- Panel komputer ---
const computerStartButton = document.querySelector("#computerStartButton");
const computerInfoEl = document.querySelector("#computerInfo");
const computerStepsEl = document.querySelector("#computerSteps");
const btnLow = document.querySelector("#btnLow");
const btnHigh = document.querySelector("#btnHigh");
const btnCorrect = document.querySelector("#btnCorrect");

// Menggambar ulang SELURUH tampilan berdasarkan isi state.
// Semua fungsi render di ui.js hanya menulis teks/atribut, jadi aman dipanggil berkali-kali.
function render() {
  // Info rentang dan sisa percobaan. Sisanya dihitung dengan remainingAttempts.
  renderInfo(infoEl, {
    min: state.mode.min,
    max: state.mode.max,
    remaining: remainingAttempts(state.attempts, state.mode.maxAttempts),
    maxAttempts: state.mode.maxAttempts,
  });
  // Daftar riwayat tebakan pemain.
  renderHistory(historyEl, state.history);
  // Tulisan rekor di bawah riwayat.
  renderBest(bestEl, state.best);
  // Kotak tebakan dan tombol Tebak: aktif hanya kalau permainan masih berjalan.
  renderControls(guessInput, guessButton, state.status === STATUS.PLAYING);
  // Pesan terakhir (petunjuk, penolakan, atau status akhir).
  showMessage(messageEl, state.message.text, state.message.isError);
  // Panel komputer: kalimat, jumlah langkah, dan tombol umpan balik.
  renderComputer(
    {
      info: computerInfoEl,
      steps: computerStepsEl,
      buttons: [btnLow, btnHigh, btnCorrect],
    },
    state.computer,
    state.mode,
  );
  // Pilihan rentang di halaman disamakan dengan mode yang aktif.
  rangeSelect.value = state.mode.id;
}

// Memulai permainan baru: angka rahasia baru, percobaan dan riwayat dikosongkan.
// Mode komputer tidak direset di sini (direset terpisah saat mode rentang diganti).
function resetGame() {
  // Pilih angka rahasia acak dari rentang mode yang aktif.
  state.secret = pickSecret(state.mode.min, state.mode.max);
  // Kembalikan hitungan percobaan dan riwayat ke nol.
  state.attempts = 0;
  state.history = [];
  // Permainan mulai lagi dari status "lanjut" tanpa pesan.
  state.status = STATUS.PLAYING;
  state.message = { text: "", isError: false };
  // Kosongkan kotak tebakan di halaman.
  guessInput.value = "";
  // Gambar ulang tampilan dengan state yang baru.
  render();
}

// Memproses satu tebakan pemain, dari validasi sampai rekor.
function onGuess() {
  // Kalau permainan sudah selesai (menang/kalah), abaikan klik Tebak.
  if (state.status !== STATUS.PLAYING) {
    return;
  }
  // Baca isian, lalu minta logic.js memeriksanya (kosong/bukan angka/di luar rentang).
  const check = validateGuess(readGuess(guessInput), state.mode.min, state.mode.max);
  // Kalau ditolak: tampilkan alasannya dengan warna merah, percobaan TIDAK bertambah.
  if (!check.ok) {
    state.message = {
      text: messageForReason(check.reason, state.mode.min, state.mode.max),
      isError: true,
    };
    render();
    return;
  }
  // Tebakan sah: bandingkan dengan angka rahasia untuk mendapat petunjuk.
  const result = evaluateGuess(check.value, state.secret);
  // Catat satu percobaan dan simpan tebakan ini ke riwayat.
  state.attempts += 1;
  state.history.push({ guess: check.value, result });
  // Tentukan status permainan setelah tebakan ini.
  state.status = nextStatus(result, state.attempts, state.mode.maxAttempts);

  // Masih lanjut: cukup tampilkan petunjuk tebakan tadi.
  if (state.status === STATUS.PLAYING) {
    state.message = { text: messageForResult(result), isError: false };
  } else {
    // Selesai: tampilkan pesan menang atau kalah.
    state.message = { text: messageForStatus(state.status, state.secret), isError: false };
    // Kalau menang dan hasilnya lebih baik dari rekor, simpan rekor baru.
    if (state.status === STATUS.WON && isBetterRecord(state.attempts, state.best)) {
      state.best = state.attempts;
      // Simpan ke localStorage. Kalau gagal, rekor tetap berlaku selama halaman terbuka.
      saveBestScore(state.attempts);
    }
  }
  // Tampilkan semua perubahan tadi di halaman.
  render();
}

// Dipanggil saat pemain mengganti pilihan rentang (1-100 atau 1-50).
function onModeChange() {
  const newMode = MODES[rangeSelect.value];
  // Abaikan kalau mode yang dipilih sama dengan mode aktif.
  if (!newMode) {
    return;
  }
  // Ganti mode aktif, lalu mulai permainan baru.
  state.mode = newMode;
  state.computer = null; // reset pencarian komputer saat mode diganti
  resetGame();
}

// Dipanggil saat tombol Mulai di panel komputer ditekan.
function onComputerStart() {
  // Pencarian selalu dimulai dari rentang penuh mode yang aktif.
  state.computer = startSearch(state.mode.min, state.mode.max);
  render();
}

// Dipanggil saat pemain menjawab tebakan komputer:
// "terlalu kecil" (LOW), "terlalu besar" (HIGH), atau "benar" (CORRECT).
function onComputerFeedback(feedback) {
  // Abaikan klik kalau pencarian belum dimulai atau sudah selesai.
  if (state.computer === null) {
    return;
  }
  // logic.js yang mempersempit rentang dan menghitung tebakan berikutnya.
  state.computer = applyComputerFeedback(state.computer, feedback);
  render();
}

// Menyiapkan halaman: memasang semua event, membaca rekor, lalu memulai permainan.
function init() {
  // Tombol Tebak: memproses satu tebakan.
  guessButton.addEventListener("click", onGuess);
  // Tombol Enter di kotak tebakan diperlakukan sama seperti menekan Tebak.
  guessInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      onGuess();
    }
  });
  // Tombol Main Lagi: permainan baru dengan mode yang sama.
  restartButton.addEventListener("click", resetGame);
  // Ganti pilihan rentang: mode dan permainan ikut berganti.
  rangeSelect.addEventListener("change", onModeChange);
  // Tombol Mulai: komputer mulai menebak.
  computerStartButton.addEventListener("click", onComputerStart);
  // Tiga tombol umpan balik mengirim nilai RESULT yang sesuai ke onComputerFeedback.
  btnLow.addEventListener("click", () => onComputerFeedback(RESULT.LOW));
  btnHigh.addEventListener("click", () => onComputerFeedback(RESULT.HIGH));
  btnCorrect.addEventListener("click", () => onComputerFeedback(RESULT.CORRECT));

  // Baca rekor dari localStorage sekali saat halaman dibuka.
  state.best = loadBestScore();
  // Tampilkan mode awal di pilihan rentang.
  rangeSelect.value = state.mode.id;
  // Mulai permainan pertama.
  resetGame();
}

// Jalankan init() setelah HTML selesai dimuat. Kalau modul ini baru dimuat setelah
// DOMContentLoaded (misalnya lewat import dinamis), langsung jalankan init().
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}
