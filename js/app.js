/* ANDRA-AM — app.js */
(() => {
'use strict';
const C = window.ANDRA;
const $ = s => document.querySelector(s), $$ = s => document.querySelectorAll(s);
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

/* ---------- tema ---------- */
const THEMES = ['dark', 'light', 'purple', 'amoled'];
const META = { dark: '#0d0f14', light: '#f3f5f9', purple: '#140c26', amoled: '#000000' };
function setTheme(t) {
  if (!THEMES.includes(t)) t = 'dark';
  document.documentElement.dataset.theme = t;
  $('meta[name=theme-color]').content = META[t];
  $$('.sw').forEach(b => b.setAttribute('aria-pressed', b.dataset.theme === t));
  write('andra_theme', t);
}
$$('.sw').forEach(b => b.onclick = () => setTheme(b.dataset.theme));
$('#themeBtn').onclick = () => setTheme(THEMES[(THEMES.indexOf(document.documentElement.dataset.theme) + 1) % THEMES.length]);

/* ---------- tautan owner ---------- */
const ICONS = {
  ig: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>',
  tt: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M16 3c.3 2.3 1.8 3.9 4 4.1v3a7 7 0 0 1-4-1.3V15a6 6 0 1 1-6-6c.3 0 .7 0 1 .1v3.1a3 3 0 1 0 2 2.8V3h3z"/></svg>'
};
$$('[data-socials]').forEach(box => C.socials.forEach(s => {
  const a = el('a', 'btn social'); a.href = s.url; a.target = '_blank'; a.rel = 'noopener noreferrer';
  const ic = el('span'); ic.innerHTML = ICONS[s.icon] || ''; // ikon statis dari kode ini sendiri
  const tx = el('span'); tx.append(el('b', null, s.name), el('small', null, s.handle));
  a.append(ic, tx); box.append(a);
}));

/* ---------- pengaturan ---------- */
const DEF = { save: true, limit: true, proxy: true, calm: false };
let set = { ...DEF, ...read('andra_set', {}) };
function applySet() {
  $$('[data-set]').forEach(i => i.checked = set[i.dataset.set]);
  document.body.classList.toggle('calm', set.calm);
}
$$('[data-set]').forEach(i => i.onchange = () => {
  set[i.dataset.set] = i.checked; write('andra_set', set); applySet();
  if (i.dataset.set === 'limit') { store(history_); render(); }
});
$('#reset').onclick = () => { set = { ...DEF }; write('andra_set', set); applySet(); };

/* ---------- navigasi ---------- */
const PAGES = ['premium', 'finder', 'activity', 'owner'];
function go(page) {
  if (!PAGES.includes(page)) page = 'finder';
  $$('main section').forEach(s => s.hidden = s.id !== page);
  $$('.tl button').forEach(b => b.classList.toggle('active', b.dataset.page === page));
  document.body.style.setProperty('--i', PAGES.indexOf(page));
  $$('video').forEach(v => v.pause());
  write('andra_page', page);
  if (page === 'activity') render();
  scrollTo(0, 0);
}
$$('.tl button').forEach(b => b.onclick = () => go(b.dataset.page));

function drawer(open) { $('#drawer').classList.toggle('open', open); $('#drawer').inert = !open; $('#overlay').hidden = !open; }
$('#menuBtn').onclick = () => drawer(true);
$('#close').onclick = $('#overlay').onclick = () => drawer(false);
$$('[data-open]').forEach(b => b.onclick = () => { const p = document.getElementById(b.dataset.open); p.hidden = !p.hidden; });
addEventListener('keydown', e => { if (e.key === 'Escape') { drawer(false); $('#modal').hidden = true; } });

/* ---------- util ---------- */
async function copy(text, btn) {
  const old = btn.textContent;
  try { await navigator.clipboard.writeText(text); btn.textContent = 'Tersalin'; }
  catch { prompt('Salin link ini:', text); }
  setTimeout(() => btn.textContent = old, 1300);
}
async function getText(url) {
  const fetchIt = async u => {
    const c = new AbortController(), t = setTimeout(() => c.abort(), 30000);
    try { const r = await fetch(u, { signal: c.signal }); if (!r.ok) throw new Error('Server membalas ' + r.status); return await r.text(); }
    finally { clearTimeout(t); }
  };
  try { return await fetchIt(url); }
  catch (e) { if (!set.proxy) throw e; return fetchIt(C.finder.proxy + encodeURIComponent(url)); }
}
function isPreset(u) {
  try { const x = new URL(u); return x.protocol === 'https:' && (/(^|\.)(alightcreative\.com|alight\.link)$/.test(x.hostname) || x.hostname === 'drive.google.com'); }
  catch { return false; }
}
const findPresets = text => [...new Set((text.replace(/\\\//g, '/').replace(/\\u0026/g, '&').match(/https:\/\/[^\s"'\\<>]+/g) || []).filter(isPreset))];
const absUrl = u => u && u.startsWith('/') ? 'https://www.tikwm.com' + u : u;

function presetCards(box, links) {
  links.forEach((u, i) => {
    const card = el('div', 'item');
    card.append(el('b', null, 'Preset ' + (i + 1)), el('small', null, u));
    const row = el('div', 'row'), open = el('a', 'btn solid', 'Buka preset'), c = el('button', null, 'Salin link'), s = el('button', null, 'Bagikan');
    open.href = u; open.target = '_blank'; open.rel = 'noopener noreferrer';
    c.onclick = () => copy(u, c);
    s.onclick = async () => { if (!navigator.share) return copy(u, s); try { await navigator.share({ url: u }); } catch {} };
    row.append(open, c, s); card.append(row); box.append(card);
  });
}
async function download(btn, url, name) {
  const old = btn.textContent; btn.disabled = true; btn.textContent = 'Mengunduh...';
  try {
    const r = await fetch(url); if (!r.ok) throw 0;
    const obj = URL.createObjectURL(await r.blob()), a = el('a');
    a.href = obj; a.download = name; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(obj), 60000);
    btn.textContent = old; btn.disabled = false;
  } catch {
    const a = el('a', 'btn', 'Buka file'); a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer'; btn.replaceWith(a);
  }
}
function videoBox(box, d) {
  if (!d) return;
  const card = el('div', 'panel');
  if (d.play) { const v = el('video'); v.controls = true; v.playsInline = true; v.preload = 'metadata'; v.src = absUrl(d.play); card.append(v); }
  if (d.title) card.append(el('p', 'text', d.title));
  if (d.author?.unique_id) card.append(el('p', 'text', '@' + d.author.unique_id));
  const row = el('div', 'row');
  [['Download video', d.play, '.mp4'], ['Download audio', d.music, '.mp3']].forEach(([t, u, ext]) => {
    if (!u) return;
    const b = el('button', null, t); b.onclick = () => download(b, absUrl(u), 'andra-am-' + Date.now() + ext); row.append(b);
  });
  card.append(row); box.append(card);
}
async function pasteInto(inp, onFail) {
  try { const t = (await navigator.clipboard.readText()).trim(); if (t) { inp.value = t; inp.dispatchEvent(new Event('input')); } }
  catch { inp.focus(); if (onFail) onFail(); }
}

/* ---------- AM PREMIUM ---------- */
const P = C.premium;
const A = { f1: $('#f-alight'), f2: $('#f-magic'), p2: $('#p-magic'), box: $('#r-alight'), b1: $('#b-alight'), b2: $('#b-magic'), desc: $('#a-desc'), note: $('#a-note'), email: '' };

function pick(obj, keys) {
  if (!obj || typeof obj !== 'object') return null;
  for (const k of keys) if (typeof obj[k] === 'string' && obj[k]) return obj[k];
  for (const v of Object.values(obj)) if (v && typeof v === 'object') { const r = pick(v, keys); if (r) return r; }
  return null;
}
const serverMsg = r => pick(r.json, ['message', 'msg', 'error', 'reason']);
function outcome(r) {
  const j = r.json;
  if (j && typeof j === 'object' && !Array.isArray(j)) {
    if (j.status === true) return r.ok ? 'ok' : 'unknown';
    if (j.status === false || j.error) return 'fail';
  }
  if (!r.ok) return 'fail';
  if (!j || typeof j !== 'object') return 'unknown';
  const flag = [j.success, j.ok, j.status].find(v => v !== undefined);
  if (flag === true || flag === 200 || (typeof flag === 'string' && /^(success|ok|true|sent|active)$/i.test(flag))) return 'ok';
  if (flag === false || (typeof flag === 'number' && flag >= 400) || (typeof flag === 'string' && /^(error|fail|failed|false|invalid|expired)$/i.test(flag))) return 'fail';
  return 'unknown';
}
async function request(url) {
  const ctrl = new AbortController(), t = setTimeout(() => ctrl.abort(), P.timeout);
  try {
    const res = await fetch(url, { signal: ctrl.signal }), text = await res.text();
    let json = null; try { json = JSON.parse(text); } catch {}
    return { ok: res.ok, status: res.status, text, json };
  } finally { clearTimeout(t); }
}
const describeError = e => e?.name === 'AbortError' ? 'Server tidak merespons dalam 30 detik. Coba lagi.' : 'Request gagal. Biasanya karena CORS atau koneksi.';
function showState(box, kind, label, message) {
  box.replaceChildren(); box.className = 'status';
  const s = el('span', 'state ' + kind);
  s.append(el('i'), document.createTextNode(kind === 'wait' ? label + '…' : label));
  box.append(s);
  if (message && kind !== 'wait') box.append(el('p', 'msg', message));
}
function checkEmail(e) {
  if (e.includes('..') || !/^[A-Za-z0-9._%+\-]+@[A-Za-z0-9\-]+(\.[A-Za-z0-9\-]+)*\.[A-Za-z]{2,}$/.test(e)) return 'Format email tidak valid. Contoh: nama@gmail.com';
  if (!/@gmail\.com$/i.test(e)) return 'Gunakan email Gmail (@gmail.com).';
  return null;
}
function showStep(n) { A.f1.parentElement.hidden = n !== 1; A.p2.hidden = n !== 2; A.desc.hidden = n === 3; }
let cdTimer = null;
function startCooldown(btn) {
  let left = P.cooldown; btn.disabled = true; btn.textContent = 'Tunggu ' + left + ' dtk';
  clearInterval(cdTimer);
  cdTimer = setInterval(() => {
    if (--left <= 0) { clearInterval(cdTimer); btn.disabled = false; btn.textContent = 'Kirim link'; }
    else btn.textContent = 'Tunggu ' + left + ' dtk';
  }, 1000);
}
function showActive(email) {
  showStep(3); A.box.className = 'status'; A.box.replaceChildren();
  const s = el('span', 'state ok'); s.append(el('i'), document.createTextNode('Premium aktif'));
  const kv = el('div', 'kv'); kv.append(el('span', null, 'Email'), el('strong', null, email));
  const again = el('button', 'linkbtn', 'Aktifkan email lain'); again.type = 'button';
  again.onclick = () => {
    $('#email').value = ''; $('#magic').value = ''; A.email = '';
    A.box.replaceChildren(); A.box.className = 'status'; showStep(1); $('#email').focus();
  };
  A.box.append(s, kv, again);
}
A.f1.addEventListener('submit', async ev => {
  ev.preventDefault();
  const email = $('#email').value.trim(), bad = checkEmail(email);
  if (bad) return showState(A.box, 'err', 'Email tidak valid', bad);
  A.b1.disabled = true; showState(A.box, 'wait', 'Mengirim');
  try {
    const r = await request(P.send + '?' + new URLSearchParams({ apikey: P.apikey, email }));
    const o = outcome(r);
    if (o === 'fail') { showState(A.box, 'err', 'Gagal mengirim', serverMsg(r) || 'Server membalas dengan kode ' + r.status + '.'); A.b1.disabled = false; return; }
    A.email = email;
    if (o === 'ok') {
      A.note.textContent = 'Permintaan terkirim ke ' + email + '. Buka Gmail, cari pesan terbaru, tekan "Sign In To Alight Creative", salin URL-nya, lalu tempel di kolom bawah.';
      showState(A.box, 'ok', 'Terkirim', serverMsg(r));
    } else {
      A.note.textContent = 'Server merespons tapi tidak mengonfirmasi pengiriman ke ' + email + '. Cek Gmail untuk magic link, lalu tempel di kolom bawah.';
      showState(A.box, 'warn', 'Belum terkonfirmasi', serverMsg(r));
    }
    showStep(2); $('#magic').focus(); startCooldown(A.b1);
  } catch (e) { showState(A.box, 'err', 'Gagal mengirim', describeError(e)); A.b1.disabled = false; }
});
A.f2.addEventListener('submit', async ev => {
  ev.preventDefault();
  const link = $('#magic').value.trim();
  let valid = false; try { valid = /^https?:$/.test(new URL(link).protocol); } catch {}
  if (!valid) return showState(A.box, 'err', 'Magic link tidak valid', 'Tempel link lengkap dari email, diawali https://');
  A.b2.disabled = true; showState(A.box, 'wait', 'Memproses');
  try {
    const r = await request(P.verify + '?' + new URLSearchParams({ apikey: P.apikey, email: A.email, link }));
    const o = outcome(r);
    if (o === 'ok') showActive(A.email);
    else if (o === 'fail') showState(A.box, 'err', 'Gagal', serverMsg(r) || 'Server membalas dengan kode ' + r.status + '. Periksa magic link-nya.');
    else showState(A.box, 'warn', 'Belum terkonfirmasi', 'Server tidak menyatakan premium aktif, jadi statusnya belum bisa dipastikan.' + (serverMsg(r) ? ' Pesan server: ' + serverMsg(r) : ''));
  } catch (e) { showState(A.box, 'err', 'Gagal', describeError(e)); }
  finally { A.b2.disabled = false; }
});
$('#paste-email').onclick = () => pasteInto($('#email'));
$('#paste-magic').onclick = () => pasteInto($('#magic'));
$('#clear-email').onclick = () => { $('#email').value = ''; };
$('#clear-magic').onclick = () => { $('#magic').value = ''; };

/* ---------- AM FINDER ---------- */
const status_ = (text, kind = '') => { $('#status').textContent = text; $('#status').className = 'status ' + kind; };
$('#paste').onclick = () => pasteInto($('#link'), () => status_('Browser menolak akses clipboard. Tahan kolomnya lalu pilih Tempel.'));
$('#clear').onclick = () => { $('#link').value = ''; $('#result').replaceChildren(); status_(''); };
$('#form').onsubmit = async e => {
  e.preventDefault();
  const link = ($('#link').value.match(/https?:\/\/\S+/) || [''])[0];
  let host = ''; try { host = new URL(link).hostname; } catch {}
  $('#result').replaceChildren();
  if (!/(^|\.)tiktok\.com$/.test(host)) return status_('Link tidak valid. Contoh: https://vt.tiktok.com/xxxx', 'err');
  $('#go').disabled = $('#clear').disabled = true;
  status_('Mencari preset...');
  const q = encodeURIComponent(link);
  const video = getText(C.finder.video + q).then(t => { const j = JSON.parse(t); return j.code === 0 ? j.data : null; }).catch(() => null);
  let links = [], error = '';
  try { links = findPresets(await getText(C.finder.preset + q)); }
  catch (err) { error = err.name === 'AbortError' ? 'Server tidak merespons.' : 'Server preset tidak bisa dihubungi.'; }
  const d = await video;
  if (d?.title) links = [...new Set([...links, ...findPresets(d.title)])];
  videoBox($('#result'), d);
  presetCards($('#result'), links);
  if (links.length) status_(links.length + ' link preset ditemukan.', 'ok');
  else status_(error || 'Preset tidak ditemukan di video ini.', 'err');
  if (links.length && set.save) {
    const old = history_.find(x => x.id === link);
    store([{ id: link, time: Date.now(), links, title: d?.title || '', fav: !!old?.fav }, ...history_.filter(x => x.id !== link)]);
  }
  $('#go').disabled = $('#clear').disabled = false;
};

/* ---------- RIWAYAT ---------- */
let history_ = read('andra_history', []);
if (!Array.isArray(history_)) history_ = [];
function store(list) {
  let n = 0;
  history_ = set.limit ? list.filter(x => x.fav || ++n <= 20) : list;
  write('andra_history', history_);
}
let favOnly = false;
function render() {
  const q = $('#search').value.trim().toLowerCase(), box = $('#list');
  const data = history_.filter(x => (!favOnly || x.fav) && (x.id + ' ' + x.title).toLowerCase().includes(q));
  box.replaceChildren();
  if (!data.length) return box.append(el('div', 'item', 'Belum ada riwayat. Cari preset di AM Finder, hasilnya muncul di sini.'));
  data.forEach(x => {
    const card = el('div', 'item'), head = el('div', 'head'), info = el('div');
    info.append(el('b', null, x.title || x.id), el('small', null, new Date(x.time).toLocaleString('id-ID')));
    head.append(el('div', 'letter', (x.title || 'P').trim().charAt(0).toUpperCase() || 'P'), info);
    const row = el('div', 'row'), see = el('button', null, 'Lihat'), fav = el('button', null, x.fav ? '★' : '☆'), del = el('button', null, 'Hapus'), detail = el('div');
    fav.setAttribute('aria-label', 'Favorit');
    detail.hidden = true; detail.style.marginTop = '10px';
    see.onclick = () => { detail.hidden = !detail.hidden; if (!detail.childElementCount) presetCards(detail, (x.links || []).filter(isPreset)); };
    fav.onclick = () => { x.fav = !x.fav; store(history_); render(); };
    del.onclick = () => { store(history_.filter(y => y !== x)); render(); };
    row.append(see, fav, del); card.append(head, row, detail); box.append(card);
  });
}
$('#search').oninput = render;
$('#favOnly').onclick = () => { favOnly = !favOnly; $('#favOnly').textContent = favOnly ? '★ Favorit saja' : '☆ Favorit saja'; $('#favOnly').setAttribute('aria-pressed', favOnly); render(); };
$('#wipe').onclick = () => { if (history_.length && confirm('Hapus semua riwayat, termasuk favorit?')) { store([]); render(); } };

/* ---------- popup sekali ---------- */
const seen = () => { $('#modal').hidden = true; write('andra_seen', 1); };
$('#later').onclick = seen;
$('#modal').addEventListener('click', e => { if (e.target.closest('a.social')) seen(); });
if (!read('andra_seen', 0)) $('#modal').hidden = false;

/* ---------- mulai ---------- */
setTheme(read('andra_theme', 'dark'));
applySet();
go(read('andra_page', 'finder'));
})();
