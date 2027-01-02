// Tata letak baru: kartu profil berfoto dan menu melayang di bawah
(() => {
  const kelasEl = document.getElementById('kelas');
  const kartuSaya = kelasEl.querySelector('.profil');
  const foto = document.getElementById('inisial');
  layarHp.onchange = null;                     // profil tidak lagi pindah ke menu di HP
  kelasEl.querySelector('.kepala').append(kartuSaya);
  kartuSaya.prepend(foto);
  foto.onclick = null;                         // cukup klik kartunya

  const nav = kelasEl.querySelector('nav');
  nav.insertAdjacentHTML('beforeend', '<button type="button" id="bLain">Lain</button>');
  kelasEl.insertAdjacentHTML('beforeend', `<div id="menuLain" class="panel" hidden>
    <button type="button" data-lain="materi">📚 Materi</button>
    <button type="button" data-lain="anggota">👥 Anggota</button>
    <button type="button" data-lain="matkul">🎓 Mata Kuliah</button></div>`);
  const menu = document.getElementById('menuLain');
  document.addEventListener('click', e => {
    if (e.target.id === 'bLain') { menu.hidden = !menu.hidden; return; }
    const tujuan = e.target.dataset?.lain;
    menu.hidden = true;
    if (tujuan) bukaTab(tujuan);
  });

  document.head.insertAdjacentHTML('beforeend', `<style>
  body:has(#kelas:not([hidden])) #kelas {
    padding-bottom:108px;
    & .akun, & .merek, & #menuLain[hidden], & #bLain { display:none; }
    & .atas { position:fixed; z-index:15; left:50%; translate:-50% 0; bottom:calc(12px + env(safe-area-inset-bottom, 0px)); width:max-content; max-width:calc(100% - 20px); margin:0; padding:12px 16px; animation:none; }
    & nav { display:flex; flex-wrap:nowrap; gap:10px; overflow-x:auto; width:auto; padding:0 4px 4px 0; }
    & .kepala .profil { display:grid; grid-template-columns:auto 1fr; align-content:center; align-items:center; gap:4px 16px; padding:16px 24px; cursor:pointer; }
    & #inisial { grid-row:span 2; width:64px; height:64px; }
    & .kepala .profil .lencana { display:inline-block; justify-self:start; margin:0; }
    & #chat #pesanChat { height:calc(100dvh - 300px); }

    @media (max-width:600px) {
      & .atas { left:8px; right:8px; translate:none; width:auto; max-width:none; padding:8px; bottom:calc(8px + env(safe-area-inset-bottom, 0px)); }
      & nav { flex:1; width:100%; display:grid; grid-template-columns:repeat(5,minmax(0,1fr)); gap:7px; overflow:visible; padding:0 2px 3px 0; }
      & nav button, & #bLain { display:flex; flex-direction:column; align-items:center; justify-content:center; width:100%; height:58px; min-width:0; padding:0; font-size:.75rem; line-height:1.35; }
      & nav button::before { font-size:1.4rem; }
      & nav [data-tab="pengumuman"] { font-size:0; }
      & nav [data-tab="pengumuman"]::before { content:"📢"; }
      & nav [data-tab="pengumuman"]::after { content:"Info"; font-size:.75rem; }
      & nav [data-tab="tugas"]::before { content:"📝"; }
      & nav [data-tab="chat"]::before { content:"💬"; }
      & nav [data-tab="jadwal"]::before { content:"📅"; }
      & nav #bLain::before { content:"☰"; }
      & nav [data-tab="materi"], & nav [data-tab="anggota"], & nav [data-tab="matkul"] { display:none; }
      & .kepala .profil { padding:10px 14px; column-gap:12px; }
      & #inisial { width:46px; height:46px; }
      & #chat #pesanChat { height:calc(100dvh - 280px); }
      & #menuLain:not([hidden]) { position:fixed; z-index:16; right:10px; bottom:102px; display:grid; gap:10px; padding:14px; }
    }
  }
  body:has([data-tab="materi"][aria-pressed="true"], [data-tab="anggota"][aria-pressed="true"], [data-tab="matkul"][aria-pressed="true"]) #kelas nav #bLain { background:#ffce3a; color:#1a1a1a; }
  @media (max-width:600px) {
    /* sembunyikan menu saat keyboard dipakai */
    body:has(#kelas :is(input:not([type=checkbox], [type=file]), textarea):focus) #kelas .atas { display:none; }
  }
  </style>`);
})();
