/**
 * REPODI — jembatan data (API) antara web di GitHub Pages dan Google Sheet.
 * Made by M Versions.
 *
 * Cara pakai singkat:
 * 1. Jalankan fungsi setup() sekali dari editor (pilih "setup" lalu klik Run).
 * 2. Ganti password admin di Project Settings > Script properties (ADMIN_PASSWORD).
 * 3. Deploy > New deployment > Web app: Execute as "Me", Who has access "Anyone".
 * 4. Salin URL web app ke file assets/config.js di GitHub.
 * 5. Fitur honor (bukti transfer): jalankan izinkanRepodi() sekali dan setujui izin Google
 *    (Drive untuk simpan bukti, pemicu otomatis untuk hapus bukti setelah 7 hari).
 */

var TZ = 'Asia/Jakarta';
var DEFAULTS = {
  prodi: [{ kode: 'PAI', nama: 'Pendidikan Agama Islam', aktif: true },
          { kode: 'TPEN', nama: 'Teknologi Pendidikan', aktif: true },
          { kode: 'PFisika', nama: 'Pendidikan Fisika', aktif: true }],
  peran: ['Narasumber', 'Moderator', 'Pakar', 'Reviewer', 'Ahli', 'Panitia', 'Lainnya'],
  statusPeserta: ['Mahasiswa UT', 'Guru', 'Dosen', 'Umum'],
  defaultKegiatan: { jamBuka: '08:00', jamTutup: '12:00', tempat: 'Zoom' },
  bank: ['BRI', 'BNI', 'Mandiri', 'BTN', 'BSI', 'BCA', 'CIMB Niaga', 'Bank Jatim', 'Bank Jateng', 'Bank DKI', 'bjb'],
  namaAdmin: 'Tia'
};

var SHEETS = {
  Dosen: ['id', 'nama', 'nip', 'prodi', 'mk', 'diubah'],
  Orang: ['id', 'email', 'gelarDepan', 'nama', 'gelarBelakang', 'nik', 'nipNidn', 'institusi', 'jabatan',
          'bidang', 'wa', 'cv', 'bank', 'rekening', 'namaRekening', 'status', 'catatan', 'dibuat', 'diubah'],
  Kegiatan: ['id', 'judul', 'prodi', 'tanggal', 'jamBuka', 'jamTutup', 'tempat', 'pendaftaran', 'dibuat'],
  Keterlibatan: ['id', 'kegiatanId', 'tipe', 'refId', 'peran', 'honor', 'honorTgl', 'buktiId', 'buktiNama', 'buktiSampai', 'honorOleh', 'honorDiubah'],
  Presensi: ['id', 'kegiatanId', 'waktu', 'nama', 'email', 'wa', 'status', 'nim', 'prodi', 'instansi'],
  Tutor: ['id', 'masa', 'prodi', 'jumlah', 'diubah'],
  Log: ['waktu', 'tabel', 'dataId', 'aksi', 'detail', 'oleh'],
  Pengaturan: ['id', 'nilai', 'diubah']
};

/* ===================== PENGATURAN ===================== */

function sheetPengaturan_() {
  var sh = sheet_('Pengaturan');
  if (!sh) {
    sh = db_().insertSheet('Pengaturan');
    sh.getRange(1, 1, 1, 3).setValues([SHEETS.Pengaturan]).setFontWeight('bold').setBackground('#E1F1E8');
    sh.setFrozenRows(1);
    sh.getRange(1, 1, sh.getMaxRows(), 3).setNumberFormat('@');
    SH.Pengaturan = sh;
  }
  return sh;
}

function pengaturan_() {
  sheetPengaturan_();
  var out = JSON.parse(JSON.stringify(DEFAULTS));
  rows_('Pengaturan').forEach(function (r) {
    if (!DEFAULTS.hasOwnProperty(r.id)) return;
    try { out[r.id] = JSON.parse(r.nilai); } catch (e) {}
  });
  return out;
}
function prodiAktif_() { return pengaturan_().prodi.filter(function (p) { return p.aktif; }).map(function (p) { return p.kode; }); }
function prodiSemua_() { return pengaturan_().prodi.map(function (p) { return p.kode; }); }

function pengaturanSave_(p) {
  var key = p.kunci, v = p.nilai;
  if (!DEFAULTS.hasOwnProperty(key)) return { ok: false, error: 'Pengaturan tidak dikenal.' };
  function daftar(arr, max) {
    if (!Array.isArray(arr)) return null;
    var seen = {}, out = [];
    arr.forEach(function (x) { x = clean_(x, 60); if (x && !seen[x.toLowerCase()]) { seen[x.toLowerCase()] = 1; out.push(x); } });
    return out.slice(0, max || 50);
  }
  if (key === 'prodi') {
    if (!Array.isArray(v)) return { ok: false, error: 'Format prodi tidak valid.' };
    var lama = pengaturan_().prodi, kode = {};
    v = v.map(function (x) { return { kode: clean_(x.kode, 20).replace(/\s+/g, ''), nama: clean_(x.nama, 120), kaprodi: clean_(x.kaprodi, 120), aktif: !!x.aktif }; });
    for (var i = 0; i < v.length; i++) {
      if (!v[i].kode || !v[i].nama) return { ok: false, error: 'Kode dan nama prodi wajib diisi.' };
      if (kode[v[i].kode.toLowerCase()]) return { ok: false, error: 'Kode prodi ' + v[i].kode + ' dobel.' };
      kode[v[i].kode.toLowerCase()] = 1;
    }
    var hilang = lama.filter(function (x) { return !kode[x.kode.toLowerCase()]; });
    if (hilang.length) return { ok: false, error: 'Prodi tidak bisa dihapus, cukup dinonaktifkan: ' + hilang.map(function (x) { return x.kode; }).join(', ') };
    if (!v.some(function (x) { return x.aktif; })) return { ok: false, error: 'Minimal satu prodi harus aktif.' };
  } else if (key === 'peran' || key === 'statusPeserta' || key === 'bank') {
    v = daftar(v);
    if (!v || !v.length) return { ok: false, error: 'Daftar tidak boleh kosong.' };
  } else if (key === 'defaultKegiatan') {
    v = v || {};
    v = { jamBuka: /^\d{2}:\d{2}$/.test(v.jamBuka || '') ? v.jamBuka : '08:00', jamTutup: /^\d{2}:\d{2}$/.test(v.jamTutup || '') ? v.jamTutup : '12:00', tempat: clean_(v.tempat, 100) || 'Zoom' };
  } else if (key === 'namaAdmin') {
    v = clean_(v, 40) || 'Admin';
  }
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    sheetPengaturan_();
    write_('Pengaturan', { id: key, nilai: JSON.stringify(v), diubah: now_() });
    log_('Pengaturan', key, 'ubah', JSON.stringify(v).slice(0, 300));
    return { ok: true };
  } finally { lock.releaseLock(); }
}

