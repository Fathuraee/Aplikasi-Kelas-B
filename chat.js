// Chat grup kelas (tidak ada chat pribadi)
let kanal, orangChat = {}, pjMatkul = new Set();

async function bukaChat() {
  const [a, m] = await Promise.all([
    sb.from('anggota').select('nim, nama, pj_kelas'),
    sb.from('matkul').select('pj_nim')
  ]);
  orangChat = Object.fromEntries((a.data || []).map(o => [o.nim, o]));
  pjMatkul = new Set((m.data || []).map(x => x.pj_nim));
  $('formChat').onsubmit = kirimPesan;
  dengarChat();
  tandaiDibaca();
  muatChat(true);
}

async function muatChat(keBawah) {
  const kotak = $('pesanChat');
  const diBawah = keBawah === true || kotak.scrollHeight - kotak.scrollTop - kotak.clientHeight < 80;
  const { data, error } = await sb.from('pesan').select('*').order('id', { ascending: false }).limit(100);
  if (galat(error)) return;
  kotak.replaceChildren(...(data.length ? data.reverse().map(gelembung) : [buat('p', 'Belum ada pesan. Sapa teman-temanmu!')]));
  if (diBawah) kotak.scrollTop = kotak.scrollHeight;
}

function gelembung(p) {
  const o = orangChat[p.pengirim];
  const el = buat('div', '', 'gelembung' + (p.pengirim === diriku.nim ? ' saya' : ''));
  const kepala = buat('b', o ? o.nama : 'Mantan anggota');
  if (o) kepala.append(buat('span', o.pj_kelas ? 'PJ Kelas' : pjMatkul.has(o.nim) ? 'PJ Matkul' : 'Anggota', 'lencana'));
  const waktu = new Date(p.dibuat_pada).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  el.append(kepala, buat('div', p.isi, 'teks'), buat('small', waktu));
  if (diriku.pj_kelas) {
    const hapus = buat('button', 'Hapus');
    hapus.type = 'button';
    hapus.onclick = async () => {
      if (!confirm('Hapus pesan ini?')) return;
      if (!galat((await sb.from('pesan').delete().eq('id', p.id)).error)) muatChat();
    };
    el.append(hapus);
  }
  return el;
}

async function kirimPesan(e) {
  e.preventDefault();
  const kolom = $('isiChat'), isi = kolom.value.trim();
  if (!isi) return;
  kolom.value = '';
  const { error } = await sb.from('pesan').insert({ isi });
  if (galat(error)) kolom.value = isi;
  else muatChat(true);
}

// ===== Notifikasi pesan baru =====
let belumDibaca = 0, suara, toast, waktuToast;

function dengarChat() {
  if (kanal) return;
  kanal = sb.channel('chat-kelas')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'pesan' }, u => {
      if (tab === 'chat') muatChat();
      if (u.eventType === 'INSERT' && u.new.pengirim !== diriku.nim) beriTahu(u.new);
    })
    .subscribe(status => { if (status === 'SUBSCRIBED' && tab === 'chat') muatChat(); });
}

function perbaruiAngka() {
  document.querySelector('[data-tab="chat"]').textContent = belumDibaca ? 'Chat (' + belumDibaca + ')' : 'Chat';
  document.title = (belumDibaca ? '(' + belumDibaca + ') ' : '') + 'Aplikasi Kelas';
}

function tandaiDibaca() {
  belumDibaca = 0;
  perbaruiAngka();
  if (toast) toast.hidden = true;
}

function bunyi() {
  if (!suara) return;
  const nada = suara.createOscillator(), volume = suara.createGain();
  nada.frequency.value = 880;
  volume.gain.setValueAtTime(.15, suara.currentTime);
  volume.gain.exponentialRampToValueAtTime(.001, suara.currentTime + .3);
  nada.connect(volume).connect(suara.destination);
  nada.start();
  nada.stop(suara.currentTime + .3);
}

