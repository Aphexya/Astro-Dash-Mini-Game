# Astro Dash — Prototipe Mini-Game 2D

Proyek latihan ini dibuat sebagai **bukti tindakan** dari tugas *"Satu Insight Webinar, Satu Langkah Karier"* (Workshop *Future-Ready Tech Career* Teknik Informatika UTM), menerapkan poin dari **Masmudi, S.Kom.** bahwa AI dapat dipakai sebagai alat akselerasi, sementara perancangan arsitektur, *code review*, dan penanganan *edge case* tetap menjadi tanggung jawab developer.

## Cara Menjalankan
1. **Mainkan di browser:** buka langsung file `index.html` di browser (tidak perlu server tambahan).
2. **Jalankan unit test logika game (Node.js):**
   ```bash
   node --test logic.test.js
   ```

## Arsitektur Singkat
- `logic.js`: Logika murni yang terpisah dari DOM/Canvas (*state machine* `START -> PLAYING <-> PAUSED -> GAME_OVER`, *delta-time clamping*, *boundary clamping*, deteksi tabrakan AABB, dan *single-score guard*).
- `game.js`: *Game loop* `requestAnimationFrame`, input keyboard (`WASD`/panah/`Space`) & pointer/sentuh, serta *rendering* Canvas 2D.
- `logic.test.js`: *Unit test* untuk memastikan setiap *edge case* berjalan sesuai rancangan.
