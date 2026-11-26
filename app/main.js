// KasRumah — router hash + semua halaman + semua kontrol.
// Satu-satunya sumber kebenaran: state di memori sesi ini (tidak ada penyimpanan
// permanen, tidak ada fetch, tidak ada cookie). Menambah pengeluaran, menandai
// tagihan lunas, atau menambah tabungan langsung mengubah angka di halaman itu.

import {
  HOUSEHOLD, INCOME, INCOME_TOTAL, CATEGORIES, KIND_LABEL, TREND,
  TRANSACTIONS, BILLS, GOALS, TARGETS_DEFAULT,
  rupiah, rupiahShort, categoryById,
} from './data.js';
import { lineChart, budgetBars, stackedBar } from './charts.js';

const $ = (sel, root) => (root || document).querySelector(sel);
const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function dateID(iso) {
  const d = new Date(iso + 'T00:00:00');
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
}

// ---- state (salinan yang bisa diubah; data.js tidak pernah dimutasi) ----
const state = {
  cats: CATEGORIES.map((c) => ({ ...c })),
  tx: TRANSACTIONS.map((t) => ({ ...t })),
  bills: BILLS.map((b) => ({ ...b })),
  goals: GOALS.map((g) => ({ ...g })),
  targets: { ...TARGETS_DEFAULT },
  q: '',
  catFilter: 'semua',
  sortKey: 'date',
  sortDir: -1,
  period: 12,
};

function catActual(id) {
  return state.cats.find((c) => c.id === id).actual;
}

function spentTotal() {
  return state.cats.reduce((s, c) => s + c.actual, 0);
}

function groupTotals() {
  const g = { need: 0, want: 0, save: 0 };
  state.cats.forEach((c) => { g[c.kind] += c.actual; });
  return g;
}

function stampFor(cat) {
  const pct = cat.actual / cat.budget;
  if (pct > 1) return { text: 'LEWAT', cls: 'stamp-over' };
  if (pct >= 0.9) return { text: 'HATI-HATI', cls: 'stamp-warn' };
  return { text: 'AMAN', cls: 'stamp-ok' };
}

function auditRows() {
  const g = groupTotals();
  const left = INCOME_TOTAL - spentTotal();
  return [
    { kind: 'need', label: 'Kebutuhan', actual: g.need },
    { kind: 'want', label: 'Keinginan', actual: g.want },
    { kind: 'save', label: 'Tabungan', actual: g.save },
    { kind: 'left', label: 'Belum dialokasikan', actual: left },
  ];
}

// ---- kerangka halaman ----
const NAV = [
  ['#/', 'Beranda'],
  ['#/anggaran', 'Anggaran'],
  ['#/transaksi', 'Transaksi'],
  ['#/tagihan', 'Tagihan & Tabungan'],
  ['#/laporan', 'Laporan'],
  ['#/tentang', 'Tentang'],
];

function simBadge() {
  return '<span class="sim-badge">Simulasi</span>';
}

function pageHead(kicker, title, intro) {
  return '<p class="kicker">' + esc(kicker) + ' ' + simBadge() + '</p>' +
    '<h1>' + esc(title) + '</h1><p class="lede">' + intro + '</p>';
}

function auditStrip() {
  const rows = auditRows();
  return '<section class="card audit" aria-labelledby="audit-judul">' +
    '<h2 id="audit-judul">Audit 50-30-20 — November 2026</h2>' +
    '<p class="card-note">Target keluarga: kebutuhan 50%, keinginan 30%, tabungan 20% ' +
    'dari pemasukan Rp14,5 jt. Angka di bawah ini contoh simulasi.</p>' +
    rows.map((r) => {
      const target = r.kind === 'left' ? null : state.targets[r.kind];
      const pct = (100 * r.actual) / INCOME_TOTAL;
      const verdict = target === null
        ? 'Sisa ini belum punya amplop — pindahkan ke Dana Darurat.'
        : pct <= target
          ? 'Di bawah target ' + target + '% — bagus.'
          : 'Di atas target ' + target + '% — perlu dipangkas.';
      return '<div class="audit-row"><div class="audit-label"><strong>' + esc(r.label) + '</strong>' +
        '<span>' + rupiah(r.actual) + ' · ' + pct.toFixed(1).replace('.', ',') + '% dari pemasukan</span></div>' +
        '<div class="audit-bar" role="img" aria-label="' + esc(r.label) + ' ' + pct.toFixed(1) + ' persen">' +
        '<span style="width:' + Math.min(100, pct) + '%" class="' + (r.kind === 'left' ? 'bar-left' : 'bar-' + r.kind) + '"></span></div>' +
        '<p class="audit-verdict">' + (target !== null ? 'Target ' + target + '%. ' : '') + verdict + '</p></div>';
    }).join('') + '</section>';
}