function pengaturanPublik_() {
  var s = pengaturan_();
  return { ok: true, data: { prodi: s.prodi.filter(function (p) { return p.aktif; }), statusPeserta: s.statusPeserta, bank: s.bank } };
}

/* ===================== SETUP ===================== */

function setup() {
  var ss = db_();
  Object.keys(SHEETS).forEach(function (name) {
    var sh = ss.getSheetByName(name) || ss.insertSheet(name);
    var head = SHEETS[name];
    sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold').setBackground('#E1F1E8');
    sh.setFrozenRows(1);
    // semua kolom teks biasa, supaya NIK, NIP, rekening, tanggal tidak berubah format
    sh.getRange(1, 1, sh.getMaxRows(), head.length).setNumberFormat('@');
  });
  var s1 = ss.getSheetByName('Sheet1') || ss.getSheetByName('Lembar1');
  if (s1 && s1.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(s1);

  var props = PropertiesService.getScriptProperties();
  if (!props.getProperty('ADMIN_PASSWORD')) props.setProperty('ADMIN_PASSWORD', 'repodi2026');
  Logger.log('Setup selesai. Database: ' + ss.getUrl());
  Logger.log('Password admin awal: repodi2026 (ganti di Project Settings > Script properties).');
}

var DB = null;
function db_() {
  if (DB) return DB;
  DB = dbOpen_();
  return DB;
}
function dbOpen_() {
  var ss = null;
  try { ss = SpreadsheetApp.getActiveSpreadsheet(); } catch (e) {}
  if (ss) return ss;
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('SHEET_ID');
  if (id) return SpreadsheetApp.openById(id);
  ss = SpreadsheetApp.create('Repodi — Database');
  props.setProperty('SHEET_ID', ss.getId());
  return ss;
}

/* ===================== HTTP ===================== */

function doGet(e) {
  var p = (e && e.parameter) || {};
  if (!p.action) return out_({ ok: true, app: 'Repodi API' });
  return out_(route_(p));
}

function doPost(e) {
  var body = {};
  try { body = JSON.parse(e.postData.contents || '{}'); } catch (err) { return out_({ ok: false, error: 'Format data tidak valid.' }); }
  return out_(route_(body));
}

function out_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

var PUBLIC = {
  kegiatanPublik: kegiatanPublik_,
  presensi: kirimPresensi_,
  cekEmail: cekEmail_,
  kirimOrang: kirimOrang_,
  pengaturanPublik: pengaturanPublik_,
  login: login_
};

var ADMIN = {
  semua: function () { return { ok: true, snap: semua_() }; },
  dashboard: dashboard_,
  dosenList: function () { return { ok: true, data: rows_('Dosen') }; },
  dosenSave: dosenSave_,
  dosenHapus: function (p) { return hapus_('Dosen', p.id); },
  orangList: orangList_,
  orangVerif: orangVerif_,
  kegiatanList: function () { return { ok: true, data: kegiatanDenganJumlah_() }; },
  kegiatanSave: kegiatanSave_,
  kegiatanHapus: kegiatanHapus_,
  kegiatanDetail: kegiatanDetail_,
  libatSave: libatSave_,
  libatHapus: function (p) { return hapus_('Keterlibatan', p.id); },
  presensiList: function (p) { return { ok: true, data: rows_('Presensi').filter(function (r) { return r.kegiatanId === p.kegiatanId; }) }; },
  tutorSave: tutorSave_,
  logList: function () { return { ok: true, data: rows_('Log').slice(-200).reverse() }; },
  gantiPassword: gantiPassword_,
  sandiKeuangan: sandiKeuangan_,
  pengaturanSave: pengaturanSave_,
  importDosen: importDosen_,
  importTutor: importTutor_,
  importOrang: importOrang_
};

// boleh dipakai admin dan keuangan
var KEU = {
  keuSemua: function () { return { ok: true, snap: keuSnap_() }; },
  honorSet: honorSet_,
  honorBatal: honorBatal_,
  buktiAmbil: buktiAmbil_
};
var KEU_WRITES = ['honorSet', 'honorBatal'];

var WRITES = ['importDosen', 'importTutor', 'importOrang', 'pengaturanSave', 'dosenSave', 'dosenHapus', 'orangVerif', 'kegiatanSave', 'kegiatanHapus', 'libatSave', 'libatHapus', 'tutorSave'];

function semua_() {
  return {
    dash: dashboard_().data,
    dosen: rows_('Dosen'),
    orang: rows_('Orang'),
    kegiatan: kegiatanDenganJumlah_(),
    terlibat: rows_('Keterlibatan'),
    tutor: rows_('Tutor'),
    pengaturan: pengaturan_(),
    keuanganAktif: !!PropertiesService.getScriptProperties().getProperty('KEUANGAN_PASSWORD'),
    waktu: now_()
  };
}

// data untuk halaman keuangan: pakar lengkap (perlu rekening), dosen & kegiatan seperlunya
function keuSnap_() {
  return {
    orang: rows_('Orang'),
    dosen: rows_('Dosen').map(function (d) { return { id: d.id, nama: d.nama, nip: d.nip, prodi: d.prodi }; }),
    kegiatan: rows_('Kegiatan').map(function (k) { return { id: k.id, judul: k.judul, prodi: k.prodi, tanggal: k.tanggal, tempat: k.tempat }; })
      .sort(function (a, b) { return a.tanggal < b.tanggal ? 1 : -1; }),
    terlibat: rows_('Keterlibatan'),
    pengaturan: { prodi: pengaturan_().prodi },
    waktu: now_()
  };
}

function route_(p) {
  try {
    var a = p.action;
    if (PUBLIC[a]) return PUBLIC[a](p);
    var peran = peranToken_(p.token);
    if (KEU[a]) {
      if (!peran) return { ok: false, error: 'Sesi habis, silakan login lagi.', auth: false };
      PERAN = peran;
      var rk = KEU[a](p);
      if (rk && rk.ok && KEU_WRITES.indexOf(a) >= 0) rk.snap = peran === 'admin' ? semua_() : keuSnap_();
      return rk;
    }
    if (ADMIN[a]) {
      if (!peran) return { ok: false, error: 'Sesi habis, silakan login lagi.', auth: false };
      if (peran !== 'admin') return { ok: false, error: 'Akses ditolak.' };
      PERAN = peran;
      var res = ADMIN[a](p);
      if (res && res.ok && WRITES.indexOf(a) >= 0) res.snap = semua_();
      return res;
    }
    return { ok: false, error: 'Aksi tidak dikenal.' };
  } catch (err) {
    return { ok: false, error: 'Terjadi kesalahan: ' + err.message };
  }
}

/* ===================== AUTH ===================== */

var PERAN = 'admin';

function login_(p) {
  var props = PropertiesService.getScriptProperties();
  var keu = p.peran === 'keuangan';
  var cache = CacheService.getScriptCache();
  var kGagal = 'gagal_' + (keu ? 'keu' : 'admin');
  var gagal = Number(cache.get(kGagal) || 0);
  if (gagal >= 10) return { ok: false, error: 'Terlalu banyak percobaan salah. Coba lagi 10 menit lagi.' };
  var pass = props.getProperty(keu ? 'KEUANGAN_PASSWORD' : 'ADMIN_PASSWORD');
  if (keu && !pass) return { ok: false, error: 'Akses keuangan belum diaktifkan oleh admin.' };
  if (!pass || String(p.password || '') !== pass) {
    cache.put(kGagal, String(gagal + 1), 600);
    Utilities.sleep(800);
    return { ok: false, error: 'Sandi salah.' };
  }
  var token = Utilities.getUuid();
  cache.put('tok_' + token, keu ? 'keuangan:' + (props.getProperty('KEU_VER') || '0') : 'admin', 21600); // 6 jam
  return { ok: true, token: token, peran: keu ? 'keuangan' : 'admin' };
}

// 'admin' | 'keuangan' | '' (tidak sah)
function peranToken_(t) {
  if (!t) return '';
  var v = CacheService.getScriptCache().get('tok_' + t);
  if (v === '1' || v === 'admin') return 'admin';
  if (v && v.indexOf('keuangan:') === 0) {
    var ver = PropertiesService.getScriptProperties().getProperty('KEU_VER') || '0';
    return v === 'keuangan:' + ver ? 'keuangan' : '';
  }
  return '';
}
function cekToken_(t) { return peranToken_(t) === 'admin'; }

// sandi bersama untuk keuangan & kaprodi. Mengganti/mematikan sandi membuat sesi keuangan lama berakhir.
function sandiKeuangan_(p) {
  var props = PropertiesService.getScriptProperties();
  if (p.matikan) props.deleteProperty('KEUANGAN_PASSWORD');
  else {
    var baru = String(p.baru || '');
    if (baru.length < 8) return { ok: false, error: 'Sandi keuangan minimal 8 karakter.' };
    if (baru === props.getProperty('ADMIN_PASSWORD')) return { ok: false, error: 'Sandi keuangan harus beda dengan password admin.' };
    props.setProperty('KEUANGAN_PASSWORD', baru);
  }
  props.setProperty('KEU_VER', String(Number(props.getProperty('KEU_VER') || 0) + 1));
  log_('Pengaturan', 'sandiKeuangan', p.matikan ? 'akses keuangan dimatikan' : 'sandi keuangan diganti', '');
  return { ok: true };
}

function gantiPassword_(p) {
  var baru = String(p.baru || '');
  if (baru.length < 8) return { ok: false, error: 'Password baru minimal 8 karakter.' };
  if (baru === PropertiesService.getScriptProperties().getProperty('KEUANGAN_PASSWORD')) return { ok: false, error: 'Password admin harus beda dengan sandi keuangan.' };
  PropertiesService.getScriptProperties().setProperty('ADMIN_PASSWORD', baru);
  return { ok: true };
}

/* ===================== HELPER DATA ===================== */

var SH = {};
function sheet_(name) { return SH[name] || (SH[name] = db_().getSheetByName(name)); }

var MEMO = {};
function rows_(name) {
  if (MEMO[name]) return MEMO[name].map(function (o) { return Object.assign({}, o); });
  var sh = sheet_(name);
  var head = SHEETS[name];
  var n = sh.getLastRow();
  if (n < 2) { MEMO[name] = []; return []; }
  var vals = sh.getRange(2, 1, n - 1, head.length).getDisplayValues();
  MEMO[name] = vals.filter(function (r) { return r[0] !== ''; }).map(function (r) {
    var o = {};
    head.forEach(function (h, i) { o[h] = r[i]; });
    return o;
  });
  return MEMO[name].map(function (o) { return Object.assign({}, o); });
}

function findRow_(name, id) {
  var sh = sheet_(name);
  var n = sh.getLastRow();
  if (n < 2) return -1;
  var ids = sh.getRange(2, 1, n - 1, 1).getDisplayValues();
  for (var i = 0; i < ids.length; i++) if (ids[i][0] === id) return i + 2;
  return -1;
}

function write_(name, obj) {
  delete MEMO[name];
  var sh = sheet_(name);
  var head = SHEETS[name];
  var row = head.map(function (h) { return obj[h] == null ? '' : String(obj[h]); });
  var at = obj.id ? findRow_(name, obj.id) : -1;
  if (at > 0) sh.getRange(at, 1, 1, head.length).setValues([row]);
  else sh.appendRow(row);
}

function hapus_(name, id) {
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    var at = findRow_(name, id);
    if (at > 0) { sheet_(name).deleteRow(at); delete MEMO[name]; log_(name, id, 'hapus', ''); }
    return { ok: true };
  } finally { lock.releaseLock(); }
}

