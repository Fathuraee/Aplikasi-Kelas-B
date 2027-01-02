// Jadwal, polling, serah terima PJ Kelas, dan pemasangan aplikasi
const HARI = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];
document.querySelector('#kelas nav').insertAdjacentHTML('beforeend',
  '<button type="button" data-tab="jadwal">Jadwal</button><button type="button" data-tab="matkul">Mata Kuliah</button>');

const lain = document.createElement('div');
lain.hidden = true;
lain.innerHTML = `
  <form id="formJadwal" class="panel">
    <label for="jMatkul">Mata kuliah</label><select id="jMatkul" required></select>
    <label for="jHari">Hari</label><select id="jHari">${HARI.map((h, i) => `<option value="${i + 1}">${h}</option>`).join('')}</select>
    <label for="jMulai">Jam mulai</label><input id="jMulai" type="time" required>
    <label for="jSelesai">Jam selesai</label><input id="jSelesai" type="time" required>
    <label for="jRuang">Ruangan / keterangan</label><input id="jRuang">
    <button class="kuning">Simpan</button><button type="button" id="batalJadwal">Batal</button>
  </form>
  <form id="formPolling" class="panel">
    <label for="pTanya">Pertanyaan</label><input id="pTanya" required>
    <label for="pOpsi">Pilihan (satu per baris, 2 sampai 6)</label><textarea id="pOpsi" rows="3" required></textarea>
    <button class="kuning">Buat polling</button>
  </form>
  <form id="formMatkul" class="panel">
    <label for="mNama">Nama mata kuliah</label><input id="mNama" required>
    <label for="mPj">PJ Matkul (opsional)</label><select id="mPj"></select>
    <button class="kuning">Simpan</button><button type="button" id="batalMatkul">Batal</button>
  </form>
  <ul id="daftarLain" style="list-style:none;padding:0;border:0;display:grid;gap:18px"></ul>`;
document.querySelector('.isian').before(lain);
const formPolling = lain.querySelector('#formPolling');
formPolling.hidden = true;
lain.before(formPolling);

const tabAsli = bukaTab;
bukaTab = nama => {
  const baru = nama === 'jadwal' || nama === 'matkul';
  $('formPolling').hidden = true;
  $('tambahPolling').hidden = !(nama === 'pengumuman' && (diriku.pj_kelas || matkulSaya().length));
  lain.hidden = !baru;
  if (!baru) return tabAsli(nama);
  tab = nama;
  bukaForm(false); galat();
  $('tambah').hidden = $('chat').hidden = document.querySelector('.isian').hidden = true;
  $('info').textContent = '';
  document.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tab === nama));
  $('judulTab').textContent = nama === 'jadwal' ? 'Jadwal kuliah' : 'Mata kuliah';
  $('daftarLain').replaceChildren();
  $('formJadwal').hidden = $('formMatkul').hidden = true;
  nama === 'jadwal' ? muatJadwal() : muatMatkul();
};

function tombol(teks, kerja, ulang, tanya) {
  const b = buat('button', teks);
  b.type = 'button';
  b.onclick = async () => {
    if (tanya && !confirm(tanya)) return;
    if (!galat((await kerja()).error)) ulang();
  };
  return b;
}
const isiDaftar = (isi, kosong) => $('daftarLain').replaceChildren(...(isi.length ? isi : [buat('li', kosong, 'panel')]));

async function muatJadwal() {
  const milik = matkulSaya();
  bukaForm(false);
  $('tambah').textContent = '+ Tambah jadwal';
  $('jMatkul').replaceChildren(...milik.map(m => new Option(m.nama, m.id)));
  const { data, error } = await sb.from('jadwal').select('*').order('hari').order('mulai');
  if (tab !== 'jadwal' || galat(error)) return;
  isiDaftar(data.map(j => {
    const li = buat('li', '', 'panel');
    li.append(buat('strong', HARI[j.hari - 1] + ', ' + j.mulai.slice(0, 5) + ' - ' + j.selesai.slice(0, 5)),
      buat('div', daftarMatkul.find(m => m.id === j.matkul_id)?.nama || ''), buat('small', j.ruang || 'Ruangan belum diisi'));
    if (bisaKelola(j)) li.append(tombol('Hapus', () => sb.from('jadwal').delete().eq('id', j.id), muatJadwal, 'Hapus jadwal ini?'));
    return li;
  }), 'Belum ada jadwal.');
}