function envelopeCards() {
  return '<section class="card" aria-labelledby="amplop-judul"><h2 id="amplop-judul">Amplop bulan ini</h2>' +
    '<p class="card-note">Setiap kategori adalah satu amplop. Isi amplop = anggaran; ' +
    'yang terpakai = realisasi sampai 24 November 2026.</p><div class="envelopes">' +
    state.cats.map((c) => {
      const st = stampFor(c);
      const pct = Math.min(100, Math.round((100 * c.actual) / c.budget));
      return '<article class="envelope"><div class="env-tab">' + esc(c.name) + '</div>' +
        '<p class="env-amount">' + rupiah(c.actual) + ' <span>dari ' + rupiah(c.budget) + '</span></p>' +
        '<div class="env-bar" role="img" aria-label="' + esc(c.name) + ' terpakai ' + pct + ' persen dari anggaran">' +
        '<span style="width:' + pct + '%" class="' + (c.actual > c.budget ? 'fill-over' : 'fill-ok') + '"></span></div>' +
        '<p class="env-meta">' + esc(c.detail) + '</p>' +
        '<p><span class="stamp ' + st.cls + '">' + st.text + '</span></p></article>';
    }).join('') + '</div></section>';
}

// ---- halaman ----
function viewHome() {
  const spent = spentTotal();
  const left = INCOME_TOTAL - spent;
  const unpaid = state.bills.filter((b) => !b.paid);
  const unpaidSum = unpaid.reduce((s, b) => s + b.amount, 0);
  const months6 = TREND.slice(-6);
  const over = state.cats.filter((c) => c.actual > c.budget);
  return pageHead('Buku kas keluarga · November 2026',
    'KasRumah — Buku Kas Keluarga Budi & Ani',
    'Buku kas kertas keluarga di Jakarta: pemasukan Rp14,5 jt sebulan, setiap rupiah ' +
    'masuk ke amplopnya masing-masing. Semua angka di situs ini adalah contoh simulasi ' +
    'untuk demo — bukan data resmi.') +
    '<section class="hero card" aria-labelledby="ringkas-judul"><h2 id="ringkas-judul">Ringkasan November 2026</h2>' +
    '<div class="hero-grid">' +
    '<div><p class="big-label">Pemasukan</p><p class="big-num">' + rupiah(INCOME_TOTAL) + '</p>' +
    '<p class="small">Gaji Budi Rp9 jt + gaji Ani Rp5,5 jt.</p></div>' +
    '<div><p class="big-label">Terpakai + ditabung</p><p class="big-num">' + rupiah(spent) + '</p>' +
    '<p class="small">' + (100 * spent / INCOME_TOTAL).toFixed(1).replace('.', ',') + '% dari pemasukan.</p></div>' +
    '<div><p class="big-label">Sisa belum dialokasikan</p><p class="big-num">' + rupiah(left) + '</p>' +
    '<p class="small">Sisa ini belum punya amplop — lihat cek nol di halaman Anggaran.</p></div>' +
    '</div>' +
    '<p class="callout">Tagihan: <strong>' + unpaid.length + ' belum lunas</strong> (' + rupiah(unpaidSum) +
    ') — Air PAM, Internet, dan Iuran RT. <a href="#/tagihan">Lihat tagihan →</a></p>' +
    (over.length ? '<p class="callout warn">Dua amplop sudah lewat anggaran: Transport dan Hiburan &amp; Jajan. ' +
      '<a href="#/anggaran">Periksa anggaran →</a></p>' : '') +
    '</section>' +
    auditStrip() +
    '<section class="card" aria-labelledby="tren-judul"><h2 id="tren-judul">Tren 6 bulan terakhir</h2>' +
    '<p class="card-note">Total yang keluar tiap bulan (belanja + tabungan), lawan garis pemasukan. ' +
    'November sedikit di bawah Oktober — turun Rp190 rb.</p>' +
    lineChart(months6, INCOME_TOTAL) +
    '<p class="chart-alt">Data: Jun Rp12,41 jt · Jul Rp12,98 jt · Agu Rp13,05 jt · Sep Rp12,76 jt · ' +
    'Okt Rp13,42 jt · Nov Rp13,23 jt. Pemasukan tetap Rp14,5 jt sebulan.</p></section>' +
    envelopeCards();
}

