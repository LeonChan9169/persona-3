# Portofolio Gaya Pause Menu Persona 3 Reload

Web portofolio statis untuk **desktop** (kanvas 1920×1080, minimum 1280×720) dengan gaya pause menu Persona 3 Reload: biru-cyan, serba miring, menu melengkung, transisi wipe putih.
HTML + CSS + JavaScript ES module murni. **Tanpa framework, tanpa build step.**

> Desain terinspirasi menu Persona 3 Reload. Situs ini bukan produk resmi. Semua aset (ikon, avatar, gambar OG, favicon) buatan sendiri; tidak ada aset, logo, font berlisensi, musik, atau SFX asli dari game.

---

## 1. Menjalankan di komputer sendiri

Situs memakai `fetch()` untuk membaca `data/portfolio.json` dan CSS `mask` untuk ikon, jadi **harus lewat server statis**. Jangan buka `index.html` langsung dari `file://`.

Pilih salah satu:

```bash
# Python (sudah ada di kebanyakan komputer)
cd portfolio
python3 -m http.server 8000
# buka http://localhost:8000
```

- VS Code: pasang ekstensi **Live Server**, klik kanan `index.html` → *Open with Live Server*.
- Node: `npx serve .`

Deep link ke layar tertentu: `http://localhost:8000/#/persona`, `#/skill`, `#/social`, `#/stats`, `#/item`, `#/equip`, `#/quest`, `#/calendar`, `#/system`.

## 2. Kontrol

| Aksi | Keyboard | Mouse |
| --- | --- | --- |
| Naik / turun | ↑ ↓ atau W S | Hover baris, scroll wheel |
| Pindah tab / halaman (L / R) | ← → atau Q E | Klik panah L / R |
| Konfirmasi / buka | Enter atau Space | Klik |
| Kembali / tutup | Esc atau Backspace | Klik kanan atau tombol Back |
| Ganti sub-tab | Z / X | Klik pil tab |

Tombol khusus per layar tampil di footer kanan-bawah (mis. `G` = Source di Persona, `C` = Salin di Social, `E` = Sort di Quest, `Y` = Info / Open for Work).

## 3. Mengganti isi (data/portfolio.json)

**Semua konten ada di satu file: `data/portfolio.json`.** Tidak ada teks portofolio yang ditulis langsung di kode. Setiap layar membaca kuncinya sendiri:

| Kunci | Layar | Catatan |
| --- | --- | --- |
| `profile` | Home, Stats, Skill, dll. | nama, peran, level, tagline, bio, foto, bar, atribut, pendidikan, `cv`, `status` |
| `party` | Stats | Opsional. Kosongkan `[]` bila tidak ada kolaborator/mentor |
| `projects` | Persona (Karya) | judul, kategori (maks 7 huruf), level 1–99, tahun, cover, fitur, teknologi, 5 skor, link live/repo |
| `skills` | Skill | kategori + item. Level item 0–10. **Isi jujur, jangan dilebihkan** |
| `social` | Social Link | platform, handle, rank 1–10, url, `copy` untuk Email/WhatsApp |
| `tools` | Item | tools per kategori, lama pakai (`years` atau `months`), `isNew` |
| `setups` | Equip | 5 slot per setup + `effect` (alasan memilih kombinasi) |
| `quests` | Quest (tab Pengalaman) | pengalaman kerja/magang/freelance/proyek |
| `achievements` | Quest (tab Sertifikat) | `locked: true` = target belajar, tampil sebagai `??????` |
| `timeline` | Calendar + Rewind | **Calendar** memakai `date` penuh `YYYY-MM-DD`. **Rewind** memakai `date` `YYYY-MM` dengan `type` `edu` atau `work`. Jangan beri entri Rewind tanggal lengkap (akan muncul di Calendar) |
| `availability` | Calendar | `open`, `from` (`YYYY-MM`), `cards` (maks 3). Tarif tidak ditampilkan |
| `glossary` | System → Dictionary | `term` + `desc` |

Aturan penting:

- **Ganti semua placeholder** yang masih berupa `[kurung siku]` (mis. `[NAMA]`, `[JUDUL PROYEK 1]`). Cari dengan pencarian `[` di `data/portfolio.json`.
- Hapus entri contoh yang tidak punya dasar (jangan mengarang pengalaman atau sertifikat).
- Tanggal event contoh di `timeline` (Des 2026 – Jan 2027) dan `availability.from` hanya contoh.
- Angka `profile.numbers` → "Sertifikat" dibaca dari JSON apa adanya; samakan dengan jumlah sertifikat yang benar-benar sudah *Earned*.
- Link kosong aman: tombol menampilkan "Link belum tersedia" dan tidak ada link rusak yang terbuka. Link placeholder yang mengandung `[` ditolak otomatis.
- Nomor telepon dan email hanya boleh ada di JSON, jangan di kode.

## 4. Menambah aset

