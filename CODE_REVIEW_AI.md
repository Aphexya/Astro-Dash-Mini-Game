# Catatan Code Review & Penanganan Edge Case (AI-Assisted Workflow)

Dokumen ini mencatat hasil peninjauan manual (*code review*) terhadap kerangka kode awal *mini-game* 2D, sesuai prinsip **Masmudi, S.Kom.** pada webinar *Future-Ready Tech Career* (bahwa kode yang dibantu AI wajib di-review, diuji *edge case*-nya, dan dipertanggungjawabkan oleh engineer).

## 1. Pemisahan Arsitektur (*Separation of Concerns*)
- **Temuan awal:** Kode game Canvas sering menumpuk logika fisika, input, dan penggambaran (*render*) dalam satu file sehingga sulit diuji.
- **Perbaikan:** Logika inti dipindahkan ke `logic.js` sebagai fungsi murni (*pure functions*) yang bisa dijalankan baik di browser maupun di `node --test` tanpa ketergantungan DOM.

## 2. Daftar *Edge Case* yang Diperiksa & Diperbaiki
1. **Lonjakan `deltaTime` saat pindah tab browser (*Tab-Switch Spike*):**  
   Jika pemain berpindah tab lalu kembali ke game, selisih waktu antar-frame bisa mencapai beberapa detik dan membuat objek meloncat menembus pemain. Diperbaiki melalui `clampDeltaTime` dengan batas maksimum `0.05` detik per frame.
2. **Pemain keluar batas layar (*Canvas Boundary Overflow*):**  
   Koordinat pemain dikunci melalui `clampPlayerPosition` agar tidak pernah keluar dari area `640x420`.
3. **Kecepatan gerak diagonal lebih cepat dari gerak lurus:**  
   Gerakan diagonal dinormalisasi (`Math.hypot(dx, dy)`) agar kecepatan horizontal + vertikal tetap konsisten.
4. **Penghitungan skor ganda (*Double Scoring*) pada item yang sama:**  
   Flag `star.collected` dicek di dalam `collectStarOnce` sebelum menambah skor sehingga satu bintang hanya terhitung tepat satu kali.
5. **Tabrakan berulang dalam satu detik (*Instant Multi-Hit*):**  
   Ditambahkan `invulnTimer` selama `1.2` detik setelah terkena asteroid agar 1 tabrakan tidak langsung menghabiskan 3 nyawa sekaligus.
6. **Kompatibilitas `localStorage` di mode privat / `file://`:**  
   Pembacaan dan penyimpanan *high score* dibungkus `try/catch` agar game tidak crash jika penyimpanan browser dibatasi.