function viewBudget() {
  const spent = spentTotal();
  const left = INCOME_TOTAL - spent;
  return pageHead('Anggaran · November 2026', 'Anggaran lawan realisasi',
    'Anggaran dibuat tiap tanggal 25 untuk bulan berikutnya, dari rata-rata tiga bulan ' +
    'terakhir ditambah rencana keluarga. Realisasi dihitung sampai 24 November 2026.') +
    '<section class="card" aria-labelledby="bar-judul"><h2 id="bar-judul">Per kategori</h2>' +
    '<p class="card-note">Batang abu-abu = anggaran, batang hijau = realisasi dalam anggaran, ' +
    'batang merah = realisasi lewat anggaran.</p>' +
    budgetBars(state.cats) +
    '<div class="table-wrapper" tabindex="0" role="region" aria-label="Tabel anggaran dan realisasi">' +
    '<table><caption>Anggaran dan realisasi November 2026</caption><thead><tr>' +
    '<th scope="col">Kategori</th><th scope="col">Anggaran</th><th scope="col">Realisasi</th>' +
    '<th scope="col">Selisih</th><th scope="col">Status</th></tr></thead><tbody>' +
    state.cats.map((c) => {
      const st = stampFor(c);
      const diff = c.budget - c.actual;
      return '<tr><th scope="row">' + esc(c.name) + '</th><td>' + rupiah(c.budget) + '</td>' +
        '<td>' + rupiah(c.actual) + '</td><td>' + (diff >= 0 ? 'Sisa ' : 'Lewat ') + rupiah(Math.abs(diff)) + '</td>' +
        '<td><span class="stamp ' + st.cls + '">' + st.text + '</span></td></tr>';
    }).join('') +
    '<tr class="total-row"><th scope="row">Total</th><td>' + rupiah(state.cats.reduce((s, c) => s + c.budget, 0)) +
    '</td><td>' + rupiah(spent) + '</td><td>Sisa ' + rupiah(left) + '</td><td>—</td></tr>' +
    '</tbody></table></div></section>' +
    auditStrip() +
    '<section class="card" aria-labelledby="target-judul"><h2 id="target-judul">Ubah target 50-30-20</h2>' +
    '<p class="card-note">Target boleh diubah — misalnya saat anak masuk sekolah baru. ' +
    'Ketiga target harus berjumlah 100%.</p>' +
    '<form id="target-form" novalidate><div class="form-grid">' +
    '<div class="field"><label for="t-need">Kebutuhan (%)</label>' +
    '<input type="number" id="t-need" min="0" max="100" value="' + state.targets.need + '" required></div>' +
    '<div class="field"><label for="t-want">Keinginan (%)</label>' +
    '<input type="number" id="t-want" min="0" max="100" value="' + state.targets.want + '" required></div>' +
    '<div class="field"><label for="t-save">Tabungan (%)</label>' +
    '<input type="number" id="t-save" min="0" max="100" value="' + state.targets.save + '" required></div>' +
    '</div><p class="form-msg" id="target-msg" aria-live="polite"></p>' +
    '<button type="submit" class="btn">Terapkan target</button></form></section>' +
    '<section class="card" aria-labelledby="nol-judul"><h2 id="nol-judul">Cek nol (zero-based)</h2>' +
    '<p>Aturan keluarga ini: setiap rupiah harus punya tugas sebelum bulan berjalan. ' +
    'Bulan ini masih ada <strong>' + rupiah(left) + '</strong> yang belum dialokasikan ' +
    '(' + (100 * left / INCOME_TOTAL).toFixed(1).replace('.', ',') + '% dari pemasukan). ' +
    'Saran: pindahkan ke Dana Darurat — dananya baru 41% dari target Rp30 jt.</p></section>';
}

function filteredTx() {
  let rows = state.tx.slice();
  if (state.catFilter !== 'semua') rows = rows.filter((t) => t.category === state.catFilter);
  if (state.q) {
    const q = state.q.toLowerCase();
    rows = rows.filter((t) => t.note.toLowerCase().includes(q) ||
      categoryById(t.category).name.toLowerCase().includes(q));
  }
  rows.sort((a, b) => {
    if (state.sortKey === 'amount') return (a.amount - b.amount) * state.sortDir;
    return (a.date < b.date ? -1 : a.date > b.date ? 1 : 0) * state.sortDir;
  });
  return rows;
}

