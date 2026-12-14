// Repodi — honor narasumber/pakar: dipakai halaman admin dan halaman keuangan. Made by M Versions.
// ctx = { data: () => snap, write: (action, payload) => Promise (snap diterapkan), rerender: fn }
(function () {
  var R = window.Repodi, esc = R.esc;
  var MAKS = 2 * 1024 * 1024;
  var S = { tab: 'Belum', prodi: 'Semua', q: '' };
  var PCOL = [['#266C4E', '#E3F0E9'], ['#9A5B00', '#FCEFD6'], ['#1F5F8B', '#E4EEF7'], ['#6B3FA0', '#F0E9F8'], ['#0F6E6E', '#DFF1F0'], ['#8A3B12', '#FBE9E0']];
  var ctx = null, objUrl = null;

  function D() { return ctx.data(); }
  function prodiList() { return (D().pengaturan && D().pengaturan.prodi) || []; }
  function prodiInfo(k) { return prodiList().filter(function (p) { return p.kode === k; })[0] || {}; }
  function pc(k) { var i = prodiList().map(function (p) { return p.kode; }).indexOf(k); return PCOL[(i < 0 ? 0 : i) % PCOL.length]; }
  function pdot(k) { return '<i class="pdot" style="background:' + pc(k)[0] + '"></i>'; }
  function ptag(k) { var c = pc(k); return '<span class="ptag" style="color:' + c[0] + ';background:' + c[1] + '">' + esc(k) + '</span>'; }
  function today() { var n = new Date(); return n.getFullYear() + '-' + ('0' + (n.getMonth() + 1)).slice(-2) + '-' + ('0' + n.getDate()).slice(-2); }
  function namaOrang(o) { return o && o.nama ? [o.gelarDepan, o.nama].filter(Boolean).join(' ') + (o.gelarBelakang ? ', ' + o.gelarBelakang : '') : ''; }

  // satu baris = satu orang di satu kegiatan
  function baris() {
    var d = D(), keg = {};
    (d.kegiatan || []).forEach(function (k) { keg[k.id] = k; });
    return (d.terlibat || []).filter(function (l) { return keg[l.kegiatanId]; }).map(function (l) {
      var src = l.tipe === 'dosen' ? d.dosen : d.orang;
      var x = (src || []).filter(function (r) { return r.id === l.refId; })[0] || {};
      return { l: l, k: keg[l.kegiatanId], x: x, dosen: l.tipe === 'dosen',
        nama: l.tipe === 'dosen' ? (x.nama || '(dosen dihapus)') : (namaOrang(x) || '(data dihapus)'), bayar: l.honor === 'Dibayar' };
    });
  }
  function cocok(b) {
    if (S.prodi !== 'Semua' && b.k.prodi !== S.prodi) return false;
    var q = S.q.trim().toLowerCase();
    return !q || (b.nama + ' ' + b.k.judul + ' ' + (b.x.institusi || '')).toLowerCase().indexOf(q) >= 0;
  }

  function statusHtml(b) {
    var l = b.l;
    if (!b.bayar) return '<span class="pill warn">Belum dibayar</span>';
    var bukti = l.buktiId ? 'Bukti tersedia s.d. ' + esc(R.tgl((l.buktiSampai || '').slice(0, 10))) : (l.buktiSampai ? 'Bukti sudah dihapus' : '');
    return '<span class="hstat"><span class="pill ok">Dibayar ' + esc(R.tgl(l.honorTgl)) + '</span>' + (bukti ? '<span class="hint">' + bukti + '</span>' : '') + '</span>';
  }
  function rekHtml(b) {
    if (b.dosen) return '<span class="hint">Dosen UT' + (b.x.nip ? ' · NIP ' + esc(b.x.nip) : '') + '</span>';
    var x = b.x;
    if (!x.rekening) return '<span class="hint" style="color:var(--amber-ink);font-weight:600">Rekening belum diisi</span>';
    return '<span class="rek">' + esc(x.bank || 'Bank ?') + ' · <b>' + esc(x.rekening) + '</b>' + (x.namaRekening ? ' · a.n. ' + esc(x.namaRekening) : '') + '</span>';
  }
  function rowHtml(b) {
    var l = b.l, warn = !b.dosen && b.x.status && b.x.status !== 'Terverifikasi';
    var aksi = b.bayar
      ? (l.buktiId ? '<button type="button" class="btn sec sm" data-hb="' + esc(l.id) + '">Lihat bukti</button>' : '') + '<button type="button" class="btn link sm" data-hu="' + esc(l.id) + '">Ubah</button>'
      : '<button type="button" class="btn sm" data-hu="' + esc(l.id) + '">Tandai dibayar</button>';
    return '<div class="hrow"><div class="hwho"><button type="button" class="hname" data-ho="' + esc(l.id) + '">' + esc(b.nama) + '</button>' +
      '<span class="hint">' + esc(l.peran) + (b.dosen ? '' : (b.x.institusi ? ' · ' + esc(b.x.institusi) : '')) + '</span>' + rekHtml(b) +
      (warn ? '<span class="pill warn" style="align-self:flex-start">Data belum diverifikasi admin</span>' : '') + '</div>' +
      '<div class="hside">' + statusHtml(b) + '<span class="hact">' + aksi + '</span></div></div>';
  }

  function render(el, c) {
    ctx = c;
    var semua = baris().filter(cocok);
    var nBelum = semua.filter(function (b) { return !b.bayar; }).length, nSudah = semua.length - nBelum;
    var list = semua.filter(function (b) { return S.tab === 'Semua' || (S.tab === 'Belum' ? !b.bayar : b.bayar); });
    var grup = [], byK = {};
    list.forEach(function (b) { if (!byK[b.k.id]) { byK[b.k.id] = { k: b.k, rows: [] }; grup.push(byK[b.k.id]); } byK[b.k.id].rows.push(b); });
    grup.sort(function (a, b) { return a.k.tanggal < b.k.tanggal ? 1 : -1; });
    var aktif = prodiList().filter(function (p) { return p.aktif; }).map(function (p) { return p.kode; });
    if (S.prodi !== 'Semua' && aktif.indexOf(S.prodi) < 0) aktif.push(S.prodi);
    var tabs = [['Belum', 'Belum dibayar', nBelum], ['Sudah', 'Sudah dibayar', nSudah], ['Semua', 'Semua', semua.length]];

    var html = '<div class="phead"><div class="pt"><h1>Honor narasumber &amp; pakar</h1><span class="s">' + nBelum + ' belum dibayar · ' + nSudah + ' sudah dibayar</span></div>' +
      '<div class="pa"><button type="button" class="btn sec" id="hEx">Export Excel</button></div></div>' +
      '<div class="seg seg3" role="tablist">' + tabs.map(function (t) { return '<button type="button" role="tab" aria-selected="' + (S.tab === t[0]) + '" class="' + (S.tab === t[0] ? 'on' : '') + '" data-ht="' + t[0] + '">' + t[1] + ' <span class="cnt">' + t[2] + '</span></button>'; }).join('') + '</div>' +
      '<div class="toolbar"><div class="chips" id="hP">' + ['Semua'].concat(aktif).map(function (p) { return '<button type="button" class="chip' + (S.prodi === p ? ' on' : '') + '" data-hp="' + esc(p) + '">' + (p === 'Semua' ? '' : pdot(p)) + esc(p) + '</button>'; }).join('') + '</div>' +
      '<label class="search"><span class="sr">Cari nama atau kegiatan</span><input id="hQ" type="search" placeholder="Cari nama atau kegiatan" value="' + esc(S.q) + '"></label></div>' +
      '<p class="hnote">Bukti transfer disimpan 7 hari, lalu dihapus otomatis. Status "Dibayar" dan tanggalnya tetap tercatat.</p>';
    if (!grup.length) {
      html += '<div class="empty">' + (!baris().length ? 'Belum ada narasumber atau pakar yang dicatat di kegiatan.' : S.tab === 'Belum' && !S.q && S.prodi === 'Semua' ? 'Semua honor sudah dibayar.' : 'Tidak ada data yang cocok.') + '</div>';
    } else {
      html += grup.map(function (g) {
        var k = g.k, p = (k.tanggal || '').split('-'), info = prodiInfo(k.prodi);
        var all = baris().filter(function (b) { return b.k.id === k.id; }), dib = all.filter(function (b) { return b.bayar; }).length;
        return '<section class="card listpanel hgrp"><div class="hhead"><span class="date"><b>' + (+p[2] || '?') + '</b><small>' + esc((R.BULAN[+p[1] - 1] || '').toUpperCase()) + '</small></span>' +
          '<span class="lmain"><b>' + esc(k.judul) + '</b><span class="lmeta">' + ptag(k.prodi) + '<span>' + esc(R.tgl(k.tanggal)) + '</span>' +
          '<span>' + (info.kaprodi ? 'Kaprodi: ' + esc(info.kaprodi) : 'Kaprodi belum diisi') + '</span></span></span>' +
          '<span class="hint" style="white-space:nowrap">' + dib + '/' + all.length + ' dibayar</span></div>' +
          g.rows.map(rowHtml).join('') + '</section>';
      }).join('');
    }
    el.innerHTML = html;

    el.querySelectorAll('[data-ht]').forEach(function (b) { b.onclick = function () { S.tab = b.getAttribute('data-ht'); render(el, ctx); }; });
    el.querySelectorAll('[data-hp]').forEach(function (b) { b.onclick = function () { S.prodi = b.getAttribute('data-hp'); render(el, ctx); }; });
    var qi = el.querySelector('#hQ');
    qi.oninput = function () { S.q = qi.value; var pos = qi.selectionStart; render(el, ctx); var n = el.querySelector('#hQ'); n.focus(); n.setSelectionRange(pos, pos); };
    el.querySelectorAll('[data-hu]').forEach(function (b) { b.onclick = function () { bayarModal(b.getAttribute('data-hu'), ctx); }; });
    el.querySelectorAll('[data-hb]').forEach(function (b) { b.onclick = function () { lihatBukti(b.getAttribute('data-hb'), b); }; });
    el.querySelectorAll('[data-ho]').forEach(function (b) { b.onclick = function () { detailOrang(b.getAttribute('data-ho')); }; });
    el.querySelector('#hEx').onclick = exportHonor;
  }

  function cari(id) { return baris().filter(function (b) { return b.l.id === id; })[0]; }

  function ringkas(b) {
    return '<div class="hsum"><b>' + esc(b.nama) + '</b><span class="hint">' + esc(b.l.peran) + ' · ' + esc(b.k.judul) + ' (' + esc(R.tgl(b.k.tanggal)) + ')</span>' + rekHtml(b) + '</div>';
  }

  // foto besar diperkecil dulu supaya di bawah 2 MB dan hemat penyimpanan
  function bacaFile(file) {
    return new Promise(function (resolve, reject) {
      var ok = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
      if (ok.indexOf(file.type) < 0) return reject(new Error('Pilih foto (JPG/PNG) atau PDF.'));
      var rd = new FileReader();
      rd.onerror = function () { reject(new Error('File tidak bisa dibaca.')); };
      rd.onload = function () {
        var url = rd.result;
        if (file.type === 'application/pdf' || file.size <= 900 * 1024) {
          if (file.size > MAKS) return reject(new Error('PDF maksimal 2 MB. Perkecil dulu file-nya.'));
          return resolve({ nama: file.name, mime: file.type, data: url.split(',')[1] });
        }
        var img = new Image();
        img.onerror = function () { reject(new Error('Foto tidak bisa dibaca.')); };
        img.onload = function () {
          var sc = Math.min(1, 1800 / Math.max(img.width, img.height));
          var cv = document.createElement('canvas'); cv.width = Math.round(img.width * sc); cv.height = Math.round(img.height * sc);
          var g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(img, 0, 0, cv.width, cv.height);
          var out = cv.toDataURL('image/jpeg', 0.82), data = out.split(',')[1];
          if (data.length * 0.75 > MAKS) return reject(new Error('Foto masih lebih dari 2 MB setelah diperkecil.'));
          resolve({ nama: file.name.replace(/\.\w+$/, '') + '.jpg', mime: 'image/jpeg', data: data });
        };
        img.src = url;
      };
      rd.readAsDataURL(file);
    });
  }

  function bayarModal(id, c) {
    if (c) ctx = c;
    var b = cari(id); if (!b) return R.toast('Data tidak ditemukan, muat ulang halaman', true);
    var l = b.l, ada = !!l.buktiId;
    var m = R.modal(b.bayar ? 'Ubah pembayaran honor' : 'Tandai honor dibayar',
      ringkas(b) + '<div class="formerr hidden" tabindex="-1"></div>' +
      '<label class="f">Tanggal bayar *<input type="date" name="tanggal" value="' + esc(l.honorTgl || today()) + '" required></label>' +
      '<label class="f">Bukti transfer' + (ada || b.bayar ? '' : ' *') + '<input type="file" name="bukti" accept="image/jpeg,image/png,image/webp,application/pdf">' +
      '<span class="hint">' + (ada ? 'Kosongkan kalau buktinya tidak diganti. ' : b.bayar ? 'Bukti lama sudah dihapus. Boleh upload lagi kalau perlu. ' : '') + 'Foto atau PDF, maksimal 2 MB. Disimpan 7 hari, lalu dihapus otomatis.</span></label>',
      { submit: b.bayar ? 'Simpan' : 'Tandai dibayar',
        extra: b.bayar ? '<button type="button" class="btn danger" data-hx style="margin-right:auto">Batalkan status dibayar</button>' : '',
        onSubmit: async function (f) {
          var tanggal = f.elements.tanggal.value, file = f.elements.bukti.files[0], err = {};
          if (!tanggal) err.tanggal = 'Isi tanggal bayar.';
          if (!file && !b.bayar) err.bukti = 'Upload bukti transfer dulu.';
          var data = null;
          if (file && !err.tanggal) { try { data = await bacaFile(file); } catch (e) { err.bukti = e.message; } }
          if (Object.keys(err).length) { R.showErrors(f, err); return true; }
          var btn = f.querySelector('[data-ok]'); btn.textContent = data ? 'Meng-upload…' : 'Menyimpan…';
          try { await ctx.write('honorSet', { id: l.id, tanggal: tanggal, file: data }); }
          catch (e2) { btn.textContent = b.bayar ? 'Simpan' : 'Tandai dibayar'; R.showErrors(f, {}, e2.message); return true; }
          R.toast(b.bayar ? 'Pembayaran diperbarui' : 'Ditandai dibayar'); ctx.rerender();
        } });
    R.watchErrors(m.el.querySelector('form'));
    var x = m.el.querySelector('[data-hx]');
    if (x) x.onclick = async function () {
      if (!confirm('Batalkan status dibayar untuk ' + b.nama + '? Bukti transfernya ikut dihapus.')) return;
      x.disabled = true;
      try { await ctx.write('honorBatal', { id: l.id }); m.close(); R.toast('Status dibayar dibatalkan'); ctx.rerender(); }
      catch (e) { x.disabled = false; R.toast(e.message, true); }
    };
  }

  async function lihatBukti(id, btn) {
    var b = cari(id); if (!b) return;
    if (btn) { btn.disabled = true; btn.textContent = 'Memuat…'; }
    try {
      var r = await R.call('buktiAmbil', { id: id }, true);
      var bin = atob(r.data), arr = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      if (objUrl) URL.revokeObjectURL(objUrl);
      objUrl = URL.createObjectURL(new Blob([arr], { type: r.mime }));
      var isi = /^image\//.test(r.mime) ? '<img class="bukti" src="' + objUrl + '" alt="Bukti transfer ' + esc(b.nama) + '">'
        : '<iframe class="bukti" src="' + objUrl + '" title="Bukti transfer ' + esc(b.nama) + '"></iframe>';
      R.modal('Bukti transfer', ringkas(b) + isi + '<span class="hint">Dibayar ' + esc(R.tgl(b.l.honorTgl)) + ' · tersedia sampai ' + esc(R.waktu(b.l.buktiSampai)) + '</span>',
        { wide: true, extra: '<a class="btn sec" href="' + objUrl + '" download="' + esc(r.nama || 'bukti') + '" style="margin-right:auto">Unduh</a>' });
    } catch (e) { R.toast(e.message, true); }
    finally { if (btn) { btn.disabled = false; btn.textContent = 'Lihat bukti'; } }
  }

  function detailOrang(id) {
    var b = cari(id); if (!b) return;
    var x = b.x;
    var kv = b.dosen ? [['Nama', x.nama], ['NIP', x.nip], ['Prodi', x.prodi]] :
      [['Nama', b.nama], ['NIK', x.nik], ['NIP/NIDN', x.nipNidn], ['Email', x.email], ['WhatsApp', x.wa], ['Institusi', x.institusi], ['Jabatan', x.jabatan],
       ['Bank', x.bank], ['No. rekening', x.rekening], ['Atas nama', x.namaRekening], ['Status data', x.status]];
    R.modal(b.nama, '<div class="kv">' + kv.map(function (r) { return '<span>' + esc(r[0]) + '</span>' + (r[1] ? '<span>' + esc(r[1]) + '</span>' : '<span style="color:var(--amber-ink);font-weight:600">Belum diisi</span>'); }).join('') + '</div>' +
      (x.cv ? '<a href="' + esc(x.cv) + '" target="_blank" rel="noopener" style="font-weight:700">Buka CV</a>' : '') +
      (b.dosen ? '<span class="hint">Data rekening dosen tidak dicatat di Repodi.</span>' : ''), {});
  }

  function exportHonor() {
    if (!window.XLSX) return R.toast('Komponen Excel belum termuat, coba lagi', true);
    var rows = baris().filter(function (b) { return S.prodi === 'Semua' || b.k.prodi === S.prodi; })
      .sort(function (a, b) { return a.k.tanggal < b.k.tanggal ? 1 : a.k.tanggal > b.k.tanggal ? -1 : 0; })
      .map(function (b) {
        var x = b.x;
        return { Kegiatan: b.k.judul, 'Tanggal kegiatan': b.k.tanggal, Prodi: b.k.prodi, Kaprodi: prodiInfo(b.k.prodi).kaprodi || '', Nama: b.nama, Peran: b.l.peran,
          Jenis: b.dosen ? 'Dosen' : 'Pakar/Narsum', NIK: b.dosen ? '' : x.nik, 'NIP/NIDN': b.dosen ? x.nip : x.nipNidn, Institusi: b.dosen ? 'Universitas Terbuka' : x.institusi,
          Bank: x.bank || '', 'No. rekening': x.rekening || '', 'Nama pemilik rekening': x.namaRekening || '',
          'Status honor': b.bayar ? 'Dibayar' : 'Belum dibayar', 'Tanggal bayar': b.l.honorTgl || '' };
      });
    if (!rows.length) return R.toast('Tidak ada data untuk diexport', true);
    var ws = XLSX.utils.json_to_sheet(rows);
    ws['!cols'] = Object.keys(rows[0]).map(function (k) { return { wch: Math.min(40, Math.max(k.length + 2, 12)) }; });
    var wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'Honor');
    XLSX.writeFile(wb, 'Honor narasumber' + (S.prodi !== 'Semua' ? ' ' + S.prodi : '') + '.xlsx');
  }

  // teks singkat status honor (dipakai di detail kegiatan admin)
  function label(l) { return l.honor === 'Dibayar' ? 'Honor dibayar ' + R.tgl(l.honorTgl) : 'Honor belum dibayar'; }

  window.Honor = { render: render, bayar: bayarModal, label: label };
})();
