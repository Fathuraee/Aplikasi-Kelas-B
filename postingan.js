let sedangEdit = null, sedangDiubah = null, daftarKode = {}, waktuInfo;
function kabari(teks) {
  clearTimeout(waktuInfo);
  $('info').textContent = teks;
  waktuInfo = setTimeout(() => $('info').textContent = '', 5000);
}
let tab = 'pengumuman', diriku, daftarMatkul = [], anggota = [], data = [], selesai = new Set(), saring = 'Semua';
const SARING = { pengumuman: [], tugas: ['Semua','Belum','Selesai'], materi: ['Semua','PDF','Slide','Video'], anggota: ['Semua','Pengurus','Anggota'] };
const IKON = { pdf: 'M7 3h7l4 4v14H7zM10 12h5M10 16h5', slide: 'M3 4h18M5 4v11h14V4M12 15v3M8 21l4-3 4 3', video: 'M8 5l11 7-11 7z', orang: 'M12 12a4 4 0 100-8 4 4 0 000 8zM5 21c0-8 14-8 14 0' };

const matkulSaya = () => diriku.pj_kelas ? daftarMatkul : daftarMatkul.filter(m => m.pj_nim === diriku.nim);
const bisaKelola = p => diriku.pj_kelas || matkulSaya().some(m => m.id === p.matkul_id);
const peran = o => [o.pj_kelas && 'PJ Kelas', ...daftarMatkul.filter(m => m.pj_nim === o.nim).map(m => 'PJ ' + m.nama)].filter(Boolean);
const galat = e => { $('pesan').textContent = e ? e.message : ''; return e; };

function buat(tag, teks, kelas) {
  const el = document.createElement(tag);
  if (teks) el.textContent = teks;
  if (kelas) el.className = kelas;
  if (tag === 'button' && teks === 'Hapus') el.classList.add('hapus');
  return el;
}
function ikon(nama, kelas) {
  const el = buat('span', '', kelas);
  el.innerHTML = '<svg viewBox="0 0 24 24" style="width:100%;height:100%"><path d="' + IKON[nama] + '"/></svg>';
  return el;
}

function mulaiPostingan(orang, matkul) {
  diriku = orang;
  daftarMatkul = matkul;
  $('namaSaya').textContent = orang.nama;
  $('peranSaya').textContent = peran(orang).join(', ') || 'Anggota';
  $('inisial').textContent = orang.nama.split(' ').slice(0, 2).map(k => k[0]).join('');
  document.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => bukaTab(b.dataset.tab));
  $('tambah').onclick = () => bukaForm(true);
  $('batal').onclick = $('batalAnggota').onclick = () => bukaForm(false);
  $('formPos').onsubmit = simpan;
  $('formAnggota').onsubmit = tambahAnggota;
  $('cari').oninput = gambar;
  if (!$('ingat')) {
    const el = buat('button');
    el.id = 'ingat'; el.type = 'button'; el.hidden = true;
    el.style.cssText = 'width:100%;height:auto;padding:14px;margin-bottom:24px;background:#ffd9cc;text-align:left;white-space:pre-line';
    $('info').before(el);
  }
  $('ingat').onclick = () => bukaTab('tugas');
  bukaTab('pengumuman');
}

function bukaTab(nama) {
  tab = nama; saring = 'Semua'; data = [];
  $('cari').value = ''; $('info').textContent = ''; galat();
  document.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tab === nama));
  $('judulTab').textContent = nama[0].toUpperCase() + nama.slice(1);
  $('tambah').textContent = '+ Tambah ' + nama;
  $('cari').hidden = nama !== 'anggota';
  bukaForm(false);
  const obrolan = nama === 'chat';
  $('chat').hidden = !obrolan;
  document.querySelector('.isian').hidden = obrolan;
  if (obrolan) { $('tambah').hidden = true; bukaChat(); return; }
  gambarSaring();
  muat();
}

function gambarSaring() {
  $('saring').replaceChildren(...SARING[tab].map(s => {
    const b = buat('button', s);
    b.type = 'button';
    b.setAttribute('aria-pressed', s === saring);
    b.onclick = () => { saring = s; gambarSaring(); gambar(); };
    return b;
  }));
}