function txTableHTML() {
  const rows = filteredTx();
  if (!rows.length) {
    return '<p class="empty" role="status">Tidak ada transaksi yang cocok. ' +
      'Coba kata kunci lain atau ubah filter kategori.</p>';
  }
  const arrow = state.sortDir === -1 ? ' ↓' : ' ↑';
  return '<div class="table-wrapper tx-table" tabindex="0" role="region" aria-label="Tabel transaksi">' +
    '<table><caption>Transaksi November 2026 — ' + rows.length + ' baris ditampilkan</caption>' +
    '<thead><tr><th scope="col"><button type="button" class="sort-btn" data-sort="date">Tanggal' +
    (state.sortKey === 'date' ? arrow : '') + '</button></th>' +
    '<th scope="col">Keterangan</th><th scope="col">Kategori</th>' +
    '<th scope="col"><button type="button" class="sort-btn" data-sort="amount">Jumlah' +
    (state.sortKey === 'amount' ? arrow : '') + '</button></th></tr></thead><tbody>' +
    rows.map((t) => '<tr><td data-label="Tanggal">' + dateID(t.date) + '</td>' +
      '<td data-label="Keterangan">' + esc(t.note) + '</td>' +
      '<td data-label="Kategori">' + esc(categoryById(t.category).name) + '</td>' +
      '<td data-label="Jumlah">' + rupiah(t.amount) + '</td></tr>').join('') +
    '</tbody></table></div>';
}

function viewTransactions() {
  const shown = filteredTx().reduce((s, t) => s + t.amount, 0);
  return pageHead('Transaksi · November 2026', 'Transaksi bulan ini',
    'Menampilkan 14 transaksi terakhir dari 38 transaksi November. Cari berdasarkan ' +
    'keterangan atau kategori, urutkan berdasarkan tanggal atau jumlah.') +
    '<section class="card" aria-labelledby="tambah-judul"><h2 id="tambah-judul">Tambah pengeluaran</h2>' +
    '<p class="card-note">Pengeluaran baru langsung masuk ke tabel dan menambah total kategorinya.</p>' +
    '<form id="add-form"><div class="form-grid">' +
    '<div class="field"><label for="f-note">Keterangan</label>' +
    '<span class="hint" id="f-note-hint">Contoh: Belanja mingguan, Bensin motor</span>' +
    '<input type="text" id="f-note" required minlength="3" maxlength="80" ' +
    'aria-describedby="f-note-hint" data-error="f-note-error" placeholder="Belanja mingguan">' +
    '<p class="error-msg" id="f-note-error">Tulis keterangan minimal 3 huruf.</p></div>' +
    '<div class="field"><label for="f-cat">Kategori</label>' +
    '<select id="f-cat">' + state.cats.filter((c) => c.id !== 'tabungan').map((c) =>
      '<option value="' + c.id + '">' + esc(c.name) + '</option>').join('') + '</select></div>' +
    '<div class="field"><label for="f-amount">Jumlah (Rp)</label>' +
    '<span class="hint" id="f-amount-hint">Minimal Rp1.000</span>' +
    '<input type="number" id="f-amount" min="1000" max="100000000" step="1000" required ' +
    'aria-describedby="f-amount-hint" data-error="f-amount-error" placeholder="150000">' +
    '<p class="error-msg" id="f-amount-error">Isi jumlah minimal Rp1.000.</p></div>' +
    '<div class="field"><label for="f-date">Tanggal</label>' +
    '<input type="date" id="f-date" value="2026-11-26" min="2026-11-01" max="2026-11-30" required></div>' +
    '</div><p class="form-msg" id="add-msg" aria-live="polite"></p>' +
    '<button type="submit" class="btn">Simpan pengeluaran</button></form></section>' +
    '<section class="card" aria-labelledby="daftar-judul"><h2 id="daftar-judul">Daftar transaksi</h2>' +
    '<div class="filters"><div class="field"><label for="f-search">Cari transaksi</label>' +
    '<input type="search" id="f-search" value="' + esc(state.q) + '" placeholder="Contoh: bensin, pasar…"></div>' +
    '<div class="field"><label for="f-filter">Kategori</label>' +
    '<select id="f-filter"><option value="semua">Semua kategori</option>' +
    state.cats.map((c) => '<option value="' + c.id + '"' + (state.catFilter === c.id ? ' selected' : '') + '>' +
      esc(c.name) + '</option>').join('') + '</select></div></div>' +
    '<p class="card-note" id="tx-summary">Total yang ditampilkan: <strong>' + rupiah(shown) + '</strong>.</p>' +
    '<div id="tx-table">' + txTableHTML() + '</div>' +
    '<p class="card-note">Catatan: tabel ini menampilkan 14 transaksi terakhir; total kategori di ' +
    'halaman Anggaran dihitung dari seluruh 38 transaksi bulan ini.</p></section>';
}

