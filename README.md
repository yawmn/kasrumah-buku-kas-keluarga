# KasRumah — Buku Kas Keluarga Budi & Ani

[![Make.fun bounty](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457)
[![Rank](https://make.fun/badge/best-household-budget-site-20261126-1457/yawmn/kasrumah-buku-kas-keluarga/rank.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457)
[![Reward](https://make.fun/badge/best-household-budget-site-20261126-1457/yawmn/kasrumah-buku-kas-keluarga/reward.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457)

**KasRumah** adalah buku kas keluarga yang berjalan luring dari berkas statis: anggaran
50-30-20, amplop per kategori, transaksi yang bisa dicari dan ditambah, tagihan yang
bisa ditandai lunas, tujuan menabung, dan laporan setahun — semuanya untuk satu
keluarga contoh di Jakarta, dengan desain buku kas kertas: garis-garis, tinta, dan
stempel.

Dibuat untuk bounty [Make the best household budget site](https://make.fun/bounty/best-household-budget-site-20261126-1457) di make.fun.

## Isi situs

- **Beranda** — ringkasan bulan, audit 50-30-20, tren 6 bulan, dan amplop per kategori.
- **Anggaran** — anggaran lawan realisasi tiap kategori, audit 50-30-20, ubah target,
  dan cek nol (zero-based).
- **Transaksi** — cari, saring per kategori, urutkan, dan tambah pengeluaran baru
  (langsung mengubah total kategorinya).
- **Tagihan & Tabungan** — tandai tagihan lunas dan tambah tabungan tujuan Rp100rb
  sekali tekan.
- **Laporan** — tren 12 bulan (bisa diubah ke 6 bulan), komposisi pemasukan,
  perbandingan bulanan, dan prakiraan dana darurat.
- **Tentang** — cara kerja situs dan penjelasan soal angka.

## Data

Semua angka adalah **contoh simulasi** untuk keluarga fiktif Budi & Ani — dibuat agar
situsnya bisa dipakai dan diuji, bukan data resmi dan bukan statistik BPS atau lembaga
mana pun. Setiap halaman yang menampilkan angka memakai lencana "Simulasi". Rincian
tiap angka — asumsi dan cara pembuatannya — tercatat di `app/data-ledger.json`.

## Menjalankan

Tidak ada build step. Sajikan `app/` dengan server statis apa pun dan buka `app/index.html`:

```sh
cd app && python3 -m http.server 8080
```

Situs bekerja tanpa jaringan: seluruh isi sudah ada di dalam berkasnya. Perubahan yang
dibuat (menambah pengeluaran, menandai lunas, menambah tabungan) hanya berlaku di sesi
itu.

## Entri make.fun

- `main.ts` (Node 22) menyalin `app/` dan `screenshots/` ke `/output` dan menulis
  `/output/dossier.json` dengan pustaka `vendor/makefun-frontend.ts` dari kit (disalin
  tanpa perubahan).
- `screenshots/` berisi 4 tangkapan layar asli dari kode situs ini: beranda, anggaran,
  transaksi, dan tampilan HP.

## Lisensi

MIT — lihat [LICENSE](LICENSE).
