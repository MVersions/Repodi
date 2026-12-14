// Repodi — mode demo: data contoh di browser sendiri, tidak menyentuh Google Sheet asli. Made by M Versions.
// Masuk: tambahkan ?demo di link (mis. /Repodi/?demo). Keluar: tombol "Keluar demo" di pita atas.
// Mesinnya memakai apps-script/Code.gs yang sama persis, dijalankan di browser dengan tiruan layanan Google.
(function () {
  var FLAG = 'repodi_demo', DBK = 'repodi_demo_db';
  var params = new URLSearchParams(location.search);
  function bersihSesi() { try { sessionStorage.clear(); } catch (e) {} }
  try {
    if (params.has('demo') && localStorage.getItem(FLAG) !== '1') { localStorage.setItem(FLAG, '1'); bersihSesi(); }
  } catch (e) {}
  var aktif = false;
  try { aktif = localStorage.getItem(FLAG) === '1'; } catch (e) {}
  if (!aktif) { window.RepodiDemo = { aktif: false }; return; }

  /* ---------- pita "mode demo" ---------- */
  function pita() {
    if (document.getElementById('demobar')) return;
    var st = document.createElement('style');
    st.textContent = '.demobar{position:relative;z-index:70;background:#E8A33D;color:#1E2B25;font:600 13px/1.4 "Plus Jakarta Sans",system-ui,sans-serif;padding:8px 16px;display:flex;gap:8px 14px;align-items:center;justify-content:center;flex-wrap:wrap;text-align:center}' +
      '.demobar b{font-weight:800}.demobar button{border:1px solid rgba(30,43,37,.45);background:rgba(255,255,255,.55);color:#1E2B25;border-radius:8px;padding:4px 10px;font:700 12px "Plus Jakarta Sans",system-ui,sans-serif;cursor:pointer}' +
      '.demobar button:hover{background:#fff}';
    document.head.appendChild(st);
    var b = document.createElement('div');
    b.className = 'demobar'; b.id = 'demobar'; b.setAttribute('role', 'note');
    b.innerHTML = '<span><b>Mode demo</b> · data contoh, tidak masuk ke database asli · sandi admin: <b>demo</b> · sandi keuangan: <b>keuangan</b></span>' +
      '<span style="display:flex;gap:6px"><button type="button" id="demoReset">Reset data</button><button type="button" id="demoOut">Keluar demo</button></span>';
    document.body.insertBefore(b, document.body.firstChild);
    b.querySelector('#demoReset').onclick = function () {
      if (!confirm('Kembalikan data demo ke awal? Semua yang tadi dicoba akan hilang.')) return;
      try { localStorage.removeItem(DBK); } catch (e) {} bersihSesi(); location.reload();
    };
    b.querySelector('#demoOut').onclick = function () {
      try { localStorage.removeItem(FLAG); } catch (e) {} bersihSesi();
      location.href = location.pathname + location.hash.replace(/^#.*$/, '');
    };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', pita); else pita();

  /* ---------- tiruan layanan Google ---------- */
  var DB = null;
  function muatDB() {
    if (DB) return DB;
    try { DB = JSON.parse(localStorage.getItem(DBK) || 'null'); } catch (e) { DB = null; }
    return DB;
  }
  function simpanDB() {
    try { localStorage.setItem(DBK, JSON.stringify(DB)); }
    catch (e) { if (window.Repodi) window.Repodi.toast('Penyimpanan demo penuh. Klik "Reset data" di pita atas.', true); }
  }
  function jkt(d) { return new Date(+d + 7 * 3600000).toISOString(); }

  function layanan(db) {
    function Sheet(name) { this.name = name; }
    Sheet.prototype = {
      d: function () { return db.sheets[this.name]; },
      getRange: function (r, c, nr, nc) {
        var sh = this; nr = nr || 1; nc = nc || 1;
        var rg = {
          setValues: function (v) { var data = sh.d(); for (var i = 0; i < nr; i++) { data[r - 1 + i] = data[r - 1 + i] || []; for (var j = 0; j < nc; j++) data[r - 1 + i][c - 1 + j] = v[i][j] == null ? '' : String(v[i][j]); } return rg; },
          getDisplayValues: function () { var data = sh.d(), o = []; for (var i = 0; i < nr; i++) { var row = []; for (var j = 0; j < nc; j++) { var x = (data[r - 1 + i] || [])[c - 1 + j]; row.push(x == null ? '' : String(x)); } o.push(row); } return o; },
          getDisplayValue: function () { var x = (sh.d()[r - 1] || [])[c - 1]; return x == null ? '' : String(x); },
          setFontWeight: function () { return rg; }, setBackground: function () { return rg; }, setNumberFormat: function () { return rg; }
        };
        return rg;
      },
      getLastRow: function () { var d = this.d(); var n = d.length; while (n > 0 && !(d[n - 1] || []).some(function (x) { return x !== '' && x != null; })) n--; return n; },
      getMaxRows: function () { return Math.max(1000, this.d().length); }, getMaxColumns: function () { return 26; },
      insertColumnsAfter: function () {}, setFrozenRows: function () {},
      appendRow: function (r) { var d = this.d(); d.length = this.getLastRow(); d.push(r.map(function (x) { return x == null ? '' : String(x); })); },
      deleteRow: function (r) { this.d().splice(r - 1, 1); }
    };
    var ss = {
      getSheetByName: function (n) { return db.sheets[n] ? new Sheet(n) : null; },
      insertSheet: function (n) { db.sheets[n] = []; return new Sheet(n); },
      getSheets: function () { return Object.keys(db.sheets).map(function (n) { return new Sheet(n); }); },
      deleteSheet: function () {}, getUrl: function () { return '(demo)'; }, getId: function () { return 'demo'; }
    };
    function file(id) {
      var f = db.files[id];
      return { getId: function () { return id; }, getDateCreated: function () { return new Date(f.t); }, getUrl: function () { return '(demo)'; },
        getBlob: function () { return { getContentType: function () { return f.mime; }, getBytes: function () { return f.b64; } }; } };
    }
    var folder = {
      getId: function () { return 'FOLDER'; }, isTrashed: function () { return false; }, getUrl: function () { return '(demo)'; },
      createFile: function (blob) { var id = 'F' + Math.random().toString(36).slice(2, 10); db.files[id] = { b64: blob.b64, mime: blob.mime, nama: blob.name, t: Date.now() }; return file(id); },
      getFiles: function () { var ks = Object.keys(db.files), i = 0; return { hasNext: function () { return i < ks.length; }, next: function () { return file(ks[i++]); } }; }
    };
    return {
      SpreadsheetApp: { getActiveSpreadsheet: function () { return ss; }, openById: function () { return ss; }, create: function () { return ss; } },
      PropertiesService: { getScriptProperties: function () { return {
        getProperty: function (k) { return db.props[k] == null ? null : db.props[k]; },
        setProperty: function (k, v) { db.props[k] = String(v); }, deleteProperty: function (k) { delete db.props[k]; } }; } },
      CacheService: { getScriptCache: function () { return {
        get: function (k) { var x = db.cache[k]; return x && x.s > Date.now() ? x.v : null; },
        put: function (k, v, sec) { db.cache[k] = { v: String(v), s: Date.now() + (sec || 600) * 1000 }; } }; } },
      LockService: { getScriptLock: function () { return { waitLock: function () {}, releaseLock: function () {} }; } },
      // base64 dibiarkan apa adanya: "bytes" di demo adalah teks base64
      Utilities: {
        formatDate: function (d) { return jkt(d).slice(0, 16).replace('T', ' '); },
        getUuid: function () { return (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(16).slice(2) + Date.now().toString(16)).replace(/-/g, ''); },
        sleep: function () {},
        base64Decode: function (s) { var raw = atob(s); return { b64: s, length: raw.length }; },
        base64Encode: function (b) { return b; },
        newBlob: function (bytes, mime, name) { return { b64: bytes.b64, mime: mime, name: name }; }
      },
      Logger: { log: function () {} },
      ContentService: { createTextOutput: function (s) { return { setMimeType: function () { return s; } }; }, MimeType: { JSON: 1 } },
      DriveApp: { createFolder: function () { return folder; }, getFolderById: function () { return folder; },
        getFileById: function (id) { if (!db.files[id]) throw new Error('nf'); return file(id); } },
      UrlFetchApp: { fetch: function (u) { var id = decodeURIComponent(u.split('/files/')[1].split('?')[0]); delete db.files[id]; return { getResponseCode: function () { return 204; } }; } },
      ScriptApp: { getOAuthToken: function () { return 'demo'; }, getProjectTriggers: function () { return [{ getHandlerFunction: function () { return 'bersihkanBukti'; } }]; },
        newTrigger: function () { return { timeBased: function () { return { everyHours: function () { return { create: function () {} }; } }; } }; } }
    };
  }

  var KODE = null;
  function kode() {
    if (!KODE) KODE = fetch('apps-script/Code.gs?v=' + Date.now().toString().slice(0, 6)).then(function (r) {
      if (!r.ok) throw new Error('Mesin demo tidak bisa dimuat.');
      return r.text();
    }).then(function (src) {
      var nama = ['SpreadsheetApp', 'PropertiesService', 'CacheService', 'LockService', 'Utilities', 'Logger', 'ContentService', 'DriveApp', 'UrlFetchApp', 'ScriptApp'];
      var fn = new Function(nama.join(','), src + '\n;return { route_: route_, setup: setup, bersihkanBukti: bersihkanBukti };');
      return function (db) { var L = layanan(db); return fn.apply(null, nama.map(function (n) { return L[n]; })); };
    });
    return KODE;
  }

  /* ---------- data contoh ---------- */
  function tglGeser(n) { return jkt(Date.now() + n * 86400000).slice(0, 10); }
  function gambarBukti(nama, nominal) {
    var c = document.createElement('canvas'); c.width = 640; c.height = 420;
    var g = c.getContext('2d');
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, 640, 420);
    g.fillStyle = '#1F5F8B'; g.fillRect(0, 0, 640, 70);
    g.fillStyle = '#fff'; g.font = 'bold 24px Arial'; g.fillText('BUKTI TRANSFER (CONTOH DEMO)', 24, 45);
    g.fillStyle = '#1E2B25'; g.font = '18px Arial';
    [['Status', 'BERHASIL'], ['Penerima', nama], ['Nominal', nominal], ['Keterangan', 'Honor narasumber']].forEach(function (r, i) {
      g.fillStyle = '#5B6B63'; g.fillText(r[0], 24, 130 + i * 56); g.fillStyle = '#1E2B25'; g.font = 'bold 20px Arial'; g.fillText(r[1], 200, 130 + i * 56); g.font = '18px Arial';
    });
    g.fillStyle = '#B42318'; g.font = 'bold 16px Arial'; g.fillText('Bukan bukti transfer asli', 24, 395);
    return c.toDataURL('image/png').split(',')[1];
  }
  function seed(run) {
    var db = { sheets: {}, props: { ADMIN_PASSWORD: 'demo' }, cache: {}, files: {} };
    var T = run(db); T.setup();
    function c(o) { var r = run(db).route_(o); if (!r.ok) console.warn('seed', o.action, r.error); return r; }
    var tok = c({ action: 'login', password: 'demo' }).token;
    function a(action, x) { return c(Object.assign({ action: action, token: tok }, x)); }
    a('pengaturanSave', { kunci: 'prodi', nilai: [
      { kode: 'PAI', nama: 'Pendidikan Agama Islam', kaprodi: 'Dr. Hasanah Fitri, M.Ag.', aktif: true },
      { kode: 'TPEN', nama: 'Teknologi Pendidikan', kaprodi: 'Dr. Rina Kusuma, M.Pd.', aktif: true },
      { kode: 'PFisika', nama: 'Pendidikan Fisika', kaprodi: '', aktif: true }] });
    a('sandiKeuangan', { baru: 'keuangan' });
    a('importDosen', { rows: [
      { nama: 'Dr. Ahmad Fauzan, M.Ag.', nip: '197607072003121003', prodi: 'PAI', mk: 'Fiqih, Ushul Fiqih' },
      { nama: 'Siti Nurjanah, M.Pd.I.', nip: '199105052019032004', prodi: 'PAI', mk: 'Metodologi Pembelajaran PAI' },
      { nama: 'Dr. Rina Kusuma, M.Pd.', nip: '198001012005012001', prodi: 'TPEN', mk: 'Desain Pembelajaran, Media Pembelajaran' },
      { nama: 'Dewi Larasati, M.Pd.', nip: '199002142015042003', prodi: 'TPEN', mk: 'Evaluasi Pembelajaran' },
      { nama: 'Yoga Prasetyo, M.Pd.', nip: '198811202016031002', prodi: 'TPEN', mk: 'Teknologi Kinerja' },
      { nama: 'Agus Salimin, M.Si.', nip: '198503122010121002', prodi: 'PFisika', mk: 'Fisika Dasar, Optik' },
      { nama: 'Hendra Wiguna, M.Pd.', nip: '198709092014041001', prodi: 'PFisika', mk: 'Elektronika Dasar' }] });
    a('importTutor', { rows: [
      { masa: '2026.1', prodi: 'PAI', jumlah: '198' }, { masa: '2026.1', prodi: 'TPEN', jumlah: '90' }, { masa: '2026.1', prodi: 'PFisika', jumlah: '55' },
      { masa: '2026.2', prodi: 'PAI', jumlah: '210' }, { masa: '2026.2', prodi: 'TPEN', jumlah: '95' }, { masa: '2026.2', prodi: 'PFisika', jumlah: '60' }] });
    var cv = 'https://drive.google.com/file/d/contoh-cv/view';
    a('importOrang', { rows: [
      { email: 'sari.wulandari@contoh.ac.id', gelarDepan: 'Dr.', nama: 'Sari Wulandari', gelarBelakang: 'M.Pd.', nik: '3201234567890004', nipNidn: '0012048103', institusi: 'Universitas Contoh Bandung', jabatan: 'Lektor Kepala', bidang: 'Evaluasi Pembelajaran', wa: '081200001111', cv: cv, bank: 'BRI', rekening: '001201234417', namaRekening: 'Sari Wulandari' },
      { email: 'hadi.santoso@contoh.ac.id', gelarDepan: 'Prof. Dr.', nama: 'Hadi Santoso', gelarBelakang: 'M.Si.', nik: '3374012345670002', nipNidn: '0021117002', institusi: 'Institut Contoh Semarang', jabatan: 'Guru Besar', bidang: 'Fisika Material', wa: '081200002222', cv: cv, bank: 'BNI', rekening: '0456789123', namaRekening: 'Hadi Santoso' },
      { email: 'laila.rahmah@contoh.ac.id', gelarDepan: 'Dr.', nama: 'Laila Rahmah', gelarBelakang: 'M.A.', nik: '3171045678900003', nipNidn: '2003078501', institusi: 'UIN Contoh Jakarta', jabatan: 'Lektor', bidang: 'Pendidikan Agama Islam', wa: '081200003333', cv: cv, bank: 'BSI', rekening: '7123456789', namaRekening: 'Laila Rahmah' },
      { email: 'budi.hartanto@contoh.ac.id', nama: 'Budi Hartanto', gelarBelakang: 'M.Pd.', institusi: 'Universitas Contoh Jakarta', bidang: 'Pendidikan Fisika' }] });
    // narasumber baru yang mengisi form sendiri (menunggu verifikasi)
    c({ action: 'kirimOrang', data: { email: 'nadia.putri@contoh.com', gelarDepan: '', nama: 'Nadia Putri', gelarBelakang: 'S.Pd., M.Pd.', nik: '3273016708900005', nipNidn: '', institusi: 'SMA Contoh 3 Bandung', jabatan: 'Guru', bidang: 'Literasi Digital', wa: '081200004444', cv: cv, bank: 'Mandiri', rekening: '1300012345678', namaRekening: 'Nadia Putri' } });
    // narasumber lama yang mengganti rekening lewat form
    c({ action: 'kirimOrang', data: { email: 'laila.rahmah@contoh.ac.id', gelarDepan: 'Dr.', nama: 'Laila Rahmah', gelarBelakang: 'M.A.', nik: '', institusi: 'UIN Contoh Jakarta', jabatan: 'Lektor', bidang: 'Pendidikan Agama Islam', wa: '', cv: cv, bank: 'BSI', rekening: '7198765432', namaRekening: 'Laila Rahmah' } });
    var orang = a('orangList', {}).data, dosen = a('dosenList', {}).data;
    function oid(e) { return orang.filter(function (o) { return o.email === e; })[0].id; }
    function did(n) { return dosen.filter(function (d) { return d.nama.indexOf(n) === 0; })[0].id; }
    var peserta = ['Andi Pratama', 'Bunga Lestari', 'Citra Ayu', 'Dimas Saputra', 'Eka Rahayu', 'Fajar Nugroho', 'Gita Maharani', 'Hana Safitri'];
    function kegiatan(judul, prodi, geser, jam, nPres, libat) {
      // dibuat hari ini dulu supaya presensi bisa diisi, lalu tanggalnya digeser
      var k = a('kegiatanSave', { data: { judul: judul, prodi: prodi, tanggal: tglGeser(0), jamBuka: '00:00', jamTutup: '23:59', tempat: 'Zoom' } }).data;
      for (var i = 0; i < nPres; i++) {
        var st = i % 3 === 0 ? 'Mahasiswa UT' : i % 3 === 1 ? 'Guru' : 'Umum';
        c({ action: 'presensi', data: { kegiatanId: k.id, nama: peserta[i % peserta.length] + (i >= peserta.length ? ' ' + (i + 1) : ''), email: 'peserta' + i + '.' + k.id.toLowerCase() + '@contoh.com', wa: '08130000' + (1000 + i), status: st, nim: st === 'Mahasiswa UT' ? '04' + (1234560 + i) : '', prodi: st === 'Mahasiswa UT' ? prodi : '', instansi: st === 'Guru' ? 'SD Contoh ' + (i + 1) : '' } });
      }
      a('kegiatanSave', { data: { id: k.id, judul: judul, prodi: prodi, tanggal: tglGeser(geser), jamBuka: jam[0], jamTutup: jam[1], tempat: 'Zoom' } });
      return libat.map(function (x) { return a('libatSave', { data: { kegiatanId: k.id, tipe: x[0], refId: x[1], peran: x[2] } }).data.id; });
    }
    var L1 = kegiatan('Workshop Penulisan Artikel Ilmiah', 'PFisika', -16, ['08:00', '12:00'], 5, [['orang', oid('hadi.santoso@contoh.ac.id'), 'Narasumber'], ['dosen', did('Agus'), 'Moderator']]);
    var L2 = kegiatan('Webinar Moderasi Beragama di Sekolah', 'PAI', -9, ['08:00', '12:00'], 8, [['orang', oid('laila.rahmah@contoh.ac.id'), 'Narasumber'], ['orang', oid('sari.wulandari@contoh.ac.id'), 'Narasumber'], ['dosen', did('Siti'), 'Moderator']]);
    var L3 = kegiatan('Reviu Bahan Ajar Fisika Dasar', 'PFisika', -4, ['08:00', '16:00'], 0, [['orang', oid('hadi.santoso@contoh.ac.id'), 'Reviewer'], ['orang', oid('budi.hartanto@contoh.ac.id'), 'Reviewer']]);
    kegiatan('Webinar Literasi Digital untuk Guru SD', 'TPEN', 0, ['00:00', '23:59'], 4, [['orang', oid('sari.wulandari@contoh.ac.id'), 'Narasumber'], ['dosen', did('Dewi'), 'Moderator']]);
    kegiatan('Bedah Kurikulum Teknologi Pendidikan', 'TPEN', 7, ['09:00', '12:00'], 0, [['dosen', did('Dr. Rina'), 'Narasumber']]);
    // honor yang sudah dibayar
    function bayar(id, geser, nama) { a('honorSet', { id: id, tanggal: tglGeser(geser), file: { mime: 'image/png', data: gambarBukti(nama, 'Rp 1.500.000') } }); }
    bayar(L1[0], -12, 'Prof. Dr. Hadi Santoso'); bayar(L1[1], -12, 'Agus Salimin');
    bayar(L2[1], -3, 'Dr. Sari Wulandari'); bayar(L2[2], -3, 'Siti Nurjanah');
    // bukti honor bulan lalu sudah lewat 7 hari: dihapus otomatis
    var head = db.sheets.Keterlibatan[0];
    var iId = head.indexOf('id'), iB = head.indexOf('buktiId'), iN = head.indexOf('buktiNama'), iS = head.indexOf('buktiSampai');
    db.sheets.Keterlibatan.forEach(function (r) { if (r[iId] === L1[0] || r[iId] === L1[1]) { delete db.files[r[iB]]; r[iB] = ''; r[iN] = ''; r[iS] = jkt(Date.now() - 5 * 86400000).slice(0, 16).replace('T', ' '); } });
    a('orangVerif', { id: oid('budi.hartanto@contoh.ac.id'), status: 'Perlu perbaikan', catatan: 'NIK dan rekening belum ada' });
    void L3;
    db.cache = {}; // keluarkan sesi admin yang dipakai untuk mengisi data
    return db;
  }

  async function call(body) {
    var run = await kode();
    if (!muatDB()) { DB = seed(run); simpanDB(); }
    await new Promise(function (r) { setTimeout(r, 180); });
    var res = run(DB).route_(JSON.parse(JSON.stringify(body)));
    if (Math.random() < 0.1) run(DB).bersihkanBukti();
    simpanDB();
    return JSON.parse(JSON.stringify(res));
  }

  window.RepodiDemo = { aktif: true, call: call };
})();
