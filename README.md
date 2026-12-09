# Repodi.

Aplikasi data 3 prodi S1 FKIP UT (PAI, TPEN, PFisika): jumlah tutor, rekap dosen, data pakar/narasumber, kegiatan, dan presensi peserta.

*Made by M Versions.*

## Halaman
- `index.html` — halaman admin (perlu password)
- `narasumber.html` — form data narasumber/pakar (publik)
- `presensi.html?k=ID` — form presensi peserta per kegiatan (publik; link diambil dari menu Kegiatan)

## Cara kerja
Tampilan ada di GitHub Pages. Data disimpan di Google Sheet milik admin, lewat Apps Script (`apps-script/Code.gs`).
Repo ini publik: **jangan pernah menaruh data, password, atau isi Sheet di sini.**

## Pengaturan
1. Apps Script: tempel `apps-script/Code.gs`, jalankan `setup()`, ganti `ADMIN_PASSWORD` di Script properties, lalu Deploy sebagai Web app (Execute as: Me, Who has access: Anyone).
2. Salin URL Web app ke `assets/config.js` (`API_URL`).
