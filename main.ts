// KasRumah — program penyerahan (Node 22, hanya pustaka standar).
//
// Tugasnya satu: menyerahkan situs di app/ beserta tangkapan layarnya ke /output,
// lalu menulis /output/dossier.json — ringkasan yang dibaca juri (tangkapan layar,
// berkas first load beserta byte-nya, dan sumber situs) — dengan pustaka make.fun
// yang sudah dibundel di vendor/makefun-frontend.ts. Berkas itu jangan diubah:
// pemeriksa membandingkan dossier.json dengan yang ditulis pustaka yang sama.
//
// Cara pakai di luar grader (di sini MAKEFUN_OUTPUT_DIR menggantikan /output):
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Program ini deterministik: dua kali jalan menulis byte yang sama.

import { readdirSync, statSync, mkdirSync, copyFileSync, writeFileSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const REPO_ROOT = fileURLToPath(new URL('.', import.meta.url));
const OUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const MAX_SHOTS = 4;
const MAX_SHOT_BYTES = 262144;
const MAX_APP_ENTRIES = 993;
const MAX_APP_BYTES = 16777216;
const DOSSIER_TEXT_MAX = 163840;

function fail(message) {
  console.error('kasrumah main.ts: ' + message);
  process.exit(1);
}

// Menyalin satu pohon berkas secara rekursif, hanya berkas dan direktori biasa.
function copyTree(fromDir, toDir) {
  mkdirSync(toDir, { recursive: true });
  for (const name of readdirSync(fromDir)) {
    const from = join(fromDir, name);
    const to = join(toDir, name);
    const info = statSync(from);
    if (info.isDirectory()) copyTree(from, to);
    else if (info.isFile()) copyFileSync(from, to);
    else fail('bukan berkas biasa: ' + from);
  }
}

// Menghitung entri dan byte di bawah satu direktori, untuk memeriksa batas gate.
function tally(dir) {
  let entries = 0;
  let bytes = 0;
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    const info = statSync(path);
    entries += 1;
    if (info.isDirectory()) {
      const sub = tally(path);
      entries += sub.entries;
      bytes += sub.bytes;
    } else if (info.isFile()) {
      bytes += info.size;
    } else {
      fail('bukan berkas biasa: ' + path);
    }
  }
  return { entries, bytes };
}

function checkShots(dir) {
  const names = readdirSync(dir).filter((n) => !n.startsWith('.'));
  if (names.length < 3 || names.length > MAX_SHOTS) {
    fail('screenshots/ harus berisi 3 sampai 4 gambar, ada ' + names.length);
  }
  for (const name of names) {
    const size = statSync(join(dir, name)).size;
    if (size > MAX_SHOT_BYTES) fail('tangkapan layar ' + name + ' melebihi 256 KiB');
  }
  return names;
}

function handIn() {
  const appDir = join(REPO_ROOT, 'app');
  const shotsDir = join(REPO_ROOT, 'screenshots');
  const app = tally(appDir);
  if (app.entries > MAX_APP_ENTRIES) fail('app/ melebihi 993 entri');
  if (app.bytes > MAX_APP_BYTES) fail('app/ melebihi 16 MiB');
  const shots = checkShots(shotsDir);

  mkdirSync(OUT_DIR, { recursive: true });
  copyTree(appDir, join(OUT_DIR, 'app'));
  copyTree(shotsDir, join(OUT_DIR, 'screenshots'));
  return { app, shots };
}

function writeDossier(app, shots) {
  // Menulis dossier LANGSUNG ke tujuannya — tidak pernah lewat berkas sementara
  // di dalam /output, karena grader menolak apa pun selain dossier.json di sana.
  // buildDossier mengembalikan Uint8Array: normalkan ke Buffer agar perbandingan
  // baca-ulang membandingkan byte dengan byte, bukan string dengan array.
  const dossier = Buffer.from(buildDossier(OUT_DIR, {
    text_max_bytes: DOSSIER_TEXT_MAX,
    screenshots: { max: MAX_SHOTS, max_bytes: MAX_SHOT_BYTES },
    app_max_files: MAX_APP_ENTRIES,
    app_max_bytes: MAX_APP_BYTES,
  }));
  writeFileSync(join(OUT_DIR, 'dossier.json'), dossier);
  // Baca kembali dan pastikan yang tertulis sama persis dengan yang dihitung.
  const written = readFileSync(join(OUT_DIR, 'dossier.json'));
  if (!written.equals(dossier)) fail('dossier.json yang tertulis berbeda dari yang dihitung');
  return dossier.length;
}

const checked = handIn();
const dossierBytes = writeDossier(checked.app, checked.shots);
console.log('kasrumah: app ' + checked.app.entries + ' entri, ' + checked.app.bytes + ' byte; ' +
  checked.shots.length + ' tangkapan layar; dossier.json ' + dossierBytes + ' byte -> ' + OUT_DIR);
