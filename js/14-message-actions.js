/* ---------- anti-spam, audio, clic droit, réactions ---------- */
const SPAM = { max: 5, win: 4000, lock: 3000 }; // plus de 5 messages en 4 s : envoi bloqué 3 s
let sendLog = [], spamUntil = 0, spamTimer = null, editing = null;
const phText = () => editing ? '✏ Modifier le message… (Échap pour annuler)' : 'Écrire un message chiffré…';
function spamTick() {
  const left = spamUntil - Date.now(), inp = $('#inp'), bs = $('#bS');
  if (left > 0) {
    if (inp) inp.placeholder = `⏳ Trop de messages : réessaie dans ${Math.ceil(left / 1000)} s`;
    if (bs) bs.classList.add('lock');
    if (!spamTimer) spamTimer = setInterval(spamTick, 250);
  } else {
    if (inp) inp.placeholder = phText();
    if (bs) bs.classList.remove('lock');
    clearInterval(spamTimer); spamTimer = null;
  }
}
function spamCheck() {
  const now = Date.now();
  if (now < spamUntil) { toast(`Anti-spam : réessaie dans ${Math.ceil((spamUntil - now) / 1000)} s`); return false; }
  sendLog = sendLog.filter(t => now - t < SPAM.win);
  if (sendLog.length >= SPAM.max) { spamUntil = now + SPAM.lock; toast('Anti-spam : trop de messages, envoi bloqué 3 s'); spamTick(); return false; }
  sendLog.push(now); return true;
}
const inLog = {}, inWarn = {};
function floodIn(cid) {
  const now = Date.now(), l = inLog[cid] = (inLog[cid] || []).filter(t => now - t < 5000);
  if (l.length >= 25) { if (!inWarn[cid] || now - inWarn[cid] > 10000) { inWarn[cid] = now; toast(nameOf(cid) + ' envoie trop de messages : ignorés'); } return true; }
  l.push(now); return false;
}
const midOf = (m, key) => /^[a-z0-9]{10}$/.test(String(m)) && !(msgs[key] || []).some(x => x.id === m) ? m : rid(10);
function recFor(cid, d) {
  const gid = typeof d.gid === 'string' ? d.gid : null, key = gid || cid;
  if (gid && !(groups[gid] && groups[gid].members.includes(cid))) return null;
  if (!/^[a-z0-9]{10}$/.test(String(d.mid))) return null;
  const rec = (msgs[key] || []).find(x => x.id === d.mid);
  return rec ? { key, rec } : null;
}
function refreshMsg(key, rec) {
  if (key !== cur) return;
  const els = document.querySelectorAll(`#msgs [data-mid="${rec.id}"]`);
  if (els.length) { els[0].insertAdjacentHTML('beforebegin', msgHTML(rec)); els.forEach(x => x.remove()); }
}
const rxHTML = r => {
  const e = Object.entries(r.rx || {}).filter(([, a]) => a.length);
  return e.length ? `<div class="rx">${e.map(([k, a]) => `<span class="rxc ${a.includes(MYID) ? 'me' : ''}" data-act="react" data-mid="${r.id}" data-e="${esc(k)}">${rxFace(k, r.rce)} ${a.length}</span>`).join('')}</div>` : '';
};
const peersOf = id => groups[id] ? groups[id].members.filter(m => m !== MYID) : [id];
function sendToPeers(id, o) {
  let n = 0;
  for (const p of peersOf(id)) {
    const q = groups[id] ? { ...o, gid: id } : o;
    if (sec(p, q)) n++; else if (q.t === 'del' || q.t === 'edit') obTomb(p, q); // hors ligne : « tombstone » rejoué à la reconnexion
  }
  return n;
}
function reactTo(mid, e) {
  const rec = (msgs[cur] || []).find(x => x.id === mid); if (!rec || rec.sys || rec.kind === 'tr') return;
  const rx = rec.rx = rec.rx || {};
  if (/^:[a-z0-9_]{2,20}:$/.test(e)) { const n = e.slice(1, -1); if (!myEmojis[n]) return; (rec.rce = rec.rce || {})[n] = myEmojis[n]; }
  if (!rx[e] && Object.keys(rx).length >= 12) return toast('Trop de réactions différentes');
  const a = rx[e] = rx[e] || [], i = a.indexOf(MYID), on = i < 0;
  if (on) a.push(MYID); else a.splice(i, 1);
  if (!a.length) delete rx[e];
  saveMsgs(cur); refreshMsg(cur, rec); sendToPeers(cur, { t: 'react', mid, e, on, ce: rxCe(e) });
}
function startEdit(rec) {
  const i = $('#inp'); if (!i) return;
  editing = rec.id; i.value = rec.text; i.placeholder = phText(); i.focus();
  i.style.height = 'auto'; i.style.height = Math.min(i.scrollHeight, 140) + 'px';
}
function applyEdit(text) {
  const rec = (msgs[cur] || []).find(x => x.id === editing), inp = $('#inp');
  if (rec && rec.me && !rec.kind && !rec.sys && text !== rec.text) {
    rec.text = text.slice(0, 8000); rec.edited = true; rec.ce = usedCustom(rec.text); saveMsgs(cur);
    sendToPeers(cur, { t: 'edit', mid: rec.id, text: rec.text, ce: rec.ce }); refreshMsg(cur, rec);
  }
  editing = null; inp.value = ''; inp.style.height = 'auto'; inp.placeholder = phText();
}
function delLocal(rec) {
  if (rec.tid && live[rec.tid] && ['active', 'waiting'].includes(rec.state)) return toast('Annule d’abord le transfert');
  if (rec.pend) for (const p of rec.pend) obDrop(p, rec.id, ['msg', 'gmsg', 'edit']); // jamais parti : on l’annule
  msgs[cur] = (msgs[cur] || []).filter(x => x !== rec); saveMsgs(cur);
  const els = document.querySelectorAll(`#msgs [data-mid="${rec.id}"]`); els.length ? els.forEach(x => x.remove()) : renderMsgs(); updateHeader();
  renderContacts();
}
function delAll(rec) { sendToPeers(cur, { t: 'del', mid: rec.id }); delLocal(rec); toast('Message supprimé pour tout le monde (les contacts hors ligne le recevront à leur retour)'); }
function forwardMsg(rec) {
  const list = Object.values(contacts); if (!list.length) return toast('Aucun contact');
  modal(`<div class="mh"><h3>Transférer à…</h3></div><div class="mb">${list.map(c => `<div class="mem fw" data-id="${c.id}" style="cursor:pointer">${av(c, 34, stOf(c))}<span>${esc(c.name)}</span></div>`).join('')}</div>`, (m, close) => {
    m.onclick = e => { const x = e.target.closest('.fw'); if (x) { close(); doForward(rec, x.dataset.id); } };
  });
}
function doForward(rec, id) {
  if (rec.kind === 'tr') {
    if (!rec.dest || !fs.existsSync(rec.dest)) return toast('Fichier introuvable');
    if (spamCheck()) sendPaths(id, [rec.dest], !!rec.media); return;
  }
  const c = conns.get(id); if (!c || !c.open || !c._key) { toast('Contact hors ligne'); connect(id); return; }
  if (!spamCheck()) return;
  const mid = rid(10); sendSec(c, { t: 'msg', mid, text: rec.text, gif: rec.gif, ce: rec.ce });
  addMsg(id, { id: mid, me: true, text: rec.text, gif: rec.gif, ce: rec.ce, ts: Date.now() });
  toast('Transféré à ' + nameOf(id));
}
const REACTS = ['👍', '❤️', '😂', '😮', '😢', '🔥'];
function closeMenu() { const m = $('#ctxm'); if (m) m.remove(); }
function showMenu(x, y, groupsOfItems, reacts, rec) {
  closeMenu();
  const m = document.createElement('div'); m.id = 'ctxm'; m.className = 'cmenu'; const fns = [];
  m.innerHTML = (reacts ? `<div class="crx">${reacts.map(e => `<button data-r="${esc(e)}">${rxFace(e, rec && rec.rce)}</button>`).join('')}</div>` : '')
    + groupsOfItems.filter(g => g.length).map(g => g.map(it => `<button class="ci ${it.cls || ''}" data-i="${fns.push(it.fn) - 1}">${esc(it.label)}</button>`).join('')).join('<i class="csep"></i>');
  document.body.append(m);
  m.style.left = Math.max(6, Math.min(x, innerWidth - m.offsetWidth - 6)) + 'px';
  m.style.top = Math.max(6, Math.min(y, innerHeight - m.offsetHeight - 6)) + 'px';
  m.onclick = e => { const b = e.target.closest('button'); if (!b) return; closeMenu(); if (b.dataset.r) reactTo(rec.id, b.dataset.r); else fns[+b.dataset.i](); };
}
document.addEventListener('mousedown', e => { if (!e.target.closest('#ctxm')) closeMenu(); }, true);
document.addEventListener('wheel', e => { if (!e.target.closest('#ctxm')) closeMenu(); }, { passive: true });
addEventListener('blur', closeMenu);
function copyImgEl(i) {
  const b = i.getBoundingClientRect();
  rbIpc.invoke('copy-img', Math.round(Math.min(innerWidth - 1, Math.max(0, b.left + b.width / 2))), Math.round(Math.min(innerHeight - 1, Math.max(0, b.top + b.height / 2))));
  toast('Image copiée');
}
const copyTxt = (t, msg) => { navigator.clipboard.writeText(t); toast(msg || 'Copié'); };
function msgMenu(e) {
  const el = e.target.closest('.m[data-mid]'); if (!el) return;
  const rec = (msgs[cur] || []).find(x => x.id === el.dataset.mid); if (!rec) return;
  e.preventDefault();
  const sel = String(getSelection()).trim(), img = el.querySelector('img.gif,img.mimg'), isTr = rec.kind === 'tr';
  const g1 = [], g2 = [], g3 = [];
  if (!isTr && (rec.text || rec.gif || rec.stk)) g1.push({ label: 'Répondre', fn: () => startReply(rec) });
  if (!isTr && rec.stk) g1.push({ label: 'Ajouter à mes stickers', fn: () => addStickerData(rec.stk) });
  if (sel) g1.push({ label: 'Copier la sélection', fn: () => copyTxt(sel) });
  if (rec.text) g1.push({ label: 'Copier le texte', fn: () => copyTxt(rec.text) });
  if (isTr) g1.push({ label: 'Copier le nom', fn: () => copyTxt(rec.name) });
  if (img) {
    g1.push({ label: 'Copier l’image', fn: () => copyImgEl(img) });
    g1.push({ label: 'Agrandir', fn: () => lightbox(img.src, img.dataset.o) });
  }
  if (!isTr && rec.gif && /^https:/.test(rec.gif)) g1.push({ label: 'Copier le lien du GIF', fn: () => copyTxt(rec.gif, 'Lien copié') });
  if (!isTr && rec.gif) g2.push({ label: 'Télécharger', fn: () => saveMedia(rec.gif) });
  if (isTr && rec.media && rec.state === 'done' && rec.dest && fs.existsSync(rec.dest)) g2.push({ label: 'Télécharger', fn: () => saveMedia(fileURL(rec.dest)) });
  if (isTr && rec.state === 'done' && rec.dest) g2.push({ label: 'Ouvrir l’emplacement', fn: () => rbIpc.invoke('reveal', rec.dest) });
  if (!isTr && rec.text) g2.push({ label: 'Citer', fn: () => { const i = $('#inp'); if (i) { insertText('> ' + rec.text.split('\n').join('\n> ') + '\n'); } } });
  if ((!isTr && (rec.text || rec.gif)) || (isTr && rec.media && rec.dest)) g2.push({ label: 'Transférer…', fn: () => forwardMsg(rec) });
  if (rec.me && !isTr && rec.text) g2.push({ label: 'Modifier', fn: () => startEdit(rec) });
  if (!rec.sys) g2.push({ label: rec.pinned ? 'Désépingler' : 'Épingler', fn: () => togglePin(rec) });
  g2.push({ label: 'Détails', fn: () => toast(`${rec.me ? 'Envoyé' : 'Reçu'} le ${new Date(rec.ts).toLocaleString('fr-FR')}${rec.edited ? ' (modifié)' : ''}`) });
  g3.push({ label: 'Supprimer pour moi', cls: 'danger', fn: () => delLocal(rec) });
  if (rec.me && !isTr) g3.push({ label: 'Supprimer pour tous', cls: 'danger', fn: () => delAll(rec) });
  showMenu(e.clientX, e.clientY, [g1, g2, g3], !isTr && !rec.sys && rec.kind !== 'game' ? [...REACTS, ...customReacts()] : null, rec);
}
$('#contacts').addEventListener('contextmenu', e => {
  const t = e.target.closest('.ct'); if (!t) return;
  const id = t.dataset.id, g = groups[id], o = contacts[id] || g; if (!o) return;
  e.preventDefault();
  showMenu(e.clientX, e.clientY, [[
    { label: 'Ouvrir la discussion', fn: () => openChat(id) },
    ...xCtxItems(id),
    { label: g ? 'Infos du groupe' : 'Voir le profil', fn: () => { openChat(id); g ? openGroupInfo(id) : openContactProfile(id); } },
    ...(o.unread ? [{ label: 'Marquer comme lu', fn: () => { o.unread = 0; saveContacts(); saveGroups(); renderContacts(); } }] : []),
    ...(!g ? [{ label: 'Copier le code', fn: () => copyTxt(id, 'Code copié') }] : [])
  ], [{ label: 'Effacer l’historique', cls: 'danger', fn: () => { msgs[id] = []; saveMsgs(id); if (cur === id) renderMsgs(); renderContacts(); } }]], null, null);
});