function kartuPolling(x) {
    const li = buat('li', '', 'panel');
    li.append(buat('strong', '📊 ' + x.pertanyaan + (x.ditutup ? ' (ditutup)' : '')));
    const hasil = x.hasil;
    const total = hasil.reduce((n, r) => n + Number(r.jumlah), 0);
    const pilihanku = x.suaraku;
    x.opsi.forEach((teks, i) => {
      const jumlah = Number(hasil.find(r => r.pilihan === i + 1)?.jumlah || 0);
      const persen = total ? Math.round(jumlah / total * 100) : 0;
      const b = tombol((pilihanku === i + 1 ? '✓ ' : '') + teks + ': ' + jumlah + ' suara (' + persen + '%)',
        () => sb.from('suara').upsert({ polling_id: x.id, pilihan: i + 1 }, { onConflict: 'polling_id,nim' }), muat);
      b.disabled = x.ditutup;
      b.style.cssText = `display:block;width:100%;height:auto;padding:10px 14px;margin-top:10px;text-align:left;background:linear-gradient(90deg,#8de3cc ${persen}%,#fbf7ee ${persen}%)`;
      li.append(b);
    });
    if (diriku.pj_kelas || x.dibuat_oleh === diriku.nim) {
      const aksi = buat('div', '', 'aksi');
      aksi.append(tombol(x.ditutup ? 'Buka lagi' : 'Tutup', () => sb.from('polling').update({ ditutup: !x.ditutup }).eq('id', x.id), muat),
        tombol('Hapus', () => sb.from('polling').delete().eq('id', x.id), muat, 'Hapus polling ini?'));
      li.append(aksi);
    }
    return li;
}

lain.querySelector('#formJadwal').onsubmit = async e => {
  e.preventDefault();
  const { error } = await sb.from('jadwal').insert({
    matkul_id: Number($('jMatkul').value), hari: Number($('jHari').value),
    mulai: $('jMulai').value, selesai: $('jSelesai').value, ruang: $('jRuang').value.trim() || null
  });
  if (galat(error)) return;
  e.target.reset();
  muatJadwal();
};
formPolling.onsubmit = async e => {
  e.preventDefault();
  const opsi = $('pOpsi').value.split('\n').map(x => x.trim()).filter(Boolean);
  if (opsi.length < 2 || opsi.length > 6) return galat({ message: 'Isi 2 sampai 6 pilihan.' });
  const { error } = await sb.from('polling').insert({ pertanyaan: $('pTanya').value.trim(), opsi });
  if (galat(error)) return;
  e.target.reset();
  formPolling.hidden = true;
  muat();
};

// Serah terima PJ Kelas
const aturanAsli = aturan;
aturan = o => {
  const aksi = aturanAsli(o);
  if (!o.pj_kelas && o.user_id) {
    aksi.append(tombol('Jadikan PJ Kelas', () => sb.rpc('serah_pj_kelas', { nim_baru: o.nim }), () => location.reload(),
      'Serahkan jabatan PJ Kelas ke ' + o.nama + '? Kamu tidak lagi menjadi PJ Kelas dan tidak bisa mengambilnya kembali sendiri.'));
  }
  return aksi;
};

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js');

// ===== Pengumuman: gabungan teks, gambar, dan polling =====
const tombolPolling = buat('button', '+ Polling', 'kuning');
tombolPolling.id = 'tambahPolling';
tombolPolling.type = 'button';
tombolPolling.hidden = true;
tombolPolling.onclick = () => formPolling.hidden = !formPolling.hidden;
document.querySelector('#kelas .judul').append(tombolPolling);

document.head.insertAdjacentHTML('beforeend',
  '<style>html body #kelas ul#listPos.pengumuman { grid-template-columns:minmax(0,640px); justify-content:center; } #kelas #judulTab { margin-right:auto; }</style>');

