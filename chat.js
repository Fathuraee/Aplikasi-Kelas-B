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
  if (!kanal) {
    kanal = sb.channel('chat-kelas')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'pesan' }, () => { if (tab === 'chat') muatChat(); })
      .subscribe(status => { if (status === 'SUBSCRIBED' && tab === 'chat') muatChat(); });
  }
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