function viewBills() {
  const unpaid = state.bills.filter((b) => !b.paid);
  const unpaidSum = unpaid.reduce((s, b) => s + b.amount, 0);
  return pageHead('Tagihan & Tabungan · November 2026', 'Tagihan dan tabungan',
    'Tagihan tetap dibayar tiap bulan di tanggal yang sama. Tandai lunas begitu dibayar — ' +
    'penghitung di bawah ikut berubah.') +
    '<section class="card" aria-labelledby="tagihan-judul"><h2 id="tagihan-judul">Tagihan bulan ini</h2>' +
    '<p class="card-note" id="bill-summary" aria-live="polite"><strong>' + unpaid.length +
    ' tagihan belum lunas</strong>, total ' + rupiah(unpaidSum) + '.</p>' +
    '<ul class="bill-list">' + state.bills.map((b) =>
      '<li class="bill' + (b.paid ? ' is-paid' : '') + '"><div><strong>' + esc(b.name) + '</strong>' +
      '<span>Jatuh tempo tiap tanggal ' + b.due + ' · ' + rupiah(b.amount) + '</span></div>' +
      '<span class="stamp ' + (b.paid ? 'stamp-ok' : 'stamp-warn') + '">' + (b.paid ? 'LUNAS' : 'BELUM') + '</span>' +
      '<button type="button" class="btn small" data-bill="' + b.id + '">' +
      (b.paid ? 'Batalkan lunas' : 'Tandai lunas') + '</button></li>').join('') + '</ul></section>' +
    '<section class="card" aria-labelledby="tujuan-judul"><h2 id="tujuan-judul">Tujuan menabung</h2>' +
    '<p class="card-note">Tombol +Rp100rb menambah tabungan dari sisa kas dan langsung ' +
    'menggerakkan batang kemajuan.</p><div class="goals">' +
    state.goals.map((g) => {
      const pct = Math.min(100, Math.round((100 * g.saved) / g.target));
      const done = g.saved >= g.target;
      return '<article class="goal"><h3>' + esc(g.name) + '</h3><p class="goal-amount">' +
        rupiah(g.saved) + ' <span>dari ' + rupiah(g.target) + ' · ' + pct + '%</span></p>' +
        '<div class="goal-bar" role="img" aria-label="' + esc(g.name) + ' ' + pct + ' persen tercapai">' +
        '<span style="width:' + pct + '%"></span></div><p class="goal-note">' + esc(g.note) + '</p>' +
        '<button type="button" class="btn small" data-goal="' + g.id + '"' + (done ? ' disabled' : '') + '>' +
        (done ? 'Target tercapai' : 'Tambah Rp100rb') + '</button></article>';
    }).join('') + '</div></section>';
}