const bagianGambar = document.createElement('div');
bagianGambar.innerHTML = '<label for="fGambar">Gambar (opsional)</label><input id="fGambar" type="file" accept="image/jpeg,image/png,image/webp">';
document.getElementById('fDraft').parentElement.before(bagianGambar);
const formAsli = bukaForm;
bukaForm = buka => {
  if (tab === 'jadwal' || tab === 'matkul') {
    formAsli(false);
    const form = $(tab === 'jadwal' ? 'formJadwal' : 'formMatkul');
    const boleh = tab === 'jadwal' ? matkulSaya().length > 0 : diriku.pj_kelas;
    form.reset();
    form.hidden = !buka;
    $('tambah').hidden = buka || !boleh;
    return;
  }
  formAsli(buka);
  bagianGambar.hidden = tab !== 'pengumuman';
};
document.getElementById('batalJadwal').onclick = () => bukaForm(false);

// Perkecil gambar sebelum diunggah supaya hemat penyimpanan
async function siapkanGambar(isian) {
  const file = $('fGambar').files[0];
  if (isian.jenis !== 'pengumuman' || !file) return true;
  const foto = await createImageBitmap(file);
  const skala = Math.min(1, 1600 / Math.max(foto.width, foto.height));
  const kanvas = document.createElement('canvas');
  kanvas.width = foto.width * skala;
  kanvas.height = foto.height * skala;
  const kuas = kanvas.getContext('2d');
  kuas.fillStyle = '#fff';
  kuas.fillRect(0, 0, kanvas.width, kanvas.height);
  kuas.drawImage(foto, 0, 0, kanvas.width, kanvas.height);
  const blob = await new Promise(r => kanvas.toBlob(r, 'image/jpeg', .82));
  const jalur = Date.now() + '-' + Math.random().toString(36).slice(2) + '.jpg';
  const { error } = await sb.storage.from('gambar').upload(jalur, blob, { contentType: 'image/jpeg' });
  if (galat(error)) return false;
  isian.gambar = jalur;
  return true;
}

let urlGambar = {};
const muatAsli = muat;
muat = async () => {
  if (tab !== 'pengumuman') return muatAsli();
  const [a, p, s, h] = await Promise.all([
    sb.from('postingan').select('*').eq('jenis', 'pengumuman'),
    sb.from('polling').select('*'),
    sb.from('suara').select('polling_id, pilihan'),
    sb.rpc('hasil_polling')
  ]);
  if (tab !== 'pengumuman' || galat(a.error || p.error || s.error || h.error)) return;
  const jalur = a.data.map(x => x.gambar).filter(Boolean);
  if (jalur.length) {
    const { data: tautan } = await sb.storage.from('gambar').createSignedUrls(jalur, 3600);
    urlGambar = Object.fromEntries((tautan || []).map(x => [x.path, x.signedUrl]));
  }
  if (tab !== 'pengumuman') return;
  data = [...a.data, ...p.data.map(x => ({ ...x, polling: true,
    suaraku: s.data.find(r => r.polling_id === x.id)?.pilihan,
    hasil: h.data.filter(r => r.polling_id === x.id) }))]
    .sort((x, y) => new Date(y.dibuat_pada) - new Date(x.dibuat_pada));
  gambar();
  ingatkan();
};

const kartuAsli = kartu;
kartu = p => {
  if (p.polling) return kartuPolling(p);
  const li = kartuAsli(p);
  if (!p.gambar) return li;
  if (urlGambar[p.gambar]) {
    const img = buat('img');
    img.src = urlGambar[p.gambar];
    img.alt = p.judul;
    img.style.cssText = 'display:block;width:100%;margin-top:12px;border:2px solid #1a1a1a;border-radius:12px';
    li.querySelector('small').after(img);
  }
  // Saat postingan dihapus, file gambarnya ikut dihapus
  const hapus = [...li.querySelectorAll('.aksi button')].find(b => b.textContent === 'Hapus');
  if (hapus) {
    const asli = hapus.onclick;
    hapus.onclick = async () => {
      await asli();
      const { data: sisa } = await sb.from('postingan').select('id').eq('id', p.id);
      if (sisa && !sisa.length) await sb.storage.from('gambar').remove([p.gambar]);
    };
  }
  return li;
};

