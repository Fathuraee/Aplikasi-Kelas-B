// Profil: lihat, edit, dan pengaturan
let urlFoto = {}, urlSampul = {}, orangProfil = {}, lihatNim;
const pakaiTema = tema => document.documentElement.dataset.tema = tema;
pakaiTema(localStorage.getItem('tema') || 'terang');

const halaman = document.createElement('section');
halaman.id = 'profilHalaman';
halaman.className = 'panel';
halaman.hidden = true;
halaman.innerHTML = `
  <div id="lihat">
    <div class="sampul"></div>
    <div class="isi-profil">
      <div class="atas-profil"><div id="fotoBesar" class="bulat"></div>
        <div><button id="bEdit" type="button" class="pil">Edit profil</button> <button id="bAtur" type="button" class="pil">⚙ Pengaturan</button><button id="bBalik" type="button" class="pil">← Anggota</button></div></div>
      <h2 id="pNama"></h2><small id="pSub"></small><span id="pPeran" class="lencana"></span>
      <p id="pBio"></p><div id="pInfo"></div><p id="pStat"></p>
    </div>
  </div>
  <form id="formEdit" hidden>
    <div class="bilah"><button type="button" class="batal">Batalkan</button><b>Edit profil</b><button id="bSelesai" class="pil kuning">Selesai</button></div>
    <label class="sampul" aria-label="Ganti sampul">📷<input id="fSampul" type="file" accept="image/*" hidden></label>
    <label class="bulat foto-edit" aria-label="Ganti foto">📷<input id="fFoto" type="file" accept="image/*" hidden></label>
    <div class="baris-edit"><b>Nama</b><span id="eNama"></span></div>
    <label class="baris-edit"><b>Panggilan</b><input id="ePanggilan" maxlength="30" placeholder="Tambahkan nama panggilan"></label>
    <label class="baris-edit"><b>Bio</b><textarea id="eBio" rows="3" maxlength="160" placeholder="Tambahkan bio"></textarea></label>
    <label class="baris-edit"><b>Lokasi</b><input id="eLokasi" maxlength="60" placeholder="Tambahkan lokasi"></label>
    <label class="baris-edit"><b>Tautan</b><input id="eTautan" type="url" maxlength="200" placeholder="https://"></label>
    <label class="baris-edit"><b>Tanggal lahir</b><input id="eLahir" type="date"></label>
  </form>
  <div id="atur" hidden>
    <div class="bilah"><button type="button" class="batal">← Kembali</button><b>Pengaturan</b><span></span></div>
    <div class="isi-profil">
      <h3>Tampilan</h3><button id="tema" type="button"></button>
      <h3>Notifikasi</h3><button id="bNotif" type="button"></button>
      <h3>Keamanan</h3>
      <form id="formSandi"><label for="sandiBaru">Password baru (minimal 8 karakter)</label><input id="sandiBaru" type="password" minlength="8" autocomplete="new-password" required><button>Ganti password</button></form>
      <h3>Akun</h3><button id="bKeluar" type="button" class="hapus">Keluar</button>
    </div>
  </div>`;
document.querySelector('.isian').before(halaman);
const q = s => halaman.querySelector(s);
const el = id => document.getElementById(id);

const inisial = nama => nama.split(' ').slice(0, 2).map(k => k[0]).join('');
function latar(el, url) {
  el.style.backgroundImage = url ? 'url("' + url + '")' : '';
  el.style.backgroundSize = 'cover';
  el.style.backgroundPosition = 'center';
}
function tampilFoto(el, nim, cadangan) {
  el.textContent = urlFoto[nim] ? '' : cadangan;
  latar(el, urlFoto[nim]);
}

async function muatProfil() {
  const { data, error } = await sb.from('anggota').select('nim, nama, pj_kelas, foto, sampul, bio, panggilan, lokasi, tautan, lahir');
  if (galat(error)) return false;
  orangProfil = Object.fromEntries(data.map(o => [o.nim, o]));
  const jalur = data.flatMap(o => [o.foto, o.sampul]).filter(Boolean);
  const { data: tautan } = jalur.length ? await sb.storage.from('foto').createSignedUrls(jalur, 3600) : { data: [] };
  const url = j => tautan?.find(t => t.path === j)?.signedUrl;
  data.forEach(o => { urlFoto[o.nim] = url(o.foto); urlSampul[o.nim] = url(o.sampul); });
  tampilFoto($('inisial'), diriku.nim, inisial(diriku.nama));
  return true;
}