function viewReport() {
  const months = state.period === 6 ? TREND.slice(-6) : TREND;
  const g = groupTotals();
  const left = INCOME_TOTAL - spentTotal();
  const needMonths = (GOALS[0].saved / g.need).toFixed(1).replace('.', ',');
  return pageHead('Laporan · Desember 2025 – November 2026', 'Laporan setahun',
    'Setahun ke belakang: pengeluaran naik dari Rp11,98 jt (Des 2025) ke Rp13,23 jt ' +
    '(Nov 2026), sementara pemasukan tetap Rp14,5 jt.') +
    '<section class="card" aria-labelledby="tren2-judul"><h2 id="tren2-judul">Tren pengeluaran setahun</h2>' +
    '<p class="card-note">Garis merah = total yang keluar tiap bulan; garis hijau putus-putus = ' +
    'pemasukan Rp14,5 jt.</p>' +
    '<div class="toggle" role="group" aria-label="Periode grafik">' +
    '<button type="button" data-period="6" aria-pressed="' + (state.period === 6) + '">6 bulan</button>' +
    '<button type="button" data-period="12" aria-pressed="' + (state.period === 12) + '">12 bulan</button></div>' +
    '<div id="trend-chart">' + lineChart(months, INCOME_TOTAL) + '</div>' +
    '<p class="chart-alt">Data: ' + months.map((m) => m.label + ' Rp' + (m.total / 1000000).toLocaleString('id-ID', { maximumFractionDigits: 2 }) + ' jt').join(' · ') + '.</p></section>' +
    '<section class="card" aria-labelledby="komposisi-judul"><h2 id="komposisi-judul">Ke mana perginya Rp14,5 jt bulan ini</h2>' +
    stackedBar([
      { label: 'Kebutuhan', value: g.need, color: '#a33327' },
      { label: 'Keinginan', value: g.want, color: '#8a6d1b' },
      { label: 'Tabungan', value: g.save, color: '#2e6b34' },
      { label: 'Belum dialokasikan', value: left, color: '#d8cdb4' },
    ], INCOME_TOTAL) + '</section>' +
    '<section class="card" aria-labelledby="bulanan-judul"><h2 id="bulanan-judul">Perbandingan bulanan</h2>' +
    '<div class="table-wrapper" tabindex="0" role="region" aria-label="Tabel bulanan">' +
    '<table><caption>Total yang keluar tiap bulan lawan pemasukan</caption><thead><tr>' +
    '<th scope="col">Bulan</th><th scope="col">Keluar</th><th scope="col">Sisa dari pemasukan</th></tr></thead><tbody>' +
    TREND.map((m) => '<tr><th scope="row">' + esc(m.label) + '</th><td>' + rupiah(m.total) + '</td>' +
      '<td>' + rupiah(INCOME_TOTAL - m.total) + '</td></tr>').join('') +
    '</tbody></table></div></section>' +
    '<section class="card" aria-labelledby="runway-judul"><h2 id="runway-judul">Prakiraan: dana darurat bertahan berapa lama?</h2>' +
    '<p>Dana Darurat sekarang <strong>' + rupiah(GOALS[0].saved) + '</strong>. ' +
    'Kalau pemasukan berhenti dan keluarga hanya belanja kebutuhan pokok ' +
    '(' + rupiah(g.need) + ' sebulan), dana ini bertahan <strong>' + needMonths + ' bulan</strong>. ' +
    'Target keluarga: 6 bulan (' + rupiah(GOALS[0].target) + '). ' +
    'Kekurangannya ' + rupiah(GOALS[0].target - GOALS[0].saved) + ' — dengan menabung ' +
    rupiah(2900000) + ' sebulan, target tercapai sekitar 6 bulan lagi.</p></section>';
}

function viewAbout() {
  return pageHead('Tentang situs ini', 'Tentang KasRumah',
    'KasRumah adalah buku kas keluarga — situs demo yang menunjukkan cara satu keluarga ' +
    'mengatur uangnya tiap bulan, lengkap dengan anggaran, transaksi, tagihan, dan tabungan.') +
    '<section class="card"><h2>Apa yang bisa dilakukan di sini</h2>' +
    '<ul class="about-list"><li><strong>Beranda</strong> — ringkasan bulan, audit 50-30-20, tren, dan amplop.</li>' +
    '<li><strong>Anggaran</strong> — anggaran lawan realisasi tiap kategori, plus ubah target 50-30-20.</li>' +
    '<li><strong>Transaksi</strong> — cari, saring, urutkan, dan tambah pengeluaran baru.</li>' +
    '<li><strong>Tagihan &amp; Tabungan</strong> — tandai tagihan lunas dan tambah tabungan tujuan.</li>' +
    '<li><strong>Laporan</strong> — tren setahun, komposisi pemasukan, dan prakiraan dana darurat.</li></ul></section>' +
    '<section class="card"><h2>Soal angka: semua contoh simulasi</h2>' +
    '<p>Semua angka di situs ini adalah <strong>contoh simulasi</strong> untuk keluarga fiktif ' +
    'Budi &amp; Ani — dibuat agar situsnya bisa dipakai dan diuji, bukan data resmi dan bukan ' +
    'statistik BPS atau lembaga mana pun. Setiap halaman yang menampilkan angka memakai ' +
    'lencana “Simulasi”. Rincian tiap angka — asumsi dan cara pembuatannya — tercatat di ' +
    '<code>app/data-ledger.json</code> di dalam situs ini.</p>' +
    '<p>Anggaran disusun dari rata-rata tiga bulan terakhir ditambah rencana keluarga; ' +
    'realisasi dihitung dari 38 transaksi November 2026 (14 di antaranya ditampilkan di ' +
    'halaman Transaksi).</p></section>' +
    '<section class="card"><h2>Cara kerja situs</h2>' +
    '<p>Situs ini file statis biasa: HTML, CSS, dan JavaScript tanpa pustaka, tanpa build, ' +
    'tanpa mengambil data dari internet — semua angka sudah ada di dalam file situs. ' +
    'Perubahan yang Anda buat (menambah pengeluaran, menandai lunas, menambah tabungan) ' +
    'hanya berlaku di sesi ini dan hilang saat halaman dimuat ulang. Situs bekerja luring ' +
    'dan tampil di desktop maupun ponsel.</p></section>';
}

