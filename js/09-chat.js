/* ---------- chat ---------- */
function hdHTML() {
  if (groups[cur]) {
    const g = groups[cur];
    return `<div class="hdl" id="hdl">${av(g, 42)}<div><b>👥 ${esc(dc(g).name)}</b><small id="sub"></small></div></div><div class="row"><button class="act" id="bF" title="Envoyer des fichiers">${SV.fileUp}<span>Fichiers</span></button><button class="act" id="bD" title="Envoyer un dossier">${SV.folderUp}<span>Dossier</span></button>${xHdBtns()}${xBtnC()}</div>`;
  }
  const c = contacts[cur];
  return `<div class="hdl" id="hdl">${av(c, 42, stOf(c))}<div><b>${nameHTML(dc(c))}</b><small id="sub"></small></div></div><div class="row"><button class="act" id="bF" title="Envoyer des fichiers">${SV.fileUp}<span>Fichiers</span></button><button class="act" id="bD" title="Envoyer un dossier">${SV.folderUp}<span>Dossier</span></button>${xHdBtns()}${xBtnC()}</div>`;
}
function bindHeader() {
  $('#hdl').onclick = () => groups[cur] ? openGroupInfo(cur) : openContactProfile(cur);
  const f = $('#bF'), d = $('#bD');
  if (f) f.onclick = async () => { const p = await rbIpc.invoke('pick', 'files'); if (p.length) confirmSend(p, 'raw'); };
  if (d) d.onclick = async () => { const p = await rbIpc.invoke('pick', 'folder'); if (p.length) confirmSend(p, 'raw'); };
  const bc = $('#bC'); if (bc) bc.onclick = () => openConvoCfg(cur);
  xBindHdBtns();
  updateSub();
}
function updateHeader() { const h = $('#hd'); if (!h || !cur) return; h.innerHTML = hdHTML(); bindHeader(); }
function renderMain() {
  if (voc) vocStop(false);   // changer de discussion annule l'enregistrement en cours
  const m = $('#main');
  if (!cur || (!contacts[cur] && !groups[cur])) {
    cur = null;
    m.innerHTML = `<div class="drag"></div><div class="welcome"><div class="big">🚀</div><h2>Bienvenue, ${esc(profile.name)}</h2>Envoie des dossiers de n’importe quelle taille, en direct, chiffrés de bout en bout.<br>Ton code : <b style="color:var(--accent)">${esc(MYID)}</b> — donne-le à tes contacts<br>ou ajoute le leur avec « Contact ».</div>`;
    return;
  }
  m.innerHTML = `<div id="wall"></div><div class="hd" id="hd">${hdHTML()}</div>
  <div id="msgs"></div><div id="drop">📂 Dépose tes fichiers ou dossiers ici</div>
  <div class="cmp"><textarea id="inp" rows="1" placeholder="Écrire un message chiffré…"></textarea><button class="ico" id="bM" title="Image, GIF, vidéo ou son (100 Mo max, stockage temporaire)">${SV.image}</button><button class="ico" id="bV" title="Message vocal (clique pour enregistrer, re-clique pour envoyer)">${SV.mic}</button><button class="ico" id="bE" title="Emojis, GIF et emojis perso">${SV.smile}</button><button class="ico send" id="bS" title="Envoyer"><svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M2 21l21-9L2 3v7l15 2-15 2z"/></svg></button></div>`;
  applyWall(); bindHeader(); renderMsgs();
  $('#bS').onclick = sendText;
  $('#bV').onclick = vocStart;
  $('#bE').onclick = e => { e.stopPropagation(); togglePicker(); };
  $('#bM').onclick = async () => {
    const p = await rbIpc.invoke('pick', 'media'); if (p.length) confirmSend(p);
  };
  const inp = $('#inp');
  inp.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendText(); } });
  inp.addEventListener('input', () => {
    inp.style.height = 'auto'; inp.style.height = Math.min(inp.scrollHeight, 140) + 'px';
    xSendTyping();
  });
  inp.focus();
  $('#msgs').addEventListener('click', onMsgClick);
  bindChatScroll();
  $('#msgs').addEventListener('contextmenu', msgMenu); bindAudio($('#msgs')); spamTick();
  $('#msgs').addEventListener('error', e => {
    const t = e.target;
    if (t.matches && t.matches('.mimg,.mv,.ap audio')) (t.closest('.ap') || t).replaceWith(Object.assign(document.createElement('div'), { className: 'mgone', textContent: 'Aperçu impossible (format non pris en charge par l’application)' }));
  }, true);
}
function updateSub() {
  const s = $('#sub'); if (!s || !cur) return;
  if (groups[cur]) { const g = groups[cur]; s.textContent = xTypingText(cur) || '🔒 ' + g.members.map(nameOf).join(', '); return; }
  const c = contacts[cur];
  const cn = conns.get(cur);
  s.textContent = (typingUntil[cur] || 0) > Date.now() ? '✍ est en train d’écrire…' : (cn && cn._key ? '🔒 ' : '') + STATUS[stOf(c)] + xSeen(c) + (xSubExtra(c) || (c.bio ? ' · ' + c.bio : ''));
}
function renderMsgs() {
  const box = $('#msgs'); if (!box) return;
  let day = '', h = '';
  for (const r of msgs[cur] || []) {
    const d = fmtDay(r.ts);
    if (d !== day) { day = d; h += `<div class="day">${esc(d)}</div>`; }
    h += msgHTML(r);
  }
  box.innerHTML = h || '<div class="welcome"><div class="big">👋</div>Dis bonjour ou dépose un dossier ici.</div>';
  chatOpened();
}
function msgHTML(r) {
  if (r.sys) return `<div class="day">${esc(r.text)}</div>`;
  if (r.kind === 'tr') return trHTML(r);
  if (r.kind === 'game') return gameCardHTML(r, cur);
  const who = !r.me && r.from && groups[cur] ? `<div class="who" style="color:${nameColor(r.from)}">${contacts[r.from] ? nameHTML(dc(contacts[r.from])) : esc(nameOf(r.from))}${tagHTML(contacts[r.from], true)}</div>` : '';
  const gif = r.gif ? `<div class="mwrap"><img class="gif" src="${esc(r.gif)}" data-o="${esc(r.gif)}" loading="lazy"><button class="mdl" data-act="dlimg" title="Télécharger">${SV.save}</button></div>` : r.gifLost ? '<i style="opacity:.7">🎞 GIF (non conservé)</i>' : '';
  const stk = r.stk ? `<img class="stk" src="${esc(r.stk)}" draggable="false">` : '', rpq = r.rp ? xRpHTML(r.rp) : '';
  const emb = r.text && !r.gif && !r.stk && !r.gifLost ? embedsOf(r.text) : null;
  const pendTag = r.pend && r.pend.length ? '<span class="pend" title="En attente : sera envoyé quand le contact sera de retour">⏳</span>' : '';
  if (emb) {   // le texte est un message ; l'aperçu est un 2e message juste dessous (même auteur, même côté)
    const ts = `<span class="ts">${pendTag}${r.edited ? 'modifié · ' : ''}${fmtTime(r.ts)}</span>`, cls = `m ${r.me ? 'me' : 'th'}`;
    return `<div class="${cls}" data-mid="${r.id}"><div class="b">${who}${rpq}${rich(r.text, r.ce)}${rxHTML(r)}${ts}</div></div><div class="${cls} emb2" data-mid="${r.id}"><div class="b gifb embb">${emb.html}</div></div>`;
  }
  return `<div class="m ${r.me ? 'me' : 'th'}" data-mid="${r.id}"><div class="b ${(r.gif || r.gifLost || r.stk) && !r.text ? 'gifb' : ''}${r.stk && !r.text ? ' stkb' : ''}${isBig(r) ? ' bigemo' : ''}">${who}${rpq}${gif}${stk}${r.text ? rich(r.text, r.ce) : ''}${rxHTML(r)}<span class="ts">${pendTag}${r.edited ? 'modifié · ' : ''}${fmtTime(r.ts)}</span></div></div>`;
}
function addMsg(id, r) {
  (msgs[id] = msgs[id] || []).push(r); saveMsgs(id); sfxMsg(id, r); if (id === cur) msgFxCheck(r);
  if (id === cur) { const box = $('#msgs'); if (box) { const w = box.querySelector('.welcome'); if (w) box.innerHTML = ''; box.insertAdjacentHTML('beforeend', msgHTML(r)); box.querySelectorAll(`[data-mid="${r.id}"]`).forEach(x => x.classList.add('in')); chatArrive(r); } }
  else if (!r.me && !r.sys) { const o = contacts[id] || groups[id]; if (o) { o.unread = (o.unread || 0) + 1; groups[id] ? saveGroups() : saveContacts(); } }
  renderContacts();
}
function openChat(id) {
  closeDrawer();
  const _pv = cur, _ids = [...document.querySelectorAll('#contacts .ct')].map(e => e.dataset.id);
  editing = null; replyTo = null; cur = id; const o = contacts[id] || groups[id]; o.unread = 0; saveContacts(); saveGroups();
  renderContacts(); renderMain();
  if (_pv !== id) txStart(_ids.indexOf(id) < _ids.indexOf(_pv) ? 'up' : 'down');
  if (groups[id]) groups[id].members.forEach(m => m !== MYID && connect(m));
  else if (!isOn(contacts[id])) connect(id);
}
function dispatchMsg(text, gif, stk) {
  if (!spamCheck()) return false;
  const ce = usedCustom(text), mid = rid(10), rp = replyTo ? { ...replyTo } : undefined;
  const rec = { id: mid, me: true, text, gif, ce, stk, rp, ts: Date.now() };
  if (groups[cur]) {
    const g = groups[cur], pend = []; let n = 0;
    for (const m of g.members) {
      if (m === MYID) continue;
      const o = { t: 'gmsg', gid: g.gid, mid, text, gif, ce, stk, rp };
      if (sec(m, o)) n++; else { obPush(m, o); pend.push(m); connect(m); }
    }
    if (!n && !pend.length) { toast('Aucun autre membre dans ce groupe'); return false; }
    if (pend.length) { rec.pend = pend; toast('Membre(s) hors ligne : message mis en attente, envoyé à leur retour'); }
    addMsg(cur, { ...rec, from: MYID });
  } else {
    const c = conns.get(cur), o = { t: 'msg', mid, text, gif, ce, stk, rp };
    if (c && c.open && c._key) sendSec(c, o);
    else {
      obPush(cur, o); rec.pend = [cur];
      toast('Contact hors ligne : message mis en attente, envoyé à sa reconnexion');
      if (!c || !c.open) connect(cur);
    }
    addMsg(cur, rec);
  }
  if (replyTo) clearReply();
  return true;
}
function sendText() {
  const inp = $('#inp'); const text = inp.value.trim(); if (!text) return;
  if (editing) return applyEdit(text);
  if (dispatchMsg(text, null)) { inp.value = ''; inp.style.height = 'auto'; }
}

