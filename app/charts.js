// KasRumah — grafik SVG yang digambar tangan dari data (tanpa pustaka grafik).
// Setiap grafik menuliskan nilainya langsung pada gambar: tangkapan layar
// tidak bisa hover, jadi tidak ada informasi yang hanya muncul saat hover.

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function niceMax(v) {
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  return Math.ceil(v / p) * p;
}

// Grafik garis: total bulanan + garis putus-putus pemasukan. months: [{label, total}].
export function lineChart(months, income, opts) {
  const o = opts || {};
  const w = o.width || 920;
  const h = o.height || 300;
  const padL = 64, padR = 16, padT = 24, padB = 34;
  const vals = months.map((m) => m.total);
  const max = niceMax(Math.max(income, ...vals) * 1.05);
  const x = (i) => padL + (i * (w - padL - padR)) / Math.max(1, months.length - 1);
  const y = (v) => padT + (1 - v / max) * (h - padT - padB);
  const pts = months.map((m, i) => x(i).toFixed(1) + ',' + y(m.total).toFixed(1)).join(' ');
  const grid = [0, 0.5, 1].map((f) => {
    const v = max * f;
    const yy = y(v).toFixed(1);
    return '<line x1="' + padL + '" y1="' + yy + '" x2="' + (w - padR) + '" y2="' + yy +
      '" stroke="#d8cdb4" stroke-width="1"/>' +
      '<text x="' + (padL - 8) + '" y="' + (+yy + 4) + '" text-anchor="end" font-size="11" fill="#6b6257">' +
      (v >= 1000000 ? 'Rp' + (v / 1000000) + ' jt' : 'Rp' + v) + '</text>';
  }).join('');
  const dots = months.map((m, i) =>
    '<circle cx="' + x(i).toFixed(1) + '" cy="' + y(m.total).toFixed(1) + '" r="4" fill="#a33327"/>' +
    '<text x="' + x(i).toFixed(1) + '" y="' + (h - 12) + '" text-anchor="middle" font-size="11" fill="#6b6257">' +
    esc(m.label) + '</text>').join('');
  const last = months[months.length - 1];
  const lastLabel = '<text x="' + x(months.length - 1).toFixed(1) + '" y="' + (y(last.total) - 12).toFixed(1) +
    '" text-anchor="end" font-size="12" font-weight="700" fill="#2b2620">Rp' +
    (last.total / 1000000).toLocaleString('id-ID', { maximumFractionDigits: 2 }) + ' jt</text>';
  return '<svg viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="Grafik garis total bulanan, ' +
    esc(months[0].label) + ' sampai ' + esc(last.label) + '" xmlns="http://www.w3.org/2000/svg">' +
    grid +
    '<line x1="' + padL + '" y1="' + y(income).toFixed(1) + '" x2="' + (w - padR) + '" y2="' + y(income).toFixed(1) +
    '" stroke="#2e6b34" stroke-width="2" stroke-dasharray="7 5"/>' +
    '<text x="' + (w - padR) + '" y="' + (y(income) - 8).toFixed(1) + '" text-anchor="end" font-size="11" fill="#2e6b34">' +
    'Pemasukan Rp14,5 jt</text>' +
    '<polyline points="' + pts + '" fill="none" stroke="#a33327" stroke-width="2.5" stroke-linejoin="round"/>' +
    dots + lastLabel + '</svg>';
}

// Batang horizontal: anggaran vs realisasi per kategori. rows: [{name, budget, actual}].
// Mengembalikan SVG + tabel alternatif ditulis oleh pemanggil (lihat views di main.js).
export function budgetBars(rows) {
  const w = 920;
  const rowH = 52;
  const h = 30 + rows.length * rowH + 8;
  const padL = 150, padR = 110;
  const max = niceMax(Math.max(...rows.flatMap((r) => [r.budget, r.actual])) * 1.05);
  const x = (v) => padL + (v / max) * (w - padL - padR);
  let out = '<svg viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="Batang anggaran lawan realisasi per kategori" xmlns="http://www.w3.org/2000/svg">';
  rows.forEach((r, i) => {
    const y0 = 30 + i * rowH;
    const over = r.actual > r.budget;
    out += '<text x="0" y="' + (y0 + 14) + '" font-size="13" fill="#2b2620">' + esc(r.name) + '</text>';
    out += '<text x="0" y="' + (y0 + 31) + '" font-size="11" fill="#6b6257">Anggaran Rp' + (r.budget / 1000000).toLocaleString('id-ID', { maximumFractionDigits: 2 }) + ' jt</text>';
    out += '<rect x="' + padL + '" y="' + y0 + '" width="' + (x(r.budget) - padL).toFixed(1) + '" height="15" fill="#d8cdb4"/>';
    out += '<rect x="' + padL + '" y="' + (y0 + 19) + '" width="' + (x(r.actual) - padL).toFixed(1) + '" height="15" fill="' + (over ? '#a33327' : '#2e6b34') + '"/>';
    out += '<text x="' + (x(r.actual) + 8).toFixed(1) + '" y="' + (y0 + 31) + '" font-size="12" font-weight="700" fill="' + (over ? '#a33327' : '#2e6b34') + '">Rp' + (r.actual / 1000000).toLocaleString('id-ID', { maximumFractionDigits: 2 }) + ' jt' + (over ? ' — LEWAT' : '') + '</text>';
  });
  return out + '</svg>';
}

// Batang bertumpuk: komposisi satu bulan (kebutuhan / keinginan / tabungan / sisa).
// parts: [{label, value, color}]. Nilai ditulis di dalam/di samping segmen.
export function stackedBar(parts, total) {
  const w = 920, h = 86;
  let x = 0;
  let segs = '';
  parts.forEach((p) => {
    const pw = (p.value / total) * w;
    segs += '<rect x="' + x.toFixed(1) + '" y="8" width="' + pw.toFixed(1) + '" height="34" fill="' + p.color + '"/>';
    if (pw > 90) {
      segs += '<text x="' + (x + pw / 2).toFixed(1) + '" y="29" text-anchor="middle" font-size="12" font-weight="700" fill="#fffdf6">' +
        (100 * p.value / total).toFixed(1).replace('.', ',') + '%</text>';
    }
    x += pw;
  });
  const legend = parts.map((p) =>
    '<span class="legend-item"><span class="swatch" style="background:' + p.color + '"></span>' +
    esc(p.label) + ' — Rp' + (p.value / 1000000).toLocaleString('id-ID', { maximumFractionDigits: 2 }) +
    ' jt (' + (100 * p.value / total).toFixed(1).replace('.', ',') + '%)</span>').join('');
  return '<svg viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="Batang komposisi pemasukan November 2026" xmlns="http://www.w3.org/2000/svg">' +
    segs +
    '<text x="0" y="66" font-size="12" fill="#6b6257">Total pemasukan Rp14,5 jt — tiap segmen sebanding dengan bagiannya.</text>' +
    '</svg><div class="legend">' + legend + '</div>';
}