function mode(nama) {
  ['lihat', 'formEdit', 'atur'].forEach(id => $(id).hidden = id !== nama);
}

async function tampilProfil() {
  mode('lihat');
  if (!await muatProfil() || tab !== 'profil') return;
  const o = orangProfil[lihatNim], sendiri = lihatNim === diriku.nim;
  if (!o) return;
  latar(q('#lihat .sampul'), urlSampul[o.nim]);
  tampilFoto($('fotoBesar'), o.nim, inisial(o.nama));
  $('pNama').textContent = o.nama;
  $('pSub').textContent = (o.panggilan ? '@' + o.panggilan + ' · ' : '') + o.nim;
  $('pPeran').textContent = peran(o).join(', ') || 'Anggota';
  $('pBio').textContent = o.bio || '';
  $('bEdit').hidden = $('bAtur').hidden = !sendiri;
  $('bBalik').hidden = sendiri;

  const info = [];
  if (o.lokasi) info.push(buat('span', '📍 ' + o.lokasi));
  if (o.tautan && /^https?:\/\//i.test(o.tautan)) {
    const a = buat('a', '🔗 ' + o.tautan.replace(/^https?:\/\//i, ''));
    a.href = o.tautan; a.target = '_blank'; a.rel = 'noopener';
    info.push(a);
  }
  if (o.lahir) info.push(buat('span', '🎂 ' + new Date(o.lahir + 'T00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'long' })));
  $('pStat').textContent = '';
  if (sendiri) {
    const { data: { session } } = await sb.auth.getSession();
    info.push(buat('span', '📅 Bergabung ' + new Date(session.user.created_at).toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })));
    const [t, s] = await Promise.all([
      sb.from('postingan').select('id').eq('jenis', 'tugas').eq('terbit', true),
      sb.from('tugas_selesai').select('postingan_id')
    ]);
    if (!t.error && !s.error) {
      const beres = t.data.filter(x => s.data.some(y => y.postingan_id === x.id)).length;
      $('pStat').textContent = '✅ ' + beres + ' tugas selesai · ⏳ ' + (t.data.length - beres) + ' belum';
    }
  }
  $('pInfo').replaceChildren(...info);
}

const tabSebelumnya = bukaTab;
bukaTab = nama => {
  const profil = nama === 'profil';
  halaman.hidden = !profil;
  document.querySelector('#kelas .kepala').hidden = profil;
  if (!profil) return tabSebelumnya(nama);
  tabSebelumnya('anggota');          // menutup chat, jadwal, dan formulir lain
  tab = 'profil';
  $('tambah').hidden = document.querySelector('.isian').hidden = true;
  document.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-pressed', 'false'));
  tampilProfil();
};
const bukaProfil = nim => { lihatNim = nim; bukaTab('profil'); scrollTo(0, 0); };

// ----- Edit profil -----
let pilihan = {};
el('bEdit').onclick = () => {
  const o = orangProfil[diriku.nim];
  pilihan = {};
  $('formEdit').reset();
  $('eNama').textContent = o.nama;
  $('ePanggilan').value = o.panggilan || '';
  $('eBio').value = o.bio || '';
  $('eLokasi').value = o.lokasi || '';
  $('eTautan').value = o.tautan || '';
  $('eLahir').value = o.lahir || '';
  latar(q('#formEdit .sampul'), urlSampul[o.nim]);
  latar(q('.foto-edit'), urlFoto[o.nim]);
  mode('formEdit');
};

// potong tengah sesuai ukuran, lalu jadikan JPEG
async function potong(file, lebar, tinggi) {
  const g = await createImageBitmap(file);
  const skala = Math.max(lebar / g.width, tinggi / g.height);
  const kanvas = document.createElement('canvas');
  kanvas.width = lebar; kanvas.height = tinggi;
  kanvas.getContext('2d').drawImage(g, (lebar - g.width * skala) / 2, (tinggi - g.height * skala) / 2, g.width * skala, g.height * skala);
  return new Promise(r => kanvas.toBlob(r, 'image/jpeg', .85));
}
[['#fFoto', 'foto', 400, 400, '.foto-edit'], ['#fSampul', 'sampul', 1200, 400, '#formEdit .sampul']].forEach(([input, kolom, l, t, kotak]) => {
  q(input).onchange = async e => {
    if (!e.target.files[0]) return;
    pilihan[kolom] = await potong(e.target.files[0], l, t);
    latar(q(kotak), URL.createObjectURL(pilihan[kolom]));
  };
});

el('formEdit').onsubmit = async e => {
  e.preventDefault();
  $('bSelesai').disabled = true;
  const lama = orangProfil[diriku.nim];
  const isi = id => $(id).value.trim() || null;
  const d = { foto: lama.foto, sampul: lama.sampul, panggilan: isi('ePanggilan'), bio: isi('eBio'), lokasi: isi('eLokasi'), tautan: isi('eTautan'), lahir: isi('eLahir') };
  const { data: { session } } = await sb.auth.getSession();
  let gagal;
  for (const [kolom, blob] of Object.entries(pilihan)) {
    const jalur = session.user.id + '/' + kolom + '-' + Date.now() + '.jpg';
    const { error } = await sb.storage.from('foto').upload(jalur, blob, { contentType: 'image/jpeg' });
    if (error) { gagal = error; break; }
    d[kolom] = jalur;
  }
  if (!gagal) gagal = (await sb.rpc('simpan_profil', { d })).error;
  $('bSelesai').disabled = false;
  if (galat(gagal)) return;
  const usang = Object.keys(pilihan).map(k => lama[k]).filter(Boolean);
  if (usang.length) await sb.storage.from('foto').remove(usang);
  kabari('Profil disimpan.');
  tampilProfil();
};

// ----- Pengaturan -----
halaman.querySelectorAll('.batal').forEach(b => b.onclick = () => mode('lihat'));
const labelPengaturan = () => {
  $('tema').textContent = document.documentElement.dataset.tema === 'gelap' ? '☀️ Pakai tema terang' : '🌙 Pakai tema gelap';
  const izin = window.Notification?.permission;
  $('bNotif').textContent = izin === 'granted' ? '🔔 Notifikasi aktif' : izin === 'denied' ? '🔕 Diblokir, ubah di setelan browser' : izin ? '🔔 Aktifkan notifikasi' : 'Tidak didukung browser ini';
  $('bNotif').disabled = izin !== 'default';
};
el('bAtur').onclick = () => { labelPengaturan(); mode('atur'); };
el('tema').onclick = () => {
  const baru = document.documentElement.dataset.tema === 'gelap' ? 'terang' : 'gelap';
  pakaiTema(baru);
  localStorage.setItem('tema', baru);
  labelPengaturan();
};
el('bNotif').onclick = async () => { await Notification.requestPermission(); labelPengaturan(); };
el('bKeluar').onclick = () => $('keluar').click();
el('formSandi').onsubmit = async e => {
  e.preventDefault();
  const { error } = await sb.auth.updateUser({ password: $('sandiBaru').value });
  if (galat(error)) return;
  e.target.reset();
  kabari('Password sudah diganti.');
};
el('bBalik').onclick = () => bukaTab('anggota');

// ----- Pintu masuk ke profil -----
const bulatan = el('inisial');
bulatan.title = 'Profil saya';
bulatan.tabIndex = 0;
bulatan.setAttribute('role', 'button');
bulatan.onclick = () => bukaProfil(diriku.nim);
bulatan.onkeydown = e => { if (e.key === 'Enter') bulatan.click(); };
document.querySelector('#kelas .profil').onclick = () => bukaProfil(diriku.nim);

const kartuOrangAsli = kartuOrang;
kartuOrang = o => {
  const li = kartuOrangAsli(o);
  const ikonOrang = li.querySelector('.ikon2');
  if (urlFoto[o.nim]) {
    ikonOrang.replaceChildren();
    latar(ikonOrang, urlFoto[o.nim]);
  }
  const baris = li.querySelector('.baris');
  baris.style.cursor = 'pointer';
  baris.title = 'Lihat profil';
  baris.onclick = () => bukaProfil(o.nim);
  const kodeEl = baris.querySelector('small');
  if (kodeEl) kodeEl.onclick = e => e.stopPropagation();
  return li;
};

const mulaiSebelumnya = mulaiPostingan;
mulaiPostingan = (...data) => { mulaiSebelumnya(...data); muatProfil(); };