// ===== Mata kuliah (tambah dan hapus khusus PJ Kelas) =====
async function muatMatkul() {
  const [m, a] = await Promise.all([
    sb.from('matkul').select('id, nama, pj_nim').order('nama'),
    sb.from('anggota').select('nim, nama').order('nama')
  ]);
  if (tab !== 'matkul' || galat(m.error || a.error)) return;
  daftarMatkul = m.data;
  $('peranSaya').textContent = peran(diriku).join(', ') || 'Anggota';
  bukaForm(false);
  $('tambah').textContent = '+ Tambah mata kuliah';
  $('mPj').replaceChildren(new Option('Belum ada PJ', ''), ...a.data.map(o => new Option(o.nama, o.nim)));
  isiDaftar(m.data.map(x => {
    const li = buat('li', '', 'panel');
    li.append(buat('strong', x.nama), buat('small', 'PJ: ' + (a.data.find(o => o.nim === x.pj_nim)?.nama || 'belum ada')));
    if (diriku.pj_kelas) {
      const aksi = buat('div', '', 'aksi');
      aksi.append(tombol('Hapus', () => sb.from('matkul').delete().eq('id', x.id), muatMatkul,
        'Hapus mata kuliah ' + x.nama + '? Semua pengumuman, tugas, materi, dan jadwalnya ikut terhapus permanen.'));
      const ubah = buat('button', 'Tambah / Ubah PJ');
      ubah.type = 'button';
      ubah.onclick = () => {
        const terbuka = aksi.querySelector('select');
        if (terbuka) return terbuka.remove();
        const pilih = buat('select');
        pilih.setAttribute('aria-label', 'PJ ' + x.nama);
        pilih.append(new Option('Belum ada PJ', ''), ...a.data.map(o => new Option(o.nama, o.nim)));
        pilih.value = x.pj_nim || '';
        pilih.onchange = async () => {
          const { error } = await sb.from('matkul').update({ pj_nim: pilih.value || null }).eq('id', x.id);
          if (galat(error)) return;
          kabari('PJ ' + x.nama + ' sudah disimpan.');
          muatMatkul();
        };
        aksi.append(pilih);
      };
      aksi.append(ubah);
      li.append(aksi);
    }
    return li;
  }), 'Belum ada mata kuliah.');
}

document.getElementById('formMatkul').onsubmit = async e => {
  e.preventDefault();
  const nama = $('mNama').value.trim();
  if (daftarMatkul.some(m => m.nama.toLowerCase() === nama.toLowerCase())) return galat({ message: 'Mata kuliah itu sudah ada.' });
  const { error } = await sb.from('matkul').insert({ nama, pj_nim: $('mPj').value || null });
  if (galat(error)) return;
  e.target.reset();
  muatMatkul();
};

document.getElementById('batalMatkul').onclick = () => bukaForm(false);

// Di HP, nama dan jabatan pindah ke baris paling atas
const layarHp = matchMedia('(max-width:600px)');
const profil = document.querySelector('#kelas .profil');
const tataProfil = () => layarHp.matches
  ? document.querySelector('#kelas .merek').after(profil)
  : document.querySelector('#kelas .kepala').append(profil);
layarHp.onchange = tataProfil;
tataProfil();

// Tombol Hapus di chat muncul setelah pesan ditekan lama (atau klik kanan)
const kotakChat = document.getElementById('pesanChat');
let waktuTekan;
const bukaMenu = g => g?.classList.add('buka');
kotakChat.addEventListener('pointerdown', e => {
  const g = e.target.closest('.gelembung');
  kotakChat.querySelectorAll('.buka').forEach(x => { if (x !== g) x.classList.remove('buka'); });
  waktuTekan = setTimeout(() => bukaMenu(g), 500);
});
['pointerup', 'pointercancel', 'pointerleave'].forEach(n => kotakChat.addEventListener(n, () => clearTimeout(waktuTekan)));
kotakChat.addEventListener('contextmenu', e => {
  const g = e.target.closest('.gelembung');
  if (g && diriku.pj_kelas) { e.preventDefault(); bukaMenu(g); }
});

