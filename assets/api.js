// Repodi — penghubung ke Apps Script. Made by M Versions.
(function () {
  var C = window.REPODI_CONFIG || {};
  function store(k, v) {
    try { if (v === undefined) return sessionStorage.getItem(k); if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch (e) { return null; }
  }
  async function call(action, payload, withToken) {
    if (!C.API_URL || C.API_URL.indexOf('http') !== 0) throw new Error('API_URL belum diisi di assets/config.js');
    var body = Object.assign({ action: action }, payload || {});
    if (withToken) body.token = store('repodi_token');
    var res = await fetch(C.API_URL, { method: 'POST', body: JSON.stringify(body) }); // text/plain: tanpa preflight
    var json;
    try { json = await res.json(); } catch (e) { throw new Error('Server tidak merespons dengan benar. Cek URL Web App.'); }
    if (json && json.auth === false) { store('repodi_token', null); if (window.onRepodiLogout) window.onRepodiLogout(); }
    if (!json.ok) throw new Error(json.error || 'Gagal.');
    return json;
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }
  function toast(msg, err) {
    var t = document.createElement('div');
    t.className = 'toast' + (err ? ' err' : '');
    t.setAttribute('role', 'status');
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, err ? 4500 : 2600);
  }
  var BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  var HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  function tgl(s, panjang) {
    if (!/^\d{4}-\d{2}-\d{2}/.test(s || '')) return s || '';
    var p = s.split('-'), d = new Date(+p[0], +p[1] - 1, +p[2]);
    var t = (+p[2]) + ' ' + BULAN[+p[1] - 1] + ' ' + p[0];
    return panjang ? HARI[d.getDay()] + ', ' + t : t;
  }
  // Pesan error di dekat kolomnya. errors: { namaKolom: 'pesan' }
  function clearErrors(form) {
    form.querySelectorAll('.ferr').forEach(function (e) { e.remove(); });
    form.querySelectorAll('[aria-invalid]').forEach(function (e) { e.removeAttribute('aria-invalid'); e.removeAttribute('aria-describedby'); });
    var box = form.querySelector('.formerr'); if (box) { box.textContent = ''; box.classList.add('hidden'); }
  }
  function showErrors(form, errors, umum) {
    clearErrors(form);
    var first = null;
    Array.prototype.forEach.call(form.elements, function (el) {
      var n = el.name; if (!n || !errors[n] || el.getAttribute('aria-invalid')) return;
      var group = el.type === 'radio' ? form.querySelectorAll('[name="' + n + '"]') : [el];
      var host = el.type === 'radio' ? (form.querySelector('[data-group="' + n + '"]') || el.closest('[role=radiogroup]')) : el.closest('label') || el.parentNode;
      if (host.querySelector('.ferr')) return;
      var id = 'err-' + n, m = document.createElement('span');
      m.className = 'ferr'; m.id = id; m.textContent = errors[n];
      host.appendChild(m);
      Array.prototype.forEach.call(group, function (g) { g.setAttribute('aria-invalid', 'true'); g.setAttribute('aria-describedby', id); });
      if (!first) first = el;
    });
    var box = form.querySelector('.formerr');
    var jumlah = Object.keys(errors).length;
    if (box && (umum || jumlah)) {
      box.textContent = umum || (jumlah === 1 ? 'Ada 1 kolom yang perlu diperbaiki.' : 'Ada ' + jumlah + ' kolom yang perlu diperbaiki.');
      box.classList.remove('hidden');
    }
    if (first) { first.focus(); first.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
    else if (box && umum) box.focus();
  }
  function watchErrors(form) {
    form.addEventListener('input', function (e) {
      var el = e.target, n = el.name; if (!n || !el.getAttribute('aria-invalid')) return;
      form.querySelectorAll('[name="' + n + '"]').forEach(function (g) { g.removeAttribute('aria-invalid'); g.removeAttribute('aria-describedby'); });
      var m = form.querySelector('#err-' + n); if (m) m.remove();
      if (!form.querySelector('[aria-invalid]')) { var box = form.querySelector('.formerr'); if (box) box.classList.add('hidden'); }
    });
  }
  var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  function waktu(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}))?/.exec(s || '');
    if (!m) return s || '';
    return (+m[3]) + ' ' + BULAN[+m[2] - 1] + ' ' + m[1] + (m[4] ? ', ' + m[4] + '.' + m[5] : '');
  }
  window.Repodi = { waktu: waktu, showErrors: showErrors, clearErrors: clearErrors, watchErrors: watchErrors, EMAIL: EMAIL, call: call, esc: esc, toast: toast, tgl: tgl, store: store, BULAN: BULAN, C: C };
})();
