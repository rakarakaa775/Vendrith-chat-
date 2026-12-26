# Catatan: evaluasi Graphify lewat Desktop Commander

**Status:** catatan referensi, belum diverifikasi. Belum ada yang dipasang atau dijalankan.
**Tanggal:** 5 Desember 2026
**Sumber:** teks di bawah ini berasal dari jawaban asisten AI lain yang ditempel pemilik proyek. Klaim di dalamnya (nama paket, perintah, perilaku privasi) belum dicek terhadap repo atau dokumentasi resmi.

## Yang perlu diverifikasi sebelum memasang

- Nama paket pada catatan adalah `graphifyy` (dua huruf y). Nama yang mirip dengan paket lain adalah pola yang sering dipakai paket tiruan (typosquatting). Cocokkan nama paket, pemilik repo (`safishamsi/graphify`), dan perintah instalasi dengan README resmi sebelum menjalankan `pip install`.
- Pastikan Python 3.10+ dan asisten AI yang didukung tersedia di mesin yang dipakai.
- Jangan arahkan alat ini ke folder yang berisi data sensitif (lihat bagian privasi di bawah). Di repo ini, hindari `.env*`, `supabase/.temp`, dan cadangan di `/workspaces/_backups`.

## Isi catatan asli

Bisa sebagian. Desktop Commander membuat Claude bisa menjalankan perintah terminal di komputermu, jadi pemasangan dan pemakaian Graphify lewat sana masuk akal.

**Yang bisa dilakukan lewat Desktop Commander:**

- Menjalankan `pip install graphifyy` dan `graphify install`. Syaratnya Python 3.10+ dan salah satu asisten AI yang didukung, dan repo resminya safishamsi/graphify. Hati-hati dengan paket mirip nama lain, karena paket graphify* lain di PyPI tidak terafiliasi.
- Membaca `GRAPH_REPORT.md` dan menjalankan `graphify query "..." --graph graphify-out/graph.json` untuk bertanya ke peta.
- Memakai server MCP bawaan Graphify dengan `python -m graphify.serve graphify-out/graph.json`, yang memberi Claude akses langsung ke peta.

**Yang kemungkinan tidak jalan:**

- Perintah `/graphify` adalah skill Claude Code. Di app Claude biasa perintah itu tidak ada, dan aku belum memastikan apakah proses pembuatan peta penuh bisa jalan tanpa Claude Code.
- Pengaturan "always-on" (`graphify claude install`) juga khusus Claude Code, karena menambah aturan di CLAUDE.md dan hook sebelum Claude melakukan Glob/Grep.

**Soal privasi:** file kode diproses lokal, tapi isi dokumen, paper, dan gambar dikirim ke API Claude untuk diekstrak. Jadi jangan arahkan ke folder yang berisi data sensitif.

Kalau proyekmu berupa kode dan kamu sudah punya Claude Code, itu jalur paling mulus. Kalau mau coba lewat Desktop Commander, sebutkan folder proyeknya dan aku bantu pasang lalu cek hasilnya.