function viewNotFound(hash) {
  return '<p class="kicker">KasRumah ' + simBadge() + '</p>' +
    '<h1>Halaman tidak ditemukan</h1>' +
    '<p class="lede">Alamat “' + esc(hash) + '” tidak ada di buku kas ini. ' +
    'Mungkin tautannya salah ketik.</p>' +
    '<p><a class="btn" href="#/">Kembali ke Beranda</a></p>';
}

const VIEWS = {
  '': { title: 'KasRumah — Buku Kas Keluarga Budi & Ani', fn: viewHome },
  anggaran: { title: 'Anggaran — KasRumah', fn: viewBudget },
  transaksi: { title: 'Transaksi — KasRumah', fn: viewTransactions },
  tagihan: { title: 'Tagihan & Tabungan — KasRumah', fn: viewBills },
  laporan: { title: 'Laporan — KasRumah', fn: viewReport },
  tentang: { title: 'Tentang — KasRumah', fn: viewAbout },
};

// ---- pengikatan kontrol setelah render ----
function bindCommon() {
  const menuBtn = $('#menu-btn');
  if (menuBtn) {
    menuBtn.addEventListener('click', () => {
      const open = document.body.classList.toggle('nav-open');
      menuBtn.setAttribute('aria-expanded', String(open));
    });
  }
  $$('#main-nav a').forEach((a) => {
    a.addEventListener('click', () => {
      document.body.classList.remove('nav-open');
      const b = $('#menu-btn');
      if (b) b.setAttribute('aria-expanded', 'false');
    });
  });
}

function bindBudget() {
  const form = $('#target-form');
  if (!form) return;
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const msg = $('#target-msg');
    const n = Number($('#t-need').value);
    const w = Number($('#t-want').value);
    const s = Number($('#t-save').value);
    if (![n, w, s].every((v) => Number.isFinite(v) && v >= 0 && v <= 100)) {
      msg.textContent = 'Tiap target harus angka 0 sampai 100.';
      return;
    }
    if (n + w + s !== 100) {
      msg.textContent = 'Jumlah ketiganya harus 100% — sekarang ' + (n + w + s) + '%.';
      return;
    }
    state.targets = { need: n, want: w, save: s };
    msg.textContent = 'Target disimpan: kebutuhan ' + n + '%, keinginan ' + w + '%, tabungan ' + s + '%. Audit di atas ikut berubah.';
    const strip = $('.audit');
    if (strip) {
      const tmp = document.createElement('div');
      tmp.innerHTML = auditStrip();
      strip.replaceWith(tmp.firstElementChild);
    }
  });
}

function refreshTxTable() {
  const box = $('#tx-table');
  if (box) box.innerHTML = txTableHTML();
  const sum = $('#tx-summary');
  if (sum) {
    sum.innerHTML = 'Total yang ditampilkan: <strong>' + rupiah(filteredTx().reduce((s, t) => s + t.amount, 0)) + '</strong>.';
  }
  bindTxTable();
}

function bindTxTable() {
  $$('.sort-btn').forEach((b) => {
    b.addEventListener('click', () => {
      const k = b.dataset.sort;
      if (state.sortKey === k) state.sortDir *= -1;
      else { state.sortKey = k; state.sortDir = k === 'amount' ? -1 : -1; }
      refreshTxTable();
    });
  });
}