| Aset | Letak | Catatan |
| --- | --- | --- |
| Foto/ilustrasi diri | `assets/img/me.png` | PNG latar bersih. Opsional pose lain: `profile.photoSkill`, `photoItem`, `photoEquip`, `photoQuest`, `photoConfig` |
| Screenshot proyek | `assets/img/projects/p01.png`, `p02.png`, … | Isi `projects[].cover`. Kompres: **≤ 400 KB per gambar** (WebP/PNG) |
| Ikon tools | `assets/img/icons/<nama>.svg` | Isi `icon` dengan nama file tanpa `.svg` (atau path `.svg`). Tersedia: `code`, `terminal`, `layers`, `database`, `branch` |
| Avatar sosial | `assets/img/social/<platform>.svg` | Glyph generik buatan sendiri, bukan logo resmi |
| CV | `assets/cv.pdf` | Tombol **System → Save Data → Unduh CV** redup ("CV belum tersedia") sampai file ini ada |
| Gambar OG | `assets/img/og.png` | 1200×630, generik. Ganti dengan versimu bila mau |
| Favicon | `assets/img/favicon.svg` | Buatan sendiri |

Bila foto atau cover tidak ada, layar tetap jalan memakai siluet/placeholder cadangan (konsol hanya mencatat 404 untuk file yang belum kamu taruh).

## 5. Deploy

Situs statis murni; folder `portfolio/` langsung di-publish apa adanya (tanpa build).

**Sebelum deploy, wajib:**

1. Ganti placeholder `[NAMA]` dll. di `data/portfolio.json`.
2. Di `index.html` ganti `[NAMA]` (title, `author`, `og:title`) dan `GANTI-DENGAN-DOMAIN-KAMU` (`og:url`, `og:image`) dengan domain asli. `og:image` harus URL **absolut** agar kartu pratinjau muncul di WhatsApp/LinkedIn/Facebook.
3. Taruh `assets/img/me.png`, screenshot proyek, dan `assets/cv.pdf`.
4. Uji sekali di Chrome, Edge, dan Firefox terbaru pada 1366×768 dan 1920×1080.

### GitHub Pages

1. Buat repo, upload seluruh isi folder `portfolio/` ke root repo (ada `.nojekyll`).
2. *Settings → Pages → Build and deployment → Source: Deploy from a branch* → pilih `main` dan `/ (root)`.
3. Situs aktif di `https://<username>.github.io/<repo>/`. Seluruh path di situs ini relatif, jadi aman di subfolder repo.

### Netlify

1. *Add new site → Deploy manually*, seret folder `portfolio/` (atau hubungkan repo).
2. Build command: kosong. Publish directory: `.` (root).

### Cloudflare Pages

1. *Workers & Pages → Create → Pages → Upload assets* (atau hubungkan repo).
2. Framework preset: *None*. Build command: kosong. Output directory: `/`.

## 6. Struktur file

```
portfolio/
  index.html
  README.md  point.md  .nojekyll
  css/    base.css  menu.css  transitions.css  screen-<nama>.css (persona, skill, social, stats, item, equip, quest, calendar, system)
  js/     main.js  router.js  input.js  stage.js  data.js  particles.js
          screens/  persona.js skill.js social.js stats.js item.js equip.js quest.js calendar.js system.js
                    system/  ui.js tutorial.js config.js dictionary.js rewind.js
  data/   portfolio.json
  assets/ img/ (me.png, og.png, favicon.svg, icons/, social/, projects/)  fonts/  audio/  cv.pdf
```

Design token (warna, font, skew, easing) ada di `:root` pada `css/base.css`. Font memakai Kanit (display) dan Exo 2 (UI) dari Google Fonts dengan fallback (`Impact`/`Arial Black`, `Segoe UI`/`Arial`); situs tetap terbaca bila Google Fonts gagal dimuat.

## 7. Pengaturan pengunjung (System → Config)

Disimpan di `localStorage` (`p3.config`), semua baca/tulis dibungkus `try/catch` sehingga situs tetap jalan bila penyimpanan diblokir: bahasa (ID/EN, saat ini hanya UI System), suara (default **mati**; belum ada file audio), partikel, blur latar, kontras tinggi. Layar terakhir disimpan di `p3.last` untuk **Load Data**.

## 8. Batasan yang diketahui

- Hanya desktop. Di bawah 1024 px lebar tampil pesan "Situs ini dibuat untuk desktop".
- Opsi bahasa Inggris baru mencakup UI layar System; isi layar lain masih Bahasa Indonesia (fungsi `t(id, en)` di `js/screens/system/ui.js` siap dipakai untuk memperluas).
- `audio.js` belum ada; tombol mute/volume hanya menyimpan pengaturan.
- Pengujian otomatis memakai Chromium (Playwright). Firefox/Edge, pembaca layar sungguhan, dan font Kanit/Exo 2 asli belum diuji di lingkungan pengembangan; cek manual sebelum deploy.
