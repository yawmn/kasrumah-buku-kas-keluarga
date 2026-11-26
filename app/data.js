// KasRumah — data contoh simulasi keluarga Budi & Ani, Jakarta.
// SEMUA angka di file ini adalah SIMULASI (contoh demo), bukan statistik resmi.
// Asumsi dan cara pembuatan tiap angka tercatat di app/data-ledger.json.
// Satuan: rupiah (IDR). Periode: November 2026, kecuali dinyatakan lain.

export const HOUSEHOLD = {
  name: 'Keluarga Budi & Ani',
  city: 'Jakarta',
  members: 'Budi (ayah), Ani (ibu), Kirana (anak, 8 tahun)',
  monthLabel: 'November 2026',
  note: 'Contoh simulasi — angka dibuat untuk demo situs ini, bukan data resmi.',
};

export const INCOME = [
  { id: 'gaji-budi', source: 'Gaji Budi — staf gudang', amount: 9000000 },
  { id: 'gaji-ani', source: 'Gaji Ani — admin toko', amount: 5500000 },
];

export const INCOME_TOTAL = 14500000;

// kind: need | want | save — kelompok audit 50-30-20.
export const CATEGORIES = [
  { id: 'rumah', name: 'Rumah', kind: 'need', budget: 3200000, actual: 3145000,
    detail: 'Sewa, listrik, air, internet' },
  { id: 'makan', name: 'Makan', kind: 'need', budget: 3000000, actual: 2870000,
    detail: 'Belanja pasar & masak, makan siang' },
  { id: 'transport', name: 'Transport', kind: 'need', budget: 1200000, actual: 1310000,
    detail: 'Bensin motor, ojol, servis' },
  { id: 'sekolah', name: 'Sekolah', kind: 'need', budget: 1500000, actual: 1500000,
    detail: 'SPP Kirana, buku, les' },
  { id: 'kesehatan', name: 'Kesehatan', kind: 'need', budget: 600000, actual: 420000,
    detail: 'Obat, periksa, BPJS mandiri' },
  { id: 'hiburan', name: 'Hiburan & Jajan', kind: 'want', budget: 900000, actual: 1085000,
    detail: 'Nonton, jajan, jalan-jalan' },
  { id: 'tabungan', name: 'Tabungan', kind: 'save', budget: 2900000, actual: 2900000,
    detail: 'Dana darurat & tujuan, ditransfer tiap gajian' },
];

export const KIND_LABEL = {
  need: 'Kebutuhan',
  want: 'Keinginan',
  save: 'Tabungan',
};

// Total pengeluaran + tabungan per bulan (ribu rupiah tidak dipakai — nilai penuh).
// Des 2025 s.d. Nov 2026, 12 bulan.
export const TREND = [
  { key: '2025-12', label: 'Des 25', total: 11980000 },
  { key: '2026-01', label: 'Jan 26', total: 12350000 },
  { key: '2026-02', label: 'Feb 26', total: 12120000 },
  { key: '2026-03', label: 'Mar 26', total: 12640000 },
  { key: '2026-04', label: 'Apr 26', total: 12530000 },
  { key: '2026-05', label: 'Mei 26', total: 12890000 },
  { key: '2026-06', label: 'Jun 26', total: 12410000 },
  { key: '2026-07', label: 'Jul 26', total: 12980000 },
  { key: '2026-08', label: 'Agu 26', total: 13050000 },
  { key: '2026-09', label: 'Sep 26', total: 12760000 },
  { key: '2026-10', label: 'Okt 26', total: 13420000 },
  { key: '2026-11', label: 'Nov 26', total: 13230000 },
];

// 14 transaksi terakhir dari 38 transaksi November. Jumlah per kategori pada tabel
// ini adalah sebagian dari total kategori (kecuali Rumah dan Sekolah yang kebetulan
// lengkap karena tagihannya sedikit) — lihat catatan di bawah tabel.
export const TRANSACTIONS = [
  { id: 't01', date: '2026-11-01', note: 'Sewa rumah', category: 'rumah', amount: 2200000 },
  { id: 't02', date: '2026-11-02', note: 'Belanja mingguan Pasar Minggu', category: 'makan', amount: 485000 },
  { id: 't03', date: '2026-11-03', note: 'SPP sekolah Kirana', category: 'sekolah', amount: 1500000 },
  { id: 't04', date: '2026-11-05', note: 'Token listrik', category: 'rumah', amount: 415000 },
  { id: 't05', date: '2026-11-07', note: 'Bensin motor', category: 'transport', amount: 120000 },
  { id: 't06', date: '2026-11-08', note: 'Air PAM', category: 'rumah', amount: 180000 },
  { id: 't07', date: '2026-11-09', note: 'Belanja mingguan', category: 'makan', amount: 512000 },
  { id: 't08', date: '2026-11-10', note: 'Internet rumah', category: 'rumah', amount: 350000 },
  { id: 't09', date: '2026-11-12', note: 'Ojol ke kantor', category: 'transport', amount: 86000 },
  { id: 't10', date: '2026-11-14', note: 'Jajan anak dan es krim', category: 'hiburan', amount: 95000 },
  { id: 't11', date: '2026-11-16', note: 'Belanja mingguan', category: 'makan', amount: 498000 },
  { id: 't12', date: '2026-11-18', note: 'Servis motor', category: 'transport', amount: 210000 },
  { id: 't13', date: '2026-11-21', note: 'Obat flu Kirana', category: 'kesehatan', amount: 125000 },
  { id: 't14', date: '2026-11-24', note: 'Nonton bioskop sekeluarga', category: 'hiburan', amount: 240000 },
];

export const BILLS = [
  { id: 'b1', name: 'Sewa rumah', amount: 2200000, due: 1, paid: true },
  { id: 'b2', name: 'SPP sekolah Kirana', amount: 1500000, due: 3, paid: true },
  { id: 'b3', name: 'Token listrik', amount: 415000, due: 5, paid: true },
  { id: 'b4', name: 'Air PAM', amount: 180000, due: 8, paid: false },
  { id: 'b5', name: 'Internet rumah', amount: 350000, due: 10, paid: false },
  { id: 'b6', name: 'Iuran RT', amount: 50000, due: 15, paid: false },
];

export const GOALS = [
  { id: 'g1', name: 'Dana Darurat', target: 30000000, saved: 12400000,
    note: 'Target 6 bulan kebutuhan pokok.' },
  { id: 'g2', name: 'Dana Pendidikan Kirana', target: 20000000, saved: 7800000,
    note: 'Untuk masuk SMP tahun 2028.' },
  { id: 'g3', name: 'Liburan Keluarga', target: 8000000, saved: 3200000,
    note: 'Ke Yogyakarta saat libur sekolah.' },
];

export const TARGETS_DEFAULT = { need: 50, want: 30, save: 20 };

export function rupiah(n) {
  return 'Rp' + n.toLocaleString('id-ID');
}

export function rupiahShort(n) {
  if (n >= 1000000) return 'Rp' + (n / 1000000).toLocaleString('id-ID', { maximumFractionDigits: 2 }) + ' jt';
  if (n >= 1000) return 'Rp' + (n / 1000).toLocaleString('id-ID', { maximumFractionDigits: 0 }) + ' rb';
  return 'Rp' + n.toLocaleString('id-ID');
}

export function categoryById(id) {
  return CATEGORIES.find((c) => c.id === id);
}

export function actualTotal() {
  return CATEGORIES.reduce((s, c) => s + c.actual, 0);
}

export function budgetTotal() {
  return CATEGORIES.reduce((s, c) => s + c.budget, 0);
}