function bindTransactions() {
  const search = $('#f-search');
  if (search) {
    search.addEventListener('input', () => { state.q = search.value; refreshTxTable(); });
  }
  const filter = $('#f-filter');
  if (filter) {
    filter.addEventListener('change', () => { state.catFilter = filter.value; refreshTxTable(); });
  }
  bindTxTable();
  const form = $('#add-form');
  if (!form) return;
  // :user-invalid + aria-describedby (Modern Web Guidance: validate-input-after-interaction)
  $$('#add-form [data-error]').forEach((input) => {
    input.addEventListener('invalid', () => {
      input.setAttribute('aria-invalid', 'true');
      const cur = (input.getAttribute('aria-describedby') || '').split(' ').filter(Boolean);
      if (!cur.includes(input.dataset.error)) {
        input.setAttribute('aria-describedby', [...cur, input.dataset.error].join(' '));
      }
    });
    input.addEventListener('input', () => {
      if (input.checkValidity()) input.removeAttribute('aria-invalid');
    });
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const msg = $('#add-msg');
    if (!form.checkValidity()) {
      form.reportValidity();
      msg.textContent = 'Periksa lagi isian yang ditandai — keterangan, jumlah, dan tanggal wajib diisi.';
      return;
    }
    const note = $('#f-note').value.trim();
    const cat = $('#f-cat').value;
    const amount = Number($('#f-amount').value);
    const date = $('#f-date').value;
    state.tx.unshift({ id: 't' + Date.now(), date, note, category: cat, amount });
    const c = state.cats.find((x) => x.id === cat);
    c.actual += amount;
    msg.textContent = 'Tersimpan: ' + note + ' — ' + rupiah(amount) + '. Total ' + c.name +
      ' sekarang ' + rupiah(c.actual) + ' (anggaran ' + rupiah(c.budget) + ').';
    form.reset();
    $('#f-date').value = '2026-11-26';
    refreshTxTable();
  });
}

function bindBills() {
  $$('[data-bill]').forEach((b) => {
    b.addEventListener('click', () => {
      const bill = state.bills.find((x) => x.id === b.dataset.bill);
      bill.paid = !bill.paid;
      const li = b.closest('.bill');
      li.classList.toggle('is-paid', bill.paid);
      li.querySelector('.stamp').textContent = bill.paid ? 'LUNAS' : 'BELUM';
      li.querySelector('.stamp').className = 'stamp ' + (bill.paid ? 'stamp-ok' : 'stamp-warn');
      b.textContent = bill.paid ? 'Batalkan lunas' : 'Tandai lunas';
      const unpaid = state.bills.filter((x) => !x.paid);
      const sum = unpaid.reduce((s, x) => s + x.amount, 0);
      $('#bill-summary').innerHTML = '<strong>' + unpaid.length + ' tagihan belum lunas</strong>, total ' + rupiah(sum) + '.';
    });
  });
  $$('[data-goal]').forEach((b) => {
    b.addEventListener('click', () => {
      const g = state.goals.find((x) => x.id === b.dataset.goal);
      g.saved = Math.min(g.target, g.saved + 100000);
      const card = b.closest('.goal');
      const pct = Math.min(100, Math.round((100 * g.saved) / g.target));
      card.querySelector('.goal-amount').innerHTML = rupiah(g.saved) + ' <span>dari ' + rupiah(g.target) + ' · ' + pct + '%</span>';
      card.querySelector('.goal-bar span').style.width = pct + '%';
      card.querySelector('.goal-bar').setAttribute('aria-label', g.name + ' ' + pct + ' persen tercapai');
      if (g.saved >= g.target) {
        b.disabled = true;
        b.textContent = 'Target tercapai';
      }
    });
  });
}

function bindReport() {
  $$('[data-period]').forEach((b) => {
    b.addEventListener('click', () => {
      state.period = Number(b.dataset.period);
      $$('[data-period]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      const months = state.period === 6 ? TREND.slice(-6) : TREND;
      $('#trend-chart').innerHTML = lineChart(months, INCOME_TOTAL);
      const alt = $('#trend-chart').parentElement.querySelector('.chart-alt');
      if (alt) {
        alt.textContent = 'Data: ' + months.map((m) => m.label + ' Rp' + (m.total / 1000000).toLocaleString('id-ID', { maximumFractionDigits: 2 }) + ' jt').join(' · ') + '.';
      }
    });
  });
}

// ---- router ----
function render() {
  const hash = window.location.hash || '#/';
  const key = hash.replace(/^#\/?/, '').replace(/\/$/, '');
  const view = VIEWS[key];
  const main = $('#view');
  if (view) {
    document.title = view.title;
    main.innerHTML = view.fn();
  } else {
    document.title = 'Halaman tidak ditemukan — KasRumah';
    main.innerHTML = viewNotFound(hash);
  }
  $$('#main-nav a').forEach((a) => {
    const ak = a.getAttribute('href').replace(/^#\/?/, '').replace(/\/$/, '');
    if (ak === key) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  bindCommon();
  if (key === 'anggaran') bindBudget();
  if (key === 'transaksi') bindTransactions();
  if (key === 'tagihan') bindBills();
  if (key === 'laporan') bindReport();
  window.scrollTo(0, 0);
}

window.addEventListener('hashchange', render);
render();