function log_(tabel, id, aksi, detail, oleh) {
  sheet_('Log').appendRow([now_(), tabel, id, aksi, detail || '', oleh || PERAN]);
}

function now_() { return Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm'); }
function newId_(prefix) { return prefix + Utilities.getUuid().slice(0, 8); }
function clean_(v, max) { return String(v == null ? '' : v).replace(/[\r\n\t]+/g, ' ').trim().slice(0, max || 300); }
function digits_(v) { return String(v || '').replace(/\D/g, ''); }
function mask_(v, keep) { v = String(v || ''); keep = keep || 4; return v ? '•••• ' + v.slice(-keep) : ''; }
function validEmail_(e) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e); }

/* ===================== DOSEN ===================== */

function dosenSave_(p) {
  var d = p.data || {};
  var nama = clean_(d.nama, 150);
  if (!nama) return { ok: false, error: 'Nama dosen wajib diisi.' };
  if (prodiSemua_().indexOf(d.prodi) < 0) return { ok: false, error: 'Prodi tidak valid.' };
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    var isNew = !d.id;
    var obj = { id: d.id || newId_('D'), nama: nama, nip: digits_(d.nip).slice(0, 30), prodi: d.prodi, mk: clean_(d.mk, 500), diubah: now_() };
    write_('Dosen', obj);
    log_('Dosen', obj.id, isNew ? 'tambah' : 'ubah', nama + ' | MK: ' + obj.mk);
    return { ok: true, data: obj };
  } finally { lock.releaseLock(); }
}