function bukaForm(buka) {
  sedangDiubah = null;
  sedangEdit = null;
  kunciIdentitas(false);
  const orang = tab === 'anggota';
  const boleh = diriku.pj_kelas || (!orang && matkulSaya().length > 0);
  $('formPos').reset(); $('formAnggota').reset();
  $('formPos').hidden = !buka || orang;
  $('formAnggota').hidden = !buka || !orang;
  $('tambah').hidden = buka || !boleh;
  if (buka && orang) {
    $('aPeran').replaceChildren(new Option('Anggota', ''),
      ...daftarMatkul.map(m => new Option('PJ ' + m.nama, m.id)),
      new Option('PJ mata kuliah baru...', 'baru'));
    $('aPeran').onchange = () => {
      const baru = $('aPeran').value === 'baru';
      $('bagianBaru').hidden = !baru;
      $('aMatkulBaru').required = baru;
    };
    $('aPeran').onchange();
  }
  if (!buka || orang) return;
  const pilihan = matkulSaya().map(m => new Option(m.nama, m.id));
  if (diriku.pj_kelas && tab === 'pengumuman') pilihan.unshift(new Option('Umum (semua matkul)', ''));
  $('fMatkul').replaceChildren(...pilihan);
  $('fMatkul').required = tab !== 'pengumuman';
  $('bagianDeadline').hidden = tab !== 'tugas';
  $('fDeadline').required = tab === 'tugas';
  $('bagianTipe').hidden = tab !== 'materi';
}

async function simpan(e) {
  e.preventDefault();
  $('simpan').disabled = true;
  const isian = {
    jenis: tab,
    matkul_id: Number($('fMatkul').value) || null,
    judul: $('fJudul').value.trim(),
    isi: $('fIsi').value.trim() || null,
    link: $('fLink').value.trim() || null,
    deadline: tab === 'tugas' ? new Date($('fDeadline').value).toISOString() : null,
    tipe: tab === 'materi' ? $('fTipe').value : null,
    terbit: !$('fDraft').checked
  };
  if (!(await siapkanGambar(isian))) { $('simpan').disabled = false; return; }
  const tabel = sb.from('postingan');
  const { error } = sedangEdit ? await tabel.update(isian).eq('id', sedangEdit.id) : await tabel.insert(isian);
  $('simpan').disabled = false;
  if (galat(error)) return;
  bukaForm(false);
  muat();
}

async function tambahAnggota(e) {
  e.preventDefault();
  const target = sedangDiubah;
  const nim = $('aNim').value.trim(), nama = $('aNama').value.trim();
  const pilih = $('aPeran').value, namaBaru = $('aMatkulBaru').value.trim();
  const matkul = daftarMatkul.find(m => m.id === Number(pilih));
  const lama = matkul && anggota.find(o => o.nim === matkul.pj_nim && o.nim !== nim);
  if (lama && !confirm('PJ ' + matkul.nama + ' sekarang ' + lama.nama + '. Ganti dengan ' + nama + '?')) return;
  let kode = '';
  if (!target) {
    if (galat((await sb.from('anggota').insert({ nim, nama })).error)) return;
    const { data: k, error } = await sb.from('kode_aktivasi').insert({ nim }).select('kode').single();
    if (galat(error)) return;
    kode = k.kode;
  }
  let hasil = {};
  if (pilih === 'baru') hasil = await sb.from('matkul').insert({ nama: namaBaru, pj_nim: nim });
  else if (matkul) hasil = await sb.from('matkul').update({ pj_nim: nim }).eq('id', matkul.id);
  else if (target) hasil = await sb.from('matkul').update({ pj_nim: null }).eq('pj_nim', nim);
  bukaForm(false);
  kabari(target
    ? (hasil.error ? 'Peran gagal disimpan: ' + hasil.error.message : 'Peran ' + nama + ' sudah disimpan.')
    : 'Kode aktivasi ' + nama + ': ' + kode + ' (kirim secara pribadi)' + (hasil.error ? '. Peran gagal disimpan, pakai "Ubah peran".' : ''));
  muat();
}

