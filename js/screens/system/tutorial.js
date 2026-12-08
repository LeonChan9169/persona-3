/* system/tutorial.js — TUTORIAL: tab pil + daftar kiri + penjelasan kanan. Isi ID saja (EN: nama tab). */
import { t, makeList } from './ui.js';

const TABS = [
  ['Dasar', 'Basics', [
    ['Cara menjelajah', 'Pilih satu menu di Pause Menu, lalu tekan Enter. Setiap menu membuka satu bagian portofolio. Tekan Esc untuk kembali satu tingkat.'],
    ['Isi tiap menu', 'SKILL = kemampuan, ITEM = tools, EQUIP = setup, PERSONA = karya, STATS = tentang saya, QUEST = pengalaman, SOCIAL LINK = kontak, CALENDAR = jadwal, SYSTEM = pengaturan.'],
  ]],
  ['Keyboard', 'Keyboard', [
    ['Memilih', 'Panah atas/bawah atau W/S memilih baris. Roda mouse juga bisa.'],
    ['Pindah tab dan halaman', 'Panah kiri/kanan atau Q/E untuk tombol L/R. Z dan X mengganti tab.'],
    ['Buka dan kembali', 'Enter atau Space membuka. Esc atau Backspace kembali. Klik kanan juga kembali.'],
  ]],
  ['Menu', 'Menu', [
    ['Mouse', 'Arahkan kursor ke baris untuk memilihnya, klik untuk membuka.'],
    ['Footer Command', 'Kanan bawah menampilkan panduan singkat dan tombol yang bisa dipakai di layar itu. Hint-nya bisa diklik.'],
  ]],
  ['Tips', 'Tips', [
    ['Menghubungi saya', 'Buka SOCIAL LINK untuk kontak, atau CALENDAR untuk melihat ketersediaan kerja.'],
    ['Layar', 'Situs ini dibuat untuk desktop. Gunakan laptop atau PC dan tekan F11 untuk layar penuh.'],
    ['Mengatur situs', 'Di CONFIG kamu bisa mematikan partikel dan blur, atau memakai kontras tinggi. Pengaturan tersimpan di browser.'],
  ]],
];

export function mount(host, ctx) {
  const E = ctx.esc;
  let tab = 0;
  host.innerHTML = `<div class="sy-ld"><div class="sy-ld__wm" aria-hidden="true">TUTORIAL</div>
    <div class="sy-tabs" role="tablist">${TABS.map((x, i) => `<button class="sy-pill" type="button" role="tab" data-t="${i}">${E(t(x[0], x[1]))}</button>`).join('')}</div>
    <div class="sy-bar"><i></i></div>
    <div class="sy-box"><ul class="sy-rows" role="listbox" aria-label="Tutorial"></ul></div>
    <article class="sy-desc sk" aria-live="polite"><div class="in"><h2></h2><p></p></div></article></div>`;
  const $ = (s) => host.querySelector(s);
  const pills = [...host.querySelectorAll('.sy-pill')];
  const rows = $('.sy-rows'), h2 = $('.sy-desc h2'), p = $('.sy-desc p');
  const list = makeList(rows, {
    rowH: 56, vis: 9, bar: $('.sy-bar'),
    onSel: (i) => { const it = TABS[tab][2][i]; h2.textContent = it[0]; p.textContent = it[1]; },
  });

  function go(n) {
    tab = (n + TABS.length) % TABS.length;
    pills.forEach((b, i) => b.setAttribute('aria-selected', String(i === tab)));
    rows.innerHTML = TABS[tab][2].map((x, i) => `<li class="sy-row sk" role="option" data-i="${i}"><span class="in">${E(x[0])}</span></li>`).join('');
    list.set(0);
  }
  $('.sy-tabs').addEventListener('click', (e) => {
    const b = e.target.closest('.sy-pill');
    if (b) go(Number(b.dataset.t));
  });
  go(0);

  return {
    guide: () => t('Panduan navigasi situs', 'How to navigate this site'),
    hints: () => [{ key: 'Z/X', label: 'Tab', action: 'tabNext' }, { key: 'Esc', label: 'Back', action: 'back' }],
    onAction(a) {
      switch (a) {
        case 'up': list.move(-1); return true;
        case 'down': list.move(1); return true;
        case 'tabPrev': case 'left': go(tab - 1); return true;
        case 'tabNext': case 'right': go(tab + 1); return true;
        default: return false;
      }
    },
    destroy() {},
  };
}
