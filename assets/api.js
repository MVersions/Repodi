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
  window.Repodi = { call: call, esc: esc, toast: toast, tgl: tgl, store: store, BULAN: BULAN, C: C };
})();