async function beriTahu(p) {
  if (tab === 'chat' && !document.hidden) return;
  belumDibaca++;
  perbaruiAngka();
  bunyi();
  if (!orangChat[p.pengirim]) {
    const { data } = await sb.from('anggota').select('nim, nama, pj_kelas').eq('nim', p.pengirim).maybeSingle();
    if (data) orangChat[p.pengirim] = data;
  }
  const nama = orangChat[p.pengirim]?.nama || 'Pesan baru';
  if (!toast) {
    toast = buat('button');
    toast.type = 'button';
    toast.style.cssText = 'position:fixed;left:16px;right:16px;bottom:20px;max-width:420px;margin:auto;z-index:20;width:auto;height:auto;padding:14px;text-align:left;white-space:pre-line;overflow:hidden;color:#1a1a1a;background:#8de3cc;border:2.5px solid #1a1a1a;border-radius:14px;box-shadow:4px 5px 0 #1a1a1a';
    toast.onclick = () => bukaTab('chat');
    document.body.append(toast);
  }
  toast.textContent = '💬 ' + nama + '\n' + p.isi.slice(0, 100);
  toast.hidden = $('kelas').hidden || tab === 'chat';
  clearTimeout(waktuToast);
  waktuToast = setTimeout(() => toast.hidden = true, 5000);
  if (document.hidden && window.Notification?.permission === 'granted') {
    try {
      const n = new Notification(nama, { body: p.isi.slice(0, 100), tag: 'chat-kelas' });
      n.onclick = () => { window.focus(); bukaTab('chat'); n.close(); };
    } catch { /* sebagian browser HP butuh service worker */ }
  }
}

// Browser hanya mengizinkan suara setelah ada klik
document.addEventListener('click', () => { suara ||= new AudioContext(); suara.resume(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && tab === 'chat') tandaiDibaca(); });

// Tombol izin notifikasi di halaman chat
if (window.Notification?.permission === 'default') {
  const izin = document.createElement('button');
  izin.type = 'button';
  izin.textContent = '🔔 Aktifkan notifikasi';
  izin.style.marginBottom = '12px';
  izin.onclick = async () => { await Notification.requestPermission(); izin.hidden = Notification.permission !== 'default'; };
  document.getElementById('chat').prepend(izin);
}

// Mulai mendengarkan begitu login, bukan hanya saat tab Chat dibuka
const mulaiAsli = mulaiPostingan;
mulaiPostingan = (...data) => { mulaiAsli(...data); tandaiDibaca(); dengarChat(); };

// ===== Pop-up pengumuman, tugas, materi, dan polling baru =====
let kanalPosting, sudahAda, popup, waktuPopup;
const LABEL = { pengumuman: '📢 Pengumuman baru', tugas: '📝 Tugas baru', materi: '📚 Materi baru', polling: '📊 Polling baru' };

async function dengarPosting() {
  if (kanalPosting) return;
  kanalPosting = sb.channel('posting-kelas');
  const [p, v] = await Promise.all([
    sb.from('postingan').select('id').eq('terbit', true),
    sb.from('polling').select('id')
  ]);
  sudahAda = new Set([...(p.data || []).map(x => 'postingan' + x.id), ...(v.data || []).map(x => 'polling' + x.id)]);
  kanalPosting
    .on('postgres_changes', { event: '*', schema: 'public', table: 'postingan' }, u => kabarBaru('postingan', u))
    .on('postgres_changes', { event: '*', schema: 'public', table: 'polling' }, u => kabarBaru('polling', u))
    .subscribe();
}

function kabarBaru(tabel, u) {
  const x = u.new;
  if (u.eventType === 'DELETE' || (tabel === 'postingan' && !x.terbit)) return;
  if (sudahAda.has(tabel + x.id)) return;   // editan lama, bukan postingan baru
  sudahAda.add(tabel + x.id);
  if (x.dibuat_oleh === diriku.nim || $('kelas').hidden) return;

  const jenis = tabel === 'polling' ? 'polling' : x.jenis;
  const tujuan = tabel === 'polling' ? 'pengumuman' : x.jenis;
  const judul = x.judul || x.pertanyaan;
  if (tab === tujuan) muat();
  if (jenis === 'tugas') ingatkan();

  if (!popup) {
    popup = buat('button');
    popup.type = 'button';
    popup.style.cssText = 'position:fixed;left:16px;right:16px;top:16px;max-width:420px;margin:auto;z-index:30;width:auto;height:auto;padding:14px 16px;text-align:left;white-space:pre-line;overflow:hidden;color:#1a1a1a;background:#ffce3a;border:2.5px solid #1a1a1a;border-radius:14px;box-shadow:4px 5px 0 #1a1a1a';
    document.body.append(popup);
  }
  popup.textContent = LABEL[jenis] + '\n' + judul;
  popup.onclick = () => { popup.hidden = true; bukaTab(tujuan); };
  popup.hidden = false;
  clearTimeout(waktuPopup);
  waktuPopup = setTimeout(() => popup.hidden = true, 8000);
  bunyi();

  if (document.hidden && window.Notification?.permission === 'granted') {
    try { new Notification(LABEL[jenis], { body: judul, tag: tabel + x.id }); } catch { /* sebagian browser HP tidak mendukung */ }
  }
}

const mulaiSetelahChat = mulaiPostingan;
mulaiPostingan = (...data) => { mulaiSetelahChat(...data); dengarPosting(); };