/* ===================== ORANG (PAKAR / NARASUMBER) ===================== */

function cekEmail_(p) {
  var email = clean_(p.email, 150).toLowerCase();
  if (!validEmail_(email)) return { ok: false, error: 'Format email tidak valid.' };
  var o = rows_('Orang').filter(function (r) { return r.email === email; })[0];
  if (!o) return { ok: true, ada: false };
  // data sensitif tidak pernah dikirim balik, hanya penanda
  return { ok: true, ada: true, data: {
    gelarDepan: o.gelarDepan, nama: o.nama, gelarBelakang: o.gelarBelakang, institusi: o.institusi,
    jabatan: o.jabatan, bidang: o.bidang, cv: o.cv, bank: o.bank,
    nikTersimpan: !!o.nik, rekTersimpan: mask_(o.rekening), waTersimpan: mask_(o.wa)
  } };
}

function kirimOrang_(p) {
  var d = p.data || {};
  var email = clean_(d.email, 150).toLowerCase();
  if (!validEmail_(email)) return { ok: false, error: 'Format email tidak valid.' };
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    var lama = rows_('Orang').filter(function (r) { return r.email === email; })[0];
    var nik = digits_(d.nik), rek = digits_(d.rekening), wa = digits_(d.wa);
    if (lama) { nik = nik || lama.nik; rek = rek || lama.rekening; wa = wa || lama.wa; }
    var o = {
      id: lama ? lama.id : newId_('P'), email: email,
      gelarDepan: clean_(d.gelarDepan, 40), nama: clean_(d.nama, 150), gelarBelakang: clean_(d.gelarBelakang, 60),
      nik: nik, nipNidn: digits_(d.nipNidn) || (lama ? lama.nipNidn : ''),
      institusi: clean_(d.institusi, 150), jabatan: clean_(d.jabatan, 80), bidang: clean_(d.bidang, 150),
      wa: wa, cv: clean_(d.cv, 400), bank: clean_(d.bank, 60), rekening: rek,
      namaRekening: clean_(d.namaRekening, 150) || (lama ? lama.namaRekening : ''),
      status: 'Menunggu', catatan: '', dibuat: lama ? lama.dibuat : now_(), diubah: now_()
    };
    var wajib = [['nama', 'Nama'], ['nik', 'NIK'], ['institusi', 'Institusi'], ['bidang', 'Bidang keahlian'],
                 ['wa', 'No. WhatsApp'], ['cv', 'Link CV'], ['bank', 'Bank'], ['rekening', 'No. rekening'], ['namaRekening', 'Nama pemilik rekening']];
    for (var i = 0; i < wajib.length; i++) if (!o[wajib[i][0]]) return { ok: false, error: wajib[i][1] + ' wajib diisi.' };
    if (o.nik.length !== 16) return { ok: false, error: 'NIK harus 16 digit angka.' };
    if (!/^https?:\/\//i.test(o.cv)) return { ok: false, error: 'Link CV harus diawali https://' };

    var catatan = [];
    if (!lama) catatan.push('Data baru');
    else {
      if (lama.rekening !== o.rekening) catatan.push('Ubah rekening: ' + mask_(lama.rekening) + ' → ' + mask_(o.rekening));
      if (lama.bank !== o.bank) catatan.push('Ubah bank: ' + lama.bank + ' → ' + o.bank);
      if (lama.nik !== o.nik) catatan.push('Ubah NIK');
      if (!catatan.length) catatan.push('Perbarui data');
    }
    o.catatan = catatan.join('; ');
    write_('Orang', o);
    log_('Orang', o.id, lama ? 'ubah (form)' : 'tambah (form)', o.catatan, email);
    return { ok: true };
  } finally { lock.releaseLock(); }
}

function orangList_() {
  return { ok: true, data: rows_('Orang') };
}

function orangVerif_(p) {
  var status = p.status === 'Terverifikasi' ? 'Terverifikasi' : 'Perlu perbaikan';
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    var o = rows_('Orang').filter(function (r) { return r.id === p.id; })[0];
    if (!o) return { ok: false, error: 'Data tidak ditemukan.' };
    o.status = status; o.catatan = clean_(p.catatan, 300) || (status === 'Terverifikasi' ? '' : o.catatan); o.diubah = now_();
    write_('Orang', o);
    log_('Orang', o.id, 'verifikasi: ' + status, o.catatan);
    return { ok: true };
  } finally { lock.releaseLock(); }
}

