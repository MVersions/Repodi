// Repodi — halaman admin. Made by M Versions.
(function () {
  var R = window.Repodi, C = R.C, esc = R.esc;
  var PRODI = [], PNAMA = {};
  function SET() { return (S.data && S.data.pengaturan) || {}; }
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var root = document.getElementById('root');
  var S = { dosenProdi: 'Semua', dosenQ: '', pakarTab: 'Menunggu', pakarQ: '', kegSel: null, cache: {}, data: null, at: 0, loading: null };

  /* ---------- data: satu kali ambil, simpan di memori ---------- */
  function useSnap(snap) {
    S.data = snap;
    var pr = (snap.pengaturan && snap.pengaturan.prodi) || [];
    PRODI = pr.filter(function (x) { return x.aktif; }).map(function (x) { return x.kode; });
    PNAMA = {}; pr.forEach(function (x) { PNAMA[x.kode] = x.nama; });
  }
  function apply(snap) {
    if (!snap) return;
    useSnap(snap); S.at = Date.now();
    try { sessionStorage.setItem('repodi_snap', JSON.stringify(snap)); } catch (e) {}
  }
  function fromSession() {
    try { var x = sessionStorage.getItem('repodi_snap'); return x ? JSON.parse(x) : null; } catch (e) { return null; }
  }
  async function refresh() {
    if (S.loading) return S.loading;
    S.loading = R.call('semua', {}, true).then(function (r) { apply(r.snap); return r.snap; }).finally(function () { S.loading = null; });
    return S.loading;
  }
  async function write(action, payload) {
    var r = await R.call(action, payload, true);
    if (r.snap) apply(r.snap);
    return r;
  }
  function D() { return S.data; }

  var IC = {
    beranda: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    dosen: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
    pakar: '<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.5 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/>',
    honor: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 10v4M18 10v4"/>',
    kegiatan: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    pengaturan: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'
  };
  function svg(k, s) { return '<svg width="' + (s || 20) + '" height="' + (s || 20) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">' + IC[k] + '</svg>'; }
  function initial(n) { var m = String(n || '?').replace(/^(dr|prof|drs?|dra|ir|h|hj)\.?\s+/i, '').trim(); return esc((m[0] || '?').toUpperCase()); }
  function link(file) { return new URL(file, location.href.split('#')[0]).href; }
  function copy(text, msg) {
    (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(function () { R.toast(msg || 'Link disalin'); })
      .catch(function () { window.prompt('Salin link ini:', text); });
  }
  function busy(btn, on) { if (btn) { btn.disabled = on; } }

  /* ---------- auth ---------- */
  function loggedIn() { return !!R.store('repodi_token'); }
  window.onRepodiLogout = function () { renderLogin('Sesi habis, silakan login lagi.'); };

  function renderLogin(msg) {
    document.body.classList.remove('in');
    root.innerHTML =
      '<div class="login"><form class="box" id="lf">' +
      '<div class="wordmark"><small>data prodi</small><b>Repodi<i>.</i></b></div>' +
      '<label class="f">Password admin<input type="password" id="pw" autocomplete="current-password" required></label>' +
      (msg ? '<span class="pill warn" style="align-self:flex-start">' + esc(msg) + '</span>' : '') +
      '<button class="btn" id="lb">Masuk</button>' +
      '<span class="hint">Made by M Versions</span></form></div>';
    $('#pw').focus();
    $('#lf').onsubmit = async function (e) {
      e.preventDefault(); var b = $('#lb'); busy(b, true); b.textContent = 'Memeriksa…';
      try { var r = await R.call('login', { password: $('#pw').value }); R.store('repodi_token', r.token); b.textContent = 'Memuat data…'; await refresh(); route(); }
      catch (err) { R.toast(err.message, true); busy(b, false); b.textContent = 'Masuk'; }
    };
  }

  /* ---------- shell ---------- */
  function shell(active, html) {
    var items = [['beranda', 'Beranda'], ['dosen', 'Rekap Dosen'], ['pakar', 'Pakar & Narasumber'], ['kegiatan', 'Kegiatan'], ['honor', 'Honor'], ['pengaturan', 'Pengaturan']];
    var nav = items.map(function (i) { return '<a href="#' + i[0] + '" class="' + (active === i[0] ? 'on' : '') + '">' + svg(i[0]) + esc(i[1]) + '</a>'; }).join('');
    var bot = items.map(function (i) { return '<a href="#' + i[0] + '" class="' + (active === i[0] ? 'on' : '') + '">' + svg(i[0], 22) + esc(i[1].split(' ')[0]) + '</a>'; }).join('');
    root.innerHTML =
      '<div class="app"><aside class="side"><div class="deco1"></div><div class="deco2"></div>' +
      '<div class="brand"><span class="t"><small>DATA PRODI · FKIP UT</small><b>Repodi<i>.</i></b></span></div>' +
      '<nav class="nav" aria-label="Menu">' + nav + '</nav>' +
      '<div class="foot"><button id="lo">Keluar</button><span class="credit">Made by M Versions</span></div></aside>' +
      '<main class="main"><div class="wrap" id="view">' + html + '</div></main>' +
      '<nav class="bottom six" aria-label="Menu">' + bot + '</nav></div>';
    $('#lo').onclick = function () { R.store('repodi_token', null); S.data = null; try { sessionStorage.removeItem('repodi_snap'); } catch (e) {} renderLogin(); };
  }
  function hero(ic, k, title, sub, right) {
    return '<div class="hero"><div class="d1"></div><div class="d2"></div><div class="l"><span class="ic">' + svg(ic, 26) + '</span><span>' +
      '<span class="k">' + esc(k) + '</span><h1>' + title + '</h1><span class="s">' + sub + '</span></span></div>' +
      '<div class="r">' + (right || '') + '</div></div>';
  }
  // judul halaman kerja: polos, tombol utama + tombol lain (di HP masuk menu "Lainnya")
  function acts(primary, secondary, ghost, primaryFirst) {
    secondary = secondary || [];
    var cls = ghost ? 'btn ghost' : 'btn sec';
    var inline = secondary.map(function (x) { return '<button type="button" class="' + cls + ' only-wide" id="' + x[0] + '">' + esc(x[1]) + '</button>'; }).join('');
    var more = secondary.length ? '<details class="more only-narrow"><summary class="' + cls + '">Lainnya</summary><div class="menu">' +
      secondary.map(function (x) { return '<button type="button" data-dup="' + x[0] + '">' + esc(x[1]) + '</button>'; }).join('') + '</div></details>' : '';
    return primaryFirst ? (primary || '') + inline + more : inline + more + (primary || '');
  }
  function head(title, sub, primary, secondary) {
    return '<div class="phead"><div class="pt"><h1>' + title + '</h1>' + (sub ? '<span class="s">' + sub + '</span>' : '') + '</div>' +
      '<div class="pa">' + acts(primary, secondary) + '</div></div>';
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-dup]');
    if (b) { var d = b.closest('details'); if (d) d.removeAttribute('open'); var t = document.getElementById(b.getAttribute('data-dup')); if (t) t.click(); }
    document.querySelectorAll('details.more[open]').forEach(function (d) { if (!d.contains(e.target)) d.removeAttribute('open'); });
  });
  function loading(active) { shell(active, '<div class="loading">Memuat data…</div>'); }
  function fail(err) { var v = $('#view'); if (v) v.innerHTML = '<div class="empty">Gagal memuat: ' + esc(err.message) + '</div>'; }

  /* ---------- modal (di api.js) ---------- */
  var modal = R.modal;
  function val(f, n) { var el = f.elements[n]; return el ? el.value.trim() : ''; }
  function prodiOptions(sel) { var list = PRODI.slice(); if (sel && list.indexOf(sel) < 0) list.push(sel); return list.map(function (p) { return '<option' + (p === sel ? ' selected' : '') + '>' + esc(p) + '</option>'; }).join(''); }

  function exportXlsx(name, rows) {
    if (!rows.length) return R.toast('Tidak ada data untuk diexport', true);
    if (!window.XLSX) return R.toast('Komponen Excel belum termuat, coba lagi', true);
    var ws = XLSX.utils.json_to_sheet(rows);
    var wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'Data');
    XLSX.writeFile(wb, name + '.xlsx');
  }

  /* ---------- warna prodi ---------- */
  var PCOL = [['#266C4E', '#E3F0E9'], ['#9A5B00', '#FCEFD6'], ['#1F5F8B', '#E4EEF7'], ['#6B3FA0', '#F0E9F8'], ['#0F6E6E', '#DFF1F0'], ['#8A3B12', '#FBE9E0']];
  function pc(p) { var all = (SET().prodi || []).map(function (x) { return x.kode; }); var i = all.indexOf(p); return PCOL[(i < 0 ? 0 : i) % PCOL.length]; }
  function pdot(p) { return '<i class="pdot" style="background:' + pc(p)[0] + '"></i>'; }
  function ptag(p) { var c = pc(p); return '<span class="ptag" style="color:' + c[0] + ';background:' + c[1] + '">' + esc(p) + '</span>'; }
  function kegRow(k) {
    var p = (k.tanggal || '').split('-');
    return '<div class="lrow" data-k="' + esc(k.id) + '" role="link" tabindex="0"><span class="date"><b>' + (+p[2] || '?') + '</b><small>' + esc((R.BULAN[+p[1] - 1] || '').toUpperCase()) + '</small></span>' +
      '<span class="lmain"><b>' + esc(k.judul) + '</b><span class="lmeta">' + ptag(k.prodi) + '<span>' + (k.jumlahPresensi ? k.jumlahPresensi + ' presensi' : 'Belum ada presensi') + '</span></span></span>' + pillStatus(k.statusPresensi) + '</div>';
  }

  /* ---------- BERANDA ---------- */
  function viewBeranda() {
    shell('beranda', '');
    try {
      var d = D().dash;
      var tot = 0, adaTutor = false;
      PRODI.forEach(function (p) { if (d.prodi[p].tutor != null) { tot += d.prodi[p].tutor; adaTutor = true; } });
      var now = new Date(), today = now.getFullYear() + '-' + ('0' + (now.getMonth() + 1)).slice(-2) + '-' + ('0' + now.getDate()).slice(-2);
      var chips = '<button class="chip on">Semua</button>' + PRODI.map(function (p) { return '<a class="chip" style="text-decoration:none" href="#prodi/' + esc(p) + '">' + pdot(p) + esc(p) + '</a>'; }).join('');
      var rinci = function (f) { return PRODI.map(function (p) { var v = f(p); return '<span>' + pdot(p) + esc(p) + ' ' + (v == null ? '–' : v) + '</span>'; }).join(''); };
      var html = hero('beranda', R.tgl(today, true), 'Halo, ' + esc(SET().namaAdmin || 'Admin'), 'Data diperbarui ' + esc(R.waktu(D().waktu)),
        '<div class="chips">' + chips + '</div><button class="btn sec" id="exAll">Export semua data</button>') +
        '<div class="card statpanel">' +
        '<a class="sp" href="#dosen"><span class="sl">Dosen</span><span class="sn g">' + d.totalDosen + '</span><span class="srow">' + rinci(function (p) { return d.prodi[p].dosen; }) + '</span></a>' +
        '<a class="sp" href="#pakar"><span class="sl">Pakar &amp; narasumber</span><span class="sn g">' + d.pakarVerif + '</span><span class="srow"><span>terverifikasi' + (d.pakarMenunggu ? ' · <b style="color:var(--amber-ink)">' + d.pakarMenunggu + ' menunggu</b>' : '') + '</span></span></a>' +
        '<div class="sp"><span class="sl">Tutor' + (d.masa ? ' · masa ' + esc(d.masa) : '') + '</span><span class="sn">' + (adaTutor ? tot : '–') + '</span><span class="srow">' + (adaTutor ? rinci(function (p) { return d.prodi[p].tutor; }) : '<span>Belum ada data</span>') + '</span>' +
        '<details class="more" style="align-self:flex-start"><summary class="btn link">Kelola</summary><div class="menu" style="left:0;right:auto">' +
        '<button type="button" id="tutorBtn">Input jumlah tutor</button><button type="button" id="imT">Import Excel</button><button type="button" id="exT">Export tutor</button></div></details></div>' +
        '</div>' +
        (d.pakarMenunggu ? '<a class="alert" href="#pakar"><span>' + d.pakarMenunggu + ' data pakar menunggu verifikasi</span><b>Cek sekarang</b></a>' : '') +
        '<div style="display:flex;flex-direction:column;gap:10px"><div class="row"><b style="font-size:16px">Kegiatan terbaru</b><a href="#kegiatan" style="font-weight:700;font-size:13px">Semua kegiatan →</a></div>' +
        (d.kegiatan.length ? '<div class="card listpanel">' + d.kegiatan.map(function (k) { return kegRow(k); }).join('') + '</div>' : '<div class="empty">Belum ada kegiatan. Tambahkan di menu Kegiatan.</div>') + '</div>';
      $('#view').innerHTML = html;
      $('#tutorBtn').onclick = function () { tutorModal(d); };
      $('#exT').onclick = function () { exportXlsx('Jumlah Tutor', tutorRows()); };
      $('#imT').onclick = function () { importModal('tutor'); };
      $('#exAll').onclick = exportSemua;
      bindKegLinks();
    } catch (err) { fail(err); }
  }

  function tutorRows() {
    return (D().tutor || []).slice().sort(function (a, b) { return a.masa < b.masa ? 1 : a.masa > b.masa ? -1 : a.prodi < b.prodi ? -1 : 1; })
      .map(function (r) { return { Masa: r.masa, Prodi: r.prodi, 'Jumlah tutor': Number(r.jumlah), Diubah: r.diubah }; });
  }
  function dosenRows(list) { return list.map(function (r) { return { Nama: r.nama, NIP: r.nip, Prodi: r.prodi, 'Mata kuliah diampu': r.mk, 'Terakhir diubah': r.diubah }; }); }
  function orangRows(list) { return list.map(function (o) { return { 'Nama lengkap': namaPakar(o), Email: o.email, NIK: o.nik, 'NIP/NIDN': o.nipNidn, Institusi: o.institusi, Jabatan: o.jabatan, 'Bidang keahlian': o.bidang, WhatsApp: o.wa, 'Link CV': o.cv, Bank: o.bank, 'No. rekening': o.rekening, 'Nama pemilik rekening': o.namaRekening, Status: o.status, Catatan: o.catatan, Diubah: o.diubah }; }); }
  function kegRows(list) { return list.map(function (k) { return { Judul: k.judul, Prodi: k.prodi, Tanggal: k.tanggal, 'Presensi buka': k.jamBuka, 'Presensi tutup': k.jamTutup, Tempat: k.tempat, 'Jumlah terlibat': k.jumlahTerlibat, 'Jumlah presensi': k.jumlahPresensi, 'Link presensi': link('presensi.html?k=' + encodeURIComponent(k.id)) }; }); }
  function libatRows(list) {
    return list.map(function (l) {
      var k = D().kegiatan.filter(function (x) { return x.id === l.kegiatanId; })[0] || {};
      var x = refData(l);
      return { Kegiatan: k.judul || '', Prodi: k.prodi || '', Tanggal: k.tanggal || '', Nama: l.tipe === 'dosen' ? x.nama : namaPakar(x), Jenis: l.tipe === 'dosen' ? 'Dosen' : 'Pakar/Narsum', Peran: l.peran };
    });
  }
  function exportSemua() {
    if (!window.XLSX) return R.toast('Komponen Excel belum termuat, coba lagi', true);
    var wb = XLSX.utils.book_new();
    var sheets = [['Dosen', dosenRows(D().dosen)], ['Pakar Narasumber', orangRows(D().orang)], ['Kegiatan', kegRows(D().kegiatan)], ['Keterlibatan', libatRows(D().terlibat)], ['Tutor', tutorRows()]];
    sheets.forEach(function (x) { XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(x[1].length ? x[1] : [{ Keterangan: 'Belum ada data' }]), x[0]); });
    XLSX.writeFile(wb, 'Repodi - Semua data ' + (D().waktu || '').slice(0, 10) + '.xlsx');
  }
  function refData(l) {
    var src = l.tipe === 'dosen' ? D().dosen : D().orang;
    return src.filter(function (r) { return r.id === l.refId; })[0] || {};
  }

  function pillStatus(s) { return '<span class="pill ' + (s === 'Dibuka' ? 'ok' : s === 'Ditutup' ? 'grey' : 'warn') + '">Presensi ' + esc((s || '').toLowerCase()) + '</span>'; }
  function kegItem(k, sel) {
    var p = (k.tanggal || '').split('-');
    return '<div class="keg' + (sel ? ' sel' : '') + '" data-k="' + esc(k.id) + '" role="link" tabindex="0"><span class="who"><span class="date"><b>' + (+p[2] || '?') + '</b><small>' + esc((R.BULAN[+p[1] - 1] || '').toUpperCase()) + '</small></span>' +
      '<span><b style="font-size:14px">' + esc(k.judul) + '</b><span class="lmeta" style="margin-top:4px">' + ptag(k.prodi) + '<span>' + (k.jumlahPresensi || 0) + ' presensi</span></span></span></span>' + pillStatus(k.statusPresensi) + '</div>';
  }
  function bindKegLinks() {
    document.querySelectorAll('[data-k]').forEach(function (el) {
      var go = function () { location.hash = '#kegiatan/' + el.getAttribute('data-k'); };
      el.onclick = go; el.onkeydown = function (e) { if (e.key === 'Enter') go(); };
    });
  }

  function tutorModal(d) {
    var masa = d.masa || '';
    modal('Input jumlah tutor', '<label class="f">Masa<input name="masa" value="' + esc(masa) + '" placeholder="mis. 2026.2" required><span class="hint">Pakai masa yang sama untuk memperbarui angka; masa baru untuk periode berikutnya.</span></label>' +
      '<div class="fg">' + PRODI.map(function (p) { var v = d.prodi[p].tutor; return '<label class="f">' + esc(p) + '<input name="' + esc(p) + '" inputmode="numeric" value="' + (v == null ? '' : v) + '"></label>'; }).join('') + '</div>',
      { submit: 'Simpan', onSubmit: async function (f) {
        var data = {}; PRODI.forEach(function (p) { data[p] = val(f, p); });
        await write('tutorSave', { masa: val(f, 'masa'), data: data }); R.toast('Jumlah tutor disimpan'); viewBeranda();
      } });
  }

  /* ---------- PER PRODI ---------- */
  function viewProdi(p) {
    shell('beranda', '');
    try {
      var d = D().dash;
      var x = d.prodi[p]; if (!x) { location.hash = '#beranda'; return; }
      var chipList = PRODI.indexOf(p) >= 0 ? PRODI : PRODI.concat([p]);
      var dosen = D().dosen.filter(function (r) { return r.prodi === p; });
      var keg = D().kegiatan.filter(function (r) { return r.prodi === p; });
      var diff = (x.tutor != null && x.tutorSebelum != null) ? (x.tutor - x.tutorSebelum) : null;
      var chips = '<a class="chip" style="text-decoration:none" href="#beranda">Semua</a>' + chipList.map(function (q) { return '<a class="chip' + (q === p ? ' on' : '') + '" style="text-decoration:none" href="#prodi/' + esc(q) + '">' + esc(q) + '</a>'; }).join('');
      var kap = ((SET().prodi || []).filter(function (q) { return q.kode === p; })[0] || {}).kaprodi;
      $('#view').innerHTML = head(esc(PNAMA[p] || p) + ' (' + esc(p) + ')', kap ? 'Kaprodi: <b style="color:var(--ink)">' + esc(kap) + '</b>' : 'Kaprodi belum diisi · <a href="#pengaturan">isi di Pengaturan</a>', '', [['exPr', 'Export prodi ' + p]]) +
        '<div class="chips">' + chips + '</div>' +
        '<div class="grid g-2" style="grid-template-columns:repeat(auto-fit,minmax(260px,1fr))">' +
        '<div class="card stat"><span class="badge">' + svg('dosen') + '</span><span class="hint">Dosen ' + esc(p) + '</span><span class="big">' + x.dosen + '</span><span class="hint">mengampu ' + x.mk + ' mata kuliah</span></div>' +
        '<div class="card stat"><span class="badge">' + svg('pakar') + '</span><span class="hint">Pakar/Narsum terkait</span><span class="big">' + x.pakar + '</span><span class="hint">pernah terlibat di kegiatan ' + esc(p) + '</span></div>' +
        '<div class="card stat"><span class="badge">' + svg('dosen') + '</span><span class="hint">Tutor ' + esc(p) + (d.masa ? ' · masa ' + esc(d.masa) : '') + '</span><span class="big">' + (x.tutor == null ? '–' : x.tutor) + '</span>' +
        '<span class="hint">' + (x.tutor == null ? 'Belum ada data tutor' : (x.tutorSebelum != null && d.masaSebelum ? 'Masa ' + esc(d.masaSebelum) + ': ' + x.tutorSebelum + ' · ' + (diff > 0 ? 'naik ' + diff : diff < 0 ? 'turun ' + (-diff) : 'sama') : 'Belum ada masa sebelumnya')) + '</span></div></div>' +
        '<div class="grid g-2"><div class="card" style="gap:10px"><div class="row"><h3>Dosen ' + esc(p) + '</h3><a href="#dosen" style="font-weight:700;font-size:13px">Lihat semua →</a></div>' +
        (dosen.length ? dosen.slice(0, 6).map(function (r) { return '<div class="list-line"><b style="font-size:14px">' + esc(r.nama) + '</b><span class="hint" style="text-align:right">' + esc(r.mk) + '</span></div>'; }).join('') : '<span class="hint">Belum ada dosen.</span>') + '</div>' +
        '<div class="card" style="gap:10px"><div class="row"><h3>Kegiatan ' + esc(p) + '</h3><a href="#kegiatan" style="font-weight:700;font-size:13px">Lihat semua →</a></div>' +
        (keg.length ? keg.slice(0, 5).map(function (k) { return '<div class="list-line" data-k="' + esc(k.id) + '" style="cursor:pointer"><b style="font-size:14px">' + esc(k.judul) + '</b><span class="hint">' + esc(R.tgl(k.tanggal)) + ' · ' + esc(k.statusPresensi) + '</span></div>'; }).join('') : '<span class="hint">Belum ada kegiatan.</span>') +
        '<span class="hint">' + keg.length + ' kegiatan tercatat</span></div></div>';
      bindKegLinks();
      $('#exPr').onclick = function () {
        if (!window.XLSX) return R.toast('Komponen Excel belum termuat, coba lagi', true);
        var ids = keg.map(function (k) { return k.id; });
        var wb = XLSX.utils.book_new();
        [['Prodi', [{ Kode: p, 'Nama prodi': PNAMA[p] || p, Kaprodi: kap || '' }]], ['Dosen', dosenRows(dosen)], ['Kegiatan', kegRows(keg)], ['Keterlibatan', libatRows(D().terlibat.filter(function (l) { return ids.indexOf(l.kegiatanId) >= 0; }))],
         ['Tutor', tutorRows().filter(function (r) { return r.Prodi === p; })]].forEach(function (s2) {
          XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(s2[1].length ? s2[1] : [{ Keterangan: 'Belum ada data' }]), s2[0]);
        });
        XLSX.writeFile(wb, 'Repodi - Prodi ' + p + '.xlsx');
      };
    } catch (err) { fail(err); }
  }

  /* ---------- DOSEN ---------- */
  function viewDosen() {
    var all = D().dosen;
    var q = S.dosenQ.toLowerCase();
    var list = all.filter(function (r) {
      return (S.dosenProdi === 'Semua' || r.prodi === S.dosenProdi) &&
        (!q || (r.nama + ' ' + r.nip + ' ' + r.mk).toLowerCase().indexOf(q) >= 0);
    });
    var chips = ['Semua'].concat(PRODI).map(function (p) { return '<button class="chip' + (S.dosenProdi === p ? ' on' : '') + '" data-p="' + esc(p) + '">' + (p === 'Semua' ? '' : pdot(p)) + esc(p) + '</button>'; }).join('');
    var avp = function (r) { var c = pc(r.prodi); return '<span class="av" style="width:34px;height:34px;font-size:13px;background:' + c[1] + ';color:' + c[0] + '">' + initial(r.nama) + '</span>'; };
    var mkText = function (r) { return esc(String(r.mk || '').split(',').map(function (x) { return x.trim(); }).filter(String).join(', ')) || '<span class="hint">Belum ada</span>'; };
    var table = '<div class="card tpanel only-wide"><div class="tscroll" style="border:0;border-radius:0"><table class="t dt"><thead><tr><th>Nama</th><th>NIP</th><th>Prodi</th><th>Mata kuliah diampu</th><th>Diubah</th><th><span class="sr">Aksi</span></th></tr></thead><tbody>' +
      list.map(function (r) {
        return '<tr><td><span class="who">' + avp(r) + '<b style="font-size:14px">' + esc(r.nama) + '</b></span></td><td class="num">' + esc(r.nip || '-') + '</td><td>' + ptag(r.prodi) + '</td><td>' + mkText(r) + '</td><td style="white-space:nowrap;color:var(--muted)">' + esc(R.waktu(r.diubah).split(',')[0]) + '</td>' +
          '<td style="text-align:right"><button class="btn link" data-ed="' + esc(r.id) + '" aria-label="Edit ' + esc(r.nama) + '">Edit</button></td></tr>';
      }).join('') + '</tbody></table></div></div>';
    var plist = '<div class="card listpanel only-narrow">' + list.map(function (r) {
      return '<div class="lrow" style="cursor:default">' + avp(r) + '<span class="lmain"><b>' + esc(r.nama) + '</b><span class="lmeta">' + ptag(r.prodi) + '<span>' + esc(r.nip || 'NIP belum diisi') + '</span></span><span style="font-size:13px;color:var(--muted)">' + mkText(r) + '</span></span>' +
        '<button class="btn link" data-ed="' + esc(r.id) + '" aria-label="Edit ' + esc(r.nama) + '">Edit</button></div>';
    }).join('') + '</div>';
    var cards = table + plist;
    shell('dosen',
      head('Rekap Dosen', all.length + ' dosen di ' + PRODI.length + ' prodi', '<button class="btn" id="addD">+ Dosen</button>', [['imD', 'Import Excel'], ['exD', 'Export Excel']]) +
      '<div class="toolbar"><label class="f search">Cari nama, NIP, atau mata kuliah<input type="search" id="qD" value="' + esc(S.dosenQ) + '" placeholder="Ketik di sini…"></label><div class="chips" id="pD">' + chips + '</div></div>' +
      '<span class="hint">' + list.length + ' dosen' + (S.dosenProdi !== 'Semua' ? ' · Prodi ' + esc(S.dosenProdi) : '') + '</span>' +
      (list.length ? cards : '<div class="empty">Belum ada data dosen' + (q ? ' yang cocok' : '') + '.</div>'));
    var qi = $('#qD');
    qi.oninput = function () { S.dosenQ = qi.value; var pos = qi.selectionStart; viewDosen(false); var n = $('#qD'); n.focus(); n.setSelectionRange(pos, pos); };
    document.querySelectorAll('#pD [data-p]').forEach(function (b) { b.onclick = function () { S.dosenProdi = b.getAttribute('data-p'); viewDosen(false); }; });
    $('#addD').onclick = function () { dosenModal({}); };
    $('#imD').onclick = function () { importModal('dosen'); };
    document.querySelectorAll('[data-ed]').forEach(function (b) { b.onclick = function () { dosenModal(all.filter(function (r) { return r.id === b.getAttribute('data-ed'); })[0]); }; });
    $('#exD').onclick = function () { exportXlsx('Rekap Dosen' + (S.dosenProdi !== 'Semua' ? ' ' + S.dosenProdi : ''), dosenRows(list)); };
  }

  function dosenModal(r) {
    var m = modal(r.id ? 'Edit dosen' : 'Tambah dosen',
      '<label class="f">Nama lengkap + gelar *<input name="nama" value="' + esc(r.nama || '') + '" required></label>' +
      '<div class="fg"><label class="f">NIP<input name="nip" inputmode="numeric" value="' + esc(r.nip || '') + '"></label>' +
      '<label class="f">Prodi *<select name="prodi">' + prodiOptions(r.prodi || (S.dosenProdi !== 'Semua' ? S.dosenProdi : PRODI[0])) + '</select></label></div>' +
      '<label class="f">Mata kuliah diampu<textarea name="mk" placeholder="Pisahkan dengan koma, mis. Fisika Dasar, Optik">' + esc(r.mk || '') + '</textarea><span class="hint">Setiap perubahan tercatat di tab Log pada Google Sheet.</span></label>',
      { submit: 'Simpan', extra: r.id ? '<button type="button" class="btn danger" data-del style="margin-right:auto">Hapus</button>' : '',
        onSubmit: async function (f) {
          await write('dosenSave', { data: { id: r.id, nama: val(f, 'nama'), nip: val(f, 'nip'), prodi: val(f, 'prodi'), mk: val(f, 'mk') } });
          R.toast('Data dosen disimpan'); viewDosen();
        } });
    var del = m.el.querySelector('[data-del]');
    if (del) del.onclick = async function () {
      if (!confirm('Hapus data ' + r.nama + '?')) return;
      try { await write('dosenHapus', { id: r.id }); m.close(); R.toast('Data dihapus'); viewDosen(); } catch (err) { R.toast(err.message, true); }
    };
  }

  /* ---------- PAKAR ---------- */
  function namaPakar(o) { return [o.gelarDepan, o.nama].filter(Boolean).join(' ') + (o.gelarBelakang ? ', ' + o.gelarBelakang : ''); }
  function labelPakar(o) {
    if (o.status === 'Terverifikasi') return { teks: 'Terverifikasi', cls: 'ok' };
    if (o.status === 'Perlu perbaikan') return { teks: 'Perlu perbaikan', cls: 'bad' };
    var c = String(o.catatan || '');
    if (/belum lengkap/i.test(c)) return { teks: 'Belum lengkap', cls: 'warn' };
    if (/^Ubah rekening/i.test(c)) return { teks: 'Ubah rekening', cls: 'warn' };
    if (/^Ubah bank/i.test(c)) return { teks: 'Ubah bank', cls: 'warn' };
    if (/^Data baru/i.test(c)) return { teks: 'Data baru', cls: 'warn' };
    return { teks: 'Menunggu', cls: 'warn' };
  }
  function mask(v) { v = String(v || ''); return v ? v.slice(0, 4) + '••••' + v.slice(-4) : '-'; }

  function viewPakar() {
    var all = D().orang;
    var nVer = all.filter(function (o) { return o.status === 'Terverifikasi'; }).length;
    var nTung = all.length - nVer;
    var q = S.pakarQ.toLowerCase();
    var list = all.filter(function (o) {
      var tab = o.status === 'Terverifikasi' ? 'Terverifikasi' : 'Menunggu';
      return tab === S.pakarTab && (!q || (namaPakar(o) + ' ' + o.institusi + ' ' + o.bidang + ' ' + o.email).toLowerCase().indexOf(q) >= 0);
    });
    var cards = list.map(function (o) {
      var menunggu = o.status !== 'Terverifikasi';
      var lab = labelPakar(o);
      var pill = '<span class="pill ' + lab.cls + '">' + esc(lab.teks) + '</span>';
      var kosong = '<span style="color:var(--amber-ink);font-weight:600">Belum diisi</span>';
      var catatanPanjang = menunggu && o.catatan && o.catatan !== lab.teks;
      return '<div class="card' + (menunggu ? ' warnb' : '') + '" style="gap:10px">' +
        '<div class="row top" style="align-items:flex-start"><span class="who" style="flex:1;min-width:0"><span class="av am">' + initial(o.nama) + '</span><span style="min-width:0"><b>' + esc(namaPakar(o)) + '</b><span>' + esc([o.institusi, o.bidang].filter(Boolean).join(' · ') || 'Institusi belum diisi') + '</span></span></span>' + pill + '</div>' +
        (catatanPanjang ? '<span class="hint">' + esc(o.catatan) + '</span>' : '') +
        '<div class="kv" style="grid-template-columns:96px minmax(0,1fr);font-size:12px">' +
        '<span>NIK</span>' + (o.nik ? '<span>' + esc(mask(o.nik)) + '</span>' : kosong) +
        '<span>Rekening</span>' + (o.rekening ? '<span>' + esc(o.bank || 'Bank ?') + ' •••• ' + esc(String(o.rekening).slice(-4)) + '</span>' : kosong) +
        '<span>Atas nama</span>' + (o.namaRekening ? '<span>' + esc(o.namaRekening) + '</span>' : kosong) + '</div>' +
        '<div class="grid" style="grid-template-columns:repeat(2,minmax(0,1fr));gap:8px">' +
        (o.cv ? '<a class="btn sec" href="' + esc(o.cv) + '" target="_blank" rel="noopener">Buka CV ↗</a>' : '<span class="btn sec" style="cursor:default;color:var(--muted)">Belum ada CV</span>') +
        '<button class="btn" data-det="' + esc(o.id) + '">' + (menunggu ? 'Cek & verifikasi' : 'Lihat detail') + '</button></div></div>';
    }).join('');
    shell('pakar',
      head('Pakar &amp; Narasumber', nVer + ' terverifikasi · ' + nTung + ' menunggu dicek', '<button class="btn" id="cpP">Salin link form</button>', [['imP', 'Import Excel'], ['exP', 'Export Excel']]) +
      '<div class="toolbar"><label class="f search">Cari nama, institusi, atau bidang<input type="search" id="qP" value="' + esc(S.pakarQ) + '" placeholder="mis. evaluasi pembelajaran"></label>' +
      '<div class="seg" style="flex:0 1 340px"><button data-t="Terverifikasi" class="' + (S.pakarTab === 'Terverifikasi' ? 'on' : '') + '">Terverifikasi (' + nVer + ')</button><button data-t="Menunggu" class="' + (S.pakarTab === 'Menunggu' ? 'on' : '') + '">Menunggu (' + nTung + ')</button></div></div>' +
      (list.length ? '<div class="grid g-auto">' + cards + '</div>' : '<div class="empty">' + (S.pakarTab === 'Menunggu' ? 'Tidak ada data yang menunggu verifikasi.' : 'Belum ada pakar terverifikasi.') + '</div>'));
    var qi = $('#qP');
    qi.oninput = function () { S.pakarQ = qi.value; var pos = qi.selectionStart; viewPakar(false); var n = $('#qP'); n.focus(); n.setSelectionRange(pos, pos); };
    document.querySelectorAll('[data-t]').forEach(function (b) { b.onclick = function () { S.pakarTab = b.getAttribute('data-t'); viewPakar(false); }; });
    $('#cpP').onclick = function () { copy(link('narasumber.html'), 'Link form narasumber disalin'); };
    $('#exP').onclick = function () { exportXlsx('Data Pakar Narasumber', orangRows(all)); };
    $('#imP').onclick = function () { importModal('orang'); };
    document.querySelectorAll('[data-det]').forEach(function (b) { b.onclick = function () { pakarModal(all.filter(function (o) { return o.id === b.getAttribute('data-det'); })[0]); }; });
  }

  function pakarModal(o) {
    var kv = [['Email', o.email], ['NIK', o.nik], ['NIP/NIDN', o.nipNidn || '-'], ['Institusi', o.institusi], ['Jabatan', o.jabatan || '-'], ['Bidang', o.bidang],
      ['WhatsApp', o.wa], ['Bank', o.bank], ['No. rekening', o.rekening], ['Atas nama', o.namaRekening], ['Status', o.status], ['Catatan', o.catatan || '-'], ['Diubah', R.waktu(o.diubah)]];
    var m = modal(namaPakar(o),
      '<div class="kv">' + kv.map(function (x) { return '<span>' + esc(x[0]) + '</span>' + (x[1] && x[1] !== '-' ? '<span>' + esc(x[1]) + '</span>' : '<span style="color:var(--amber-ink);font-weight:600">Belum diisi</span>'); }).join('') + '</div>' +
      '<a class="btn sec" href="' + esc(o.cv) + '" target="_blank" rel="noopener">Buka CV di Google Drive ↗</a>' +
      '<label class="f">Catatan untuk perbaikan (opsional)<input name="cat" placeholder="mis. nama rekening tidak sesuai"></label>',
      { extra: '<button type="button" class="btn sec" data-fix>Minta perbaikan</button>' + (o.status !== 'Terverifikasi' ? '<button type="button" class="btn" data-ver>Verifikasi</button>' : '') });
    async function set(status, btn) {
      busy(btn, true);
      try { await write('orangVerif', { id: o.id, status: status, catatan: m.el.querySelector('[name=cat]').value }); m.close(); R.toast(status === 'Terverifikasi' ? 'Data terverifikasi' : 'Ditandai perlu perbaikan'); viewPakar(); }
      catch (err) { R.toast(err.message, true); busy(btn, false); }
    }
    var v = m.el.querySelector('[data-ver]'); if (v) v.onclick = function () { set('Terverifikasi', v); };
    var fx = m.el.querySelector('[data-fix]'); fx.onclick = function () { set('Perlu perbaikan', fx); };
  }

  /* ---------- KEGIATAN ---------- */
  function viewKegiatan(id) {
    try {
      var list = D().kegiatan;
      id = id || (list[0] && list[0].id);
      var kk = list.filter(function (k) { return k.id === id; })[0];
      var det = kk ? { data: kk, terlibat: D().terlibat.filter(function (l) { return l.kegiatanId === id; }).map(function (l) {
        var x = refData(l); return Object.assign({}, l, { data: x, nama: l.tipe === 'dosen' ? (x.nama || '(dosen dihapus)') : (namaPakar(x) || '(data dihapus)') });
      }) } : null;
      var listHtml = list.length ? list.map(function (k) { return kegItem(k, k.id === id); }).join('') : '<div class="empty">Belum ada kegiatan.</div>';
      var right = det ? kegDetailHtml(det.data, det.terlibat) : '<div class="empty">Pilih atau tambahkan kegiatan.</div>';
      shell('kegiatan',
        head('Kegiatan', list.length + ' kegiatan tercatat', '<button class="btn" id="addK">+ Kegiatan baru</button>', [['exKL', 'Export daftar kegiatan']]) +
        '<div style="display:flex;flex-wrap:wrap;gap:16px;align-items:flex-start"><div style="flex:1 1 280px;min-width:0;display:flex;flex-direction:column;gap:8px">' + listHtml + '</div>' +
        '<div style="flex:3 1 480px;min-width:0;display:flex;flex-direction:column;gap:16px" id="kdet">' + right + '</div></div>');
      $('#addK').onclick = function () { kegModal({}); };
      $('#exKL').onclick = function () { exportXlsx('Daftar Kegiatan', kegRows(list)); };
      bindKegLinks();
      if (det) bindKegDetail(det.data, det.terlibat);
    } catch (err) { fail(err); }
  }

  function kegDetailHtml(k, terlibat) {
    var PERAN = (SET().peran || ['Narasumber']).slice();
    var rows = terlibat.map(function (l) {
      var opts = (PERAN.indexOf(l.peran) < 0 ? PERAN.concat([l.peran]) : PERAN).map(function (p) { return '<option' + (p === l.peran ? ' selected' : '') + '>' + p + '</option>'; }).join('');
      return '<div class="list-line"><span><b style="font-size:14px">' + esc(l.nama) + '</b><span class="hint" style="display:block">' + (l.tipe === 'dosen' ? 'Dosen' : 'Pakar/Narsum') + ' · ' + esc(window.Honor.label(l)) +
        ' · <button type="button" class="btn link" style="font-size:12px;padding:0;min-height:0" data-hon="' + esc(l.id) + '">' + (l.honor === 'Dibayar' ? 'Ubah' : 'Tandai dibayar') + '</button></span></span>' +
        '<span style="display:flex;gap:6px;align-items:center"><select aria-label="Peran" data-lp="' + esc(l.id) + '" style="width:auto;min-height:36px;padding:6px 8px;background:var(--soft);border:0;font-weight:600;color:var(--green-d)">' + opts + '</select>' +
        '<button class="btn danger" style="min-height:36px;padding:6px 10px" data-lx="' + esc(l.id) + '" aria-label="Hapus dari kegiatan">×</button></span></div>';
    }).join('');
    return '<div class="card" style="gap:4px"><div class="row top"><span><span class="hint">' + esc(k.prodi) + ' · ' + esc(R.tgl(k.tanggal, true)) + ' · ' + esc(k.tempat) + '</span><h2 style="font-size:20px;font-weight:800">' + esc(k.judul) + '</h2></span>' +
      '<span style="display:flex;gap:6px"><button class="btn sec" id="edK" style="min-height:36px">Edit</button></span></div></div>' +
      '<div class="grid g-2">' +
      '<div class="card" style="gap:10px"><div class="row"><h3>Yang terlibat</h3><button class="btn link" id="addL">+ Pilih orang</button></div>' +
      (rows || '<span class="hint">Belum ada. Klik "+ Pilih orang".</span>') +
      '<button class="btn sec" id="exL">Export data penerima (Excel)</button></div>' +
      '<div class="card" style="gap:10px"><div class="row"><h3>Presensi peserta</h3>' + pillStatus(k.statusPresensi) + '</div>' +
      '<div style="display:flex;align-items:baseline;gap:6px"><span class="big">' + (k.jumlahPresensi || 0) + '</span><span class="hint">peserta sudah presensi</span></div>' +
      '<span class="hint">Buka ' + esc(R.tgl(k.tanggal)) + ' ' + esc(k.jamBuka) + ' – tutup ' + esc(k.jamTutup) + ' WIB</span>' +
      '<div class="grid" style="grid-template-columns:repeat(2,minmax(0,1fr));gap:8px"><button class="btn sec" id="lsP">Lihat daftar</button><button class="btn" id="cpK">Salin link</button></div>' +
      '<button class="btn link" id="exK" style="align-self:flex-start">Export presensi (Excel)</button></div></div>' ;
  }

  function bindKegDetail(k, terlibat) {
    $('#edK').onclick = function () { kegModal(k); };
    $('#cpK').onclick = function () { copy(link('presensi.html?k=' + encodeURIComponent(k.id)), 'Link presensi disalin'); };
    $('#addL').onclick = function () { libatModal(k); };
    document.querySelectorAll('[data-hon]').forEach(function (b) { b.onclick = function () { window.Honor.bayar(b.getAttribute('data-hon'), honorCtx); }; });
    document.querySelectorAll('[data-lp]').forEach(function (s) {
      s.onchange = async function () {
        var l = terlibat.filter(function (x) { return x.id === s.getAttribute('data-lp'); })[0];
        try { await write('libatSave', { data: { id: l.id, kegiatanId: k.id, tipe: l.tipe, refId: l.refId, peran: s.value } }); R.toast('Peran diperbarui'); } catch (err) { R.toast(err.message, true); }
      };
    });
    document.querySelectorAll('[data-lx]').forEach(function (b) {
      b.onclick = async function () {
        if (!confirm('Hapus orang ini dari kegiatan?')) return;
        try { await write('libatHapus', { id: b.getAttribute('data-lx') }); viewKegiatan(k.id); } catch (err) { R.toast(err.message, true); }
      };
    });
    $('#exL').onclick = function () {
      exportXlsx('Data penerima - ' + k.judul.slice(0, 40), terlibat.map(function (l) {
        var x = l.data || {};
        return l.tipe === 'dosen'
          ? { Nama: x.nama, Peran: l.peran, Jenis: 'Dosen', NIP: x.nip, NIK: '', Institusi: 'Universitas Terbuka', Bank: '', 'No. rekening': '', 'Nama pemilik rekening': '', WhatsApp: '', Email: '' }
          : { Nama: namaPakar(x), Peran: l.peran, Jenis: 'Pakar/Narsum', NIP: x.nipNidn, NIK: x.nik, Institusi: x.institusi, Bank: x.bank, 'No. rekening': x.rekening, 'Nama pemilik rekening': x.namaRekening, WhatsApp: x.wa, Email: x.email };
      }));
    };
    async function presensi() { return (await R.call('presensiList', { kegiatanId: k.id }, true)).data; }
    $('#lsP').onclick = async function () {
      try {
        var p = await presensi();
        modal('Presensi · ' + k.judul, p.length ? '<div class="tscroll"><table class="t"><thead><tr><th>No</th><th>Nama</th><th>Email</th><th>Status</th><th>NIM/Prodi</th><th>Instansi</th><th>Waktu</th></tr></thead><tbody>' +
          p.map(function (r, i) { return '<tr><td>' + (i + 1) + '</td><td>' + esc(r.nama) + '</td><td>' + esc(r.email) + '</td><td>' + esc(r.status) + '</td><td>' + esc([r.nim, r.prodi].filter(Boolean).join(' / ')) + '</td><td>' + esc(r.instansi) + '</td><td>' + esc(R.waktu(r.waktu)) + '</td></tr>'; }).join('') +
          '</tbody></table></div>' : '<div class="empty">Belum ada yang presensi.</div>', { wide: true });
      } catch (err) { R.toast(err.message, true); }
    };
    $('#exK').onclick = async function () {
      try { var p = await presensi(); exportXlsx('Presensi - ' + k.judul.slice(0, 40), p.map(function (r, i) { return { No: i + 1, Nama: r.nama, Email: r.email, WhatsApp: r.wa, Status: r.status, NIM: r.nim, Prodi: r.prodi, Instansi: r.instansi, Waktu: r.waktu }; })); }
      catch (err) { R.toast(err.message, true); }
    };
  }

  function kegModal(k) {
    var def = SET().defaultKegiatan || { jamBuka: '08:00', jamTutup: '12:00', tempat: 'Zoom' };
    var m = modal(k.id ? 'Edit kegiatan' : 'Kegiatan baru',
      '<label class="f">Judul kegiatan *<input name="judul" value="' + esc(k.judul || '') + '" required></label>' +
      '<div class="fg"><label class="f">Prodi *<select name="prodi">' + prodiOptions(k.prodi) + '</select></label><label class="f">Tanggal *<input type="date" name="tanggal" value="' + esc(k.tanggal || '') + '" required></label></div>' +
      '<div class="fg"><label class="f">Presensi dibuka<input type="time" name="jamBuka" value="' + esc(k.jamBuka || def.jamBuka) + '"></label><label class="f">Presensi ditutup<input type="time" name="jamTutup" value="' + esc(k.jamTutup || def.jamTutup) + '"></label><label class="f">Tempat<input name="tempat" value="' + esc(k.tempat || def.tempat) + '"></label></div>' +
      '<span class="hint">Form presensi hanya bisa diisi di antara jam buka dan tutup (WIB).</span>',
      { submit: 'Simpan', extra: k.id ? '<button type="button" class="btn danger" data-del style="margin-right:auto">Hapus</button>' : '',
        onSubmit: async function (f) {
          var r = await write('kegiatanSave', { data: { id: k.id, judul: val(f, 'judul'), prodi: val(f, 'prodi'), tanggal: val(f, 'tanggal'), jamBuka: val(f, 'jamBuka'), jamTutup: val(f, 'jamTutup'), tempat: val(f, 'tempat') } });
          R.toast('Kegiatan disimpan'); location.hash = '#kegiatan/' + r.data.id; if (k.id) viewKegiatan(k.id);
        } });
    var del = m.el.querySelector('[data-del]');
    if (del) del.onclick = async function () {
      if (!confirm('Hapus kegiatan "' + k.judul + '"? Data presensinya tetap tersimpan di Sheet.')) return;
      try { await write('kegiatanHapus', { id: k.id }); m.close(); location.hash = '#kegiatan'; viewKegiatan(); } catch (err) { R.toast(err.message, true); }
    };
  }

  function libatModal(k) {
    try {
      var orang = D().orang.filter(function (o) { return o.status === 'Terverifikasi'; });
      var dosen = D().dosen;
      var opts = '<optgroup label="Pakar / Narasumber (terverifikasi)">' + orang.map(function (o) { return '<option value="orang|' + esc(o.id) + '">' + esc(namaPakar(o)) + ' · ' + esc(o.institusi) + '</option>'; }).join('') + '</optgroup>' +
        '<optgroup label="Dosen">' + dosen.map(function (d) { return '<option value="dosen|' + esc(d.id) + '">' + esc(d.nama) + ' · ' + esc(d.prodi) + '</option>'; }).join('') + '</optgroup>';
      modal('Pilih orang untuk kegiatan',
        '<label class="f">Orang *<select name="ref" required><option value="">Pilih orang</option>' + opts + '</select><span class="hint">Pakar baru muncul di sini setelah diverifikasi.</span></label>' +
        '<label class="f">Peran<select name="peran">' + (SET().peran || ['Narasumber']).map(function (x) { return '<option>' + esc(x) + '</option>'; }).join('') + '</select></label>',
        { submit: 'Tambahkan', onSubmit: async function (f) {
          var v = val(f, 'ref').split('|'); if (!v[1]) throw new Error('Pilih orang dulu.');
          await write('libatSave', { data: { kegiatanId: k.id, tipe: v[0], refId: v[1], peran: val(f, 'peran') } });
          R.toast('Ditambahkan'); viewKegiatan(k.id);
        } });
    } catch (err) { R.toast(err.message, true); }
  }

  /* ---------- HONOR (modul bersama di honor.js) ---------- */
  var honorCtx = { data: function () { return D(); }, write: write, rerender: function () { render(); } };
  function viewHonor() {
    shell('honor', '');
    try { window.Honor.render($('#view'), honorCtx); } catch (err) { fail(err); }
  }

  /* ---------- PENGATURAN ---------- */
  async function simpanSet(kunci, nilai, msg) {
    try { await write('pengaturanSave', { kunci: kunci, nilai: nilai }); R.toast(msg || 'Pengaturan disimpan'); viewPengaturan(); }
    catch (err) { R.toast(err.message, true); }
  }
  function listCard(kunci, judul, ket, ph) {
    var arr = SET()[kunci] || [];
    return '<div class="card" style="gap:12px"><div><h3>' + esc(judul) + '</h3><span class="hint">' + esc(ket) + '</span></div>' +
      '<div class="chips" style="gap:6px">' + arr.map(function (x, i) {
        return '<span class="tag" style="display:inline-flex;align-items:center;gap:6px;padding:6px 6px 6px 12px">' + esc(x) +
          '<button type="button" aria-label="Hapus ' + esc(x) + '" data-rm="' + kunci + '|' + i + '" style="border:0;background:#fff;color:var(--red);width:22px;height:22px;border-radius:50%;cursor:pointer;font-weight:800;line-height:1">×</button></span>';
      }).join('') + '</div>' +
      '<form class="frow" data-add="' + kunci + '" style="display:flex;gap:8px"><label class="sr" for="add-' + kunci + '">Tambah</label><input id="add-' + kunci + '" placeholder="' + esc(ph) + '" style="flex:1"><button class="btn sec">+ Tambah</button></form></div>';
  }
  function viewPengaturan() {
    var st = SET();
    var pr = st.prodi || [];
    var dk = st.defaultKegiatan || {};
    shell('pengaturan',
      head('Pengaturan', 'Prodi, daftar pilihan, setelan awal, dan akun admin') +
      '<div class="card" style="gap:12px"><div class="row top"><div><h3>Prodi</h3><span class="hint">Prodi nonaktif disembunyikan dari pilihan dan Beranda, tetapi datanya tetap tersimpan.</span></div><button class="btn" id="addPr">+ Tambah prodi</button></div>' +
      pr.map(function (x, i) {
        return '<div class="list-line"><span><b style="font-size:14px">' + esc(x.kode) + '</b> <span class="hint">· ' + esc(x.nama) + '</span>' +
          '<span class="hint" style="display:block">' + (x.kaprodi ? 'Kaprodi: ' + esc(x.kaprodi) : '<span style="color:var(--amber-ink)">Kaprodi belum diisi</span>') + '</span></span>' +
          '<span style="display:flex;gap:8px;align-items:center"><span class="pill ' + (x.aktif ? 'ok' : 'grey') + '">' + (x.aktif ? 'Aktif' : 'Nonaktif') + '</span>' +
          '<button class="btn sec" style="min-height:36px;padding:6px 12px" data-pr="' + i + '">Edit</button></span></div>';
      }).join('') + '</div>' +
      '<div class="grid g-2">' +
      listCard('peran', 'Peran di kegiatan', 'Pilihan peran saat memilih orang untuk kegiatan.', 'mis. MC') +
      listCard('statusPeserta', 'Status peserta presensi', 'Pilihan status di form presensi. "Mahasiswa UT" otomatis meminta NIM & prodi.', 'mis. Tendik') +
      '</div>' +
      '<div class="grid g-2">' +
      '<form class="card" id="fDef" style="gap:12px"><div><h3>Setelan awal kegiatan baru</h3><span class="hint">Otomatis terisi saat membuat kegiatan baru; tetap bisa diubah per kegiatan.</span></div>' +
      '<div class="fg"><label class="f">Presensi dibuka<input type="time" name="jamBuka" value="' + esc(dk.jamBuka || '08:00') + '"></label><label class="f">Presensi ditutup<input type="time" name="jamTutup" value="' + esc(dk.jamTutup || '12:00') + '"></label></div>' +
      '<label class="f">Tempat<input name="tempat" value="' + esc(dk.tempat || 'Zoom') + '"></label><button class="btn" style="align-self:flex-start">Simpan setelan</button></form>' +
      listCard('bank', 'Daftar bank', 'Saran pilihan bank di form narasumber (narasumber tetap bisa mengetik bank lain).', 'mis. Bank Sumut') +
      '</div>' +
      '<div class="grid g-2">' +
      '<form class="card" id="fNama" style="gap:12px"><div><h3>Nama sapaan</h3><span class="hint">Muncul di Beranda: "Halo, …"</span></div><label class="f">Nama<input name="nama" value="' + esc(st.namaAdmin || '') + '" maxlength="40"></label><button class="btn" style="align-self:flex-start">Simpan nama</button></form>' +
      '<div class="card" style="gap:12px"><div><h3>Password admin</h3><span class="hint">Ganti secara berkala. Minimal 8 karakter.</span></div><button class="btn sec" id="gp" style="align-self:flex-start">Ganti password</button></div>' +
      '</div>' +
      '<div class="card" style="gap:12px"><div class="row top"><div><h3>Akses keuangan &amp; kaprodi</h3><span class="hint">Satu sandi bersama untuk halaman honor. Mereka bisa melihat data narasumber/pakar (termasuk NIK dan rekening), menandai honor dibayar, dan upload bukti. Mereka tidak bisa mengubah data lain.</span></div>' +
      '<span class="pill ' + (D().keuanganAktif ? 'ok' : 'grey') + '">' + (D().keuanganAktif ? 'Aktif' : 'Belum aktif') + '</span></div>' +
      '<div class="frow" style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" id="skSet">' + (D().keuanganAktif ? 'Ganti sandi keuangan' : 'Buat sandi keuangan') + '</button>' +
      '<button class="btn sec" id="skLink">Salin link halaman keuangan</button>' +
      (D().keuanganAktif ? '<button class="btn danger" id="skOff">Matikan akses</button>' : '') + '</div>' +
      '<span class="hint">Mengganti sandi atau mematikan akses langsung mengeluarkan semua yang sedang login di halaman keuangan.</span></div>');
    $('#skSet').onclick = sandiKeuangan;
    $('#skLink').onclick = function () { copy(link('keuangan.html'), 'Link halaman keuangan disalin'); };
    var off = $('#skOff');
    if (off) off.onclick = async function () {
      if (!confirm('Matikan akses keuangan? Halaman keuangan tidak bisa dibuka sampai sandi baru dibuat.')) return;
      off.disabled = true;
      try { await R.call('sandiKeuangan', { matikan: true }, true); await refresh(); R.toast('Akses keuangan dimatikan'); viewPengaturan(); } catch (err) { off.disabled = false; R.toast(err.message, true); }
    };
    $('#gp').onclick = gantiPassword;
    document.querySelectorAll('[data-rm]').forEach(function (b) {
      b.onclick = function () {
        var x = b.getAttribute('data-rm').split('|'), arr = (SET()[x[0]] || []).slice();
        if (arr.length <= 1) return R.toast('Daftar tidak boleh kosong', true);
        arr.splice(+x[1], 1); b.disabled = true; simpanSet(x[0], arr, 'Dihapus dari daftar');
      };
    });
    document.querySelectorAll('[data-add]').forEach(function (f) {
      f.onsubmit = function (e) {
        e.preventDefault(); var k = f.getAttribute('data-add'), v = f.querySelector('input').value.trim(); if (!v) return;
        f.querySelector('button').disabled = true; simpanSet(k, (SET()[k] || []).concat([v]), 'Ditambahkan');
      };
    });
    $('#fDef').onsubmit = function (e) { e.preventDefault(); var f = e.target; f.querySelector('button').disabled = true; simpanSet('defaultKegiatan', { jamBuka: val(f, 'jamBuka'), jamTutup: val(f, 'jamTutup'), tempat: val(f, 'tempat') }); };
    $('#fNama').onsubmit = function (e) { e.preventDefault(); var f = e.target; f.querySelector('button').disabled = true; simpanSet('namaAdmin', val(f, 'nama'), 'Nama sapaan disimpan'); };
    $('#addPr').onclick = function () { prodiModal(-1); };
    document.querySelectorAll('[data-pr]').forEach(function (b) { b.onclick = function () { prodiModal(+b.getAttribute('data-pr')); }; });
  }
  function sandiKeuangan() {
    modal(D().keuanganAktif ? 'Ganti sandi keuangan' : 'Buat sandi keuangan',
      '<label class="f">Sandi keuangan (min. 8 karakter)<input type="password" name="baru" minlength="8" required autocomplete="new-password"></label>' +
      '<span class="hint">Harus beda dengan password admin. Bagikan sandi ini hanya ke keuangan dan kaprodi, jangan di grup umum.</span>',
      { submit: 'Simpan', onSubmit: async function (f) { await R.call('sandiKeuangan', { baru: val(f, 'baru') }, true); await refresh(); R.toast('Sandi keuangan disimpan'); viewPengaturan(); } });
  }
  function prodiModal(i) {
    var arr = (SET().prodi || []).map(function (x) { return Object.assign({}, x); });
    var x = i >= 0 ? arr[i] : { kode: '', nama: '', aktif: true };
    modal(i >= 0 ? 'Edit prodi ' + x.kode : 'Tambah prodi',
      '<label class="f">Kode singkat *<input name="kode" value="' + esc(x.kode) + '"' + (i >= 0 ? ' readonly style="background:#EEF4F0"' : ' required placeholder="mis. PBI"') + '>' +
      '<span class="hint">' + (i >= 0 ? 'Kode tidak bisa diganti karena sudah dipakai di data dosen, kegiatan, dan tutor.' : 'Singkat dan tanpa spasi. Tidak bisa diganti setelah disimpan.') + '</span></label>' +
      '<label class="f">Nama lengkap *<input name="nama" value="' + esc(x.nama) + '" required placeholder="mis. Pendidikan Bahasa Inggris"></label>' +
      '<label class="f">Nama kaprodi (dengan gelar)<input name="kaprodi" value="' + esc(x.kaprodi || '') + '" placeholder="mis. Dr. Nama Kaprodi, M.Pd."></label>' +
      '<label class="f" style="flex-direction:row;align-items:center;gap:10px"><input type="checkbox" name="aktif"' + (x.aktif ? ' checked' : '') + ' style="width:20px;min-height:20px;accent-color:var(--green)">Prodi aktif</label>',
      { submit: 'Simpan', onSubmit: async function (f) {
        var nx = { kode: val(f, 'kode'), nama: val(f, 'nama'), kaprodi: val(f, 'kaprodi'), aktif: f.elements.aktif.checked };
        if (i >= 0) arr[i] = nx; else arr.push(nx);
        await write('pengaturanSave', { kunci: 'prodi', nilai: arr }); R.toast('Prodi disimpan'); viewPengaturan();
      } });
  }

  /* ---------- IMPORT EXCEL ---------- */
  var IMP = {
    dosen: { judul: 'Dosen', sheet: 'dosen', action: 'importDosen', req: ['nama', 'prodi'],
      cols: { nama: ['namalengkapgelar', 'namalengkap', 'nama', 'namadosen'], nip: ['nip'], prodi: ['prodi'], mk: ['matakuliahdiampu', 'matakuliah', 'mk'] },
      label: { nama: 'Nama', nip: 'NIP', prodi: 'Prodi', mk: 'Mata kuliah' } },
    tutor: { judul: 'Jumlah tutor', sheet: 'tutor', action: 'importTutor', req: ['masa', 'prodi', 'jumlah'],
      cols: { masa: ['masa', 'semester'], prodi: ['prodi'], jumlah: ['jumlahtutor', 'jumlah'] },
      label: { masa: 'Masa', prodi: 'Prodi', jumlah: 'Jumlah' } },
    orang: { judul: 'Pakar & Narasumber', sheet: 'pakar', action: 'importOrang', req: ['email', 'nama'],
      cols: { email: ['email'], gelarDepan: ['gelardepan'], nama: ['namalengkaptanpagelar', 'namalengkap', 'nama'], gelarBelakang: ['gelarbelakang'],
        nik: ['nik'], nipNidn: ['nipnidn', 'nidn', 'nip'], institusi: ['institusi', 'instansi'], jabatan: ['jabatan'], bidang: ['bidangkeahlian', 'bidang', 'keahlian'],
        wa: ['nowhatsapp', 'whatsapp', 'wa', 'nohp', 'hp'], cv: ['linkcv', 'cv'], bank: ['bank'], rekening: ['norekening', 'nomorrekening', 'rekening'],
        namaRekening: ['namapemilikrekening', 'atasnama', 'namarekening'] },
      label: { email: 'Email', nama: 'Nama', institusi: 'Institusi', bank: 'Bank' } }
  };
  function norm(h) { return String(h || '').toLowerCase().replace(/[^a-z0-9]/g, ''); }

  function parseImport(kind, wb) {
    var cf = IMP[kind];
    var name = wb.SheetNames.filter(function (n) { return norm(n) === cf.sheet; })[0] || wb.SheetNames[0];
    var aoa = XLSX.utils.sheet_to_json(wb.Sheets[name], { header: 1, raw: false, defval: '' });
    if (!aoa.length) throw new Error('Sheet "' + name + '" kosong.');
    var head = aoa[0].map(norm), map = {};
    Object.keys(cf.cols).forEach(function (k) {
      for (var i = 0; i < cf.cols[k].length; i++) { var at = head.indexOf(cf.cols[k][i]); if (at >= 0 && !(k in map)) { map[k] = at; break; } }
    });
    var hilang = cf.req.filter(function (k) { return !(k in map); });
    if (hilang.length) throw new Error('Kolom wajib tidak ditemukan di sheet "' + name + '": ' + hilang.map(function (k) { return cf.label[k] || k; }).join(', ') + '. Pakai template Repodi.');
    var prodiMap = {};
    (SET().prodi || []).forEach(function (x) { prodiMap[norm(x.kode)] = x.kode; prodiMap[norm(x.nama)] = x.kode; });
    var ok = [], err = [];
    for (var r = 1; r < aoa.length; r++) {
      var row = aoa[r];
      if (!row.some(function (v) { return String(v).trim(); })) continue;
      var o = { _baris: r + 1 }, msg = [];
      Object.keys(map).forEach(function (k) { o[k] = String(row[map[k]] == null ? '' : row[map[k]]).trim(); });
      cf.req.forEach(function (k) { if (!o[k]) msg.push((cf.label[k] || k) + ' kosong'); });
      if (o.prodi) { var pk = prodiMap[norm(o.prodi)]; if (pk) o.prodi = pk; else msg.push('prodi "' + o.prodi + '" tidak dikenal'); }
      ['nip', 'nik', 'nipNidn', 'rekening', 'wa'].forEach(function (k) { if (o[k] && /e\+/i.test(o[k])) msg.push(k.toUpperCase() + ' rusak (' + o[k] + '), ubah kolom jadi Teks'); });
      if (o.nik && o.nik.replace(/\D/g, '').length !== 16) msg.push('NIK harus 16 digit');
      if (o.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(o.email)) msg.push('email tidak valid');
      if (kind === 'tutor' && o.jumlah && isNaN(parseInt(o.jumlah.replace(/\D/g, ''), 10))) msg.push('jumlah bukan angka');
      if (msg.length) err.push('Baris ' + (r + 1) + ': ' + msg.join(', ')); else ok.push(o);
    }
    return { sheet: name, ok: ok, err: err };
  }
  function isUpdate(kind, o) {
    if (kind === 'dosen') { var nip = o.nip ? o.nip.replace(/\D/g, '') : ''; return D().dosen.some(function (d) { return nip ? d.nip === nip : (d.nama.toLowerCase() === o.nama.toLowerCase() && d.prodi === o.prodi); }); }
    if (kind === 'tutor') return (D().tutor || []).some(function (t) { return t.masa === o.masa && t.prodi === o.prodi; });
    return D().orang.some(function (x) { return x.email === o.email.toLowerCase(); });
  }

  function importModal(kind) {
    var cf = IMP[kind], parsed = null;
    var m = modal('Import ' + cf.judul + ' dari Excel',
      '<div class="alert" style="background:var(--soft)"><span>Belum punya template? Isi data di template Repodi, lalu upload di sini.</span><a class="btn sec" style="min-height:36px" href="assets/Template-Import-Repodi.xlsx?v=1" download>Unduh template</a></div>' +
      '<label class="f">File Excel (.xlsx)<input type="file" name="file" accept=".xlsx,.xls,.csv"><span class="hint">Repodi membaca sheet "' + esc(cf.sheet.charAt(0).toUpperCase() + cf.sheet.slice(1)) + '". Data yang sudah ada akan diperbarui, sisanya ditambahkan.</span></label>' +
      '<div id="impPrev"></div>',
      { submit: 'Import', onSubmit: async function () {
        if (!parsed || !parsed.ok.length) throw new Error('Pilih file yang berisi data valid dulu.');
        var tot = { tambah: 0, ubah: 0, gagal: [] };
        for (var i = 0; i < parsed.ok.length; i += 200) {
          var r = await write(cf.action, { rows: parsed.ok.slice(i, i + 200) });
          tot.tambah += r.tambah; tot.ubah += r.ubah; tot.gagal = tot.gagal.concat(r.gagal || []);
        }
        R.toast('Import selesai: ' + tot.tambah + ' baru, ' + tot.ubah + ' diperbarui' + (tot.gagal.length ? ', ' + tot.gagal.length + ' gagal' : ''), !!tot.gagal.length);
        render();
      } });
    var btn = m.el.querySelector('[data-ok]'); btn.disabled = true;
    m.el.querySelector('[name=file]').onchange = function (e) {
      var file = e.target.files[0], box = m.el.querySelector('#impPrev');
      parsed = null; btn.disabled = true; box.innerHTML = '';
      if (!file) return;
      if (!window.XLSX) { R.toast('Komponen Excel belum termuat, coba lagi sebentar', true); return; }
      var rd = new FileReader();
      rd.onload = function () {
        try { parsed = parseImport(kind, XLSX.read(new Uint8Array(rd.result), { type: 'array' })); }
        catch (err) { box.innerHTML = '<div class="pill bad" style="white-space:normal">' + esc(err.message) + '</div>'; return; }
        var upd = parsed.ok.filter(function (o) { return isUpdate(kind, o); }).length;
        var keys = Object.keys(cf.label);
        box.innerHTML =
          '<div class="kv" style="grid-template-columns:160px 1fr"><span>Sheet dibaca</span><span>' + esc(parsed.sheet) + '</span>' +
          '<span>Siap diimport</span><span><b>' + parsed.ok.length + '</b> baris (' + (parsed.ok.length - upd) + ' baru, ' + upd + ' memperbarui data lama)</span>' +
          '<span>Bermasalah</span><span><b style="color:' + (parsed.err.length ? 'var(--red)' : 'inherit') + '">' + parsed.err.length + '</b> baris (tidak ikut diimport)</span></div>' +
          (parsed.err.length ? '<div class="card warnb" style="gap:4px;max-height:140px;overflow:auto">' + parsed.err.slice(0, 50).map(function (x) { return '<span class="hint">' + esc(x) + '</span>'; }).join('') + '</div>' : '') +
          (parsed.ok.length ? '<span class="hint">Pratinjau 5 baris pertama:</span><div class="tscroll"><table class="t"><thead><tr><th>Baris</th>' + keys.map(function (k) { return '<th>' + esc(cf.label[k]) + '</th>'; }).join('') + '</tr></thead><tbody>' +
            parsed.ok.slice(0, 5).map(function (o) { return '<tr><td>' + o._baris + '</td>' + keys.map(function (k) { return '<td>' + esc(o[k] || '') + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>' : '');
        btn.disabled = !parsed.ok.length;
        btn.textContent = 'Import ' + parsed.ok.length + ' baris';
      };
      rd.readAsArrayBuffer(file);
    };
  }

  function gantiPassword() {
    modal('Ganti password admin', '<label class="f">Password baru (min. 8 karakter)<input type="password" name="baru" minlength="8" required autocomplete="new-password"></label>',
      { submit: 'Simpan', onSubmit: async function (f) { await R.call('gantiPassword', { baru: val(f, 'baru') }, true); R.toast('Password diganti'); } });
  }

  /* ---------- router ---------- */
  function render() {
    var h = (location.hash || '#beranda').slice(1).split('/');
    if (h[0] === 'dosen') return viewDosen();
    if (h[0] === 'pakar') return viewPakar();
    if (h[0] === 'kegiatan') return viewKegiatan(h[1] ? decodeURIComponent(h[1]) : null);
    if (h[0] === 'prodi' && h[1]) return viewProdi(decodeURIComponent(h[1]));
    if (h[0] === 'pengaturan') return viewPengaturan();
    if (h[0] === 'honor') return viewHonor();
    return viewBeranda();
  }
  async function route() {
    if (!loggedIn()) return renderLogin();
    document.body.classList.add('in');
    window.scrollTo(0, 0);
    if (!S.data) { var cached = fromSession(); if (cached && cached.pengaturan) { useSnap(cached); S.at = 0; } }
    if (!S.data) {
      var a = (location.hash || '#beranda').slice(1).split('/')[0];
      loading(['dosen', 'pakar', 'kegiatan', 'honor', 'pengaturan'].indexOf(a) >= 0 ? a : 'beranda');
      try { await refresh(); } catch (err) { return fail(err); }
    }
    render();
    // perbarui diam-diam kalau data sudah lebih dari 1 menit
    if (Date.now() - S.at > 60000) {
      var before = JSON.stringify(S.data);
      refresh().then(function () {
        var busyNow = document.querySelector('.modal') || (document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName));
        if (!busyNow && JSON.stringify(S.data) !== before) render();
      }).catch(function () {});
    }
  }
  window.addEventListener('hashchange', route);
  route();
})();