/* ---------- messages vocaux ---------- */
// clic sur le micro = enregistrer ; re-clic (ou « Envoyer ») = envoyer. L'enregistrement est converti en WAV 16 kHz mono
// (durée toujours lisible, le lecteur audio du chat s'en sert tel quel) puis part comme un média du chat, sans file d'attente.
const VOC_MAX = 180;   // secondes
let voc = null;
function vocCss() {
  if (document.getElementById('vocCss')) return;
  const s = document.createElement('style'); s.id = 'vocCss';
  s.textContent = '.voc{flex:1;display:flex;align-items:center;gap:10px;min-width:0;padding:0 8px}.voc-dot{width:10px;height:10px;border-radius:50%;background:#ef4444;animation:vocb 1s infinite}.voc-t{font-variant-numeric:tabular-nums}.voc-h{color:var(--muted);font-size:.9em;flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#bV.rec{color:#ef4444}@keyframes vocb{50%{opacity:.25}}';
  document.head.append(s);
}
async function vocWav(blob) {
  const ac = new AudioContext();
  try {
    const src = await ac.decodeAudioData(await blob.arrayBuffer()), rate = 16000;
    const off = new OfflineAudioContext(1, Math.max(1, Math.ceil(src.duration * rate)), rate);
    const s = off.createBufferSource(); s.buffer = src; s.connect(off.destination); s.start();
    const pcm = (await off.startRendering()).getChannelData(0), n = pcm.length * 2, out = B.alloc(44 + n);
    out.write('RIFF', 0); out.writeUInt32LE(36 + n, 4); out.write('WAVEfmt ', 8);
    out.writeUInt32LE(16, 16); out.writeUInt16LE(1, 20); out.writeUInt16LE(1, 22); out.writeUInt32LE(rate, 24); out.writeUInt32LE(rate * 2, 28); out.writeUInt16LE(2, 32); out.writeUInt16LE(16, 34);
    out.write('data', 36); out.writeUInt32LE(n, 40);
    for (let i = 0; i < pcm.length; i++) out.writeInt16LE(Math.round(Math.max(-1, Math.min(1, pcm[i])) * 32767), 44 + i * 2);
    return out;
  } finally { ac.close(); }
}
async function vocStart() {
  if (voc) return vocStop(true);
  if (groups[cur]) return toast('Les messages vocaux s’envoient dans une discussion privée');
  const cid = cur, c = conns.get(cid);
  if (!c || !c.open || !c._key) { toast('Contact hors ligne : message vocal impossible pour l’instant'); connect(cid); return; }
  if (!MEDIA_DIR) return toast('Stockage temporaire indisponible');
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch { return toast('Micro inaccessible : vérifie qu’un micro est branché et autorisé dans Windows'); }
  if (cur !== cid || voc) { stream.getTracks().forEach(t => t.stop()); return; }
  const rec = new MediaRecorder(stream), chunks = [];
  const v = voc = { rec, stream, cid, send: false, t0: Date.now(), timer: 0 };
  rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
  rec.onstop = () => { stream.getTracks().forEach(t => t.stop()); if (v.send && chunks.length) vocSend(cid, new Blob(chunks, { type: rec.mimeType })); };
  rec.start(250);
  vocBar(v);
}
function vocBar(v) {
  const inp = $('#inp'), mic = $('#bV'); if (!inp || !mic) return;
  vocCss(); inp.style.display = 'none';
  const bar = document.createElement('div'); bar.id = 'vocBar'; bar.className = 'voc';
  bar.innerHTML = `<i class="voc-dot"></i><b class="voc-t">0:00</b><span class="voc-h">Enregistrement… (${VOC_MAX / 60} min max)</span><button class="btn sm danger" id="vocX">Annuler</button><button class="btn sm primary" id="vocS">Envoyer</button>`;
  inp.after(bar); mic.classList.add('rec');
  $('#vocX').onclick = () => vocStop(false);
  $('#vocS').onclick = () => vocStop(true);
  v.timer = setInterval(() => {
    const s = Math.floor((Date.now() - v.t0) / 1000), t = $('.voc-t');
    if (t) t.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
    if (s >= VOC_MAX) vocStop(true);
  }, 250);
}
function vocStop(send) {
  const v = voc; if (!v) return;
  voc = null; clearInterval(v.timer);
  if (send && Date.now() - v.t0 < 800) { send = false; toast('Message vocal trop court'); }
  v.send = !!send;
  const bar = $('#vocBar'); if (bar) bar.remove();
  const inp = $('#inp'); if (inp) { inp.style.display = ''; inp.focus(); }
  const mic = $('#bV'); if (mic) mic.classList.remove('rec');
  try { if (v.rec.state !== 'inactive') v.rec.stop(); } catch {}
  if (!send) v.stream.getTracks().forEach(t => t.stop());
}
async function vocSend(cid, blob) {
  try {
    const wav = await vocWav(blob);
    const name = uniqRoot(MEDIA_DIR, `Vocal ${new Date().toLocaleTimeString('fr-FR').replace(/:/g, '-')}.wav`), p = path.join(MEDIA_DIR, name);
    fs.mkdirSync(MEDIA_DIR, { recursive: true }); fs.writeFileSync(p, wav);
    sendSmart(cid, [p]);
  } catch { toast('Impossible de préparer le message vocal'); }
}
