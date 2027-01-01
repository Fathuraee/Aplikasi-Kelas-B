// Halaman profil: foto, bio, tema, dan ganti password
let urlFoto = {}, bioOrang = {};
const pakaiTema = tema => document.documentElement.dataset.tema = tema;
pakaiTema(localStorage.getItem('tema') || 'terang');

const halaman = document.createElement('section');
halaman.id = 'profilHalaman';
halaman.className = 'panel';
halaman.hidden = true;
halaman.innerHTML = `
  <div class="sampul"></div>
  <div class="isi-profil">
    <div id="fotoBesar" class="bulat"></div>
    <label class="tombol-foto">Ganti foto<input id="fFoto" type="file" accept="image/*" hidden></label>
    <h2 id="pNama"></h2><div id="pNim"></div><span id="pPeran" class="lencana"></span>
    <form id="formBio"><label for="fBio">Bio</label><input id="fBio" maxlength="160" placeholder="Ceritakan sedikit tentangmu"><button class="kuning">Simpan bio</button></form>
    <h3>Pengaturan</h3>
    <button id="tema" type="button"></button>
    <form id="formSandi"><label for="sandiBaru">Password baru (minimal 8 karakter)</label><input id="sandiBaru" type="password" minlength="8" autocomplete="new-password" required><button>Ganti password</button></form>
  </div>`;
document.querySelector('.isian').before(halaman);

function tampilFoto(el, nim, cadangan) {
  el.textContent = urlFoto[nim] ? '' : cadangan;
  el.style.backgroundImage = urlFoto[nim] ? 'url("' + urlFoto[nim] + '")' : '';
  el.style.backgroundSize = 'cover';
}
const inisialku = () => diriku.nama.split(' ').slice(0, 2).map(k => k[0]).join('');
function segarkanFoto() {
  tampilFoto($('inisial'), diriku.nim, inisialku());
  tampilFoto($('fotoBesar'), diriku.nim, inisialku());
}

async function muatFoto() {
  const { data, error } = await sb.from('anggota').select('nim, foto, bio');
  if (error) return;
  bioOrang = Object.fromEntries(data.map(o => [o.nim, o]));
  const jalur = data.map(o => o.foto).filter(Boolean);
  const { data: tautan } = jalur.length ? await sb.storage.from('foto').createSignedUrls(jalur, 3600) : { data: [] };
  urlFoto = Object.fromEntries(data.map(o => [o.nim, tautan?.find(t => t.path === o.foto)?.signedUrl]));
  segarkanFoto();
}

const tabSebelumnya = bukaTab;
bukaTab = async nama => {
  const profil = nama === 'profil';
  halaman.hidden = !profil;
  document.querySelector('#kelas .kepala').hidden = profil;
  if (!profil) return tabSebelumnya(nama);
  tabSebelumnya('anggota');          // menutup chat, jadwal, dan formulir lain
  tab = 'profil';
  $('tambah').hidden = document.querySelector('.isian').hidden = true;
  document.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-pressed', 'false'));
  $('pNama').textContent = diriku.nama;
  $('pNim').textContent = diriku.nim;
  $('pPeran').textContent = peran(diriku).join(', ') || 'Anggota';
  await muatFoto();
  $('fBio').value = bioOrang[diriku.nim]?.bio || '';
};

async function simpanProfil(foto, bio, pesan) {
  const { error } = await sb.rpc('atur_profil', { p_foto: foto, p_bio: bio });
  if (galat(error)) return false;
  kabari(pesan);
  await muatFoto();
  return true;
}

halaman.querySelector('#fFoto').onchange = async e => {
  const file = e.target.files[0];
  if (!file) return;
  // potong jadi persegi 400 x 400 supaya ringan
  const gambarAsli = await createImageBitmap(file);
  const sisi = Math.min(gambarAsli.width, gambarAsli.height);
  const kanvas = document.createElement('canvas');
  kanvas.width = kanvas.height = 400;
  kanvas.getContext('2d').drawImage(gambarAsli, (gambarAsli.width - sisi) / 2, (gambarAsli.height - sisi) / 2, sisi, sisi, 0, 0, 400, 400);
  const blob = await new Promise(r => kanvas.toBlob(r, 'image/jpeg', .85));
  const { data: { user } } = await sb.auth.getUser();
  const jalur = user.id + '/' + Date.now() + '.jpg';
  const { error } = await sb.storage.from('foto').upload(jalur, blob, { contentType: 'image/jpeg' });
  if (galat(error)) return;
  const lama = bioOrang[diriku.nim]?.foto;
  if (await simpanProfil(jalur, bioOrang[diriku.nim]?.bio || null, 'Foto profil disimpan.') && lama) {
    await sb.storage.from('foto').remove([lama]);
  }
  e.target.value = '';
};

halaman.querySelector('#formBio').onsubmit = e => {
  e.preventDefault();
  simpanProfil(bioOrang[diriku.nim]?.foto || null, $('fBio').value.trim() || null, 'Bio disimpan.');
};

halaman.querySelector('#formSandi').onsubmit = async e => {
  e.preventDefault();
  const { error } = await sb.auth.updateUser({ password: $('sandiBaru').value });
  if (galat(error)) return;
  e.target.reset();
  kabari('Password sudah diganti.');
};

const tombolTema = halaman.querySelector('#tema');
const labelTema = () => tombolTema.textContent = document.documentElement.dataset.tema === 'gelap' ? '☀️ Pakai tema terang' : '🌙 Pakai tema gelap';
tombolTema.onclick = () => {
  const baru = document.documentElement.dataset.tema === 'gelap' ? 'terang' : 'gelap';
  pakaiTema(baru);
  localStorage.setItem('tema', baru);
  labelTema();
};
labelTema();

const bulatan = document.getElementById('inisial');
bulatan.title = 'Profil saya';
bulatan.tabIndex = 0;
bulatan.setAttribute('role', 'button');
bulatan.onclick = () => bukaTab('profil');
bulatan.onkeydown = e => { if (e.key === 'Enter') bukaTab('profil'); };
document.querySelector('#kelas .profil').onclick = () => bukaTab('profil');

// Foto dan bio teman tampil di tab Anggota
const kartuOrangAsli = kartuOrang;
kartuOrang = o => {
  const li = kartuOrangAsli(o);
  const ikonOrang = li.querySelector('.ikon2');
  if (urlFoto[o.nim]) {
    ikonOrang.replaceChildren();
    tampilFoto(ikonOrang, o.nim, '');
  }
  if (bioOrang[o.nim]?.bio) li.querySelector('.baris').after(buat('small', bioOrang[o.nim].bio));
  return li;
};

const mulaiSebelumnya = mulaiPostingan;
mulaiPostingan = (...data) => { mulaiSebelumnya(...data); muatFoto(); };