// ===== Jam digital, tanggal, dan pengingat jadwal =====
const kotakJam = document.createElement('div');
kotakJam.id = 'jamKelas';
kotakJam.className = 'panel';
kotakJam.innerHTML = '<div><div id="jamAngka"></div><div id="jamTanggal"></div></div><div id="jamJadwal"></div>';
document.querySelector('#kelas .atas').before(kotakJam);

document.head.insertAdjacentHTML('beforeend', `<style>
  #jamKelas { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:8px 20px; padding:14px 20px; margin-bottom:16px; }
  #jamAngka { font-size:2.1rem; font-weight:700; line-height:1.1; font-variant-numeric:tabular-nums; }
  #jamTanggal { font-size:.85rem; }
  #jamJadwal { white-space:pre-line; text-align:right; font-weight:600; }
  body:has([data-tab="chat"][aria-pressed="true"]) #jamKelas, body:has(#profilHalaman:not([hidden])) #jamKelas { display:none; }
  @media (max-width:600px) {
    #jamKelas { padding:10px 14px; margin-bottom:10px; }
    #jamAngka { font-size:1.6rem; }
    #jamJadwal { font-size:.8rem; max-width:55%; }
  }
</style>`);

let jadwalJam = null, pewaktuJam;

async function muatJadwalJam() {
  const { data, error } = await sb.from('jadwal').select('hari, mulai, selesai, ruang, matkul(nama)');
  if (!error) jadwalJam = data;
}

const kePukul = (dasar, jam) => {
  const [h, m] = jam.split(':').map(Number);
  const t = new Date(dasar);
  t.setHours(h, m, 0, 0);
  return t;
};
const sisaWaktu = ms => {
  const menit = Math.ceil(ms / 60000);
  return menit < 60 ? menit + ' menit lagi' : Math.floor(menit / 60) + ' jam ' + (menit % 60) + ' menit lagi';
};

// kelas yang sedang berlangsung, atau yang paling dekat dalam 7 hari ke depan
function pengingatJadwal(kini) {
  if (!jadwalJam) return 'Memuat jadwal...';
  for (let maju = 0; maju <= 7; maju++) {
    const tanggal = new Date(kini);
    tanggal.setDate(kini.getDate() + maju);
    const hari = tanggal.getDay() || 7;
    const kelas = jadwalJam.filter(j => j.hari === hari)
      .sort((a, b) => a.mulai.localeCompare(b.mulai))
      .find(j => kePukul(tanggal, j.selesai) > kini);
    if (!kelas) continue;
    const mulai = kePukul(tanggal, kelas.mulai);
    const nama = kelas.matkul?.nama || 'Kuliah';
    const ruang = kelas.ruang ? ' · ' + kelas.ruang : '';
    if (mulai <= kini) return '🟢 Sedang berlangsung: ' + nama + '\nsampai ' + kelas.selesai.slice(0, 5) + ruang;
    const kapan = maju === 0 ? sisaWaktu(mulai - kini) : maju === 1 ? 'besok' : HARI[hari - 1];
    return '⏰ ' + nama + '\n' + kelas.mulai.slice(0, 5) + ' (' + kapan + ')' + ruang;
  }
  return 'Belum ada jadwal kuliah';
}

function detakJam() {
  const kini = new Date();
  $('jamAngka').textContent = [kini.getHours(), kini.getMinutes(), kini.getSeconds()].map(n => String(n).padStart(2, '0')).join(':');
  $('jamTanggal').textContent = kini.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  $('jamJadwal').textContent = pengingatJadwal(kini);
  // segarkan data jadwal sekali semenit
  if (kini.getSeconds() === 0 && !$('kelas').hidden) muatJadwalJam();
}

const mulaiSebelumJam = mulaiPostingan;
mulaiPostingan = (...data) => {
  mulaiSebelumJam(...data);
  muatJadwalJam();
  detakJam();
  clearInterval(pewaktuJam);
  pewaktuJam = setInterval(detakJam, 1000);
};