/* ===================== KEGIATAN ===================== */

function kegiatanSave_(p) {
  var d = p.data || {};
  var judul = clean_(d.judul, 200);
  if (!judul) return { ok: false, error: 'Judul kegiatan wajib diisi.' };
  if (prodiSemua_().indexOf(d.prodi) < 0) return { ok: false, error: 'Prodi tidak valid.' };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d.tanggal || '')) return { ok: false, error: 'Tanggal wajib diisi.' };
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    var lama = d.id ? rows_('Kegiatan').filter(function (r) { return r.id === d.id; })[0] : null;
    var def = pengaturan_().defaultKegiatan;
    var o = { id: d.id || newId_('K'), judul: judul, prodi: d.prodi, tanggal: d.tanggal,
              jamBuka: /^\d{2}:\d{2}$/.test(d.jamBuka || '') ? d.jamBuka : def.jamBuka,
              jamTutup: /^\d{2}:\d{2}$/.test(d.jamTutup || '') ? d.jamTutup : def.jamTutup,
              tempat: clean_(d.tempat, 100) || def.tempat, pendaftaran: d.pendaftaran ? 'ya' : '',
              dibuat: lama ? lama.dibuat : now_() };
    write_('Kegiatan', o);
    log_('Kegiatan', o.id, lama ? 'ubah' : 'tambah', judul);
    return { ok: true, data: o };
  } finally { lock.releaseLock(); }
}

function kegiatanHapus_(p) {
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    var at = findRow_('Kegiatan', p.id);
    if (at > 0) sheet_('Kegiatan').deleteRow(at);
    delete MEMO.Kegiatan; delete MEMO.Keterlibatan;
    var sh = sheet_('Keterlibatan');
    for (var r = sh.getLastRow(); r >= 2; r--) if (sh.getRange(r, 2).getDisplayValue() === p.id) sh.deleteRow(r);
    log_('Kegiatan', p.id, 'hapus', '(data presensi tetap disimpan)');
    return { ok: true };
  } finally { lock.releaseLock(); }
}

function statusPresensi_(k) {
  var t = now_();
  var buka = k.tanggal + ' ' + (k.jamBuka || '00:00');
  var tutup = k.tanggal + ' ' + (k.jamTutup || '23:59');
  if (t < buka) return 'Belum dibuka';
  if (t > tutup) return 'Ditutup';
  return 'Dibuka';
}

function kegiatanDenganJumlah_() {
  var pres = rows_('Presensi');
  var lib = rows_('Keterlibatan');
  return rows_('Kegiatan').map(function (k) {
    k.jumlahPresensi = pres.filter(function (p) { return p.kegiatanId === k.id; }).length;
    k.jumlahTerlibat = lib.filter(function (l) { return l.kegiatanId === k.id; }).length;
    k.statusPresensi = statusPresensi_(k);
    return k;
  }).sort(function (a, b) { return a.tanggal < b.tanggal ? 1 : -1; });
}

function kegiatanDetail_(p) {
  var k = kegiatanDenganJumlah_().filter(function (r) { return r.id === p.id; })[0];
  if (!k) return { ok: false, error: 'Kegiatan tidak ditemukan.' };
  var orang = rows_('Orang'), dosen = rows_('Dosen');
  var terlibat = rows_('Keterlibatan').filter(function (l) { return l.kegiatanId === k.id; }).map(function (l) {
    var src = l.tipe === 'dosen' ? dosen : orang;
    var x = src.filter(function (r) { return r.id === l.refId; })[0] || {};
    l.nama = l.tipe === 'dosen' ? (x.nama || '(dosen dihapus)') : namaLengkap_(x) || '(data dihapus)';
    l.data = x;
    return l;
  });
  return { ok: true, data: k, terlibat: terlibat };
}

function namaLengkap_(o) {
  if (!o || !o.nama) return '';
  return [o.gelarDepan, o.nama].filter(String).join(' ') + (o.gelarBelakang ? ', ' + o.gelarBelakang : '');
}

function libatSave_(p) {
  var d = p.data || {};
  if (!d.kegiatanId || !d.refId) return { ok: false, error: 'Data belum lengkap.' };
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    var lama = d.id ? rows_('Keterlibatan').filter(function (r) { return r.id === d.id; })[0] : null;
    var o = Object.assign({}, lama || {}, { id: d.id || newId_('L'), kegiatanId: d.kegiatanId, tipe: d.tipe === 'dosen' ? 'dosen' : 'orang', refId: d.refId, peran: clean_(d.peran, 40) || 'Narasumber' });
    write_('Keterlibatan', o);
    log_('Keterlibatan', o.id, d.id ? 'ubah peran' : 'tambah', o.kegiatanId + ' / ' + o.peran);
    return { ok: true, data: o };
  } finally { lock.releaseLock(); }
}

/* ===================== PRESENSI (PUBLIK) ===================== */

function kegiatanPublik_(p) {
  var k = rows_('Kegiatan').filter(function (r) { return r.id === p.id; })[0];
  if (!k) return { ok: false, error: 'Kegiatan tidak ditemukan. Cek kembali link presensi.' };
  var set = pengaturan_();
  var pr = set.prodi.filter(function (x) { return x.kode === k.prodi; })[0];
  return { ok: true, data: { judul: k.judul, prodi: k.prodi, prodiNama: pr ? pr.nama : k.prodi, tanggal: k.tanggal, jamBuka: k.jamBuka, jamTutup: k.jamTutup, tempat: k.tempat, status: statusPresensi_(k), statusPeserta: set.statusPeserta } };
}

