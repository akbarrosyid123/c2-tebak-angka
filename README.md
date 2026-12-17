# Starter C2 Tebak Angka (untuk siswa)

Kerjakan dari file ini, dengan urutan berikut:

1. Buka folder `starter/` di VS Code. Jika belum ada repo Git, jalankan `git init` sekali di folder ini. Jika belum ada repo Git, jalankan `git init` sekali di folder ini.
2. Jalankan `npm test`. Semua tes akan gagal dulu. Itu normal.
3. Isi `src/logic.js` dari TODO pertama sampai terakhir, satu per satu. Mulai dari `validateGuess`, `evaluateGuess`, dan `nextStatus`, karena fungsi lain bergantung padanya. Setiap selesai satu TODO, jalankan `npm test` lagi.
4. Setiap satu fungsi lulus tes, buat commit kecil. Tambahkan hanya file yang kamu ubah (contoh: `git add src/logic.js`), lalu `git commit -m "feat: tambah validasi tebakan"`. Aturan lengkap ada di `kurikulum/panduan-git-siswa.md`.
5. Bagian komputer (`startSearch`, `applyComputerFeedback`, `binarySearchGuess`, `maxBinarySteps`) dikerjakan terakhir.
6. Tes bonus: tambahkan satu tes sendiri untuk kasus batas yang belum tercakup oleh tes yang ada.

Catatan: ikuti aturan di `docs/` (problem, analisis-fitur, dekomposisi) bila perlu mengingat tujuan tiap fungsi. Aturan lengkap ada di `docs/analisis-fitur.md`.

Tampilan (`index.html`, `style.css`, `src/ui.js`, `src/main.js`) sudah disediakan sebagai kerangka. Isi fungsi TODO-nya setelah logikanya lulus tes. Saat halaman dibuka sebelum itu, konsol akan menampilkan error TODO. Itu normal.