function ubahPeran(o) {
  bukaForm(true);
  sedangDiubah = o;
  $('info').textContent = '';
  $('aNim').value = o.nim;
  $('aNama').value = o.nama;
  kunciIdentitas(true);
  $('aPeran').value = daftarMatkul.find(m => m.pj_nim === o.nim)?.id || '';
  $('formAnggota').scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function kunciIdentitas(kunci) {
  ['aNim', 'aNama'].forEach(id => { $(id).readOnly = kunci; $(id).style.opacity = kunci ? .6 : 1; });
}

async function muat() {
  const jenis = tab;
  $('listPos').replaceChildren(buat('li', 'Memuat...', 'kosong'));
  let q = jenis === 'anggota'
    ? sb.from('anggota').select('nim, nama, pj_kelas, user_id').order('nama')
    : sb.from('postingan').select('*').eq('jenis', jenis).order(jenis === 'tugas' ? 'deadline' : 'dibuat_pada', { ascending: jenis === 'tugas' });
  const hasil = await q;
  const tanda = jenis === 'tugas' ? await sb.from('tugas_selesai').select('postingan_id') : null;
  if (jenis !== tab) return;
  galat(hasil.error || tanda?.error);
  if (jenis === 'anggota') {
    anggota = hasil.data || [];
    if (diriku.pj_kelas) {
      const k = await sb.from('kode_aktivasi').select('nim, kode');
      daftarKode = Object.fromEntries((k.data || []).map(x => [x.nim, x.kode]));
    }
    const m = await sb.from('matkul').select('id, nama, pj_nim');
    if (m.data) daftarMatkul = m.data;
    $('peranSaya').textContent = peran(diriku).join(', ') || 'Anggota';
  } else data = hasil.data || [];
  selesai = new Set((tanda?.data || []).map(x => x.postingan_id));
  gambar();
  ingatkan();
}

function gambar() {
  const cari = $('cari').value.toLowerCase();
  const isi = tab === 'anggota'
    ? anggota.filter(o => (o.nama + ' ' + o.nim).toLowerCase().includes(cari) && (saring === 'Semua' || (saring === 'Pengurus') === peran(o).length > 0)).map(kartuOrang)
    : data.filter(p => saring === 'Semua' || (tab === 'tugas' ? selesai.has(p.id) === (saring === 'Selesai') : p.tipe === saring.toLowerCase())).map(kartu);
  $('listPos').className = tab;
  $('listPos').replaceChildren(...(isi.length ? isi : [buat('li', 'Belum ada ' + tab + '.', 'kosong')]));
}

function kartuOrang(o) {
  const li = buat('li', '', 'panel'), baris = buat('div', '', 'baris'), nama = buat('strong', o.nama);
  const nim = buat('small', o.nim);
  if (diriku.pj_kelas) {
    const kode = !o.user_id && daftarKode[o.nim];
    let lihat;
    if (kode) {
      lihat = buat('strong', 'Lihat kode');
      lihat.style.cssText = 'cursor:pointer;text-decoration:underline';
      lihat.onclick = () => { lihat.textContent = kode; lihat.style.cssText = 'user-select:all'; };
    }
    nim.append(' (', kode ? lihat : o.user_id ? 'Sudah aktif' : 'Belum ada kode', ')');
  }
  nama.append(nim);
  const p = peran(o);
  baris.append(ikon('orang', 'ikon2 ' + (p.length ? 'umum' : 'selesai')), nama, buat('span', p.join(', ') || 'Anggota', 'lencana ' + (p.length ? '' : 'umum')));
  li.append(baris);
  if (diriku.pj_kelas) li.append(aturan(o));
  return li;
}

function kartu(p) {
  const li = buat('li', '', 'panel'), baris = buat('div', '', 'baris');
  const beres = selesai.has(p.id);
  if (tab === 'tugas') {
    const cek = buat('input');
    cek.type = 'checkbox'; cek.checked = beres;
    cek.setAttribute('aria-label', 'Tandai selesai');
    cek.onchange = async () => {
      const { error } = cek.checked
        ? await sb.from('tugas_selesai').insert({ postingan_id: p.id })
        : await sb.from('tugas_selesai').delete().eq('postingan_id', p.id);
      if (!galat(error)) cek.checked ? selesai.add(p.id) : selesai.delete(p.id);
      gambar();
      ingatkan();
    };
    baris.append(cek);
  }
  if (p.tipe) baris.append(ikon(p.tipe, 'ikon2 ' + p.tipe));
  baris.append(buat('strong', (p.terbit ? '' : '[Draft] ') + p.judul));
  if (tab === 'tugas') baris.append(buat('span', beres ? 'Selesai' : 'Belum', 'lencana ' + (beres ? 'selesai' : 'belum')));
  if (p.tipe) baris.append(buat('span', p.tipe === 'pdf' ? 'PDF' : p.tipe[0].toUpperCase() + p.tipe.slice(1), 'lencana ' + p.tipe));
  li.append(baris, buat('small', daftarMatkul.find(m => m.id === p.matkul_id)?.nama || 'Umum'));
  if (p.deadline) li.append(buat('small', 'Deadline: ' + new Date(p.deadline).toLocaleString('id-ID', { dateStyle: 'full', timeStyle: 'short' }) + (new Date(p.deadline) < new Date() ? ' (sudah lewat)' : ''), 'deadline'));
  if (p.isi) li.append(buat('p', p.isi, 'isi'));
  if (p.link && /^https?:\/\//i.test(p.link)) {
    const a = buat('a', 'Buka link');
    a.href = p.link; a.target = '_blank'; a.rel = 'noopener';
    li.append(a);
  }
  if (bisaKelola(p)) {
    const aksi = buat('div', '', 'aksi');
    const tombol = (teks, kerja) => {
      const b = buat('button', teks);
      b.type = 'button';
      b.onclick = async () => { if (!galat((await kerja()).error)) muat(); };
      aksi.append(b);
    };
    const edit = buat('button', 'Edit');
    edit.type = 'button';
    edit.onclick = () => editPos(p);
    aksi.append(edit);
    if (!p.terbit) tombol('Terbitkan', () => sb.from('postingan').update({ terbit: true }).eq('id', p.id));
    tombol('Hapus', async () => confirm('Hapus "' + p.judul + '"?') ? sb.from('postingan').delete().eq('id', p.id) : {});
    li.append(aksi);
  }
  return li;
}

function aturan(o) {
  const aksi = buat('div', '', 'aksi'), ubah = buat('button', 'Ubah peran');
  ubah.type = 'button';
  ubah.onclick = () => ubahPeran(o);
  aksi.append(ubah);
  if (!o.pj_kelas) {
    const hapus = buat('button', 'Hapus');
    hapus.type = 'button';
    hapus.onclick = async () => {
      if (!confirm('Hapus ' + o.nama + ' dari kelas? Akun loginnya ikut terhapus.')) return;
      if (!galat((await sb.rpc('hapus_anggota', { target: o.nim })).error)) muat();
    };
    aksi.append(hapus);
    if (o.user_id) {
      const reset = buat('button', 'Reset password');
      reset.type = 'button';
      reset.onclick = async () => {
        if (!confirm('Reset password ' + o.nama + '? Dia harus aktivasi ulang.')) return;
        const { data: kode, error } = await sb.rpc('reset_password', { target: o.nim });
        if (galat(error)) return;
        kabari('Kode aktivasi baru ' + o.nama + ': ' + kode);
        muat();
      };
      aksi.append(reset);
    }
  }
  return aksi;
}

function editPos(p) {
  bukaForm(true);
  sedangEdit = p;
  const lokal = p.deadline && new Date(new Date(p.deadline) - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  $('fMatkul').value = p.matkul_id ?? '';
  $('fJudul').value = p.judul;
  $('fIsi').value = p.isi || '';
  $('fLink').value = p.link || '';
  $('fDeadline').value = lokal || '';
  $('fTipe').value = p.tipe || 'pdf';
  $('fDraft').checked = !p.terbit;
  $('formPos').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// Pengingat: tugas belum selesai dengan deadline 3 hari ke depan
async function ingatkan() {
  const kini = new Date(), batas = new Date(Date.now() + 3 * 864e5);
  const [t, d] = await Promise.all([
    sb.from('postingan').select('id, judul, deadline').eq('jenis', 'tugas').eq('terbit', true)
      .gte('deadline', kini.toISOString()).lte('deadline', batas.toISOString()).order('deadline'),
    sb.from('tugas_selesai').select('postingan_id')
  ]);
  if (t.error || d.error) return;
  const beres = new Set(d.data.map(x => x.postingan_id));
  const dekat = t.data.filter(x => !beres.has(x.id));
  $('ingat').hidden = !dekat.length;
  $('ingat').textContent = '⏰ Deadline dekat:\n' + dekat.map(x => {
    const jam = Math.floor((new Date(x.deadline) - kini) / 36e5);
    return x.judul + ' (' + (jam < 24 ? (jam < 1 ? 'kurang dari 1 jam' : jam + ' jam lagi') : Math.floor(jam / 24) + ' hari lagi') + ')';
  }).join('\n');
  document.querySelector('[data-tab="tugas"]').textContent = dekat.length ? 'Tugas (' + dekat.length + ')' : 'Tugas';
}