function kirimPresensi_(p) {
  var d = p.data || {};
  var k = rows_('Kegiatan').filter(function (r) { return r.id === d.kegiatanId; })[0];
  if (!k) return { ok: false, error: 'Kegiatan tidak ditemukan.' };
  var st = statusPresensi_(k);
  if (st !== 'Dibuka') return { ok: false, error: st === 'Ditutup' ? 'Presensi sudah ditutup.' : 'Presensi belum dibuka.' };
  var email = clean_(d.email, 150).toLowerCase();
  var nama = clean_(d.nama, 150);
  if (!nama) return { ok: false, error: 'Nama wajib diisi.' };
  if (!validEmail_(email)) return { ok: false, error: 'Format email tidak valid.' };
  var status = pengaturan_().statusPeserta.indexOf(d.status) >= 0 ? d.status : '';
  if (!status) return { ok: false, error: 'Status wajib dipilih.' };
  if (status === 'Mahasiswa UT' && (!digits_(d.nim) || !clean_(d.prodi))) return { ok: false, error: 'NIM dan prodi wajib diisi untuk mahasiswa UT.' };
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    var ada = rows_('Presensi').filter(function (r) { return r.kegiatanId === k.id && r.email === email; })[0];
    write_('Presensi', { id: ada ? ada.id : newId_('R'), kegiatanId: k.id, waktu: now_(), nama: nama, email: email,
      wa: digits_(d.wa).slice(0, 20), status: status, nim: digits_(d.nim).slice(0, 20), prodi: clean_(d.prodi, 80), instansi: clean_(d.instansi, 150) });
    return { ok: true, ulang: !!ada };
  } finally { lock.releaseLock(); }
}

/* ===================== TUTOR ===================== */

function tutorSave_(p) {
  var masa = clean_(p.masa, 30);
  if (!masa) return { ok: false, error: 'Masa wajib diisi, misalnya 2026.2.' };
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    var semua = rows_('Tutor');
    prodiSemua_().forEach(function (pr) {
      var n = parseInt(digits_((p.data || {})[pr]), 10);
      if (isNaN(n)) return;
      var ada = semua.filter(function (r) { return r.masa === masa && r.prodi === pr; })[0];
      write_('Tutor', { id: ada ? ada.id : newId_('T'), masa: masa, prodi: pr, jumlah: n, diubah: now_() });
    });
    log_('Tutor', masa, 'simpan', JSON.stringify(p.data || {}));
    return { ok: true };
  } finally { lock.releaseLock(); }
}

/* ===================== DASHBOARD ===================== */

function dashboard_() {
  var tutor = rows_('Tutor');
  var masaList = tutor.map(function (r) { return r.masa; }).filter(function (v, i, a) { return a.indexOf(v) === i; }).sort();
  var masaNow = masaList[masaList.length - 1] || '';
  var masaPrev = masaList[masaList.length - 2] || '';
  var dosen = rows_('Dosen'), orang = rows_('Orang');
  var keg = kegiatanDenganJumlah_();
  var lib = rows_('Keterlibatan');
  var per = {};
  prodiSemua_().forEach(function (pr) {
    var t = tutor.filter(function (r) { return r.masa === masaNow && r.prodi === pr; })[0];
    var tp = tutor.filter(function (r) { return r.masa === masaPrev && r.prodi === pr; })[0];
    var kegPr = keg.filter(function (k) { return k.prodi === pr; });
    var idK = kegPr.map(function (k) { return k.id; });
    var orangPr = lib.filter(function (l) { return idK.indexOf(l.kegiatanId) >= 0 && l.tipe === 'orang'; })
                     .map(function (l) { return l.refId; }).filter(function (v, i, a) { return a.indexOf(v) === i; });
    var dosenPr = dosen.filter(function (d) { return d.prodi === pr; });
    per[pr] = {
      tutor: t ? Number(t.jumlah) : null, tutorSebelum: tp ? Number(tp.jumlah) : null,
      dosen: dosenPr.length, mk: dosenPr.reduce(function (s, d) { return s + (d.mk ? d.mk.split(',').filter(function (x) { return x.trim(); }).length : 0); }, 0),
      pakar: orangPr.length, kegiatan: kegPr.length
    };
  });
  var tutorUpd = tutor.filter(function (r) { return r.masa === masaNow; }).map(function (r) { return r.diubah; }).sort().pop() || '';
  return { ok: true, data: {
    masa: masaNow, masaSebelum: masaPrev, tutorDiubah: tutorUpd, prodi: per,
    totalDosen: dosen.length,
    pakarVerif: orang.filter(function (o) { return o.status === 'Terverifikasi'; }).length,
    pakarMenunggu: orang.filter(function (o) { return o.status === 'Menunggu'; }).length,
    kegiatan: keg.slice(0, 6)
  } };
}


/* ===================== IMPORT EXCEL ===================== */

// tulis banyak baris sekaligus: update yang sudah ada, tambah yang baru
function writeMany_(name, objs) {
  if (!objs.length) return;
  var byId = {}; objs.forEach(function (o) { byId[o.id] = o; });
  objs = Object.keys(byId).map(function (k) { return byId[k]; });
  var sh = sheet_(name), head = SHEETS[name];
  var n = sh.getLastRow();
  var ids = n >= 2 ? sh.getRange(2, 1, n - 1, 1).getDisplayValues().map(function (r) { return r[0]; }) : [];
  var baru = [];
  objs.forEach(function (o) {
    var row = head.map(function (h) { return o[h] == null ? '' : String(o[h]); });
    var i = ids.indexOf(o.id);
    if (i >= 0) sh.getRange(i + 2, 1, 1, head.length).setValues([row]);
    else baru.push(row);
  });
  if (baru.length) {
    var start = sh.getLastRow() + 1;
    sh.getRange(start, 1, baru.length, head.length).setNumberFormat('@').setValues(baru);
  }
  delete MEMO[name];
}