// lecteur audio avec forme d'onde
const isAudio = p => (mediaMime(p) || '').startsWith('audio/');
const fmtT = s => isFinite(s) ? Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0') : '–:––';
function apDraw(ap) {
  const cv = ap.querySelector('canvas'), a = ap.querySelector('audio'), x = cv.getContext('2d'), W = cv.width, H = cv.height;
  const pk = ap._pk || Array.from({ length: 48 }, (_, i) => .3 + .18 * Math.sin(i * .8) * Math.cos(i * .3)), n = pk.length, bw = W / n;
  const me = !!ap.closest('.m.me'), pr = a.duration ? a.currentTime / a.duration : 0, cs = getComputedStyle(document.documentElement);
  const on = me ? 'rgba(255,255,255,.96)' : cs.getPropertyValue('--accent').trim(), off = me ? 'rgba(255,255,255,.42)' : cs.getPropertyValue('--muted').trim();
  x.clearRect(0, 0, W, H);
  for (let i = 0; i < n; i++) { const h = Math.max(4, pk[i] * H * .92); x.fillStyle = i / n < pr ? on : off; x.beginPath(); x.roundRect(i * bw + 1, (H - h) / 2, Math.max(2, bw - 2.5), h, 2); x.fill(); }
}
async function apPeaks(ap) {
  try {
    const p = urlToPath(ap.querySelector('audio').getAttribute('src'));
    if (fs.statSync(p).size > 25 * 1024 * 1024) return;
    const b = fs.readFileSync(p), d = await new OfflineAudioContext(1, 1, 44100).decodeAudioData(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
    const ch = d.getChannelData(0), N = 48, step = Math.max(1, Math.floor(ch.length / N)), pk = []; let mx = 0;
    for (let i = 0; i < N; i++) { let s = 0, c = 0; for (let j = i * step; j < Math.min(ch.length, (i + 1) * step); j += Math.max(1, step >> 6)) { s += Math.abs(ch[j]); c++; } const v = c ? s / c : 0; pk.push(v); if (v > mx) mx = v; }
    ap._pk = pk.map(v => mx ? Math.max(.08, v / mx) : .08); apDraw(ap);
  } catch {}
}
function bindAudio(box) {
  const on = (ev, fn) => box.addEventListener(ev, e => { if (e.target.tagName !== 'AUDIO') return; const ap = e.target.closest('.ap'); if (ap) fn(ap, e.target); }, true);
  on('loadedmetadata', (ap, a) => { ap.querySelector('.ap-dur').textContent = fmtT(a.duration); apDraw(ap); if (!ap._tried) { ap._tried = true; apPeaks(ap); } });
  on('timeupdate', (ap, a) => { ap.querySelector('.ap-cur').textContent = fmtT(a.currentTime); apDraw(ap); });
  on('play', (ap, a) => { ap.querySelector('.ap-play').textContent = '❚❚'; document.querySelectorAll('.ap audio').forEach(x => { if (x !== a) x.pause(); }); });
  const stop = ap => { ap.querySelector('.ap-play').textContent = '▶'; };
  on('pause', stop); on('ended', stop);
}