function importDosen_(p) {
  var rows = Array.isArray(p.rows) ? p.rows.slice(0, 500) : [];
  var prodi = prodiSemua_();
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var ada = rows_('Dosen'), out = [], tambah = 0, ubah = 0, gagal = [];
    rows.forEach(function (r, i) {
      var nama = clean_(r.nama, 150), nip = digits_(r.nip).slice(0, 30);
      if (!nama) return gagal.push((r._baris || i + 2) + ': nama kosong');
      if (prodi.indexOf(r.prodi) < 0) return gagal.push((r._baris || i + 2) + ': prodi tidak dikenal');
      var lama = ada.filter(function (d) { return nip ? d.nip === nip : (d.nama.toLowerCase() === nama.toLowerCase() && d.prodi === r.prodi); })[0];
      var o = { id: lama ? lama.id : newId_('D'), nama: nama, nip: nip, prodi: r.prodi, mk: clean_(r.mk, 500) || (lama ? lama.mk : ''), diubah: now_() };
      if (lama) { ubah++; Object.assign(lama, o); } else { tambah++; ada.push(o); }
      out.push(o);
    });
    writeMany_('Dosen', out);
    log_('Dosen', '-', 'import excel', tambah + ' baru, ' + ubah + ' diperbarui');
    return { ok: true, tambah: tambah, ubah: ubah, gagal: gagal };
  } finally { lock.releaseLock(); }
}

function importTutor_(p) {
  var rows = Array.isArray(p.rows) ? p.rows.slice(0, 500) : [];
  var prodi = prodiSemua_();
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var ada = rows_('Tutor'), out = [], tambah = 0, ubah = 0, gagal = [];
    rows.forEach(function (r, i) {
      var masa = clean_(r.masa, 30), n = parseInt(digits_(r.jumlah), 10);
      if (!masa) return gagal.push((r._baris || i + 2) + ': masa kosong');
      if (prodi.indexOf(r.prodi) < 0) return gagal.push((r._baris || i + 2) + ': prodi tidak dikenal');
      if (isNaN(n)) return gagal.push((r._baris || i + 2) + ': jumlah bukan angka');
      var lama = ada.filter(function (t) { return t.masa === masa && t.prodi === r.prodi; })[0];
      var o = { id: lama ? lama.id : newId_('T'), masa: masa, prodi: r.prodi, jumlah: n, diubah: now_() };
      if (lama) { ubah++; Object.assign(lama, o); } else { tambah++; ada.push(o); }
      out.push(o);
    });
    writeMany_('Tutor', out);
    log_('Tutor', '-', 'import excel', tambah + ' baru, ' + ubah + ' diperbarui');
    return { ok: true, tambah: tambah, ubah: ubah, gagal: gagal };
  } finally { lock.releaseLock(); }
}

function importOrang_(p) {
  var rows = Array.isArray(p.rows) ? p.rows.slice(0, 500) : [];
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var ada = rows_('Orang'), out = [], tambah = 0, ubah = 0, gagal = [];
    rows.forEach(function (r, i) {
      var b = r._baris || i + 2;
      var email = clean_(r.email, 150).toLowerCase();
      if (!validEmail_(email)) return gagal.push(b + ': email tidak valid');
      var nama = clean_(r.nama, 150);
      if (!nama) return gagal.push(b + ': nama kosong');
      var nik = digits_(r.nik);
      if (nik && nik.length !== 16) return gagal.push(b + ': NIK harus 16 digit');
      var lama = ada.filter(function (o) { return o.email === email; })[0] || {};
      function pick(k, v) { return v || lama[k] || ''; }
      var o = {
        id: lama.id || newId_('P'), email: email,
        gelarDepan: pick('gelarDepan', clean_(r.gelarDepan, 40)), nama: nama, gelarBelakang: pick('gelarBelakang', clean_(r.gelarBelakang, 60)),
        nik: pick('nik', nik), nipNidn: pick('nipNidn', digits_(r.nipNidn)),
        institusi: pick('institusi', clean_(r.institusi, 150)), jabatan: pick('jabatan', clean_(r.jabatan, 80)), bidang: pick('bidang', clean_(r.bidang, 150)),
        wa: pick('wa', digits_(r.wa)), cv: pick('cv', clean_(r.cv, 400)), bank: pick('bank', clean_(r.bank, 60)),
        rekening: pick('rekening', digits_(r.rekening)), namaRekening: pick('namaRekening', clean_(r.namaRekening, 150)),
        dibuat: lama.dibuat || now_(), diubah: now_()
      };
      var lengkap = o.nik && o.rekening && o.bank && o.namaRekening;
      o.status = lengkap ? 'Terverifikasi' : 'Menunggu';
      o.catatan = lengkap ? 'Import Excel' : 'Import Excel: data belum lengkap (NIK/rekening)';
      if (lama.id) { ubah++; Object.assign(lama, o); } else { tambah++; ada.push(o); }
      out.push(o);
    });
    writeMany_('Orang', out);
    log_('Orang', '-', 'import excel', tambah + ' baru, ' + ubah + ' diperbarui');
    return { ok: true, tambah: tambah, ubah: ubah, gagal: gagal };
  } finally { lock.releaseLock(); }
}


/* ===================== HONOR & BUKTI TRANSFER ===================== */
// Bukti disimpan di folder Drive admin, lalu dihapus PERMANEN setelah 7 hari (tidak lewat Sampah).

var BUKTI_HARI = 7;
var BUKTI_MAKS = 2 * 1024 * 1024;
var BUKTI_MIME = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];

// Jalankan sekali dari editor untuk memberi izin Drive & pemicu otomatis.
function izinkanRepodi() {
  siapKeterlibatan_();
  folderBukti_();
  pasangPembersih_(true);
  Logger.log('Siap. Folder bukti: ' + folderBukti_().getUrl());
}

function siapKeterlibatan_() {
  var sh = sheet_('Keterlibatan'), head = SHEETS.Keterlibatan;
  if (sh.getMaxColumns() < head.length) sh.insertColumnsAfter(sh.getMaxColumns(), head.length - sh.getMaxColumns());
  var cur = sh.getRange(1, 1, 1, head.length).getDisplayValues()[0];
  if (cur.join('|') !== head.join('|')) {
    sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold').setBackground('#E1F1E8');
    sh.getRange(1, 1, sh.getMaxRows(), head.length).setNumberFormat('@');
  }
}

function folderBukti_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('BUKTI_FOLDER');
  if (id) { try { var f = DriveApp.getFolderById(id); if (!f.isTrashed()) return f; } catch (e) {} }
  var baru = DriveApp.createFolder('Repodi · Bukti Honor (otomatis dihapus ' + BUKTI_HARI + ' hari)');
  props.setProperty('BUKTI_FOLDER', baru.getId());
  return baru;
}

// hapus permanen lewat Drive API (DriveApp hanya bisa memindahkan ke Sampah)
function hapusFile_(id) {
  if (!id) return true;
  try {
    var r = UrlFetchApp.fetch('https://www.googleapis.com/drive/v3/files/' + encodeURIComponent(id) + '?supportsAllDrives=true', {
      method: 'delete', headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true
    });
    var c = r.getResponseCode();
    return c === 204 || c === 200 || c === 404;
  } catch (e) { return false; }
}

function pasangPembersih_(paksa) {
  var props = PropertiesService.getScriptProperties();
  if (!paksa && props.getProperty('PEMBERSIH') === '1') return;
  var ada = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'bersihkanBukti'; });
  if (!ada) ScriptApp.newTrigger('bersihkanBukti').timeBased().everyHours(6).create();
  props.setProperty('PEMBERSIH', '1');
}

function tambahHari_(n) { return Utilities.formatDate(new Date(Date.now() + n * 86400000), TZ, 'yyyy-MM-dd HH:mm'); }

function cariLibat_(id) { return rows_('Keterlibatan').filter(function (r) { return r.id === id; })[0]; }

function namaLibat_(l) {
  if (l.tipe === 'dosen') { var d = rows_('Dosen').filter(function (r) { return r.id === l.refId; })[0]; return d ? d.nama : '(dosen)'; }
  return namaLengkap_(rows_('Orang').filter(function (r) { return r.id === l.refId; })[0]) || '(narasumber)';
}

function honorSet_(p) {
  var tanggal = String(p.tanggal || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggal)) return { ok: false, error: 'Tanggal bayar wajib diisi.' };
  var f = p.file || null, bytes = null, mime = '';
  if (f) {
    mime = String(f.mime || '');
    if (BUKTI_MIME.indexOf(mime) < 0) return { ok: false, error: 'Bukti harus berupa foto (JPG/PNG) atau PDF.' };
    try { bytes = Utilities.base64Decode(String(f.data || '')); } catch (e) { return { ok: false, error: 'File bukti rusak, coba upload ulang.' }; }
    if (!bytes.length) return { ok: false, error: 'File bukti kosong.' };
    if (bytes.length > BUKTI_MAKS) return { ok: false, error: 'Ukuran bukti maksimal 2 MB.' };
  }
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    siapKeterlibatan_();
    var l = cariLibat_(p.id);
    if (!l) return { ok: false, error: 'Data tidak ditemukan. Muat ulang halaman.' };
    if (!bytes && !l.buktiId && l.honor !== 'Dibayar') return { ok: false, error: 'Bukti transfer wajib di-upload.' };
    var nama = namaLibat_(l);
    if (bytes) {
      var ext = mime === 'application/pdf' ? '.pdf' : mime === 'image/png' ? '.png' : mime === 'image/webp' ? '.webp' : '.jpg';
      var judul = ('Bukti honor - ' + nama + ' - ' + tanggal).replace(/[\\/:*?"<>|]+/g, ' ').slice(0, 120) + ext;
      var file = folderBukti_().createFile(Utilities.newBlob(bytes, mime, judul));
      if (l.buktiId) hapusFile_(l.buktiId);
      l.buktiId = file.getId(); l.buktiNama = judul; l.buktiSampai = tambahHari_(BUKTI_HARI);
    }
    l.honor = 'Dibayar'; l.honorTgl = tanggal; l.honorOleh = PERAN; l.honorDiubah = now_();
    write_('Keterlibatan', l);
    log_('Honor', l.id, bytes ? 'tandai dibayar + bukti' : 'ubah tanggal bayar', nama + ' | ' + tanggal);
    pasangPembersih_();
    return { ok: true };
  } finally { lock.releaseLock(); }
}

function honorBatal_(p) {
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    siapKeterlibatan_();
    var l = cariLibat_(p.id);
    if (!l) return { ok: false, error: 'Data tidak ditemukan. Muat ulang halaman.' };
    if (l.buktiId) hapusFile_(l.buktiId);
    l.honor = ''; l.honorTgl = ''; l.buktiId = ''; l.buktiNama = ''; l.buktiSampai = ''; l.honorOleh = PERAN; l.honorDiubah = now_();
    write_('Keterlibatan', l);
    log_('Honor', l.id, 'batalkan status dibayar', namaLibat_(l));
    return { ok: true };
  } finally { lock.releaseLock(); }
}

function buktiAmbil_(p) {
  var l = cariLibat_(p.id);
  if (!l) return { ok: false, error: 'Data tidak ditemukan.' };
  if (!l.buktiId || (l.buktiSampai && l.buktiSampai <= now_())) return { ok: false, error: 'Bukti sudah dihapus otomatis (lebih dari ' + BUKTI_HARI + ' hari).' };
  var blob;
  try { blob = DriveApp.getFileById(l.buktiId).getBlob(); } catch (e) { return { ok: false, error: 'File bukti tidak ditemukan di Drive.' }; }
  return { ok: true, nama: l.buktiNama, mime: blob.getContentType(), data: Utilities.base64Encode(blob.getBytes()) };
}

// dipanggil pemicu otomatis tiap 6 jam
function bersihkanBukti() {
  var lock = LockService.getScriptLock(); lock.waitLock(30000);
  try {
    siapKeterlibatan_();
    var t = now_();
    rows_('Keterlibatan').forEach(function (l) {
      if (l.buktiId && l.buktiSampai && l.buktiSampai <= t) {
        if (hapusFile_(l.buktiId)) { l.buktiId = ''; l.buktiNama = ''; write_('Keterlibatan', l); }
      }
    });
    // jaring pengaman: file di folder bukti yang lebih dari 7 hari (mis. datanya sudah dihapus) ikut dihapus
    var batas = new Date(Date.now() - (BUKTI_HARI * 86400000 + 3600000));
    var it = folderBukti_().getFiles();
    while (it.hasNext()) { var f = it.next(); if (f.getDateCreated() < batas) hapusFile_(f.getId()); }
  } finally { lock.releaseLock(); }
}
